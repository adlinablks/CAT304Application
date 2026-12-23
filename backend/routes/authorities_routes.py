from psycopg2.errors import ForeignKeyViolation
from services.infrastructure_assignment import (
    MAINTENANCE_AUTHORITY_IDS
)
from functools import wraps
from flask import Blueprint, request, jsonify, session, g

from models.authorities_model import (
    get_user_role,
    get_all_locations,
    create_location,
    edit_location,
    remove_location,
    create_feedback,
    get_all_feedback,
    edit_feedback_status
)

authorities_bp = Blueprint("authorities", __name__)


# Authentication and authorization
def require_user(admin=False):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):

            user_id = session.get("user_id")

            if not user_id:
                return jsonify({
                    "message": "Not logged in"
                }), 401

            user = get_user_role(user_id)

            if not user:
                return jsonify({
                    "message": "User not found"
                }), 401

            if admin and user["role"] != "admin":
                return jsonify({
                    "message": "Access denied"
                }), 403

            g.authorities_user_id = user["id"]

            return func(*args, **kwargs)

        return wrapper

    return decorator


# Validate location details
def validate_location(data):

    if not isinstance(data, dict):
        return None

    limits = {
        "name": 200,
        "category": 20,
        "area": 150,
        "address": 1000,
        "hours": 200,
        "contact": 100,
        "status": 30
    }

    for field, limit in limits.items():

        value = data.get(field)

        if not isinstance(value, str):
            return None

        if not value.strip() or len(value.strip()) > limit:
            return None

    if data["category"] not in ["water", "water_provider", "authority"]:
        return None

    if data["status"] not in [
        "Not verified",
        "Available",
        "Limited",
        "Unavailable"
    ]:
        return None

    lat = data.get("latitude")
    lng = data.get("longitude")

    if lat in ("", None) and lng in ("", None):
        lat, lng = None, None

    else:
        try:
            lat = float(lat)
            lng = float(lng)

            if not (-90 <= lat <= 90):
                return None

            if not (-180 <= lng <= 180):
                return None

        except (ValueError, TypeError):
            return None

    values = [
        data[field].strip()
        for field in limits
    ]

    return values + [lat, lng]


# Get all locations
@authorities_bp.route("/locations", methods=["GET"])
@require_user()
def get_locations():

    return jsonify(get_all_locations()), 200


# Add location - admin only
@authorities_bp.route("/locations", methods=["POST"])
@require_user(admin=True)
def add_location():

    data = request.get_json(silent=True)
    values = validate_location(data)

    if values is None:
        return jsonify({
            "message": "Invalid location details"
        }), 400

    location = create_location(values)

    return jsonify(location), 201


# Update location - admin only
@authorities_bp.route(
    "/locations/<int:location_id>",
    methods=["PUT"]
)
@require_user(admin=True)
def update_location(location_id):

    data = request.get_json(silent=True)
    values = validate_location(data)

    if values is None:
        return jsonify({
            "message": "Invalid location details"
        }), 400

    # Protect organisations used by Module 2
    if (
        location_id in MAINTENANCE_AUTHORITY_IDS
        and data["category"] not in [
            "authority",
            "water_provider"
        ]
    ):
        return jsonify({
            "message": (
                "This organisation is used for infrastructure "
                "maintenance and cannot be changed into "
                "a water distribution centre."
            )
        }), 409

    location = edit_location(location_id, values)

    if not location:
        return jsonify({
            "message": "Location not found"
        }), 404

    return jsonify(location), 200


# Delete location - admin only
@authorities_bp.route(
    "/locations/<int:location_id>",
    methods=["DELETE"]
)
@require_user(admin=True)
def delete_location(location_id):

    try:
        if not remove_location(location_id):
            return jsonify({
                "message": "Location not found"
            }), 404

        return jsonify({
            "message": "Location deleted"
        }), 200

    except ForeignKeyViolation:
        return jsonify({
            "message": (
                "This authority cannot be deleted because "
                "it is linked to infrastructure reports "
                "or authority staff accounts."
            )
        }), 409


# Submit feedback
@authorities_bp.route("/feedback", methods=["POST"])
@require_user()
def submit_feedback():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request"
        }), 400

    feedback_type = data.get("type", "")
    subject = data.get("subject", "")
    message = data.get("message", "")

    if feedback_type not in [
        "feedback",
        "incorrect",
        "request",
        "water"
    ]:
        return jsonify({
            "message": "Invalid request type"
        }), 400

    if not isinstance(subject, str) or not isinstance(message, str):
        return jsonify({
            "message": "Invalid feedback"
        }), 400

    subject = subject.strip()
    message = message.strip()

    if not subject or not message:
        return jsonify({
            "message": "Please complete all fields"
        }), 400

    if len(subject) > 200 or len(message) > 5000:
        return jsonify({
            "message": "Feedback is too long"
        }), 400

    create_feedback(
        g.authorities_user_id,
        feedback_type,
        subject,
        message
    )

    return jsonify({
        "message": "Feedback submitted successfully"
    }), 201


# View feedback - admin only
@authorities_bp.route("/feedback", methods=["GET"])
@require_user(admin=True)
def get_feedback():

    return jsonify(get_all_feedback()), 200

# Update feedback status - admin only
@authorities_bp.route(
    "/feedback/<int:feedback_id>/status",
    methods=["PUT"]
)
@require_user(admin=True)
def update_feedback_status(feedback_id):

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request"
        }), 400

    status = data.get("status")

    if status not in [
        "Pending",
        "In Progress",
        "Reviewed"
    ]:
        return jsonify({
            "message": "Invalid feedback status"
        }), 400

    feedback = edit_feedback_status(
        feedback_id,
        status
    )

    if not feedback:
        return jsonify({
            "message": "Feedback not found"
        }), 404

    return jsonify(feedback), 200
