
import sys

from pathlib import Path

# Allow imports from the project root
sys.path.insert(
    0, str(Path(__file__).resolve().parents[1])
)

from database.db import get_db_connection

from database.flood_notifications import (
    save_flood_notification
)

from database.flood_push_subscriptions import (
    get_vapid_public_key
)

from database.flood_push_service import (
    send_flood_push
)

from machine_learning.live_prediction import (
    get_live_prediction
)


def monitor_flood_risk():

    print("=== KWIFT FLOOD RISK MONITOR ===")

    public_key = get_vapid_public_key()

    connection = get_db_connection()

    sent = 0
    failed = 0
    expired = 0

    try:

        # Prevent overlapping monitoring processes
        lock = connection.execute(
            """
            SELECT pg_try_advisory_lock(
                hashtext(?)
            ) AS acquired
            """,
            ("kwift-flood-monitor-" + public_key,)
        ).fetchone()

        connection.commit()

        if not lock["acquired"]:
            print("Monitoring is already running.")
            return

        # Generate current flood risk prediction
        prediction = get_live_prediction()

        print("Location:", prediction["location"])
        print("Risk level:", prediction["risk_level"])
        print("Risk score:", prediction["risk_score"])

        print(
            "Prediction period:",
            prediction["prediction_start"],
            "to",
            prediction["prediction_end"]
        )

        # Only send alerts for elevated risk
        if prediction["prediction"] != 1:

            print("No elevated risk detected.")
            print("No push notifications sent.")
            return

        prediction_start = prediction["prediction_start"]

        # Retrieve subscriptions for this server
        subscriptions = connection.execute(
            """
            SELECT id, user_id
            FROM public.flood_push_subscriptions

            WHERE vapid_public_key = ?

            AND (
                last_push_prediction_start IS NULL
                OR last_push_prediction_start < ?
            )
            """,
            (public_key, prediction_start)
        ).fetchall()

        connection.commit()

        print(
            "Pending browser subscriptions:",
            len(subscriptions)
        )

        for item in subscriptions:

            try:

                # Save notification in persistent history
                save_flood_notification(
                    item["user_id"],
                    prediction
                )

                # Recheck subscription before sending
                subscription = connection.execute(
                    """
                    SELECT *
                    FROM public.flood_push_subscriptions
                    WHERE id = ?
                    AND vapid_public_key = ?
                    AND (
                        last_push_prediction_start IS NULL
                        OR last_push_prediction_start < ?
                    )
                    FOR UPDATE
                    """,
                    (
                        item["id"],
                        public_key,
                        prediction_start
                    )
                ).fetchone()

                if subscription is None:
                    connection.commit()
                    continue

                # Send browser push notification
                result = send_flood_push(
                    subscription,
                    prediction
                )

                if result == "sent":

                    # Record successful push delivery request
                    connection.execute(
                        """
                        UPDATE public.flood_push_subscriptions

                        SET last_push_prediction_start = ?,
                            updated_at = NOW()

                        WHERE id = ?
                        """,
                        (
                            prediction_start,
                            subscription["id"]
                        )
                    )

                    connection.commit()
                    sent += 1

                elif result == "expired":

                    # Remove expired browser subscription
                    connection.execute(
                        """
                        DELETE FROM
                            public.flood_push_subscriptions
                        WHERE id = ?
                        """,
                        (subscription["id"],)
                    )

                    connection.commit()
                    expired += 1

                else:

                    connection.rollback()
                    failed += 1

            except Exception as error:

                connection.rollback()
                failed += 1

                print(
                    "Subscription processing error:",
                    type(error).__name__
                )

        print("\n=== MONITORING SUMMARY ===")

        print("Push notifications sent:", sent)
        print("Failed notifications:", failed)
        print("Expired subscriptions removed:", expired)

        print("\nMonitoring completed!")

    finally:

        connection.close()


if __name__ == "__main__":

    monitor_flood_risk()
