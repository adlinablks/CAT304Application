
from flask import Blueprint, request, jsonify, session
from database.db import get_db_connection

volunteer_bp = Blueprint("volunteer", __name__)


# Get all volunteer activities
@volunteer_bp.route("/activities", methods=["GET"])
def get_activities():
    connection = get_db_connection()

    try:
        activities = connection.execute("""
            SELECT
                a.*,
                (
                    SELECT COUNT(*)
                    FROM volunteer_registrations r
                    WHERE r.activity_id = a.id
                    AND r.status IN ('Pending', 'Approved')
                ) AS registration_count
            FROM volunteer_activities a
            ORDER BY a.id DESC
        """).fetchall()

        return jsonify([dict(activity) for activity in activities]), 200

    finally:
        connection.close()


# Register for an activity
@volunteer_bp.route("/register", methods=["POST"])
def register_activity():
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"message": "Please login first"}), 401

    data = request.get_json(silent=True) or {}
    activity_id = data.get("activity_id")

    if not activity_id:
        return jsonify({"message": "Activity ID is required"}), 400

    connection = get_db_connection()

    try:
        connection.execute("BEGIN")

        activity = connection.execute("""
            SELECT id, capacity
            FROM volunteer_activities
            WHERE id = ?
            FOR UPDATE
        """, (activity_id,)).fetchone()

        if not activity:
            connection.rollback()
            return jsonify({"message": "Activity not found"}), 404

        existing = connection.execute("""
            SELECT id, status
            FROM volunteer_registrations
            WHERE user_id = ? AND activity_id = ?
        """, (user_id, activity_id)).fetchone()

        if existing and existing["status"] != "Cancelled":
            connection.rollback()
            return jsonify({
                "message": "You have already registered for this activity"
            }), 409

        count = connection.execute("""
            SELECT COUNT(*) AS total
            FROM volunteer_registrations
            WHERE activity_id = ?
            AND status IN ('Pending', 'Approved')
        """, (activity_id,)).fetchone()["total"]

        if count >= activity["capacity"]:
            connection.rollback()
            return jsonify({"message": "Activity is full"}), 400

        if existing:
            connection.execute("""
                UPDATE volunteer_registrations
                SET status = 'Pending',
                    registered_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (existing["id"],))
        else:
            connection.execute("""
                INSERT INTO volunteer_registrations
                (user_id, activity_id, status)
                VALUES (?, ?, 'Pending')
            """, (user_id, activity_id))

        connection.commit()

        return jsonify({
            "message": "Successfully registered for activity"
        }), 201

    except Exception as error:
        connection.rollback()
        print("Registration error:", error)
        return jsonify({"message": "Registration failed"}), 500

    finally:
        connection.close()


# Cancel a registration
@volunteer_bp.route("/cancel/<int:registration_id>", methods=["POST"])
def cancel_registration(registration_id):
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"message": "Please login first"}), 401

    connection = get_db_connection()

    try:
        result = connection.execute("""
            UPDATE volunteer_registrations
            SET status = 'Cancelled'
            WHERE id = ?
            AND user_id = ?
            AND status = 'Pending'
            RETURNING id
        """, (registration_id, user_id)).fetchone()

        if not result:
            connection.rollback()
            return jsonify({
                "message": "Registration not found or cannot be cancelled"
            }), 404

        connection.commit()

        return jsonify({
            "message": "Registration cancelled successfully"
        }), 200

    except Exception as error:
        connection.rollback()
        print("Cancellation error:", error)
        return jsonify({"message": "Cancellation failed"}), 500

    finally:
        connection.close()


# Get logged-in user's registrations
@volunteer_bp.route("/my-registrations", methods=["GET"])
def my_registrations():
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"message": "Please login first"}), 401

    connection = get_db_connection()

    try:
        registrations = connection.execute("""
            SELECT
                r.id AS registration_id,
                r.status,
                r.registered_at,
                a.id AS activity_id,
                a.title,
                a.location,
                a.date,
                a.description,
                a.category,
                a.capacity
            FROM volunteer_registrations r
            JOIN volunteer_activities a
                ON r.activity_id = a.id
            WHERE r.user_id = ?
            ORDER BY r.registered_at DESC
        """, (user_id,)).fetchall()

        return jsonify([
            dict(registration) for registration in registrations
        ]), 200

    finally:
        connection.close()
