import pandas as pd
import joblib
import json

from pathlib import Path
from machine_learning.model_activation import get_active_model_path

# Define file locations
BASE_DIR = Path(__file__).resolve().parent


DATA_FILE = BASE_DIR / "data" / "kuching_training.csv"

# Function to generate flood risk prediction
def predict_risk(weather_data):

    # 1. Load saved model and configuration
    model_package = joblib.load(get_active_model_path())

    model = model_package["model"]
    features = model_package["features"]
    threshold = model_package["threshold"]

    # 2. Check required input features
    for feature in features:
        if feature not in weather_data:
            raise ValueError(f"Missing feature: {feature}")

    # 3. Prepare input data
    input_data = pd.DataFrame(
        [weather_data],
        columns=features
    )

    # 4. Generate model risk score
    probability = model.predict_proba(input_data)[0][1]

    # 5. Determine risk classification
    if probability >= threshold:
        risk_level = "Elevated Risk"
        prediction = 1
    else:
        risk_level = "Lower Risk"
        prediction = 0

    # 6. Prepare prediction result
    result = {
        "location": model_package["location"],
        "model": model_package["model_name"],
        "prediction_days": model_package["prediction_days"],
        "risk_score": round(float(probability) * 100, 2),
        "threshold": threshold,
        "risk_level": risk_level,
        "prediction": prediction,
        "experimental": True
    }

    return result


# Test the prediction function
if __name__ == "__main__":

    print("=== FLOOD RISK PREDICTION TEST ===")

    # Load historical data for testing
    df = pd.read_csv(DATA_FILE)

    # Select one historical record
    sample = df.iloc[-1]

    print("\nHistorical sample date:", sample["DATE"])

    print("\nInput weather data:")

    features = [
        "Temperature_C",
        "Humidity_pct",
        "Wind_Speed_ms",
        "Rainfall_3day",
        "Rainfall_7day",
        "Rainfall_14day",
        "Month",
        "Is_Monsoon"
    ]

    weather_data = {}

    for feature in features:
        weather_data[feature] = sample[feature]
        print(feature, ":", sample[feature])

    # Generate prediction
    result = predict_risk(weather_data)

    print("\n=== PREDICTION RESULT ===")
    print(json.dumps(result, indent=4))

    print("\nActual historical target:",
          sample["Flood_Next_7_Days"])

    print("\nPrediction test completed successfully!")