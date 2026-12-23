from database.db import get_db_connection

from services.infrastructure_assignment import (
    MAINTENANCE_AUTHORITY_IDS,
    get_eligible_authority_ids,
    is_eligible_authority
)


# Retrieve all infrastructure reports
def get_all_reports():
    connection = get_db_connection()

    try:
        reports = connection.execute("""
            SELECT
                r.*,
                u.full_name AS resident_name,
                a.name AS authority_name
            FROM public.infrastructure_reports r
            JOIN public.users u
                ON r.user_id = u.id
            LEFT JOIN public.authorities_locations a
                ON r.assigned_authority_id = a.id
            ORDER BY r.created_at DESC
        """).fetchall()

        return [dict(report) for report in reports]

    finally:
        connection.close()


# Retrieve a specific report with evidence and history
def get_admin_report_details(report_id):
    connection = get_db_connection()

    try:
        report = connection.execute("""
            SELECT
                r.*,
                u.full_name AS resident_name,
                u.email AS resident_email,
                u.phone AS resident_phone,
                a.name AS authority_name
            FROM public.infrastructure_reports r
            JOIN public.users u
                ON r.user_id = u.id
            LEFT JOIN public.authorities_locations a
                ON r.assigned_authority_id = a.id
            WHERE r.id = ?
        """, (report_id,)).fetchone()

        if not report:
            return None

        media = connection.execute("""
            SELECT *
            FROM public.infrastructure_report_media
            WHERE report_id = ?
            ORDER BY created_at ASC
        """, (report_id,)).fetchall()

        updates = connection.execute("""
            SELECT
                h.*,
                u.full_name AS updated_by_name
            FROM public.infrastructure_report_updates h
            JOIN public.users u
                ON h.updated_by = u.id
            WHERE h.report_id = ?
            ORDER BY h.created_at ASC, h.id ASC
        """, (report_id,)).fetchall()

        result = dict(report)
        result["media"] = [dict(item) for item in media]
        result["updates"] = [dict(item) for item in updates]

        return result

    finally:
        connection.close()


# Retrieve eligible infrastructure maintenance authorities
def get_available_authorities(category=None):

    if category is None:
        authority_ids = MAINTENANCE_AUTHORITY_IDS
    else:
        authority_ids = get_eligible_authority_ids(category)

    if not authority_ids:
        return []

    connection = get_db_connection()

    try:
        placeholders = ", ".join(
            ["?"] * len(authority_ids)
        )

        authorities = connection.execute(f"""
            SELECT
                id,
                name,
                category,
                area,
                address,
                contact,
                hours,
                latitude,
                longitude
            FROM public.authorities_locations
            WHERE id IN ({placeholders})
            AND category IN (
                'authority',
                'water_provider'
            )
            ORDER BY name ASC
        """, tuple(authority_ids)).fetchall()

        return [
            dict(authority)
            for authority in authorities
        ]

    finally:
        connection.close()


# Save report update history
def add_report_update(
    connection,
    report_id,
    admin_id,
    action,
    previous_status,
    new_status,
    notes
):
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
        admin_id,
        action,
        previous_status,
        new_status,
        notes
    ))


# Verify and classify a report
def verify_report(report_id, admin_id, category, priority):
    connection = get_db_connection()

    try:
        report = connection.execute("""
            SELECT id, status, category
            FROM public.infrastructure_reports
            WHERE id = ?
            FOR UPDATE
        """, (report_id,)).fetchone()

        if not report:
            raise LookupError("Report not found")

        if report["status"] != "Pending Review":
            raise ValueError(
                "Only pending reports can be verified"
            )

        connection.execute("""
            UPDATE public.infrastructure_reports
            SET category = ?,
                priority = ?,
                status = 'Verified',
                verified_by = ?,
                verified_at = NOW(),
                updated_at = NOW()
            WHERE id = ?
        """, (
            category,
            priority,
            admin_id,
            report_id
        ))

        add_report_update(
            connection,
            report_id,
            admin_id,
            "Verified",
            report["status"],
            "Verified",
            f"Report verified. Original category: {report['category']}. "
            f"Confirmed category: {category}. Priority: {priority}."
        )

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# Reject an invalid report
def reject_report(report_id, admin_id, reason):
    connection = get_db_connection()

    try:
        report = connection.execute("""
            SELECT id, status
            FROM public.infrastructure_reports
            WHERE id = ?
            FOR UPDATE
        """, (report_id,)).fetchone()

        if not report:
            raise LookupError("Report not found")

        if report["status"] not in [
            "Pending Review",
            "Verified"
        ]:
            raise ValueError(
                "This report can no longer be rejected"
            )

        connection.execute("""
            UPDATE public.infrastructure_reports
            SET status = 'Rejected',
                rejection_reason = ?,
                updated_at = NOW()
            WHERE id = ?
        """, (reason, report_id))

        add_report_update(
            connection,
            report_id,
            admin_id,
            "Rejected",
            report["status"],
            "Rejected",
            reason
        )

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# Assign a verified report to an authority
def assign_report(report_id, admin_id, authority_id):
    connection = get_db_connection()

    try:
        report = connection.execute("""
            SELECT id, status, category
            FROM public.infrastructure_reports
            WHERE id = ?
            FOR UPDATE
        """, (report_id,)).fetchone()

        if not report:
            raise LookupError("Report not found")

        if report["status"] != "Verified":
            raise ValueError(
                "Report must be verified before assignment"
            )

                # Validate authority against the confirmed report category
        if not is_eligible_authority(
            report["category"],
            authority_id
        ):
            raise ValueError(
                "The selected authority is not eligible "
                "for this report category"
            )

        authority = connection.execute("""
            SELECT id, name
            FROM public.authorities_locations
            WHERE id = ?
            AND category IN (
                'authority',
                'water_provider'
            )
        """, (authority_id,)).fetchone()

        if not authority:
            raise ValueError("Invalid authority selected")

        connection.execute("""
            UPDATE public.infrastructure_reports
            SET assigned_authority_id = ?,
                assigned_by = ?,
                assigned_at = NOW(),
                status = 'Assigned',
                updated_at = NOW()
            WHERE id = ?
        """, (
            authority_id,
            admin_id,
            report_id
        ))

        add_report_update(
            connection,
            report_id,
            admin_id,
            "Assigned",
            report["status"],
            "Assigned",
            f"Report assigned to {authority['name']}."
        )

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()