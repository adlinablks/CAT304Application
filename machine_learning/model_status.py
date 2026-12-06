import json
import joblib
import pandas as pd
import sklearn

from pathlib import Path

# Define file locations
BASE_DIR = Path(__file__).resolve().parent

MODEL_FILE = BASE_DIR / "models" / "flood_model.joblib"

ORIGINAL_DATA = BASE_DIR / "data" / "malaysia_flood_master.csv"

CLEANED_DATA = BASE_DIR / "data" / "kuching_cleaned.csv"

TRAINING_DATA = BASE_DIR / "data" / "kuching_training.csv"


# Retrieve model status information
def get_model_status():

    # Check whether trained model exists
    if not MODEL_FILE.exists():
        return {
            "status": "Unavailable",
            "message": "Trained model file not found"
        }

    # Load saved model and configuration
    model_package = joblib.load(MODEL_FILE)

    # Load datasets
    original = pd.read_csv(ORIGINAL_DATA)
    cleaned = pd.read_csv(CLEANED_DATA)
    training = pd.read_csv(TRAINING_DATA)

    # Convert historical dates
    cleaned["DATE"] = pd.to_datetime(cleaned["DATE"])

    # Prepare model information
    result = {
        "status": "Available",

        "model_name": model_package["model_name"],

        "location": model_package["location"],

        "prediction_days": model_package["prediction_days"],

        "threshold": model_package["threshold"],

        "experimental": model_package["experimental"],

        "target_definition": model_package["target_definition"],

        "feature_count": len(model_package["features"]),

        "features": model_package["features"],

        "sklearn_version": model_package["sklearn_version"],

        "current_sklearn_version": sklearn.__version__,

        "metrics": model_package["metrics"],

        "dataset": {
            "original_records": len(original),
            "kuching_records": len(cleaned),
            "training_ready_records": len(training),

            "start_date": cleaned["DATE"].min().strftime(
                "%Y-%m-%d"
            ),

            "end_date": cleaned["DATE"].max().strftime(
                "%Y-%m-%d"
            ),

            "positive_records": int(
                training["Flood_Next_7_Days"].sum()
            ),

            "negative_records": int(
                (training["Flood_Next_7_Days"] == 0).sum()
            )
        }
    }

    return result


# Test model status function
if __name__ == "__main__":

    print("=== FLOOD MODEL STATUS ===")

    result = get_model_status()

    print(json.dumps(result, indent=4))

    print("\nModel status check completed!")