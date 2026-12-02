
import os
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

PROJECT_DIR = os.path.dirname(BASE_DIR)

load_dotenv(
    os.path.join(PROJECT_DIR, ".env"),
    override=True
)

DATABASE_URL = os.getenv("DATABASE_URL")


class DatabaseConnection:
    def __init__(self):
        if not DATABASE_URL:
            raise ValueError("DATABASE_URL is missing from .env")

        self.connection = psycopg2.connect(
            DATABASE_URL,
            cursor_factory=RealDictCursor
        )

    def execute(self, query, params=None):
        cursor = self.connection.cursor()

        # Convert SQLite placeholders to PostgreSQL placeholders
        query = query.replace("?", "%s")

        cursor.execute(query, params or ())
        return cursor

    def commit(self):
        self.connection.commit()

    def rollback(self):
        self.connection.rollback()

    def close(self):
        self.connection.close()


def get_db_connection():
    return DatabaseConnection()


def init_db():
    # Supabase tables have already been created.
    # Do not recreate or overwrite migrated data.
    pass
