
from flask import Blueprint, request, jsonify, session
from database.db import get_db_connection

admin_bp = Blueprint("admin", __name__)


# Check whether logged-in user is admin
def is_admin():
    user_id = session.get("user_id")

    if not user_id:
        return False

    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT role FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        return user is not None and user["role"] == "admin"

    finally:
        connection.close()


# Get all registrations
@admin_bp.route("/registrations", methods=["GET"])
def get_all_registrations():
    if not is_admin():
        return jsonify({"message": "Admin access required"}), 403

    connection = get_db_connection()

    try:
        registrations = connection.execute("""
            SELECT
                r.id AS registration_id,
                r.status,
                r.registered_at,
                r.attendance_status,
                r.attendance_marked_at,
                u.id AS user_id,
                u.full_name,
                u.email,
                u.phone,
                a.id AS activity_id,
                a.title AS activity_title,
                a.location,
                a.date,
                a.category
            FROM volunteer_registrations r
            JOIN users u ON r.user_id = u.id
            JOIN volunteer_activities a ON r.activity_id = a.id
            ORDER BY r.registered_at DESC
        """).fetchall()

        return jsonify([
            dict(registration) for registration in registrations
        ]), 200

    finally:
        connection.close()


# Get dashboard statistics
@admin_bp.route("/statistics", methods=["GET"])
def get_statistics():
    if not is_admin():
        return jsonify({"message": "Admin access required"}), 403

    connection = get_db_connection()

    try:
        stats = connection.execute("""
            SELECT
                COUNT(*) AS total_registrations,
                COUNT(DISTINCT user_id) AS total_volunteers,
                COUNT(*) FILTER (WHERE status = 'Pending') AS pending,
                COUNT(*) FILTER (WHERE status = 'Approved') AS approved,
                COUNT(*) FILTER (WHERE status = 'Rejected') AS rejected,
                COUNT(*) FILTER (WHERE status = 'Cancelled') AS cancelled
            FROM volunteer_registrations
        """).fetchone()

        popular_activities = connection.execute("""
            SELECT
                a.id,
                a.title,
                COUNT(r.id) AS registration_count
            FROM volunteer_activities a
            LEFT JOIN volunteer_registrations r
                ON a.id = r.activity_id
                AND r.status IN ('Pending', 'Approved')
            GROUP BY a.id, a.title
            ORDER BY registration_count DESC
            LIMIT 5
        """).fetchall()

        return jsonify({
            "statistics": dict(stats),
            "popular_activities": [
                dict(activity) for activity in popular_activities
            ]
        }), 200

    finally:
        connection.close()


# Get all activities
@admin_bp.route("/activities", methods=["GET"])
def get_admin_activities():
    if not is_admin():
        return jsonify({"message": "Admin access required"}), 403

    connection = get_db_connection()

    try:
        activities = connection.execute("""
            SELECT * FROM volunteer_activities
            ORDER BY id DESC
        """).fetchall()

        return jsonify([
            dict(activity) for activity in activities
        ]), 200

    finally:
        connection.close()


# Create activity
@admin_bp.route("/activities", methods=["POST"])
def create_activity():
    if not is_admin():
        return jsonify({"message": "Admin access required"}), 403

    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    location = data.get("location", "").strip()
    date = data.get("date", "").strip()
    description = data.get("description", "").strip()
    category = data.get("category", "").strip()
    capacity = data.get("capacity", 50)

    if not all([title, location, date, description, category]):
        return jsonify({"message": "Please fill in all required fields"}), 400

    try:
        capacity = int(capacity)

        if capacity < 1:
            raise ValueError()

    except (TypeError, ValueError):
        return jsonify({"message": "Invalid activity capacity"}), 400

    connection = get_db_connection()

    try:
        connection.execute("""
            INSERT INTO volunteer_activities
            (title, location, date, description, category, capacity)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (title, location, date, description, category, capacity))

        connection.commit()

        return jsonify({
            "message": "Activity created successfully"
        }), 201

    except Exception as error:
        connection.rollback()
        print("Create activity error:", error)
        return jsonify({"message": "Failed to create activity"}), 500

    finally:
        connection.close()


# Update activity
@admin_bp.route("/activities/<int:activity_id>", methods=["PUT"])
def update_activity(activity_id):
    if not is_admin():
        return jsonify({"message": "Admin access required"}), 403

    data = request.get_json(silent=True) or {}

    title = data.get("title", "").strip()
    location = data.get("location", "").strip()
    date = data.get("date", "").strip()
    description = data.get("description", "").strip()
    category = data.get("category", "").strip()
    capacity = data.get("capacity", 50)

    if not all([title, location, date, description, category]):
        return jsonify({"message": "Please fill in all required fields"}), 400

    try:
        capacity = int(capacity)

        if capacity < 1:
            raise ValueError()

    except (TypeError, ValueError):
        return jsonify({"message": "Invalid activity capacity"}), 400

    connection = get_db_connection()

    try:
        activity = connection.execute("""
            SELECT id FROM volunteer_activities
            WHERE id = ?
        """, (activity_id,)).fetchone()

        if not activity:
            return jsonify({"message": "Activity not found"}), 404

        active_count = connection.execute("""
            SELECT COUNT(*) AS total
            FROM volunteer_registrations
            WHERE activity_id = ?
            AND status IN ('Pending', 'Approved')
        """, (activity_id,)).fetchone()["total"]

        if capacity < active_count:
            return jsonify({
                "message": "Capacity cannot be lower than current registrations"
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
            title, location, date,
            description, category, capacity,
            activity_id
        ))

        connection.commit()

        return jsonify({
            "message": "Activity updated successfully"
        }), 200

    except Exception as error:
        connection.rollback()
        print("Update activity error:", error)
        return jsonify({"message": "Failed to update activity"}), 500

    finally:
        connection.close()


# Delete activity
@admin_bp.route("/activities/<int:activity_id>", methods=["DELETE"])
def delete_activity(activity_id):
    if not is_admin():
        return jsonify({"message": "Admin access required"}), 403

    connection = get_db_connection()

    try:
        activity = connection.execute("""
            SELECT id FROM volunteer_activities
            WHERE id = ?
        """, (activity_id,)).fetchone()

        if not activity:
            return jsonify({"message": "Activity not found"}), 404

        registrations = connection.execute("""
            SELECT COUNT(*) AS total
            FROM volunteer_registrations
            WHERE activity_id = ?
        """, (activity_id,)).fetchone()["total"]

        if registrations > 0:
            return jsonify({
                "message": "Cannot delete activity with existing registrations"
            }), 400

        connection.execute("""
            DELETE FROM volunteer_activities
            WHERE id = ?
        """, (activity_id,))

        connection.commit()

        return jsonify({
            "message": "Activity deleted successfully"
        }), 200

    except Exception as error:
        connection.rollback()
        print("Delete activity error:", error)
        return jsonify({"message": "Failed to delete activity"}), 500

    finally:
        connection.close()


# Update registration status
@admin_bp.route("/registrations/<int:registration_id>/status", methods=["POST"])
def update_registration_status(registration_id):
    if not is_admin():
        return jsonify({"message": "Admin access required"}), 403

    data = request.get_json(silent=True) or {}
    status = data.get("status", "")

    if status not in ["Approved", "Rejected"]:
        return jsonify({"message": "Invalid registration status"}), 400

    connection = get_db_connection()

    try:
        registration = connection.execute("""
            SELECT id, status
            FROM volunteer_registrations
            WHERE id = ?
            FOR UPDATE
        """, (registration_id,)).fetchone()

        if not registration:
            return jsonify({"message": "Registration not found"}), 404

        if registration["status"] != "Pending":
            return jsonify({
                "message": "Only pending registrations can be updated"
            }), 400

        connection.execute("""
            UPDATE volunteer_registrations
            SET status = ?
            WHERE id = ?
        """, (status, registration_id))

        connection.commit()

        return jsonify({
            "message": f"Registration {status.lower()} successfully"
        }), 200

    except Exception as error:
        connection.rollback()
        print("Update registration error:", error)
        return jsonify({"message": "Failed to update registration"}), 500

    finally:
        connection.close()


# Mark volunteer attendance
@admin_bp.route("/registrations/<int:registration_id>/attendance", methods=["POST"])
def update_attendance(registration_id):
    if not is_admin():
        return jsonify({"message": "Admin access required"}), 403

    data = request.get_json(silent=True) or {}
    attendance_status = data.get("attendance_status", "")

    if attendance_status not in ["Present", "Absent"]:
        return jsonify({
            "message": "Attendance must be Present or Absent"
        }), 400

    connection = get_db_connection()

    try:
        registration = connection.execute("""
            SELECT id, status
            FROM volunteer_registrations
            WHERE id = ?
            FOR UPDATE
        """, (registration_id,)).fetchone()

        if not registration:
            return jsonify({"message": "Registration not found"}), 404

        if registration["status"] != "Approved":
            return jsonify({
                "message": "Only approved volunteers can have attendance marked"
            }), 400

        connection.execute("""
            UPDATE volunteer_registrations
            SET attendance_status = ?,
                attendance_marked_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (attendance_status, registration_id))

        connection.commit()

        return jsonify({
            "message": f"Attendance marked as {attendance_status} successfully"
        }), 200

    except Exception as error:
        connection.rollback()
        print("Attendance update error:", error)
        return jsonify({"message": "Failed to update attendance"}), 500

    finally:
        connection.close()
