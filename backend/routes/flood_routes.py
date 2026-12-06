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

# Create a Blueprint for the Flood Prediction Module
flood_bp = Blueprint("flood", __name__)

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

        return jsonify({
            "error": "Unable to retrieve weather data. Please try again."
        }), 503

    except (ValueError, KeyError):

        return jsonify({
            "error": "Weather data is incomplete or invalid"
        }), 502

    except Exception:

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

# Upload and validate historical dataset
@flood_bp.route("/upload-dataset", methods=["POST"])
def upload_dataset():

    try:

        # Verify administrator permission
        access_error = check_admin_access()

        if access_error is not None:
            return access_error

        # Limit request size to 10 MiB
        request.max_content_length = 10 * 1024 * 1024

        # Check whether a file was uploaded
        if "file" not in request.files:
            return jsonify({
                "error": "No dataset file uploaded"
            }), 400

        uploaded_file = request.files["file"]

        # Check filename
        if not uploaded_file.filename:
            return jsonify({
                "error": "Please select a dataset file"
            }), 400

        # Accept CSV files only
        if not uploaded_file.filename.lower().endswith(".csv"):
            return jsonify({
                "error": "Only CSV files are accepted"
            }), 400

        # Save uploaded file temporarily
        with TemporaryDirectory() as temp_dir:

            file_path = Path(temp_dir) / "candidate.csv"

            uploaded_file.save(file_path)

            # Validate dataset
            result = validate_dataset(file_path)

            result["filename"] = uploaded_file.filename

        # Reject invalid dataset
        if not result["valid"]:
            return jsonify({
                "message": "Dataset validation failed",
                "validation": result
            }), 400

        # Return successful validation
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