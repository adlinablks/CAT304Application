from database.db import get_db_connection


# Check whether user is an authorised authority staff member
def is_authority_staff(user_id):
    connection = get_db_connection()

    try:
        user = connection.execute("""
            SELECT u.id
            FROM public.users u
            JOIN public.infrastructure_authority_members m
                ON u.id = m.user_id
            WHERE u.id = ?
                AND u.role = 'authority'
            LIMIT 1
        """, (user_id,)).fetchone()

        return user is not None

    finally:
        connection.close()


# Retrieve authorities represented by the staff member
def get_staff_authorities(user_id):
    connection = get_db_connection()

    try:
        authorities = connection.execute("""
            SELECT
                a.id,
                a.name,
                a.category,
                a.area,
                a.address,
                a.contact
            FROM public.authorities_locations a
            JOIN public.infrastructure_authority_members m
                ON a.id = m.authority_id
            JOIN public.users u
                ON m.user_id = u.id
            WHERE m.user_id = ?
                AND u.role = 'authority'
            ORDER BY a.name
        """, (user_id,)).fetchall()

        return [dict(authority) for authority in authorities]

    finally:
        connection.close()


# Retrieve reports assigned to the staff member's authority
def get_assigned_reports(user_id):
    connection = get_db_connection()

    try:
        reports = connection.execute("""
            SELECT
                r.id,
                r.category,
                r.description,
                r.latitude,
                r.longitude,
                r.location_name,
                r.location_address,
                r.location_details,
                r.status,
                r.priority,
                r.assigned_authority_id,
                r.assigned_at,
                r.acknowledged_at,
                r.resolved_at,
                r.repair_notes,
                r.created_at,
                r.updated_at,
                a.name AS authority_name
            FROM public.infrastructure_reports r
            JOIN public.authorities_locations a
                ON r.assigned_authority_id = a.id
            WHERE EXISTS (
                SELECT 1
                FROM public.infrastructure_authority_members m
                JOIN public.users u
                    ON m.user_id = u.id
                WHERE m.user_id = ?
                    AND u.role = 'authority'
                    AND m.authority_id = r.assigned_authority_id
            )
            AND r.status IN (
                'Assigned',
                'In Progress',
                'Resolved'
            )
            ORDER BY
                CASE r.priority
                    WHEN 'Critical' THEN 1
                    WHEN 'High' THEN 2
                    WHEN 'Medium' THEN 3
                    WHEN 'Low' THEN 4
                    ELSE 5
                END,
                r.assigned_at DESC
        """, (user_id,)).fetchall()

        return [dict(report) for report in reports]

    finally:
        connection.close()


# Retrieve details of an authorised assigned report
def get_authority_report_details(report_id, user_id):
    connection = get_db_connection()

    try:
        report = connection.execute("""
            SELECT
                r.id,
                r.category,
                r.description,
                r.latitude,
                r.longitude,
                r.location_name,
                r.location_address,
                r.location_details,
                r.status,
                r.priority,
                r.assigned_authority_id,
                r.assigned_at,
                r.acknowledged_at,
                r.resolved_at,
                r.repair_notes,
                r.created_at,
                r.updated_at,
                a.name AS authority_name
            FROM public.infrastructure_reports r
            JOIN public.authorities_locations a
                ON r.assigned_authority_id = a.id
            WHERE r.id = ?
            AND EXISTS (
                SELECT 1
                FROM public.infrastructure_authority_members m
                JOIN public.users u
                    ON m.user_id = u.id
                WHERE m.user_id = ?
                    AND u.role = 'authority'
                    AND m.authority_id = r.assigned_authority_id
            )
            AND r.status IN (
                'Assigned',
                'In Progress',
                'Resolved'
            )
        """, (report_id, user_id)).fetchone()

        if not report:
            return None

        result = dict(report)

        # Retrieve multimedia evidence
        media = connection.execute("""
            SELECT *
            FROM public.infrastructure_report_media
            WHERE report_id = ?
            ORDER BY created_at
        """, (report_id,)).fetchall()

        # Retrieve report history
        updates = connection.execute("""
            SELECT
                h.id,
                h.action,
                h.previous_status,
                h.new_status,
                h.notes,
                h.created_at,
                u.full_name AS updated_by_name
            FROM public.infrastructure_report_updates h
            JOIN public.users u
                ON h.updated_by = u.id
            WHERE h.report_id = ?
            ORDER BY h.created_at, h.id
        """, (report_id,)).fetchall()

        result["media"] = [dict(item) for item in media]
        result["updates"] = [dict(item) for item in updates]

        return result

    finally:
        connection.close()

    # Handle authority maintenance workflow
def update_report_workflow(report_id, user_id, action, notes=None):

    connection = get_db_connection()

    try:

        # Lock authorised report before making changes
        report = connection.execute("""
            SELECT r.*
            FROM public.infrastructure_reports r
            WHERE r.id = ?
            AND EXISTS (
                SELECT 1
                FROM public.infrastructure_authority_members m
                JOIN public.users u
                    ON m.user_id = u.id
                WHERE m.user_id = ?
                AND u.role = 'authority'
                AND m.authority_id = r.assigned_authority_id
            )
            FOR UPDATE
        """, (report_id, user_id)).fetchone()

        if not report:
            raise LookupError("Report not found.")

        previous_status = report["status"]
        new_status = previous_status

        # ACTION 1: Acknowledge report
        if action == "acknowledge":

            if previous_status != "Assigned":
                raise ValueError(
                    "Only assigned reports can be acknowledged."
                )

            if report["acknowledged_at"]:
                raise ValueError(
                    "Report has already been acknowledged."
                )

            connection.execute("""
                UPDATE public.infrastructure_reports
                SET acknowledged_at = NOW(),
                    updated_at = NOW()
                WHERE id = ?
            """, (report_id,))

            history_action = "Acknowledged"
            history_notes = "Authority acknowledged the report."

        # ACTION 2: Start maintenance
        elif action == "start":

            if previous_status != "Assigned":
                raise ValueError(
                    "Report must be assigned first."
                )

            if not report["acknowledged_at"]:
                raise ValueError(
                    "Please acknowledge the report first."
                )

            new_status = "In Progress"

            connection.execute("""
                UPDATE public.infrastructure_reports
                SET status = ?,
                    updated_at = NOW()
                WHERE id = ?
            """, (new_status, report_id))

            history_action = "Progress Updated"
            history_notes = "Maintenance work has started."

        # ACTION 3: Update maintenance notes
        elif action == "progress":

            if previous_status != "In Progress":
                raise ValueError(
                    "Report must be in progress."
                )

            if not notes:
                raise ValueError(
                    "Maintenance notes are required."
                )

            connection.execute("""
                UPDATE public.infrastructure_reports
                SET repair_notes = ?,
                    updated_at = NOW()
                WHERE id = ?
            """, (notes, report_id))

            history_action = "Progress Updated"
            history_notes = notes

        # ACTION 4: Resolve report
        elif action == "resolve":

            if previous_status != "In Progress":
                raise ValueError(
                    "Only in-progress reports can be resolved."
                )

            if not notes:
                raise ValueError(
                    "Resolution notes are required."
                )

            new_status = "Resolved"

            connection.execute("""
                UPDATE public.infrastructure_reports
                SET status = ?,
                    repair_notes = ?,
                    resolved_at = NOW(),
                    updated_at = NOW()
                WHERE id = ?
            """, (new_status, notes, report_id))

            history_action = "Resolved"
            history_notes = notes

        else:
            raise ValueError("Invalid maintenance action.")

        # Record action in report history
        connection.execute("""
            INSERT INTO public.infrastructure_report_updates (
                report_id,
                updated_by,
                action,
                previous_status,
                new_status,
                notes
            )
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            report_id,
            user_id,
            history_action,
            previous_status,
            new_status,
            history_notes
        ))

        connection.commit()

        return {
            "status": new_status,
            "action": history_action
        }

    except Exception:

        connection.rollback()
        raise

    finally:

        connection.close()