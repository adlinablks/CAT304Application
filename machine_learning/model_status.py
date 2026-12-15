
import json
import joblib
import pandas as pd
import sklearn

from pathlib import Path
from machine_learning.model_activation import get_active_model_path


BASE_DIR = Path(__file__).resolve().parent

ORIGINAL_DATA = BASE_DIR / "data" / "malaysia_flood_master.csv"
CLEANED_DATA = BASE_DIR / "data" / "kuching_cleaned.csv"
TRAINING_DATA = BASE_DIR / "data" / "kuching_training.csv"


# Retrieve original dataset statistics
def get_original_dataset_statistics():

    original = pd.read_csv(ORIGINAL_DATA)
    cleaned = pd.read_csv(CLEANED_DATA)
    training = pd.read_csv(TRAINING_DATA)

    cleaned["DATE"] = pd.to_datetime(cleaned["DATE"])

    return {
        "original_records": len(original),
        "kuching_records": len(cleaned),
        "training_ready_records": len(training),

        "start_date": cleaned["DATE"].min().strftime("%Y-%m-%d"),
        "end_date": cleaned["DATE"].max().strftime("%Y-%m-%d"),

        "positive_records": int(
            training["Flood_Next_7_Days"].sum()
        ),

        "negative_records": int(
            (training["Flood_Next_7_Days"] == 0).sum()
        )
    }


# Retrieve active model status
def get_model_status():

    model_file = get_active_model_path()

    if not model_file.exists():
        return {
            "status": "Unavailable",
            "message": "Trained model file not found"
        }

    # Load active model
    model_package = joblib.load(model_file)

    dataset_version = model_package.get(
        "dataset_version", "Original"
    )

    # Retrieve statistics associated with active model
    if "dataset_statistics" in model_package:

        dataset_statistics = model_package["dataset_statistics"]
        statistics_source = "Active model dataset"

    elif dataset_version == "Original":

        dataset_statistics = get_original_dataset_statistics()
        statistics_source = "Original dataset"

    else:

        dataset_statistics = None
        statistics_source = "Unavailable"

    # Prepare model information
    result = {
        "status": "Available",

        "dataset_version": dataset_version,

        "trained_at": model_package.get("trained_at"),

        "dataset_statistics_source": statistics_source,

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

        "dataset": dataset_statistics
    }

    return result


# Test model status function
if __name__ == "__main__":

    print("=== FLOOD MODEL STATUS ===")

    result = get_model_status()

    print(json.dumps(result, indent=4))

    print("\nModel status check completed!")
