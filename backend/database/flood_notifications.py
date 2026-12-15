
from database.db import get_db_connection


# Save elevated flood risk notification
def save_flood_notification(user_id, prediction):

    # Only generate notifications for elevated risk
    if prediction["prediction"] != 1:
        return False

    location = prediction["location"]
    risk_score = prediction["risk_score"]
    risk_level = prediction["risk_level"]

    prediction_start = prediction["prediction_start"]
    prediction_end = prediction["prediction_end"]

    title = "Elevated Flood Risk"

    message = (
        f"Elevated flood risk detected in {location} "
        f"from {prediction_start} to {prediction_end}. "
        f"Model risk score: {risk_score:.2f}/100. "
        "Monitor official weather and flood updates. "
        "This is an experimental estimate, "
        "not an official flood warning."
    )

    connection = get_db_connection()

    try:

        # Prevent duplicate notifications
        cursor = connection.execute(
            """
            INSERT INTO public.flood_notifications (
                user_id,
                title,
                message,
                location,
                risk_score,
                risk_level,
                prediction_start,
                prediction_end
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)

            ON CONFLICT (
                user_id,
                location,
                prediction_start,
                prediction_end
            )
            DO NOTHING

            RETURNING id
            """,
            (
                user_id,
                title,
                message,
                location,
                risk_score,
                risk_level,
                prediction_start,
                prediction_end
            )
        )

        notification = cursor.fetchone()

        connection.commit()

        return notification is not None

    except Exception:

        connection.rollback()
        raise

    finally:

        connection.close()

# Retrieve notifications belonging to a specific user
def get_flood_notifications(user_id):

    connection = get_db_connection()

    try:

        rows = connection.execute(
            """
            SELECT *
            FROM public.flood_notifications
            WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
            LIMIT 100
            """,
            (user_id,)
        ).fetchall()

        notifications = []

        for row in rows:

            notification = dict(row)

            notification["risk_score"] = float(
                row["risk_score"]
            )

            notification["prediction_start"] = (
                row["prediction_start"].isoformat()
            )

            notification["prediction_end"] = (
                row["prediction_end"].isoformat()
            )

            notification["created_at"] = (
                row["created_at"].isoformat()
            )

            notifications.append(notification)

        return notifications

    finally:

        connection.close()

# Mark a user's notification as read
def mark_notification_as_read(user_id, notification_id):

    connection = get_db_connection()

    try:

        cursor = connection.execute(
            """
            UPDATE public.flood_notifications
            SET is_read = TRUE
            WHERE id = ? AND user_id = ?
            RETURNING id
            """,
            (notification_id, user_id)
        )

        notification = cursor.fetchone()

        connection.commit()

        return notification is not None

    except Exception:

        connection.rollback()
        raise

    finally:

        connection.close()