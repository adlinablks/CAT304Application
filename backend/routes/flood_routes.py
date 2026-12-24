
from database.flood_push_subscriptions import validate_endpoint
from database.flood_push_subscriptions import (
    get_vapid_public_key,
    save_push_subscription,
    remove_push_subscription
)
from database.flood_notifications import (
    save_flood_notification,
    get_flood_notifications,
    mark_notification_as_read
)
from machine_learning.model_activation import activate_candidate
from machine_learning.retrain_candidate import retrain_candidate
from threading import Lock
from machine_learning.dataset_manager import (
    save_candidate_dataset,
    list_candidate_datasets
)
from werkzeug.utils import secure_filename
from machine_learning.dataset_validator import validate_dataset
from werkzeug.exceptions import RequestEntityTooLarge
from tempfile import TemporaryDirectory
from pathlib import Path
from machine_learning.live_prediction import get_live_prediction
from urllib.error import URLError
from flask import Blueprint, request, jsonify, session, current_app
from machine_learning.predict_risk import predict_risk
from machine_learning.model_status import get_model_status
from database.db import get_db_connection
import math
import os


# Create a Blueprint for the Flood Prediction Module
flood_bp = Blueprint("flood", __name__)
retraining_lock = Lock()


# Check whether a request comes from an approved frontend
def is_allowed_request_origin():

    origin = request.headers.get("Origin")

    if not origin:
        return False

    allowed_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ]

    # Include deployed frontend URLs from environment variables
    frontend_urls = os.getenv("FRONTEND_URL", "")

    for frontend_url in frontend_urls.split(","):

        frontend_url = frontend_url.strip().rstrip("/")

        if frontend_url:
            allowed_origins.append(frontend_url)

    return origin.rstrip("/") in allowed_origins


# Required weather features
FEATURES = [
    "Temperature_C",
    "Humidity_pct",
    "Wind_Speed_ms",
    "Rainfall_3day",
    "Rainfall_7day",
    "Rainfall_14day",
    "Month",
    "Is_Monsoon"
]


# Flood prediction endpoint
@flood_bp.route("/predict", methods=["POST"])
def flood_prediction():

    # Receive weather data
    weather_data = request.get_json(silent=True)

    if not isinstance(weather_data, dict):
        return jsonify({
            "error": "Weather data is required"
        }), 400

    # Validate input features
    for feature in FEATURES:

        if feature not in weather_data:
            return jsonify({
                "error": f"Missing feature: {feature}"
            }), 400

        value = weather_data[feature]

        if type(value) not in (int, float) or not math.isfinite(value):
            return jsonify({
                "error": f"Invalid value for {feature}"
            }), 400

    # Generate prediction
    try:

        result = predict_risk(weather_data)

        result["data_source"] = "Supplied weather data"
        result["disclaimer"] = (
            "Experimental rainfall-based risk estimate. "
            "Not an official flood warning."
        )

        return jsonify(result), 200

    except FileNotFoundError:

        return jsonify({
            "error": "Trained model file not found"
        }), 503

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400


# Automatically generate updated flood risk prediction
@flood_bp.route("/live", methods=["GET"])
def live_flood_prediction():

    try:

        result = get_live_prediction()

        return jsonify(result), 200

    except FileNotFoundError:

        return jsonify({
            "error": "Trained model file not found"
        }), 503

    except (URLError, TimeoutError):

        # Log the actual weather retrieval error
        current_app.logger.exception(
            "Live flood prediction failed while retrieving weather data"
        )

        return jsonify({
            "error": "Unable to retrieve weather data. Please try again."
        }), 503

    except (ValueError, KeyError):

        current_app.logger.exception(
            "Live flood prediction received incomplete or invalid weather data"
        )

        return jsonify({
            "error": "Weather data is incomplete or invalid"
        }), 502

    except Exception:

        current_app.logger.exception(
            "Live flood prediction failed"
        )

        return jsonify({
            "error": "Unable to generate flood risk prediction"
        }), 500


# Verify administrator access
def check_admin_access():

    # Check whether the user is logged in
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "error": "Login required"
        }), 401

    # Retrieve the user's role from the database
    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT role FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

    finally:
        connection.close()

    # Check whether the user exists
    if not user:
        session.clear()

        return jsonify({
            "error": "User not found"
        }), 401

    # Check administrator role
    if user["role"] != "admin":

        return jsonify({
            "error": "Administrator access required"
        }), 403

    return None


# Retrieve administrator model status
@flood_bp.route("/model-status", methods=["GET"])
def flood_model_status():

    try:

        # Verify administrator access
        access_error = check_admin_access()

        if access_error is not None:
            return access_error

        # Retrieve model information
        result = get_model_status()

        if result["status"] != "Available":
            return jsonify(result), 503

        return jsonify(result), 200

    except FileNotFoundError:

        return jsonify({
            "error": "Required model or dataset file not found"
        }), 503

    except Exception:

        current_app.logger.exception(
            "Flood model status check failed"
        )

        return jsonify({
            "error": "Unable to retrieve model status"
        }), 500


# Upload, validate and optionally save historical dataset
@flood_bp.route(
    "/upload-dataset",
    methods=["POST"],
    defaults={"save_candidate": False}
)
@flood_bp.route(
    "/save-dataset",
    methods=["POST"],
    defaults={"save_candidate": True}
)
def upload_dataset(save_candidate):

    try:

        # Verify administrator permission
        access_error = check_admin_access()

        if access_error is not None:
            return access_error

        # Protect persistent storage operations
        if save_candidate:

            if not is_allowed_request_origin():
                return jsonify({
                    "error": "Request origin not allowed"
                }), 403

        # Limit request size to 10 MiB
        request.max_content_length = 10 * 1024 * 1024

        # Check uploaded file
        if "file" not in request.files:
            return jsonify({
                "error": "No dataset file uploaded"
            }), 400

        uploaded_file = request.files["file"]

        if not uploaded_file.filename:
            return jsonify({
                "error": "Please select a dataset file"
            }), 400

        if not uploaded_file.filename.lower().endswith(".csv"):
            return jsonify({
                "error": "Only CSV files are accepted"
            }), 400

        # Sanitize filename
        filename = secure_filename(uploaded_file.filename)

        if not filename.lower().endswith(".csv"):
            filename = "dataset.csv"

        # Temporarily store uploaded file
        with TemporaryDirectory() as temp_dir:

            file_path = Path(temp_dir) / filename

            uploaded_file.save(file_path)

            # Save as candidate dataset
            if save_candidate:

                result = save_candidate_dataset(file_path)

                if not result["saved"]:
                    return jsonify(result), 400

                return jsonify(result), 201

            # Otherwise, only validate dataset
            result = validate_dataset(file_path)

            result["filename"] = uploaded_file.filename

        if not result["valid"]:
            return jsonify({
                "message": "Dataset validation failed",
                "validation": result
            }), 400

        return jsonify({
            "message": "Dataset validation successful",
            "validation": result,
            "saved": False
        }), 200

    except RequestEntityTooLarge:

        return jsonify({
            "error": "Upload exceeds the 10 MiB request limit"
        }), 413

    except Exception:

        current_app.logger.exception(
            "Dataset upload failed"
        )

        return jsonify({
            "error": "Unable to process uploaded dataset"
        }), 500


# Retrieve saved candidate dataset versions
@flood_bp.route("/datasets", methods=["GET"])
def get_saved_datasets():

    try:

        # Verify administrator permission
        access_error = check_admin_access()

        if access_error is not None:
            return access_error

        # Retrieve saved dataset versions
        datasets = list_candidate_datasets()

        return jsonify({
            "total_datasets": len(datasets),
            "datasets": datasets
        }), 200

    except Exception:

        current_app.logger.exception(
            "Unable to retrieve saved datasets"
        )

        return jsonify({
            "error": "Unable to retrieve saved datasets"
        }), 500


# Retrain model using a saved candidate dataset
@flood_bp.route("/retrain-model", methods=["POST"])
def retrain_model():

    try:
        # Verify administrator permission
        access_error = check_admin_access()

        if access_error is not None:
            return access_error

        # Verify request origin
        if not is_allowed_request_origin():
            return jsonify({
                "error": "Request origin not allowed"
            }), 403

        # Retrieve dataset version
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "error": "Invalid request"
            }), 400

        version_id = data.get("version_id")

        if not isinstance(version_id, str) or not version_id:
            return jsonify({
                "error": "Dataset version ID is required"
            }), 400

        # Prevent simultaneous retraining in this process
        if not retraining_lock.acquire(blocking=False):
            return jsonify({
                "error": "Model retraining is already in progress"
            }), 409

        try:
            result = retrain_candidate(version_id)
        finally:
            retraining_lock.release()

        return jsonify(result), 200

    except FileNotFoundError:

        return jsonify({
            "error": "Candidate dataset not found"
        }), 404

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400

    except Exception:

        current_app.logger.exception(
            "Model retraining failed"
        )

        return jsonify({
            "error": "Unable to retrain model"
        }), 500


# Activate a trained candidate model
@flood_bp.route("/activate-model", methods=["POST"])
def activate_model():

    try:
        # Verify administrator permission
        access_error = check_admin_access()

        if access_error is not None:
            return access_error

        # Verify request origin
        if not is_allowed_request_origin():
            return jsonify({
                "error": "Request origin not allowed"
            }), 403

        # Retrieve dataset version
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "error": "Invalid request"
            }), 400

        version_id = data.get("version_id")

        if not isinstance(version_id, str) or not version_id:
            return jsonify({
                "error": "Dataset version ID is required"
            }), 400

        # Require explicit activation confirmation
        if data.get("confirm") is not True:
            return jsonify({
                "error": "Activation confirmation is required"
            }), 400

        # Prevent simultaneous retraining and activation
        if not retraining_lock.acquire(blocking=False):
            return jsonify({
                "error": "Another model operation is in progress"
            }), 409

        try:
            result = activate_candidate(version_id)
        finally:
            retraining_lock.release()

        return jsonify(result), 200

    except FileNotFoundError:

        return jsonify({
            "error": "Trained candidate model not found"
        }), 404

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400

    except Exception:

        current_app.logger.exception(
            "Model activation failed"
        )

        return jsonify({
            "error": "Unable to activate model"
        }), 500


# Generate persistent flood risk notification
@flood_bp.route("/notifications/generate", methods=["POST"])
def generate_flood_notification():

    try:

        # Verify user authentication
        user_id = session.get("user_id")

        if not user_id:
            return jsonify({
                "error": "Login required"
            }), 401

        # Verify request origin
        if not is_allowed_request_origin():
            return jsonify({
                "error": "Request origin not allowed"
            }), 403

        # Generate prediction using actual weather data
        prediction = get_live_prediction()

        # Save notification if elevated risk is detected
        created = save_flood_notification(
            user_id,
            prediction
        )

        if created:
            message = "New flood risk notification created"

        elif prediction["prediction"] == 1:
            message = "Notification already exists"

        else:
            message = "No elevated flood risk detected"

        return jsonify({
            "success": True,
            "notification_created": created,
            "risk_level": prediction["risk_level"],
            "message": message
        }), 201 if created else 200

    except (URLError, TimeoutError):

        # Log the actual weather retrieval error
        current_app.logger.exception(
            "Flood notification generation failed while retrieving weather data"
        )

        return jsonify({
            "error": "Unable to retrieve weather data"
        }), 503

    except FileNotFoundError:

        return jsonify({
            "error": "Trained model file not found"
        }), 503

    except Exception:

        current_app.logger.exception(
            "Flood notification generation failed"
        )

        return jsonify({
            "error": "Unable to generate notification"
        }), 500


# Retrieve user's flood notification history
@flood_bp.route("/notifications", methods=["GET"])
def flood_notification_history():

    try:

        user_id = session.get("user_id")

        if not user_id:
            return jsonify({
                "error": "Login required"
            }), 401

        notifications = get_flood_notifications(user_id)

        response = jsonify({
            "total_notifications": len(notifications),
            "notifications": notifications
        })

        response.headers["Cache-Control"] = "no-store"

        return response, 200

    except Exception:

        current_app.logger.exception(
            "Unable to retrieve flood notifications"
        )

        return jsonify({
            "error": "Unable to retrieve notifications"
        }), 500


# Mark flood notification as read
@flood_bp.route(
    "/notifications/<int:notification_id>/read",
    methods=["PATCH"]
)
def read_flood_notification(notification_id):

    try:

        user_id = session.get("user_id")

        if not user_id:
            return jsonify({
                "error": "Login required"
            }), 401

        # Verify request origin
        if not is_allowed_request_origin():
            return jsonify({
                "error": "Request origin not allowed"
            }), 403

        updated = mark_notification_as_read(
            user_id,
            notification_id
        )

        if not updated:
            return jsonify({
                "error": "Notification not found"
            }), 404

        return jsonify({
            "success": True,
            "notification_id": notification_id,
            "is_read": True,
            "message": "Notification marked as read"
        }), 200

    except Exception:

        current_app.logger.exception(
            "Unable to update flood notification"
        )

        return jsonify({
            "error": "Unable to update notification"
        }), 500


# Retrieve public VAPID key
@flood_bp.route("/push/public-key", methods=["GET"])
def flood_push_public_key():

    if not session.get("user_id"):
        return jsonify({
            "error": "Login required"
        }), 401

    try:

        return jsonify({
            "public_key": get_vapid_public_key()
        }), 200

    except FileNotFoundError:

        return jsonify({
            "error": "Push notifications are not configured"
        }), 503


# Register browser push subscription
@flood_bp.route("/push/subscribe", methods=["POST"])
def subscribe_flood_push():

    try:

        user_id = session.get("user_id")

        if not user_id:
            return jsonify({
                "error": "Login required"
            }), 401

        if not is_allowed_request_origin():
            return jsonify({
                "error": "Request origin not allowed"
            }), 403

        request.max_content_length = 16 * 1024

        subscription = request.get_json(silent=True)

        save_push_subscription(
            user_id,
            subscription
        )

        return jsonify({
            "success": True,
            "message": "Push notifications enabled"
        }), 200

    except RequestEntityTooLarge:

        return jsonify({
            "error": "Subscription request too large"
        }), 413

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400

    except FileNotFoundError:

        return jsonify({
            "error": "Push notifications are not configured"
        }), 503

    except Exception:

        current_app.logger.exception(
            "Push subscription failed"
        )

        return jsonify({
            "error": "Unable to enable push notifications"
        }), 500


# Remove browser push subscription
@flood_bp.route("/push/unsubscribe", methods=["POST"])
def unsubscribe_flood_push():

    try:

        user_id = session.get("user_id")

        if not user_id:
            return jsonify({
                "error": "Login required"
            }), 401

        if not is_allowed_request_origin():
            return jsonify({
                "error": "Request origin not allowed"
            }), 403

        request.max_content_length = 16 * 1024

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "error": "Invalid request"
            }), 400

        endpoint = data.get("endpoint")

        removed = remove_push_subscription(
            user_id,
            endpoint
        )

        return jsonify({
            "success": True,
            "removed": removed,
            "message": "Push notifications disabled for this account"
        }), 200

    except RequestEntityTooLarge:

        return jsonify({
            "error": "Subscription request too large"
        }), 413

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400

    except FileNotFoundError:

        return jsonify({
            "error": "Push notifications are not configured"
        }), 503

    except Exception:

        current_app.logger.exception(
            "Push unsubscription failed"
        )

        return jsonify({
            "error": "Unable to disable push notifications"
        }), 500


# Check browser push subscription status
@flood_bp.route("/push/status", methods=["POST"])
def flood_push_status():

    try:

        user_id = session.get("user_id")

        if not user_id:
            return jsonify({
                "error": "Login required"
            }), 401

        if not is_allowed_request_origin():
            return jsonify({
                "error": "Request origin not allowed"
            }), 403

        request.max_content_length = 16 * 1024

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "error": "Invalid request"
            }), 400

        endpoint = validate_endpoint(
            data.get("endpoint")
        )

        public_key = get_vapid_public_key()

        connection = get_db_connection()

        try:

            subscription = connection.execute(
                """
                SELECT id
                FROM public.flood_push_subscriptions
                WHERE user_id = ?
                AND endpoint = ?
                AND vapid_public_key = ?
                """,
                (user_id, endpoint, public_key)
            ).fetchone()

        finally:

            connection.close()

        response = jsonify({
            "subscribed": subscription is not None
        })

        response.headers["Cache-Control"] = "no-store"

        return response, 200

    except RequestEntityTooLarge:

        return jsonify({
            "error": "Request too large"
        }), 413

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400

    except FileNotFoundError:

        return jsonify({
            "error": "Push notifications are not configured"
        }), 503

    except Exception:

        current_app.logger.exception(
            "Push subscription status check failed"
        )

        return jsonify({
            "error": "Unable to retrieve subscription status"
        }), 500
