from database.db import get_db_connection


# Create a new infrastructure report
def create_report(user_id, report_data):
    connection = get_db_connection()

    try:
        report = connection.execute("""
            INSERT INTO public.infrastructure_reports (
                user_id,
                category,
                description,
                latitude,
                longitude,
                location_name,
                location_address,
                location_details
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            RETURNING *
        """, (
            user_id,
            report_data["category"],
            report_data["description"],
            report_data["latitude"],
            report_data["longitude"],
            report_data.get("location_name", ""),
            report_data.get("location_address", ""),
            report_data.get("location_details", "")
        )).fetchone()

        connection.commit()

        return dict(report)

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# Retrieve all reports belonging to a resident
def get_reports_by_user(user_id):
    connection = get_db_connection()

    try:
        reports = connection.execute("""
            SELECT *
            FROM public.infrastructure_reports
            WHERE user_id = ?
            ORDER BY created_at DESC
        """, (user_id,)).fetchall()

        return [dict(report) for report in reports]

    finally:
        connection.close()


# Retrieve a specific report belonging to a resident
def get_report_by_id(report_id, user_id):
    connection = get_db_connection()

    try:
        report = connection.execute("""
            SELECT *
            FROM public.infrastructure_reports
            WHERE id = ?
            AND user_id = ?
        """, (report_id, user_id)).fetchone()

        return dict(report) if report else None

    finally:
        connection.close()


# Retrieve media evidence belonging to a resident's report
def get_report_media(report_id, user_id):
    connection = get_db_connection()

    try:
        media = connection.execute("""
            SELECT m.*
            FROM public.infrastructure_report_media m
            JOIN public.infrastructure_reports r
                ON m.report_id = r.id
            WHERE m.report_id = ?
            AND r.user_id = ?
            ORDER BY m.created_at ASC
        """, (report_id, user_id)).fetchall()

        return [dict(item) for item in media]

    finally:
        connection.close()


    # Save report and media metadata in one transaction
def create_report_with_media(
    report_id, user_id, report_data, media_records
):
    connection = get_db_connection()

    try:
        report = connection.execute("""
            INSERT INTO public.infrastructure_reports (
                id,
                user_id,
                category,
                description,
                latitude,
                longitude,
                location_name,
                location_address,
                location_details
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            RETURNING *
        """, (
            report_id,
            user_id,
            report_data["category"],
            report_data["description"],
            report_data["latitude"],
            report_data["longitude"],
            report_data.get("location_name", ""),
            report_data.get("location_address", ""),
            report_data.get("location_details", "")
        )).fetchone()

        # Save attachment metadata
        for media in media_records:
            connection.execute("""
                INSERT INTO public.infrastructure_report_media (
                    report_id,
                    media_type,
                    file_name,
                    storage_path,
                    file_size,
                    mime_type
                )
                VALUES (?, ?, ?, ?, ?, ?)
            """, (
                report_id,
                media["media_type"],
                media["file_name"],
                media["storage_path"],
                media["file_size"],
                media["mime_type"]
            ))

        connection.commit()

        return dict(report)

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()

        # Retrieve report workflow information for the report owner
def get_resident_report_tracking(report_id, user_id):
    connection = get_db_connection()

    try:
        report = connection.execute("""
            SELECT
                r.id,
                r.status,
                r.priority,
                r.created_at,
                r.verified_at,
                r.assigned_at,
                r.acknowledged_at,
                r.resolved_at,
                r.rejection_reason,
                r.repair_notes,
                r.updated_at,
                a.name AS authority_name
            FROM public.infrastructure_reports r
            LEFT JOIN public.authorities_locations a
                ON r.assigned_authority_id = a.id
            WHERE r.id = ?
                AND r.user_id = ?
        """, (report_id, user_id)).fetchone()

        if not report:
            return None

        result = dict(report)

        updates = connection.execute("""
            SELECT
                h.id,
                h.action,
                h.previous_status,
                h.new_status,
                CASE
                    WHEN h.action IN (
                        'Progress Updated',
                        'Resolved',
                        'Rejected'
                    )
                    THEN h.notes
                    ELSE NULL
                END AS notes,
                h.created_at
            FROM public.infrastructure_report_updates h
            JOIN public.infrastructure_reports r
                ON h.report_id = r.id
            WHERE h.report_id = ?
                AND r.user_id = ?
            ORDER BY h.created_at, h.id
        """, (report_id, user_id)).fetchall()

        result["updates"] = [
            dict(update) for update in updates
        ]

        return result

    finally:
        connection.close()