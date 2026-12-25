
import sys
import os
from pathlib import Path
from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

# Allow backend to access the machine_learning folder
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# Load environment variables
BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

load_dotenv(
    os.path.join(BASE_DIR, ".env"),
    override=True
)

# Import database and routes
from database.db import init_db
from routes.auth_routes import auth_bp
from routes.flood_routes import flood_bp
from routes.volunteer_routes import volunteer_bp
from routes.admin_routes import admin_bp
from routes.infrastructure_routes import infrastructure_bp
from routes.infrastructure_admin_routes import infrastructure_admin_bp
from routes.authorities_routes import authorities_bp
from routes.infrastructure_authority_routes import infrastructure_authority_bp

app = Flask(__name__)

app.config["SECRET_KEY"] = os.environ.get("KWIFT_SECRET_KEY")

if not app.config["SECRET_KEY"]:
    raise ValueError("KWIFT_SECRET_KEY is missing from environment variables.")

app.config["SESSION_COOKIE_HTTPONLY"] = True

is_production = os.getenv("FLASK_ENV") == "production"

app.config["SESSION_COOKIE_SAMESITE"] = (
    "None" if is_production else "Lax"
)

app.config["SESSION_COOKIE_SECURE"] = is_production

frontend_origins = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173"
)

# Configure CORS
CORS(
    app,
    origins=[
        "http://localhost:5173",
        "http://localhost:4173",  # Added for Vite preview
        frontend_origins
    ],
    supports_credentials=True
)

# Initialise database
init_db()

# Register routes
app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(flood_bp, url_prefix="/api/flood")
app.register_blueprint(volunteer_bp, url_prefix="/api/volunteer")
app.register_blueprint(admin_bp, url_prefix="/api/admin")
app.register_blueprint(authorities_bp, url_prefix="/api/authorities")

app.register_blueprint(
    infrastructure_bp,
    url_prefix="/api/infrastructure"
)

app.register_blueprint(
    infrastructure_admin_bp,
    url_prefix="/api/admin/infrastructure"
)

app.register_blueprint(
    infrastructure_authority_bp,
    url_prefix="/api/authority/infrastructure"
)


@app.route("/")
def home():
    return {
        "message": "KWIFT Backend is running!"
    }


if __name__ == "__main__":
    app.run(debug=True, port=5000)
