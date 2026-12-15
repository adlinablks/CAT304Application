
import sys
import unittest

from pathlib import Path
from unittest.mock import patch, MagicMock
from flask import Flask

sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from routes import flood_routes as routes


class FloodPushTests(unittest.TestCase):

    def setUp(self):

        self.app = Flask(__name__)
        self.app.config["TESTING"] = True
        self.app.secret_key = "push-test-key"

        self.app.register_blueprint(
            routes.flood_bp,
            url_prefix="/api/flood"
        )

        self.client = self.app.test_client()

        self.headers = {
            "Origin": "http://localhost:5173"
        }

        self.subscription = {
            "endpoint": "https://fcm.googleapis.com/fcm/send/test",
            "keys": {
                "p256dh": "test-key",
                "auth": "test-auth"
            }
        }

    def login(self):

        with self.client.session_transaction() as session:
            session["user_id"] = 1

    # Test 1: Unauthenticated access
    def test_01_unauthorized_access(self):

        response = self.client.get(
            "/api/flood/push/public-key"
        )

        self.assertEqual(response.status_code, 401)

        for endpoint in ["subscribe", "unsubscribe", "status"]:

            response = self.client.post(
                f"/api/flood/push/{endpoint}",
                headers=self.headers
            )

            self.assertEqual(response.status_code, 401)

    # Test 2: Invalid request origin
    def test_02_invalid_origin(self):

        self.login()

        for endpoint in ["subscribe", "unsubscribe", "status"]:

            response = self.client.post(
                f"/api/flood/push/{endpoint}",
                headers={"Origin": "https://invalid.example"}
            )

            self.assertEqual(response.status_code, 403)

    # Test 3: Retrieve public VAPID key
    def test_03_public_key(self):

        self.login()

        with patch.object(
            routes,
            "get_vapid_public_key",
            return_value="test-public-key"
        ):

            response = self.client.get(
                "/api/flood/push/public-key"
            )

            self.assertEqual(response.status_code, 200)

            self.assertEqual(
                response.get_json()["public_key"],
                "test-public-key"
            )

    # Test 4: Invalid browser subscription
    def test_04_invalid_subscription(self):

        self.login()

        response = self.client.post(
            "/api/flood/push/subscribe",
            json={},
            headers=self.headers
        )

        self.assertEqual(response.status_code, 400)

    # Test 5: Successful browser registration
    def test_05_subscribe(self):

        self.login()

        with patch.object(
            routes,
            "save_push_subscription",
            return_value=True
        ) as save:

            response = self.client.post(
                "/api/flood/push/subscribe",
                json=self.subscription,
                headers=self.headers
            )

            self.assertEqual(response.status_code, 200)

            self.assertTrue(
                response.get_json()["success"]
            )

            save.assert_called_once_with(
                1, self.subscription
            )

    # Test 6: Existing subscription status
    def test_06_subscription_status(self):

        self.login()

        connection = MagicMock()

        connection.execute.return_value.fetchone.return_value = {
            "id": 1
        }

        with patch.object(
            routes,
            "get_db_connection",
            return_value=connection
        ), patch.object(
            routes,
            "get_vapid_public_key",
            return_value="test-public-key"
        ):

            response = self.client.post(
                "/api/flood/push/status",
                json={
                    "endpoint": self.subscription["endpoint"]
                },
                headers=self.headers
            )

            self.assertEqual(response.status_code, 200)

            self.assertTrue(
                response.get_json()["subscribed"]
            )

            self.assertEqual(
                connection.execute.call_args.args[1],
                (
                    1,
                    self.subscription["endpoint"],
                    "test-public-key"
                )
            )

    # Test 7: Subscription not found
    def test_07_not_subscribed(self):

        self.login()

        connection = MagicMock()
        connection.execute.return_value.fetchone.return_value = None

        with patch.object(
            routes,
            "get_db_connection",
            return_value=connection
        ), patch.object(
            routes,
            "get_vapid_public_key",
            return_value="test-public-key"
        ):

            response = self.client.post(
                "/api/flood/push/status",
                json={
                    "endpoint": self.subscription["endpoint"]
                },
                headers=self.headers
            )

            self.assertEqual(response.status_code, 200)

            self.assertFalse(
                response.get_json()["subscribed"]
            )

    # Test 8: Disable browser subscription
    def test_08_unsubscribe(self):

        self.login()

        with patch.object(
            routes,
            "remove_push_subscription",
            return_value=True
        ) as remove:

            response = self.client.post(
                "/api/flood/push/unsubscribe",
                json={
                    "endpoint": self.subscription["endpoint"]
                },
                headers=self.headers
            )

            self.assertEqual(response.status_code, 200)

            self.assertTrue(
                response.get_json()["removed"]
            )

            remove.assert_called_once_with(
                1, self.subscription["endpoint"]
            )


if __name__ == "__main__":

    print("=== FLOOD PUSH NOTIFICATION API TESTS ===")

    unittest.main(verbosity=2)
