
import json
import shutil
import hashlib
import uuid

from pathlib import Path
from datetime import datetime, timezone
from tempfile import TemporaryDirectory

from machine_learning.dataset_validator import validate_dataset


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
    storage_dir=CANDIDATE_DIR
):

    file_path = Path(file_path)
    storage_dir = Path(storage_dir)

    if file_path.suffix.lower() != ".csv":
        return {
            "saved": False,
            "errors": ["Only CSV files are accepted"]
        }

    storage_dir.mkdir(parents=True, exist_ok=True)

    # Generate unique dataset version
    version_id = "DS-" + uuid.uuid4().hex

    version_dir = storage_dir / version_id

    # Prepare files temporarily before permanent storage
    with TemporaryDirectory(dir=storage_dir) as temp_dir:

        staging_dir = Path(temp_dir) / version_id

        staging_dir.mkdir()

        dataset_path = staging_dir / "dataset.csv"

        # Copy dataset without modifying the original
        shutil.copyfile(file_path, dataset_path)

        # Validate the copied dataset
        validation = validate_dataset(dataset_path)

        validation["filename"] = file_path.name

        if not validation["valid"]:
            return {
                "saved": False,
                "validation": validation
            }

        # Prepare dataset metadata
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

        # Save metadata
        metadata_path = staging_dir / "metadata.json"

        with open(metadata_path, "w", encoding="utf-8") as file:

            json.dump(metadata, file, indent=4)

        # Move the completed version into candidate storage
        staging_dir.rename(version_dir)

    return {
        "saved": True,
        "message": "Candidate dataset saved successfully",
        "metadata": metadata
    }

# Retrieve all saved candidate dataset versions
def list_candidate_datasets(storage_dir=CANDIDATE_DIR):

    storage_dir = Path(storage_dir)

    if not storage_dir.exists():
        return []

    datasets = []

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
