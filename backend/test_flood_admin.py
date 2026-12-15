import sys
import sqlite3

from pathlib import Path
from unittest.mock import patch
from flask import Flask
from io import BytesIO
from tempfile import TemporaryDirectory
from functools import partial

# Allow access to machine_learning folder
sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from routes.flood_routes import flood_bp
from machine_learning.dataset_manager import (
    save_candidate_dataset,
    list_candidate_datasets
)

# Create an isolated test application
app = Flask(__name__)
app.config["TESTING"] = True
app.secret_key = "local-testing-only"

app.register_blueprint(
    flood_bp,
    url_prefix="/api/flood"
)


# Create a temporary in-memory test database
def test_database():

    connection = sqlite3.connect(":memory:")
    connection.row_factory = sqlite3.Row

    connection.execute("""
        CREATE TABLE users (
            id INTEGER PRIMARY KEY,
            role TEXT
        )
    """)

    connection.execute(
        "INSERT INTO users VALUES (?, ?)",
        (1, "general_user")
    )

    connection.execute(
        "INSERT INTO users VALUES (?, ?)",
        (2, "admin")
    )

    connection.commit()

    return connection


# Run administrator API tests
print("=== FLOOD ADMINISTRATOR API TEST ===")

with patch(
    "routes.flood_routes.get_db_connection",
    side_effect=test_database
):

    with app.test_client() as client:

        # Test 1: Unauthenticated user
        response = client.get("/api/flood/model-status")

        print("\nTest 1: Unauthenticated user")
        print("Status:", response.status_code)

        assert response.status_code == 401
        print("PASSED")

        # Test 2: General user
        with client.session_transaction() as session:
            session["user_id"] = 1

        response = client.get("/api/flood/model-status")

        print("\nTest 2: General user")
        print("Status:", response.status_code)

        assert response.status_code == 403
        print("PASSED")

        # Test 3: Administrator
        with client.session_transaction() as session:
            session["user_id"] = 2

        response = client.get("/api/flood/model-status")

        print("\nTest 3: Administrator")
        print("Status:", response.status_code)

        assert response.status_code == 200

        data = response.get_json()

        assert data["status"] == "Available"

        print("Model:", data["model_name"])
        print("Model status:", data["status"])
        print("Accuracy:", data["metrics"]["accuracy"])
        print("PASSED")

                # Test 4: Upload without administrator permission
        with client.session_transaction() as session:
            session["user_id"] = 1

        response = client.post("/api/flood/upload-dataset")

        print("\nTest 4: Unauthorized dataset upload")
        print("Status:", response.status_code)

        assert response.status_code == 403
        print("PASSED")

        # Switch to administrator test account
        with client.session_transaction() as session:
            session["user_id"] = 2

        # Test 5: Missing file
        response = client.post("/api/flood/upload-dataset")

        print("\nTest 5: Missing dataset file")
        print("Status:", response.status_code)

        assert response.status_code == 400
        print("PASSED")

        # Test 6: Invalid CSV dataset
        response = client.post(
            "/api/flood/upload-dataset",
            data={
                "file": (
                    BytesIO(b"InvalidColumn\n123\n"),
                    "invalid.csv"
                )
            },
            content_type="multipart/form-data"
        )

        print("\nTest 6: Invalid dataset")
        print("Status:", response.status_code)

        assert response.status_code == 400
        print("PASSED")

        # Test 7: Valid CSV dataset
        dataset_path = (
            Path(__file__).resolve().parents[1]
            / "machine_learning"
            / "data"
            / "malaysia_flood_master.csv"
        )

        with open(dataset_path, "rb") as dataset_file:

            response = client.post(
                "/api/flood/upload-dataset",
                data={
                    "file": (
                        dataset_file,
                        "malaysia_flood_master.csv"
                    )
                },
                content_type="multipart/form-data"
            )

        print("\nTest 7: Valid dataset upload")
        print("Status:", response.status_code)

        assert response.status_code == 200

        result = response.get_json()

        assert result["validation"]["valid"] is True
        assert result["saved"] is False

        print("Validation:", result["validation"]["valid"])
        print("Kuching records:",
              result["validation"]["kuching_records"])
        print("PASSED")


        # Test 8: Save without allowed request origin
        response = client.post(
            "/api/flood/save-dataset"
        )

        print("\nTest 8: Invalid request origin")
        print("Status:", response.status_code)

        assert response.status_code == 403
        print("PASSED")

        # Test 9: Unauthorized candidate storage
        with client.session_transaction() as session:
            session["user_id"] = 1

        response = client.post(
            "/api/flood/save-dataset",
            headers={"Origin": "http://localhost:5173"}
        )

        print("\nTest 9: Unauthorized candidate storage")
        print("Status:", response.status_code)

        assert response.status_code == 403
        print("PASSED")

        # Switch back to administrator
        with client.session_transaction() as session:
            session["user_id"] = 2

        # Use temporary candidate storage
        with TemporaryDirectory() as test_dir:

            with patch(
                "routes.flood_routes.save_candidate_dataset",
                side_effect=partial(
                    save_candidate_dataset,
                    storage_dir=test_dir
                )
            ):

                # Test 10: Invalid candidate dataset
                response = client.post(
                    "/api/flood/save-dataset",
                    data={
                        "file": (
                            BytesIO(b"InvalidColumn\n123\n"),
                            "invalid.csv"
                        )
                    },
                    headers={
                        "Origin": "http://localhost:5173"
                    },
                    content_type="multipart/form-data"
                )

                print("\nTest 10: Invalid candidate dataset")
                print("Status:", response.status_code)

                assert response.status_code == 400
                assert not list(Path(test_dir).iterdir())

                print("PASSED")

                # Test 11: Save valid candidate dataset
                with open(dataset_path, "rb") as dataset_file:

                    response = client.post(
                        "/api/flood/save-dataset",
                        data={
                            "file": (
                                dataset_file,
                                "malaysia_flood_master.csv"
                            )
                        },
                        headers={
                            "Origin": "http://localhost:5173"
                        },
                        content_type="multipart/form-data"
                    )

                print("\nTest 11: Save candidate dataset")
                print("Status:", response.status_code)

                assert response.status_code == 201

                result = response.get_json()

                assert result["saved"] is True

                version_id = result["metadata"]["version_id"]

                saved_folder = Path(test_dir) / version_id

                assert (saved_folder / "dataset.csv").exists()
                assert (saved_folder / "metadata.json").exists()

                print("Version ID:", version_id)
                print("Dataset status:", result["metadata"]["status"])
                print("PASSED")

                        # Test 12: Unauthorized dataset listing
        with client.session_transaction() as session:
            session["user_id"] = 1

        response = client.get("/api/flood/datasets")

        print("\nTest 12: Unauthorized dataset listing")
        print("Status:", response.status_code)

        assert response.status_code == 403
        print("PASSED")

        # Switch to administrator
        with client.session_transaction() as session:
            session["user_id"] = 2

        with TemporaryDirectory() as test_dir:

            with patch(
                "routes.flood_routes.list_candidate_datasets",
                side_effect=partial(
                    list_candidate_datasets,
                    storage_dir=test_dir
                )
            ):

                # Test 13: Empty dataset storage
                response = client.get("/api/flood/datasets")

                print("\nTest 13: Empty dataset storage")
                print("Status:", response.status_code)

                assert response.status_code == 200

                data = response.get_json()

                assert data["total_datasets"] == 0
                assert data["datasets"] == []

                print("PASSED")

                # Create candidate dataset
                saved = save_candidate_dataset(
                    dataset_path,
                    storage_dir=test_dir
                )

                assert saved["saved"] is True

                # Test 14: Retrieve saved dataset versions
                response = client.get("/api/flood/datasets")

                print("\nTest 14: Retrieve saved dataset versions")
                print("Status:", response.status_code)

                assert response.status_code == 200

                data = response.get_json()

                assert data["total_datasets"] == 1

                assert (
                    data["datasets"][0]["version_id"]
                    == saved["metadata"]["version_id"]
                )

                print("Total datasets:", data["total_datasets"])

                print(
                    "Version ID:",
                    data["datasets"][0]["version_id"]
                )

                print("PASSED")

                        # Test 15: Unauthorized retraining
        with client.session_transaction() as session:
            session["user_id"] = 1

        response = client.post("/api/flood/retrain-model")

        assert response.status_code == 403

        print("\nTest 15: Unauthorized retraining")
        print("Status:", response.status_code)
        print("PASSED")

        # Switch to administrator
        with client.session_transaction() as session:
            session["user_id"] = 2

        headers = {"Origin": "http://localhost:5173"}

        # Test 16: Invalid dataset version
        response = client.post(
            "/api/flood/retrain-model",
            json={"version_id": "invalid"},
            headers=headers
        )

        assert response.status_code == 400

        print("\nTest 16: Invalid dataset version")
        print("Status:", response.status_code)
        print("PASSED")

        # Test 17: Valid candidate retraining
        with TemporaryDirectory() as test_dir:

            saved = save_candidate_dataset(
                dataset_path,
                storage_dir=test_dir
            )

            assert saved["saved"] is True

            version_id = saved["metadata"]["version_id"]

            with patch(
                "machine_learning.retrain_candidate.CANDIDATE_DIR",
                Path(test_dir)
            ):
                response = client.post(
                    "/api/flood/retrain-model",
                    json={"version_id": version_id},
                    headers=headers
                )

            assert response.status_code == 200

            result = response.get_json()

            assert result["success"] is True
            assert result["activated"] is False

            assert (
                Path(test_dir) / version_id
                / "candidate_model.joblib"
            ).exists()

            print("\nTest 17: Candidate model retraining")
            print("Status:", response.status_code)
            print("Accuracy:", result["metrics"]["accuracy"])
            print("PASSED")


        # Test 18: Unauthorized model activation
        with client.session_transaction() as session:
            session["user_id"] = 1

        response = client.post("/api/flood/activate-model")

        assert response.status_code == 403

        print("\nTest 18: Unauthorized model activation")
        print("Status:", response.status_code)
        print("PASSED")

        # Switch to administrator
        with client.session_transaction() as session:
            session["user_id"] = 2

        headers = {"Origin": "http://localhost:5173"}

        # Test 19: Missing activation confirmation
        response = client.post(
            "/api/flood/activate-model",
            json={"version_id": "DS-" + "0" * 32},
            headers=headers
        )

        assert response.status_code == 400

        print("\nTest 19: Missing activation confirmation")
        print("Status:", response.status_code)
        print("PASSED")

        # Use temporary storage for activation testing
        with TemporaryDirectory() as test_dir:

            candidate_dir = Path(test_dir) / "candidates"
            candidate_dir.mkdir()

            runtime_dir = Path(test_dir) / "runtime"

            active_model = runtime_dir / "active_model.joblib"
            backup_model = runtime_dir / "previous_model.joblib"

            original_model = (
                Path(__file__).resolve().parents[1]
                / "machine_learning"
                / "models"
                / "flood_model.joblib"
            )

            original_contents = original_model.read_bytes()

            with patch.multiple(
                "machine_learning.model_activation",
                CANDIDATE_DIR=candidate_dir,
                RUNTIME_DIR=runtime_dir,
                ACTIVE_MODEL=active_model,
                BACKUP_MODEL=backup_model,
                ORIGINAL_MODEL=original_model
            ), patch(
                "machine_learning.retrain_candidate.CANDIDATE_DIR",
                candidate_dir
            ):

                # Test 20: Candidate model not found
                response = client.post(
                    "/api/flood/activate-model",
                    json={
                        "version_id": "DS-" + "0" * 32,
                        "confirm": True
                    },
                    headers=headers
                )

                assert response.status_code == 404

                print("\nTest 20: Candidate model not found")
                print("Status:", response.status_code)
                print("PASSED")

                # Save a temporary candidate dataset
                saved = save_candidate_dataset(
                    dataset_path,
                    storage_dir=candidate_dir
                )

                assert saved["saved"] is True

                version_id = saved["metadata"]["version_id"]

                # Retrain candidate model
                response = client.post(
                    "/api/flood/retrain-model",
                    json={"version_id": version_id},
                    headers=headers
                )

                assert response.status_code == 200

                # Test 21: Successful model activation
                response = client.post(
                    "/api/flood/activate-model",
                    json={
                        "version_id": version_id,
                        "confirm": True
                    },
                    headers=headers
                )

                assert response.status_code == 200

                result = response.get_json()

                assert result["activated"] is True
                assert active_model.exists()
                assert backup_model.exists()

                print("\nTest 21: Successful model activation")
                print("Status:", response.status_code)
                print("Activated:", result["activated"])
                print("PASSED")

                # Test 22: Verify original model and backup
                assert original_model.read_bytes() == original_contents
                assert backup_model.read_bytes() == original_contents

                print("\nTest 22: Original model preservation")
                print("Original model preserved")
                print("Backup model available")
                print("PASSED")

                # Test 23: Updated active model status
                response = client.get("/api/flood/model-status")

                assert response.status_code == 200

                result = response.get_json()

                assert result["dataset_version"] == version_id

                print("\nTest 23: Updated active model status")
                print("Dataset version:", result["dataset_version"])
                print("PASSED")



print("\nAll administrator API tests passed!")