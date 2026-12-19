
from contextlib import closing
from database.db import get_db_connection


# Get authenticated user and role
def get_user_role(user_id):
    with closing(get_db_connection()) as db:
        user = db.execute(
            "SELECT id, role FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        return dict(user) if user else None


# Get all locations
def get_all_locations():
    with closing(get_db_connection()) as db:
        rows = db.execute("""
            SELECT * FROM authorities_locations
            ORDER BY id
        """).fetchall()

        return [dict(row) for row in rows]


# Create location
def create_location(values):
    with closing(get_db_connection()) as db:
        row = db.execute("""
            INSERT INTO authorities_locations
            (name, category, area, address, hours,
             contact, status, latitude, longitude)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            RETURNING *
        """, values).fetchone()

        db.commit()

        return dict(row)


# Update location
def edit_location(location_id, values):
    with closing(get_db_connection()) as db:
        row = db.execute("""
            UPDATE authorities_locations
            SET name = ?, category = ?, area = ?,
                address = ?, hours = ?, contact = ?,
                status = ?, latitude = ?, longitude = ?
            WHERE id = ?
            RETURNING *
        """, values + [location_id]).fetchone()

        db.commit()

        return dict(row) if row else None


# Delete location
def remove_location(location_id):
    with closing(get_db_connection()) as db:
        row = db.execute("""
            DELETE FROM authorities_locations
            WHERE id = ?
            RETURNING id
        """, (location_id,)).fetchone()

        db.commit()

        return row is not None


# Save user feedback
def create_feedback(user_id, feedback_type, subject, message):
    with closing(get_db_connection()) as db:
        db.execute("""
            INSERT INTO authorities_feedback
            (user_id, type, subject, message)
            VALUES (?, ?, ?, ?)
        """, (
            user_id,
            feedback_type,
            subject,
            message
        ))

        db.commit()


# Retrieve all feedback for admin
def get_all_feedback():
    with closing(get_db_connection()) as db:
        rows = db.execute("""
            SELECT * FROM authorities_feedback
            ORDER BY created_at DESC
        """).fetchall()

        return [dict(row) for row in rows]

# Update feedback status
def edit_feedback_status(feedback_id, status):
    with closing(get_db_connection()) as db:
        row = db.execute("""
            UPDATE authorities_feedback
            SET status = ?
            WHERE id = ?
            RETURNING *
        """, (status, feedback_id)).fetchone()

        db.commit()

        return dict(row) if row else None