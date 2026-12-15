from pathlib import Path
from database.db import get_db_connection


def setup_infrastructure_workflow():

    schema_path = Path(__file__).with_name(
        "infrastructure_workflow.sql"
    )

    schema = schema_path.read_text(encoding="utf-8")

    connection = get_db_connection()

    try:
        connection.execute(schema)
        connection.commit()

        print(
            "Infrastructure workflow database setup completed."
        )

    except Exception as error:
        connection.rollback()

        print("Workflow setup failed:", error)
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    setup_infrastructure_workflow()