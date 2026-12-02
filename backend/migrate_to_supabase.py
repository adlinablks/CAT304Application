
import os
import sqlite3
import psycopg2
from dotenv import load_dotenv

# Project directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Load Supabase credentials from root .env
load_dotenv(os.path.join(BASE_DIR, ".env"), override=True)

DATABASE_URL = os.getenv("DATABASE_URL")

# Existing SQLite database
SQLITE_PATH = os.path.join(
    BASE_DIR, "backend", "database", "kwift.db"
)


def migrate():
    if not DATABASE_URL:
        raise ValueError("DATABASE_URL is missing from .env")

    if not os.path.exists(SQLITE_PATH):
        raise FileNotFoundError("SQLite database not found.")

    print("Connecting to existing SQLite database...")
    sqlite_conn = sqlite3.connect(SQLITE_PATH)
    sqlite_conn.row_factory = sqlite3.Row

    print("Connecting to Supabase...")
    pg_conn = psycopg2.connect(DATABASE_URL)

    try:
        sqlite_cursor = sqlite_conn.cursor()
        pg_cursor = pg_conn.cursor()

        tables = {
            "users": """
                SELECT id, full_name, email, phone, role,
                       password_hash, created_at
                FROM users
            """,
            "volunteer_activities": """
                SELECT id, title, location, date, description,
                       category, capacity, created_at
                FROM volunteer_activities
            """,
            "volunteer_registrations": """
                SELECT id, user_id, activity_id, status, registered_at
                FROM volunteer_registrations
            """
        }

        # Prevent accidental duplicate migration
        for table in tables:
            pg_cursor.execute(
                f"SELECT COUNT(*) FROM {table}"
            )

            if pg_cursor.fetchone()[0] > 0:
                raise Exception(
                    f"Supabase table '{table}' is not empty. "
                    "Migration stopped to protect existing data."
                )

        print("\nStarting migration...")

        for table, select_query in tables.items():
            sqlite_cursor.execute(select_query)
            rows = sqlite_cursor.fetchall()

            if table == "users":
                insert_query = """
                    INSERT INTO users
                    (id, full_name, email, phone, role,
                     password_hash, created_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """

            elif table == "volunteer_activities":
                insert_query = """
                    INSERT INTO volunteer_activities
                    (id, title, location, date, description,
                     category, capacity, created_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """

            else:
                insert_query = """
                    INSERT INTO volunteer_registrations
                    (id, user_id, activity_id, status, registered_at)
                    VALUES (%s, %s, %s, %s, %s)
                """

            for row in rows:
                pg_cursor.execute(
                    insert_query,
                    tuple(row)
                )

            print(f"{table}: {len(rows)} records transferred.")

        # Synchronise PostgreSQL ID sequences
        for table in tables:
            pg_cursor.execute(
                f"""
                SELECT setval(
                    pg_get_serial_sequence('public.{table}', 'id'),
                    COALESCE(MAX(id), 1),
                    MAX(id) IS NOT NULL
                )
                FROM {table}
                """
            )

        pg_conn.commit()

        print("\n================================")
        print("   KWIFT MIGRATION SUCCESSFUL")
        print("================================")
        print("All existing records transferred!")
        print("Your original SQLite database is unchanged.")

    except Exception:
        pg_conn.rollback()
        raise

    finally:
        sqlite_conn.close()
        pg_conn.close()


if __name__ == "__main__":
    migrate()
