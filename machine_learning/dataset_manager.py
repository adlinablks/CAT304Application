
import json
import shutil
import hashlib
import uuid

from pathlib import Path
from datetime import datetime, timezone
from tempfile import TemporaryDirectory

from machine_learning.dataset_validator import validate_dataset
from machine_learning.dataset_storage import (
    upload_candidate_file,
    download_candidate_file,
    list_candidate_version_ids
)


BASE_DIR = Path(__file__).resolve().parent

CANDIDATE_DIR = BASE_DIR / "data" / "candidates"

DATA_FILE = BASE_DIR / "data" / "malaysia_flood_master.csv"


# Calculate dataset fingerprint
def calculate_checksum(file_path):

    sha256 = hashlib.sha256()

    with open(file_path, "rb") as file:

        for chunk in iter(lambda: file.read(65536), b""):
            sha256.update(chunk)

    return sha256.hexdigest()


# Save a validated candidate dataset
def save_candidate_dataset(
    file_path,
    storage_dir=None
):

    file_path = Path(file_path)

    if file_path.suffix.lower() != ".csv":
        return {
            "saved": False,
            "errors": ["Only CSV files are accepted"]
        }

    # Generate unique dataset version
    version_id = "DS-" + uuid.uuid4().hex

    # Use local storage when a storage directory is provided.
    # This preserves compatibility with automated tests.
    if storage_dir is not None:

        storage_dir = Path(storage_dir)
        storage_dir.mkdir(parents=True, exist_ok=True)

        version_dir = storage_dir / version_id

        with TemporaryDirectory(dir=storage_dir) as temp_dir:

            staging_dir = Path(temp_dir) / version_id
            staging_dir.mkdir()

            dataset_path = staging_dir / "dataset.csv"

            shutil.copyfile(file_path, dataset_path)

            validation = validate_dataset(dataset_path)
            validation["filename"] = file_path.name

            if not validation["valid"]:
                return {
                    "saved": False,
                    "validation": validation
                }

            metadata = {
                "version_id": version_id,
                "original_filename": file_path.name,
                "uploaded_at": datetime.now(
                    timezone.utc
                ).isoformat(),
                "status": "Candidate",
                "file_size_bytes": dataset_path.stat().st_size,
                "sha256": calculate_checksum(dataset_path),
                "validation": validation
            }

            metadata_path = staging_dir / "metadata.json"

            with open(metadata_path, "w", encoding="utf-8") as file:
                json.dump(metadata, file, indent=4)

            staging_dir.rename(version_dir)

    # Use Supabase Storage in production
    else:

        with TemporaryDirectory() as temp_dir:

            staging_dir = Path(temp_dir)

            dataset_path = staging_dir / "dataset.csv"

            shutil.copyfile(file_path, dataset_path)

            validation = validate_dataset(dataset_path)
            validation["filename"] = file_path.name

            if not validation["valid"]:
                return {
                    "saved": False,
                    "validation": validation
                }

            metadata = {
                "version_id": version_id,
                "original_filename": file_path.name,
                "uploaded_at": datetime.now(
                    timezone.utc
                ).isoformat(),
                "status": "Candidate",
                "file_size_bytes": dataset_path.stat().st_size,
                "sha256": calculate_checksum(dataset_path),
                "validation": validation
            }

            metadata_path = staging_dir / "metadata.json"

            with open(metadata_path, "w", encoding="utf-8") as file:
                json.dump(metadata, file, indent=4)

            # Upload dataset and metadata to Supabase
            upload_candidate_file(
                dataset_path,
                version_id,
                "dataset.csv"
            )

            upload_candidate_file(
                metadata_path,
                version_id,
                "metadata.json"
            )

    return {
        "saved": True,
        "message": "Candidate dataset saved successfully",
        "metadata": metadata
    }


# Retrieve all saved candidate dataset versions
def list_candidate_datasets(storage_dir=None):

    datasets = []

    # Local storage mode for automated tests
    if storage_dir is not None:

        storage_dir = Path(storage_dir)

        if not storage_dir.exists():
            return []

        for version_dir in storage_dir.iterdir():

            if not version_dir.is_dir():
                continue

            if not version_dir.name.startswith("DS-"):
                continue

            metadata_path = version_dir / "metadata.json"
            dataset_path = version_dir / "dataset.csv"

            if not metadata_path.exists():
                continue

            if not dataset_path.exists():
                continue

            with open(metadata_path, "r", encoding="utf-8") as file:
                metadata = json.load(file)

            datasets.append(metadata)

    # Supabase Storage mode for production
    else:

        version_ids = list_candidate_version_ids()

        with TemporaryDirectory() as temp_dir:

            for version_id in version_ids:

                metadata_path = Path(temp_dir) / version_id / "metadata.json"
                dataset_path = Path(temp_dir) / version_id / "dataset.csv"

                # Download metadata and dataset
                download_candidate_file(
                    version_id,
                    "metadata.json",
                    metadata_path
                )

                download_candidate_file(
                    version_id,
                    "dataset.csv",
                    dataset_path
                )

                with open(metadata_path, "r", encoding="utf-8") as file:
                    metadata = json.load(file)

                datasets.append(metadata)

    # Display newest uploads first
    datasets.sort(
        key=lambda item: item["uploaded_at"],
        reverse=True
    )

    return datasets


# Test candidate dataset management
if __name__ == "__main__":

    print("=== DATASET VERSION MANAGEMENT ===")

    original_checksum = calculate_checksum(DATA_FILE)

    # Use temporary storage for testing
    with TemporaryDirectory() as test_dir:

        result = save_candidate_dataset(
            DATA_FILE,
            storage_dir=test_dir
        )

        print(json.dumps(result, indent=4))

        assert result["saved"] is True

        version_id = result["metadata"]["version_id"]

        saved_folder = Path(test_dir) / version_id

        assert (saved_folder / "dataset.csv").exists()

        assert (saved_folder / "metadata.json").exists()

        assert calculate_checksum(
            saved_folder / "dataset.csv"
        ) == original_checksum

        print("\nCandidate dataset storage: PASSED")

        # Test retrieving saved dataset versions
        saved_datasets = list_candidate_datasets(
            storage_dir=test_dir
        )

        assert len(saved_datasets) == 1

        assert saved_datasets[0]["version_id"] == version_id

        assert saved_datasets[0]["status"] == "Candidate"

        print("List saved dataset versions: PASSED")

        # Test rejection of invalid dataset
        invalid_file = Path(test_dir) / "invalid.csv"

        invalid_file.write_text(
            "InvalidColumn\n123\n",
            encoding="utf-8"
        )

        invalid_result = save_candidate_dataset(
            invalid_file,
            storage_dir=test_dir
        )

        assert invalid_result["saved"] is False

        print("Invalid dataset rejection: PASSED")

    assert calculate_checksum(DATA_FILE) == original_checksum

    print("Original dataset protection: PASSED")

    print("\nAll dataset management tests passed!")
