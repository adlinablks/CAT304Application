from machine_learning.live_prediction import get_live_prediction
from urllib.error import URLError
from flask import Blueprint, request, jsonify
from machine_learning.predict_risk import predict_risk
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