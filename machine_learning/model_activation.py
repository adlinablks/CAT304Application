
import re
import json
import shutil
import joblib
import sklearn
import logging

from pathlib import Path
from tempfile import TemporaryDirectory

from machine_learning.dataset_manager import calculate_checksum
from machine_learning.retrain_candidate import FEATURES
from machine_learning.dataset_storage import (
    download_candidate_file,
    upload_candidate_file
)


BASE_DIR = Path(__file__).resolve().parent

CANDIDATE_DIR = BASE_DIR / "data" / "candidates"

ORIGINAL_MODEL = BASE_DIR / "models" / "flood_model.joblib"

RUNTIME_DIR = BASE_DIR / "models" / "runtime"

ACTIVE_MODEL = RUNTIME_DIR / "active_model.joblib"

BACKUP_MODEL = RUNTIME_DIR / "previous_model.joblib"

# Supabase permanent model storage
MODEL_STORAGE_DIR = "system"

logger = logging.getLogger(__name__)


# Retrieve the currently active model location
def get_active_model_path():

    if ACTIVE_MODEL.exists():
        return ACTIVE_MODEL

    # Restore the active model from Supabase
    # when the local runtime file is missing.
    if CANDIDATE_DIR == BASE_DIR / "data" / "candidates":

        try:

            RUNTIME_DIR.mkdir(
                parents=True,
                exist_ok=True
            )

            with TemporaryDirectory(
                dir=RUNTIME_DIR
            ) as temp_dir:

                restored_model = (
                    Path(temp_dir) / "active_model.joblib"
                )

                download_candidate_file(
                    MODEL_STORAGE_DIR,
                    "active_model.joblib",
                    restored_model
                )

                restored_model.replace(ACTIVE_MODEL)

            logger.info(
                "Active flood model restored from Supabase"
            )

            return ACTIVE_MODEL

        except Exception as error:

            logger.warning(
                "Could not restore active model from Supabase: %s",
                error
            )

    # Use the original model as fallback
    return ORIGINAL_MODEL


# Activate a trained candidate model
def activate_candidate(version_id):

    if not isinstance(version_id, str) or not re.fullmatch(
        r"DS-[a-f0-9]{32}", version_id
    ):
        raise ValueError("Invalid dataset version ID")

    local_version_dir = CANDIDATE_DIR / version_id

    local_candidate_model = (
        local_version_dir / "candidate_model.joblib"
    )

    local_dataset = local_version_dir / "dataset.csv"

    local_metadata = local_version_dir / "metadata.json"

    # Use local storage when running automated tests.
    # Use Supabase when running the deployed application.
    local_storage = (
        CANDIDATE_DIR != BASE_DIR / "data" / "candidates"
        or all(
            path.is_file()
            for path in [
                local_candidate_model,
                local_dataset,
                local_metadata
            ]
        )
    )

    RUNTIME_DIR.mkdir(parents=True, exist_ok=True)

    with TemporaryDirectory(dir=RUNTIME_DIR) as temp_dir:

        temp_dir = Path(temp_dir)

        # Use local files for tests when available.
        # Otherwise, retrieve candidate files from Supabase.
        if local_storage:

            candidate_model = local_candidate_model
            dataset_path = local_dataset
            metadata_path = local_metadata

        else:

            candidate_dir = temp_dir / version_id
            candidate_dir.mkdir(parents=True, exist_ok=True)

            candidate_model = (
                candidate_dir / "candidate_model.joblib"
            )

            dataset_path = candidate_dir / "dataset.csv"

            metadata_path = candidate_dir / "metadata.json"

            download_candidate_file(
                version_id,
                "candidate_model.joblib",
                candidate_model
            )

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

        # Prepare temporary model files
        temporary_model = temp_dir / "active_model.joblib"

        temporary_backup = temp_dir / "previous_model.joblib"

        shutil.copy2(candidate_model, temporary_model)

        # Load candidate model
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

        # Persist models in Supabase in production.
        # Automated tests use temporary local storage.
        if CANDIDATE_DIR == BASE_DIR / "data" / "candidates":

            # Upload previous model backup first
            upload_candidate_file(
                temporary_backup,
                MODEL_STORAGE_DIR,
                "previous_model.joblib"
            )

            # Upload newly activated model
            upload_candidate_file(
                temporary_model,
                MODEL_STORAGE_DIR,
                "active_model.joblib"
            )

        # Update local runtime backup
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
