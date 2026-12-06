
from database.db import get_db_connection, init_db

# Initialise database tables
init_db()

connection = get_db_connection()

activities = [
    (
        "Flood Relief Assistance",
        "Kuching, Sarawak",
        "To be announced",
        "Assist with community flood relief and support affected residents.",
        "Community Support"
    ),
    (
        "Clean Water Distribution",
        "Sarawak",
        "To be announced",
        "Help distribute clean water to communities experiencing water shortages.",
        "Water Support"
    ),
    (
        "Community Awareness Programme",
        "Sarawak",
        "To be announced",
        "Support community education about flood preparedness and water safety.",
        "Awareness"
    )
]

for activity in activities:
    existing = connection.execute(
        "SELECT id FROM volunteer_activities WHERE title = ?",
        (activity[0],)
    ).fetchone()

    if existing is None:
        connection.execute("""
            INSERT INTO volunteer_activities
            (title, location, date, description, category)
            VALUES (?, ?, ?, ?, ?)
        """, activity)

connection.commit()
connection.close()

print("Volunteer activities added successfully!")
