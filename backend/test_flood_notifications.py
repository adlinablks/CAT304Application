import sys
import unittest

from pathlib import Path
from unittest.mock import patch
from flask import Flask

# Allow imports from the project root
sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from routes import flood_routes as routes


class FloodNotificationTests(unittest.TestCase):

    def setUp(self):

        self.app = Flask(__name__)
        self.app.config["TESTING"] = True
        self.app.secret_key = "notification-test-key"

        self.app.register_blueprint(
            routes.flood_bp,
            url_prefix="/api/flood"
        )

        self.client = self.app.test_client()

        self.headers = {
            "Origin": "http://localhost:5173"
        }

        self.prediction = {
            "prediction": 1,
            "location": "Kuching",
            "risk_score": 65.50,
            "risk_level": "Elevated Risk",
            "prediction_start": "2026-12-14",
            "prediction_end": "2026-12-20"
        }

    def login(self, user_id=1):

        with self.client.session_transaction() as session:
            session["user_id"] = user_id

    # Test 1: Unauthenticated notification generation
    def test_01_unauthorized_generation(self):

        response = self.client.post(
            "/api/flood/notifications/generate",
            headers=self.headers
        )

        self.assertEqual(response.status_code, 401)

    # Test 2: Invalid request origin
    def test_02_invalid_origin(self):

        self.login()

        response = self.client.post(
            "/api/flood/notifications/generate",
            headers={"Origin": "https://invalid.example"}
        )

        self.assertEqual(response.status_code, 403)

    # Test 3: Successful notification generation
    def test_03_elevated_risk(self):

        self.login()

        with patch.object(
            routes,
            "get_live_prediction",
            return_value=self.prediction
        ), patch.object(
            routes,
            "save_flood_notification",
            return_value=True
        ) as save:

            response = self.client.post(
                "/api/flood/notifications/generate",
                headers=self.headers
            )

            self.assertEqual(response.status_code, 201)

            self.assertTrue(
                response.get_json()["notification_created"]
            )

            save.assert_called_once_with(
                1, self.prediction
            )

    # Test 4: Duplicate notification
    def test_04_duplicate_notification(self):

        self.login()

        with patch.object(
            routes,
            "get_live_prediction",
            return_value=self.prediction
        ), patch.object(
            routes,
            "save_flood_notification",
            return_value=False
        ):

            response = self.client.post(
                "/api/flood/notifications/generate",
                headers=self.headers
            )

            self.assertEqual(response.status_code, 200)

            self.assertFalse(
                response.get_json()["notification_created"]
            )

            self.assertEqual(
                response.get_json()["message"],
                "Notification already exists"
            )

    # Test 5: Lower flood risk
    def test_05_lower_risk(self):

        self.login()

        prediction = {
            **self.prediction,
            "prediction": 0,
            "risk_score": 20.00,
            "risk_level": "Lower Risk"
        }

        with patch.object(
            routes,
            "get_live_prediction",
            return_value=prediction
        ), patch.object(
            routes,
            "save_flood_notification",
            return_value=False
        ):

            response = self.client.post(
                "/api/flood/notifications/generate",
                headers=self.headers
            )

            self.assertEqual(response.status_code, 200)

            self.assertFalse(
                response.get_json()["notification_created"]
            )

            self.assertEqual(
                response.get_json()["message"],
                "No elevated flood risk detected"
            )

    # Test 6: Unauthorized notification retrieval
    def test_06_unauthorized_history(self):

        response = self.client.get(
            "/api/flood/notifications"
        )

        self.assertEqual(response.status_code, 401)

    # Test 7: Retrieve notification history
    def test_07_notification_history(self):

        self.login()

        notifications = [{
            "id": 1,
            "user_id": 1,
            "title": "Elevated Flood Risk",
            "is_read": False
        }]

        with patch.object(
            routes,
            "get_flood_notifications",
            return_value=notifications
        ) as retrieve:

            response = self.client.get(
                "/api/flood/notifications"
            )

            self.assertEqual(response.status_code, 200)

            self.assertEqual(
                response.get_json()["total_notifications"],
                1
            )

            self.assertEqual(
                response.headers["Cache-Control"],
                "no-store"
            )

            retrieve.assert_called_once_with(1)

    # Test 8: Unauthorized mark-as-read request
    def test_08_unauthorized_read(self):

        response = self.client.patch(
            "/api/flood/notifications/1/read",
            headers=self.headers
        )

        self.assertEqual(response.status_code, 401)

    # Test 9: Successfully mark notification as read
    def test_09_mark_as_read(self):

        self.login()

        with patch.object(
            routes,
            "mark_notification_as_read",
            return_value=True
        ) as update:

            response = self.client.patch(
                "/api/flood/notifications/1/read",
                headers=self.headers
            )

            self.assertEqual(response.status_code, 200)

            self.assertTrue(
                response.get_json()["is_read"]
            )

            update.assert_called_once_with(1, 1)

    # Test 10: Notification belongs to another user
    def test_10_other_user_notification(self):

        self.login(user_id=2)

        with patch.object(
            routes,
            "mark_notification_as_read",
            return_value=False
        ) as update:

            response = self.client.patch(
                "/api/flood/notifications/1/read",
                headers=self.headers
            )

            self.assertEqual(response.status_code, 404)

            update.assert_called_once_with(2, 1)


if __name__ == "__main__":

    print("=== FLOOD NOTIFICATION API TESTS ===")

    unittest.main(verbosity=2)
