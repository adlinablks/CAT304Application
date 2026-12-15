
from unittest.mock import Mock, patch

from database.db import get_db_connection
from database import flood_notifications as service


print("=== FLOOD NOTIFICATION DATABASE TESTS ===")

connection = get_db_connection()

# Prevent service functions from committing test data
test_connection = Mock(wraps=connection)
test_connection.commit.return_value = None
test_connection.close.return_value = None

try:

    # Retrieve two existing user IDs
    users = connection.execute(
        "SELECT id FROM public.users ORDER BY id LIMIT 2"
    ).fetchall()

    if len(users) < 2:
        raise ValueError("At least two existing users are required")

    user_id = users[0]["id"]
    other_user_id = users[1]["id"]

    # Simulated elevated-risk prediction
    prediction = {
        "prediction": 1,
        "location": "Kuching",
        "risk_score": 65.50,
        "risk_level": "Elevated Risk",
        "prediction_start": "2099-01-01",
        "prediction_end": "2099-01-07"
    }

    with patch.object(
        service,
        "get_db_connection",
        return_value=test_connection
    ):

        # Test 1: Lower risk does not create notification
        lower_risk = {
            **prediction,
            "prediction": 0,
            "risk_score": 20.00,
            "risk_level": "Lower Risk"
        }

        created = service.save_flood_notification(
            user_id, lower_risk
        )

        assert created is False

        print("Test 1: Lower risk handling - PASSED")

        # Test 2: Save elevated-risk notification
        created = service.save_flood_notification(
            user_id, prediction
        )

        assert created is True

        print("Test 2: Notification storage - PASSED")

        # Test 3: Prevent duplicate notification
        duplicate = service.save_flood_notification(
            user_id, prediction
        )

        assert duplicate is False

        print("Test 3: Duplicate prevention - PASSED")

        # Test 4: Retrieve saved notification
        notifications = service.get_flood_notifications(
            user_id
        )

        matches = [
            notification
            for notification in notifications
            if notification["prediction_start"] == "2099-01-01"
            and notification["prediction_end"] == "2099-01-07"
            and notification["location"] == "Kuching"
        ]

        assert len(matches) == 1

        notification = matches[0]
        notification_id = notification["id"]

        assert notification["is_read"] is False

        print("Test 4: Notification retrieval - PASSED")

        # Test 5: Another user cannot retrieve notification
        other_notifications = service.get_flood_notifications(
            other_user_id
        )

        assert not any(
            item["id"] == notification_id
            for item in other_notifications
        )

        print("Test 5: Notification privacy - PASSED")

        # Test 6: Another user cannot mark notification as read
        updated = service.mark_notification_as_read(
            other_user_id,
            notification_id
        )

        assert updated is False

        print("Test 6: Unauthorized read update - PASSED")

        # Test 7: Owner can mark notification as read
        updated = service.mark_notification_as_read(
            user_id,
            notification_id
        )

        assert updated is True

        notifications = service.get_flood_notifications(
            user_id
        )

        notification = next(
            item for item in notifications
            if item["id"] == notification_id
        )

        assert notification["is_read"] is True

        print("Test 7: Mark as read - PASSED")

    print("\nAll 7 notification database tests passed!")

finally:

    # Remove all temporary test changes
    try:
        connection.rollback()
        print("Test database changes rolled back.")
    finally:
        connection.close()
