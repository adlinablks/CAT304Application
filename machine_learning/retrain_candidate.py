
import json
import re
import pandas as pd
import joblib
import sklearn

from pathlib import Path
from datetime import datetime, timezone
from tempfile import TemporaryDirectory

from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    fbeta_score
)

from machine_learning.dataset_validator import validate_dataset
from machine_learning.dataset_manager import calculate_checksum
from machine_learning.dataset_storage import (
    download_candidate_file,
    upload_candidate_file
)


BASE_DIR = Path(__file__).resolve().parent
CANDIDATE_DIR = BASE_DIR / "data" / "candidates"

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

TARGET = "Flood_Next_7_Days"
THRESHOLD = 0.45


def retrain_candidate(version_id):

    # Validate dataset version ID
    if not re.fullmatch(r"DS-[a-f0-9]{32}", version_id):
        raise ValueError("Invalid dataset version ID")

    # Use existing local files for tests when available.
    # Otherwise, download candidate files from Supabase.
    local_version_dir = CANDIDATE_DIR / version_id

    local_dataset = local_version_dir / "dataset.csv"
    local_metadata = local_version_dir / "metadata.json"

    local_storage = (
        local_dataset.is_file()
        and local_metadata.is_file()
    )

    with TemporaryDirectory() as temp_dir:

        if local_storage:

            version_dir = local_version_dir
            dataset_path = local_dataset
            metadata_path = local_metadata

        else:

            version_dir = Path(temp_dir) / version_id
            version_dir.mkdir(parents=True, exist_ok=True)

            dataset_path = version_dir / "dataset.csv"
            metadata_path = version_dir / "metadata.json"

            # Download candidate dataset and metadata
            download_candidate_file(
                version_id,
                "dataset.csv",
                dataset_path
            )

            download_candidate_file(
                version_id,
                "metadata.json",
                metadata_path
            )

        # Verify dataset integrity
        with open(metadata_path, encoding="utf-8") as file:
            metadata = json.load(file)

        checksum = calculate_checksum(dataset_path)

        if checksum != metadata["sha256"]:
            raise ValueError("Dataset contents have changed")

        # Validate the dataset again
        validation = validate_dataset(dataset_path)

        if not validation["valid"]:
            raise ValueError("Candidate dataset validation failed")

        # Preprocess Kuching records
        df = pd.read_csv(dataset_path)

        original_records = len(df)

        df = df[
            df["City"].astype(str).str.strip().str.lower()
            == "kuching"
        ].copy()

        df["DATE"] = pd.to_datetime(df["DATE"])
        df = df.sort_values("DATE").reset_index(drop=True)

        for column in FEATURES + ["Flood"]:
            df[column] = pd.to_numeric(df[column])

        if len(df) < 365:
            raise ValueError(
                "At least 365 daily records are required for retraining"
            )

        # Generate the seven-day prediction target
        future_floods = [
            df["Flood"].shift(-day)
            for day in range(1, 8)
        ]

        df[TARGET] = pd.concat(
            future_floods, axis=1
        ).max(axis=1)

        # Record dataset statistics
        dataset_statistics = {
            "original_records": original_records,
            "kuching_records": len(df),
            "training_ready_records": len(df) - 7,
            "start_date": df["DATE"].min().strftime("%Y-%m-%d"),
            "end_date": df["DATE"].max().strftime("%Y-%m-%d")
        }

        df = df.iloc[:-7].copy()
        df[TARGET] = df[TARGET].astype(int)

        dataset_statistics["positive_records"] = int(
            df[TARGET].sum()
        )

        dataset_statistics["negative_records"] = int(
            (df[TARGET] == 0).sum()
        )

        # Chronological training and testing split
        train_end = int(len(df) * 0.6)
        validation_end = int(len(df) * 0.8)

        train_data = df.iloc[:train_end - 7]
        test_data = df.iloc[validation_end:]

        X_train = train_data[FEATURES]
        y_train = train_data[TARGET]

        X_test = test_data[FEATURES]
        y_test = test_data[TARGET]

        # Ensure both target classes are available
        if y_train.nunique() < 2 or y_test.nunique() < 2:
            raise ValueError(
                "Training and testing data must contain both target classes"
            )

        # Reuse the selected Random Forest configuration
        model = RandomForestClassifier(
            n_estimators=200,
            max_depth=8,
            min_samples_leaf=5,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1
        )

        print("Retraining Random Forest model...")

        model.fit(X_train, y_train)

        probabilities = model.predict_proba(X_test)[:, 1]
        predictions = (probabilities >= THRESHOLD).astype(int)

        # Evaluate candidate model
        metrics = {
            "accuracy": float(
                accuracy_score(y_test, predictions)
            ),
            "precision": float(
                precision_score(y_test, predictions, zero_division=0)
            ),
            "recall": float(
                recall_score(y_test, predictions, zero_division=0)
            ),
            "f1_score": float(
                f1_score(y_test, predictions, zero_division=0)
            ),
            "f2_score": float(
                fbeta_score(y_test, predictions, beta=2, zero_division=0)
            )
        }

        # Prepare candidate model package
        model_package = {
            "model": model,
            "model_name": "Random Forest",
            "features": FEATURES,
            "threshold": THRESHOLD,
            "prediction_days": 7,
            "location": "Kuching",
            "experimental": True,
            "target_definition": "Rainfall-based flood risk indicator",
            "sklearn_version": sklearn.__version__,
            "dataset_version": version_id,
            "dataset_sha256": checksum,
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "training_records": len(train_data),
            "testing_records": len(test_data),
            "test_start_date": test_data["DATE"].min().strftime("%Y-%m-%d"),
            "test_end_date": test_data["DATE"].max().strftime("%Y-%m-%d"),
            "dataset_statistics": dataset_statistics,
            "metrics": metrics
        }

        # Save candidate model
        model_path = version_dir / "candidate_model.joblib"

        joblib.dump(model_package, model_path)

        # Upload trained model to Supabase in production
        if not local_storage:

            upload_candidate_file(
                model_path,
                version_id,
                "candidate_model.joblib"
            )

    return {
        "success": True,
        "dataset_version": version_id,
        "status": "Trained",
        "trained_at": model_package["trained_at"],
        "training_records": len(train_data),
        "testing_records": len(test_data),
        "metrics": metrics,
        "activated": False
    }


# Run retraining manually for testing
if __name__ == "__main__":

    import sys

    if len(sys.argv) != 2:
        raise SystemExit(
            "Please provide a candidate dataset version ID"
        )

    print("=== CANDIDATE MODEL RETRAINING ===")

    result = retrain_candidate(sys.argv[1])

    print(json.dumps(result, indent=4))

    print("\nCandidate model retraining completed!")
    print("Active model remains unchanged.")
