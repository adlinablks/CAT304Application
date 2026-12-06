import sys
import sqlite3

from pathlib import Path
from unittest.mock import patch
from flask import Flask

# Allow access to machine_learning folder
sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from routes.flood_routes import flood_bp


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

print("\nAll administrator API tests passed!")