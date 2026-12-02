import sys
from pathlib import Path

# Allow backend to access the machine_learning folder
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from flask import Flask
from flask_cors import CORS

from database.db import init_db
from routes.auth_routes import auth_bp
from routes.flood_routes import flood_bp

app = Flask(__name__)

# Development secret only.
# Set KWIFT_SECRET_KEY in the environment before deployment.
import os
app.config["SECRET_KEY"] = os.environ.get(
    "KWIFT_SECRET_KEY",
    "kwift-development-secret-change-before-deployment"
)

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

CORS(
    app,
    origins=["http://localhost:5173"],
    supports_credentials=True
)

# Initialise database
init_db()

# Register authentication routes
app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(flood_bp, url_prefix="/api/flood")


@app.route("/")
def home():
    return {
        "message": "KWIFT Backend is running!"
    }


if __name__ == "__main__":
    app.run(debug=True, port=5000)
