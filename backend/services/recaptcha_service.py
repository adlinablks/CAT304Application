import os
import requests


def verify_recaptcha(token):

    secret_key = os.environ.get("RECAPTCHA_SECRET_KEY")

    if not secret_key:
        return False

    if not isinstance(token, str) or not token.strip():
        return False

    try:
        response = requests.post(
            "https://www.google.com/recaptcha/api/siteverify",
            data={
                "secret": secret_key,
                "response": token
            },
            timeout=10
        )

        response.raise_for_status()

        result = response.json()

        return result.get("success") is True

    except (requests.RequestException, ValueError):
        return False