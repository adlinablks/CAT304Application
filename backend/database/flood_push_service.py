
import os
import json
import requests

from pathlib import Path
from pywebpush import webpush, WebPushException

from database.flood_push_subscriptions import (
    validate_endpoint
)


PROJECT_DIR = Path(__file__).resolve().parents[2]

# Use the local key by default, or a path configured on Render
PRIVATE_KEY_FILE = Path(
    os.getenv(
        "VAPID_PRIVATE_KEY_PATH",
        str(PROJECT_DIR / ".env.vapid-private.pem")
    )
)


# Prevent redirects to unapproved destinations
class PushSession(requests.Session):

    def request(self, *args, **kwargs):

        kwargs["allow_redirects"] = False

        return super().request(*args, **kwargs)


# Send browser push notification
def send_flood_push(subscription, prediction):

    if prediction["prediction"] != 1:
        return "skipped"

    if not PRIVATE_KEY_FILE.is_file():
        raise FileNotFoundError("VAPID private key not found")

    subject = os.getenv("VAPID_SUBJECT")

    if not subject:
        raise ValueError("VAPID contact is not configured")

    endpoint = validate_endpoint(
        subscription["endpoint"]
    )

    subscription_info = {
        "endpoint": endpoint,
        "keys": {
            "p256dh": subscription["p256dh"],
            "auth": subscription["auth"]
        }
    }

    payload = {
        "title": "KWIFT - Elevated Flood Risk",
        "body": (
            f"Experimental risk score in "
            f"{prediction['location']}: "
            f"{prediction['risk_score']:.2f}/100. "
            "Monitor official flood updates. "
            "Not an official flood warning."
        ),
        "tag": (
            "kwift-flood-"
            + prediction["prediction_start"]
        ),
        "url": "/"
    }

    try:

        with PushSession() as push_session:

            response = webpush(
                subscription_info=subscription_info,
                data=json.dumps(payload),
                vapid_private_key=str(PRIVATE_KEY_FILE),
                vapid_claims={
                    "sub": subject
                },
                requests_session=push_session,
                ttl=3600,
                timeout=15
            )

        if 200 <= response.status_code < 300:
            return "sent"

        return "failed"

    except WebPushException as error:

        if error.response is not None:

            if error.response.status_code in (404, 410):
                return "expired"

        return "failed"

    except requests.RequestException:

        return "failed"
