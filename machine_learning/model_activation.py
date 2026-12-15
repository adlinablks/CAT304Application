
import re
import json
import shutil
import joblib
import sklearn

from pathlib import Path
from tempfile import TemporaryDirectory

from machine_learning.dataset_manager import calculate_checksum
from machine_learning.retrain_candidate import FEATURES


BASE_DIR = Path(__file__).resolve().parent

CANDIDATE_DIR = BASE_DIR / "data" / "candidates"

ORIGINAL_MODEL = BASE_DIR / "models" / "flood_model.joblib"

RUNTIME_DIR = BASE_DIR / "models" / "runtime"

ACTIVE_MODEL = RUNTIME_DIR / "active_model.joblib"

BACKUP_MODEL = RUNTIME_DIR / "previous_model.joblib"


# Retrieve the currently active model location
def get_active_model_path():

    if ACTIVE_MODEL.exists():
        return ACTIVE_MODEL

    return ORIGINAL_MODEL


# Activate a trained candidate model
def activate_candidate(version_id):

    if not isinstance(version_id, str) or not re.fullmatch(
        r"DS-[a-f0-9]{32}", version_id
    ):
        raise ValueError("Invalid dataset version ID")

    version_dir = CANDIDATE_DIR / version_id

    candidate_model = version_dir / "candidate_model.joblib"
    dataset_path = version_dir / "dataset.csv"
    metadata_path = version_dir / "metadata.json"

    if not all(
        path.is_file()
        for path in [candidate_model, dataset_path, metadata_path]
    ):
        raise FileNotFoundError(
            "Trained candidate model or dataset not found"
        )

    # Verify dataset integrity
    with open(metadata_path, encoding="utf-8") as file:
        metadata = json.load(file)

    checksum = calculate_checksum(dataset_path)

    if checksum != metadata["sha256"]:
        raise ValueError("Dataset contents have changed")

    RUNTIME_DIR.mkdir(parents=True, exist_ok=True)

    with TemporaryDirectory(dir=RUNTIME_DIR) as temp_dir:

        temporary_model = Path(temp_dir) / "active_model.joblib"
        temporary_backup = Path(temp_dir) / "previous_model.joblib"

        shutil.copy2(candidate_model, temporary_model)

        # Load locally generated candidate model
        package = joblib.load(temporary_model)

        # Verify candidate model compatibility
        if package.get("dataset_version") != version_id:
            raise ValueError("Dataset version mismatch")

        if package.get("dataset_sha256") != checksum:
            raise ValueError("Dataset checksum mismatch")

        if package.get("features") != FEATURES:
            raise ValueError("Model features are incompatible")

        if package.get("prediction_days") != 7:
            raise ValueError("Invalid prediction period")

        if package.get("location") != "Kuching":
            raise ValueError("Invalid model location")

        if package.get("sklearn_version") != sklearn.__version__:
            raise ValueError("Scikit-learn version mismatch")

        if not package.get("metrics"):
            raise ValueError("Model evaluation metrics not found")

        # Back up the current active model
        current_model = get_active_model_path()

        if not current_model.exists():
            raise FileNotFoundError("Current active model not found")

        shutil.copy2(current_model, temporary_backup)

        temporary_backup.replace(BACKUP_MODEL)

        # Activate candidate using atomic file replacement
        temporary_model.replace(ACTIVE_MODEL)

    return {
        "success": True,
        "dataset_version": version_id,
        "status": "Active",
        "activated": True,
        "model_name": package["model_name"],
        "metrics": package["metrics"]
    }

