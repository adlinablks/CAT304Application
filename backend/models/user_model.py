
from database.db import get_db_connection
from werkzeug.security import generate_password_hash, check_password_hash


# Register a new user
def create_user(full_name, email, phone, role, password):

    connection = get_db_connection()

    password_hash = generate_password_hash(password)

    try:
        connection.execute("""
            INSERT INTO users
            (full_name, email, phone, role, password_hash)
            VALUES (?, ?, ?, ?, ?)
        """, (full_name, email, phone, role, password_hash))

        connection.commit()
        return True

    except Exception:
        return False

    finally:
        connection.close()


# Find user by email
def get_user_by_email(email):

    connection = get_db_connection()

    user = connection.execute(
        "SELECT * FROM users WHERE email = ?",
        (email,)
    ).fetchone()

    connection.close()

    return user


# Verify password
def verify_password(password, password_hash):

    return check_password_hash(password_hash, password)
