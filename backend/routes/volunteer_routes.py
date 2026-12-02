
from flask import Blueprint, request, jsonify, session
from database.db import get_db_connection

volunteer_bp = Blueprint("volunteer", __name__)


# Get all available volunteer activities with registration counts
@volunteer_bp.route("/activities", methods=["GET"])
def get_activities():

    connection = get_db_connection()

    activities = connection.execute("""
        SELECT
            volunteer_activities.*,
            (
                SELECT COUNT(*)
                FROM volunteer_registrations
                WHERE volunteer_registrations.activity_id = volunteer_activities.id
                AND volunteer_registrations.status IN ('Pending', 'Approved')
            ) AS registration_count
        FROM volunteer_activities
        ORDER BY volunteer_activities.id DESC
    """).fetchall()

    connection.close()

    return jsonify({
        "activities": [dict(activity) for activity in activities]
    }), 200


# Register for a volunteer activity
@volunteer_bp.route("/register", methods=["POST"])
def register_activity():

    if "user_id" not in session:
        return jsonify({"message": "Please log in first."}), 401

    data = request.get_json(silent=True) or {}
    activity_id = data.get("activity_id")

    if not activity_id:
        return jsonify({"message": "Activity ID is required."}), 400

    connection = get_db_connection()

    try:
        # Check whether activity exists
        activity = connection.execute("""
            SELECT id, capacity
            FROM volunteer_activities
            WHERE id = ?
        """, (activity_id,)).fetchone()

        if not activity:
            return jsonify({"message": "Activity not found."}), 404

        # Check existing registration
        existing = connection.execute("""
            SELECT id, status
            FROM volunteer_registrations
            WHERE user_id = ? AND activity_id = ?
        """, (session["user_id"], activity_id)).fetchone()

        if existing and existing["status"] != "Cancelled":
            return jsonify({
                "message": "You have already registered for this activity."
            }), 409

        # Count active registrations
        current_count = connection.execute("""
            SELECT COUNT(*) AS total
            FROM volunteer_registrations
            WHERE activity_id = ?
            AND status IN ('Pending', 'Approved')
        """, (activity_id,)).fetchone()["total"]

        # Check capacity
        if current_count >= activity["capacity"]:
            return jsonify({
                "message": "Sorry, this activity has reached its maximum capacity."
            }), 409

        # Restore cancelled registration or create a new one
        if existing:
            connection.execute("""
                UPDATE volunteer_registrations
                SET status = 'Pending',
                    registered_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (existing["id"],))

            connection.commit()

            return jsonify({
                "message": "Registration submitted again successfully."
            }), 200

        connection.execute("""
            INSERT INTO volunteer_registrations
            (user_id, activity_id)
            VALUES (?, ?)
        """, (session["user_id"], activity_id))

        connection.commit()

        return jsonify({
            "message": "Successfully registered for the activity."
        }), 201

    finally:
        connection.close()


# Cancel a pending registration
@volunteer_bp.route("/cancel/<int:registration_id>", methods=["POST"])
def cancel_registration(registration_id):

    if "user_id" not in session:
        return jsonify({"message": "Please log in first."}), 401

    connection = get_db_connection()

    try:
        registration = connection.execute("""
            SELECT id, status
            FROM volunteer_registrations
            WHERE id = ? AND user_id = ?
        """, (registration_id, session["user_id"])).fetchone()

        if not registration:
            return jsonify({
                "message": "Registration not found."
            }), 404

        if registration["status"] != "Pending":
            return jsonify({
                "message": "Only pending registrations can be cancelled."
            }), 403

        connection.execute("""
            UPDATE volunteer_registrations
            SET status = 'Cancelled'
            WHERE id = ?
        """, (registration_id,))

        connection.commit()

        return jsonify({
            "message": "Registration cancelled successfully."
        }), 200

    finally:
        connection.close()


# Get registrations belonging to the logged-in user
@volunteer_bp.route("/my-registrations", methods=["GET"])
def get_my_registrations():

    if "user_id" not in session:
        return jsonify({"message": "Please log in first."}), 401

    connection = get_db_connection()

    registrations = connection.execute("""
        SELECT
            volunteer_registrations.id,
            volunteer_registrations.activity_id,
            volunteer_registrations.status,
            volunteer_registrations.registered_at,
            volunteer_activities.title,
            volunteer_activities.location,
            volunteer_activities.date,
            volunteer_activities.category
        FROM volunteer_registrations
        JOIN volunteer_activities
        ON volunteer_registrations.activity_id = volunteer_activities.id
        WHERE volunteer_registrations.user_id = ?
        ORDER BY volunteer_registrations.registered_at DESC
    """, (session["user_id"],)).fetchall()

    connection.close()

    return jsonify({
        "registrations": [dict(item) for item in registrations]
    }), 200
