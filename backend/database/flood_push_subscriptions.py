
import base64
import os
import re

from pathlib import Path
from urllib.parse import urlsplit

from cryptography.hazmat.primitives.asymmetric import ec
from database.db import get_db_connection


PROJECT_DIR = Path(__file__).resolve().parents[2]

# Use the local key by default, or a path configured on Render
PUBLIC_KEY_FILE = Path(
    os.getenv(
        "VAPID_PUBLIC_KEY_PATH",
        str(PROJECT_DIR / ".env.vapid-public.txt")
    )
)

ALLOWED_PUSH_HOSTS = {
    "fcm.googleapis.com",
    "updates.push.services.mozilla.com",
    "web.push.apple.com"
}


# Retrieve the server's public VAPID key
def get_vapid_public_key():

    # Temporary diagnostic logging for Render
    print(
        "VAPID DIAGNOSTIC:",
        {
            "environment_variable_set": bool(
                os.getenv("VAPID_PUBLIC_KEY_PATH")
            ),
            "resolved_path": str(PUBLIC_KEY_FILE),
            "file_exists": PUBLIC_KEY_FILE.is_file()
        },
        flush=True
    )

    if not PUBLIC_KEY_FILE.is_file():
        raise FileNotFoundError("VAPID public key not found")

    return PUBLIC_KEY_FILE.read_text(
        encoding="ascii"
    ).strip()


# Validate browser push endpoint
def validate_endpoint(endpoint):
    if not isinstance(endpoint, str):
        raise ValueError("Invalid push endpoint")
    if len(endpoint) > 2048 or any(character.isspace() for character in endpoint):
        raise ValueError("Invalid push endpoint")

    parsed = urlsplit(endpoint)

    if (
        parsed.scheme != "https"
        or parsed.hostname not in ALLOWED_PUSH_HOSTS
        or parsed.port not in (None, 443)
        or parsed.username is not None
        or parsed.password is not None
        or parsed.fragment
        or not parsed.path
    ):
        raise ValueError("Unsupported push endpoint")

    return endpoint


# Decode browser subscription keys
def decode_key(value):
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", value):
        raise ValueError("Invalid subscription key")

    try:
        padding = "=" * (-len(value) % 4)
        return base64.urlsafe_b64decode(value + padding)
    except Exception:
        raise ValueError("Invalid subscription key")


# Save browser subscription
def save_push_subscription(user_id, subscription):
    if not isinstance(subscription, dict):
        raise ValueError("Invalid browser subscription")

    endpoint = validate_endpoint(subscription.get("endpoint"))
    keys = subscription.get("keys")

    if not isinstance(keys, dict):
        raise ValueError("Subscription keys are required")

    p256dh = keys.get("p256dh")
    auth = keys.get("auth")

    public_bytes = decode_key(p256dh)
    auth_bytes = decode_key(auth)

    if len(public_bytes) != 65 or len(auth_bytes) != 16:
        raise ValueError("Invalid subscription key length")

    ec.EllipticCurvePublicKey.from_encoded_point(
        ec.SECP256R1(),
        public_bytes
    )

    vapid_public_key = get_vapid_public_key()
    connection = get_db_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO public.flood_push_subscriptions (
                user_id, endpoint, p256dh, auth, vapid_public_key
            )
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (endpoint)
            DO UPDATE SET
                p256dh = EXCLUDED.p256dh,
                auth = EXCLUDED.auth,
                updated_at = NOW()
            WHERE flood_push_subscriptions.user_id = EXCLUDED.user_id
            AND flood_push_subscriptions.vapid_public_key = EXCLUDED.vapid_public_key
            RETURNING id
            """,
            (user_id, endpoint, p256dh, auth, vapid_public_key)
        )

        result = cursor.fetchone()

        if result is None:
            raise ValueError(
                "Browser subscription belongs to another account or server"
            )

        connection.commit()
        return True

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# Remove browser subscription
def remove_push_subscription(user_id, endpoint):
    endpoint = validate_endpoint(endpoint)
    connection = get_db_connection()

    try:
        cursor = connection.execute(
            """
            DELETE FROM public.flood_push_subscriptions
            WHERE user_id = ?
            AND endpoint = ?
            AND vapid_public_key = ?
            RETURNING id
            """,
            (user_id, endpoint, get_vapid_public_key())
        )

        result = cursor.fetchone()
        connection.commit()
        return result is not None

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
