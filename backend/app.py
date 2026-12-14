
import os
from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

from database.db import init_db
from routes.auth_routes import auth_bp
from routes.volunteer_routes import volunteer_bp
from routes.admin_routes import admin_bp
from routes.infrastructure_routes import infrastructure_bp
from routes.infrastructure_admin_routes import infrastructure_admin_bp

# Load environment variables
BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

load_dotenv(
    os.path.join(BASE_DIR, ".env"),
    override=True
)

app = Flask(__name__)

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

# Register routes
app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(volunteer_bp, url_prefix="/api/volunteer")
app.register_blueprint(admin_bp, url_prefix="/api/admin")

app.register_blueprint(
    infrastructure_bp,
    url_prefix="/api/infrastructure"
)

app.register_blueprint(
    infrastructure_admin_bp,
    url_prefix="/api/admin/infrastructure"
)

@app.route("/")
def home():
    return {
        "message": "KWIFT Backend is running!"
    }


if __name__ == "__main__":
    app.run(debug=True, port=5000)
