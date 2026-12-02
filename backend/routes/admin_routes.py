
from flask import Blueprint, request, jsonify, session
from database.db import get_db_connection

admin_bp = Blueprint("admin", __name__)


# Check whether the logged-in user is an admin
def is_admin():
    user_id = session.get("user_id")

    if not user_id:
        return False

    connection = get_db_connection()

    user = connection.execute("""
        SELECT role FROM users
        WHERE id = ?
    """, (user_id,)).fetchone()

    connection.close()

    return user is not None and user["role"] == "admin"


# Get all volunteer registrations
@admin_bp.route("/registrations", methods=["GET"])
def get_all_registrations():

    if not is_admin():
        return jsonify({"message": "Admin access required."}), 403

    connection = get_db_connection()

    registrations = connection.execute("""
        SELECT
            volunteer_registrations.id,
            volunteer_registrations.status,
            volunteer_registrations.registered_at,
            users.full_name,
            users.email,
            users.phone,
            volunteer_activities.title,
            volunteer_activities.location,
            volunteer_activities.date,
            volunteer_activities.category
        FROM volunteer_registrations
        JOIN users
            ON volunteer_registrations.user_id = users.id
        JOIN volunteer_activities
            ON volunteer_registrations.activity_id = volunteer_activities.id
        ORDER BY volunteer_registrations.registered_at DESC
    """).fetchall()

    connection.close()

    return jsonify({
        "registrations": [dict(item) for item in registrations]
    }), 200


# Get registration statistics
@admin_bp.route("/statistics", methods=["GET"])
def get_statistics():

    if not is_admin():
        return jsonify({"message": "Admin access required."}), 403

    connection = get_db_connection()

    total_registrations = connection.execute("""
        SELECT COUNT(*) AS total
        FROM volunteer_registrations
    """).fetchone()["total"]

    total_volunteers = connection.execute("""
        SELECT COUNT(DISTINCT user_id) AS total
        FROM volunteer_registrations
    """).fetchone()["total"]

    pending = connection.execute("""
        SELECT COUNT(*) AS total
        FROM volunteer_registrations
        WHERE status = 'Pending'
    """).fetchone()["total"]

    approved = connection.execute("""
        SELECT COUNT(*) AS total
        FROM volunteer_registrations
        WHERE status = 'Approved'
    """).fetchone()["total"]

    rejected = connection.execute("""
        SELECT COUNT(*) AS total
        FROM volunteer_registrations
        WHERE status = 'Rejected'
    """).fetchone()["total"]

    cancelled = connection.execute("""
        SELECT COUNT(*) AS total
        FROM volunteer_registrations
        WHERE status = 'Cancelled'
    """).fetchone()["total"]

    popular_activity = connection.execute("""
        SELECT
            volunteer_activities.title,
            COUNT(volunteer_registrations.id) AS total
        FROM volunteer_registrations
        JOIN volunteer_activities
            ON volunteer_registrations.activity_id = volunteer_activities.id
        GROUP BY volunteer_activities.id
        ORDER BY total DESC, volunteer_activities.title ASC
        LIMIT 1
    """).fetchone()

    connection.close()

    return jsonify({
        "total_registrations": total_registrations,
        "total_volunteers": total_volunteers,
        "pending": pending,
        "approved": approved,
        "rejected": rejected,
        "cancelled": cancelled,
        "popular_activity": dict(popular_activity) if popular_activity else None
    }), 200


# Get all volunteer activities
@admin_bp.route("/activities", methods=["GET"])
def get_all_activities():

    if not is_admin():
        return jsonify({"message": "Admin access required."}), 403

    connection = get_db_connection()

    activities = connection.execute("""
        SELECT * FROM volunteer_activities
        ORDER BY id DESC
    """).fetchall()

    connection.close()

    return jsonify({
        "activities": [dict(item) for item in activities]
    }), 200


# Create a new volunteer activity
@admin_bp.route("/activities", methods=["POST"])
def create_activity():

    if not is_admin():
        return jsonify({"message": "Admin access required."}), 403

    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    location = data.get("location", "").strip()
    date = data.get("date", "").strip()
    description = data.get("description", "").strip()
    category = data.get("category", "").strip()

    try:
        capacity = int(data.get("capacity", 50))
    except (ValueError, TypeError):
        return jsonify({"message": "Capacity must be a whole number."}), 400

    if not all([title, location, date, description, category]):
        return jsonify({
            "message": "Please fill in all activity fields."
        }), 400

    if capacity < 1:
        return jsonify({
            "message": "Capacity must be at least 1."
        }), 400

    connection = get_db_connection()

    connection.execute("""
        INSERT INTO volunteer_activities
        (title, location, date, description, category, capacity)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (title, location, date, description, category, capacity))

    connection.commit()
    connection.close()

    return jsonify({
        "message": "Volunteer activity created successfully."
    }), 201


# Update an existing volunteer activity
@admin_bp.route("/activities/<int:activity_id>", methods=["PUT"])
def update_activity(activity_id):

    if not is_admin():
        return jsonify({"message": "Admin access required."}), 403

    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    location = data.get("location", "").strip()
    date = data.get("date", "").strip()
    description = data.get("description", "").strip()
    category = data.get("category", "").strip()

    try:
        capacity = int(data.get("capacity", 50))
    except (ValueError, TypeError):
        return jsonify({"message": "Capacity must be a whole number."}), 400

    if not all([title, location, date, description, category]):
        return jsonify({
            "message": "Please fill in all activity fields."
        }), 400

    if capacity < 1:
        return jsonify({
            "message": "Capacity must be at least 1."
        }), 400

    connection = get_db_connection()

    activity = connection.execute("""
        SELECT id FROM volunteer_activities
        WHERE id = ?
    """, (activity_id,)).fetchone()

    if not activity:
        connection.close()
        return jsonify({
            "message": "Activity not found."
        }), 404

    current_registrations = connection.execute("""
        SELECT COUNT(*) AS total
        FROM volunteer_registrations
        WHERE activity_id = ?
        AND status IN ('Pending', 'Approved')
    """, (activity_id,)).fetchone()["total"]

    if capacity < current_registrations:
        connection.close()
        return jsonify({
            "message": (
                f"Capacity cannot be less than the "
                f"{current_registrations} active registrations."
            )
        }), 400

    connection.execute("""
        UPDATE volunteer_activities
        SET title = ?,
            location = ?,
            date = ?,
            description = ?,
            category = ?,
            capacity = ?
        WHERE id = ?
    """, (
        title,
        location,
        date,
        description,
        category,
        capacity,
        activity_id
    ))

    connection.commit()
    connection.close()

    return jsonify({
        "message": "Volunteer activity updated successfully."
    }), 200


# Delete an activity without registrations
@admin_bp.route("/activities/<int:activity_id>", methods=["DELETE"])
def delete_activity(activity_id):

    if not is_admin():
        return jsonify({"message": "Admin access required."}), 403

    connection = get_db_connection()

    activity = connection.execute("""
        SELECT id FROM volunteer_activities
        WHERE id = ?
    """, (activity_id,)).fetchone()

    if not activity:
        connection.close()
        return jsonify({
            "message": "Activity not found."
        }), 404

    registrations = connection.execute("""
        SELECT COUNT(*) AS total
        FROM volunteer_registrations
        WHERE activity_id = ?
    """, (activity_id,)).fetchone()["total"]

    if registrations > 0:
        connection.close()
        return jsonify({
            "message": "This activity has registrations and cannot be deleted."
        }), 409

    connection.execute("""
        DELETE FROM volunteer_activities
        WHERE id = ?
    """, (activity_id,))

    connection.commit()
    connection.close()

    return jsonify({
        "message": "Volunteer activity deleted successfully."
    }), 200


# Approve or reject a volunteer registration
@admin_bp.route("/registrations/<int:registration_id>/status", methods=["POST"])
def update_registration_status(registration_id):

    if not is_admin():
        return jsonify({"message": "Admin access required."}), 403

    data = request.get_json(silent=True) or {}
    status = data.get("status")

    if status not in ["Approved", "Rejected"]:
        return jsonify({
            "message": "Invalid registration status."
        }), 400

    connection = get_db_connection()

    registration = connection.execute("""
        SELECT id, status
        FROM volunteer_registrations
        WHERE id = ?
    """, (registration_id,)).fetchone()

    if not registration:
        connection.close()
        return jsonify({
            "message": "Registration not found."
        }), 404

    if registration["status"] != "Pending":
        connection.close()
        return jsonify({
            "message": "Only pending registrations can be reviewed."
        }), 400

    connection.execute("""
        UPDATE volunteer_registrations
        SET status = ?
        WHERE id = ?
    """, (status, registration_id))

    connection.commit()
    connection.close()

    return jsonify({
        "message": f"Registration {status.lower()} successfully."
    }), 200

