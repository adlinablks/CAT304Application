
from flask import Blueprint, request, jsonify, session

from models.user_model import (
    create_user,
    get_user_by_email,
    verify_password
)

auth_bp = Blueprint("auth", __name__)


# Register
@auth_bp.route("/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()
    phone = data.get("phone", "").strip()
    password = data.get("password", "")
    confirm_password = data.get("confirm_password", "")
    role = data.get("role", "general_user")

    if not all([full_name, email, phone, password]):
        return jsonify({"message": "Please fill in all required fields"}), 400

    if role not in ["general_user", "volunteer"]:
        return jsonify({"message": "Invalid account type"}), 400

    if len(password) < 8:
        return jsonify({"message": "Password must be at least 8 characters"}), 400

    if password != confirm_password:
        return jsonify({"message": "Passwords do not match"}), 400

    if get_user_by_email(email):
        return jsonify({"message": "Email already registered"}), 409

    if create_user(full_name, email, phone, role, password):

        return jsonify({
            "message": "Registration successful"
        }), 201

    return jsonify({"message": "Registration failed"}), 500


# Login
@auth_bp.route("/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    user = get_user_by_email(email)

    if not user or not verify_password(password, user["password_hash"]):
        return jsonify({"message": "Invalid email or password"}), 401

    session["user_id"] = user["id"]

    return jsonify({
        "message": "Login successful",
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "role": user["role"]
        }
    }), 200


# Check current login
@auth_bp.route("/me", methods=["GET"])
def current_user():

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"message": "Not logged in"}), 401

    from database.db import get_db_connection

    connection = get_db_connection()

    user = connection.execute(
        "SELECT id, full_name, email, phone, role FROM users WHERE id = ?",
        (user_id,)
    ).fetchone()

    connection.close()

    if not user:
        session.clear()
        return jsonify({"message": "User not found"}), 404

    return jsonify({"user": dict(user)}), 200


# Logout
@auth_bp.route("/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({"message": "Logout successful"}), 200
