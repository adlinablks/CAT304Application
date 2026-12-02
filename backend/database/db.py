
import sqlite3
import os

# Database file location
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DB_PATH = os.path.join(BASE_DIR, "database", "kwift.db")


# Connect to database
def get_db_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


# Create database tables
def init_db():
    connection = get_db_connection()

    # Users table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            phone TEXT NOT NULL,
            role TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Volunteer activities table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS volunteer_activities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            location TEXT NOT NULL,
            date TEXT NOT NULL,
            description TEXT NOT NULL,
            category TEXT NOT NULL,
            capacity INTEGER NOT NULL DEFAULT 50,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Add capacity to existing databases if necessary
    columns = connection.execute("""
        PRAGMA table_info(volunteer_activities)
    """).fetchall()

    column_names = [column["name"] for column in columns]

    if "capacity" not in column_names:
        connection.execute("""
            ALTER TABLE volunteer_activities
            ADD COLUMN capacity INTEGER NOT NULL DEFAULT 50
        """)

    # Volunteer registrations table
    connection.execute("""
        CREATE TABLE IF NOT EXISTS volunteer_registrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            activity_id INTEGER NOT NULL,
            status TEXT DEFAULT 'Pending',
            registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (activity_id) REFERENCES volunteer_activities(id),

            UNIQUE(user_id, activity_id)
        )
    """)

    connection.commit()
    connection.close()
