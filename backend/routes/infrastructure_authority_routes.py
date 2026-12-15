from functools import wraps

from flask import (
    Blueprint,
    jsonify,
    session,
    current_app,
    request
)

from models.infrastructure_authority_model import (
    is_authority_staff,
    get_staff_authorities,
    get_assigned_reports,
    get_authority_report_details,
    update_report_workflow
)

from services.infrastructure_storage import (
    generate_signed_url
)


infrastructure_authority_bp = Blueprint(
    "infrastructure_authority",
    __name__
)


# Restrict access to authorised authority staff
def authority_required(function):

    @wraps(function)
    def decorated_function(*args, **kwargs):

        user_id = session.get("user_id")

        if not user_id:
            return jsonify({
                "message": "Authentication required"
            }), 401

        try:
            if not is_authority_staff(user_id):
                return jsonify({
                    "message": "Authority staff access required"
                }), 403

        except Exception:
            current_app.logger.exception(
                "Authority access check failed"
            )

            return jsonify({
                "message": "Unable to verify authority access"
            }), 500

        return function(*args, **kwargs)

    return decorated_function


# Get the logged-in staff member's authority information
@infrastructure_authority_bp.route(
    "/profile",
    methods=["GET"]
)
@authority_required
def authority_profile():

    try:
        user_id = session["user_id"]

        authorities = get_staff_authorities(user_id)

        return jsonify({
            "authorities": authorities
        }), 200

    except Exception:
        current_app.logger.exception(
            "Failed to retrieve authority profile"
        )

        return jsonify({
            "message": "Unable to retrieve authority profile"
        }), 500


# Get reports assigned to the staff member's authority
@infrastructure_authority_bp.route(
    "/reports",
    methods=["GET"]
)
@authority_required
def assigned_reports():

    try:
        user_id = session["user_id"]

        reports = get_assigned_reports(user_id)

        return jsonify({
            "reports": reports
        }), 200

    except Exception:
        current_app.logger.exception(
            "Failed to retrieve assigned reports"
        )

        return jsonify({
            "message": "Unable to retrieve assigned reports"
        }), 500


# Get details of a specific authorised report
@infrastructure_authority_bp.route(
    "/reports/<uuid:report_id>",
    methods=["GET"]
)
@authority_required
def assigned_report_details(report_id):

    try:
        user_id = session["user_id"]

        report = get_authority_report_details(
            str(report_id),
            user_id
        )

        if not report:
            return jsonify({
                "message": "Report not found"
            }), 404

        # Generate temporary URLs for authorised evidence
        for media in report["media"]:

            media["url"] = generate_signed_url(
                media["storage_path"]
            )

            # Do not expose internal storage paths
            media.pop("storage_path", None)

        return jsonify({
            "report": report
        }), 200

    except Exception:
        current_app.logger.exception(
            "Failed to retrieve assigned report details"
        )

        return jsonify({
            "message": "Unable to retrieve report details"
        }), 500

    # Handle authority maintenance actions
@infrastructure_authority_bp.route(
    "/reports/<uuid:report_id>/<action>",
    methods=["POST"]
)
@authority_required
def maintenance_action(report_id, action):

    allowed_actions = [
        "acknowledge",
        "start",
        "progress",
        "resolve"
    ]

    if action not in allowed_actions:
        return jsonify({
            "message": "Invalid maintenance action."
        }), 400

    data = request.get_json(silent=True)

    if data is None:
        data = {}

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data."
        }), 400

    notes = data.get("notes", "")

    if not isinstance(notes, str):
        return jsonify({
            "message": "Notes must be text."
        }), 400

    notes = notes.strip()

    if len(notes) > 2000:
        return jsonify({
            "message": "Notes must not exceed 2000 characters."
        }), 400

    try:

        result = update_report_workflow(
            str(report_id),
            session["user_id"],
            action,
            notes
        )

        messages = {
            "acknowledge": "Report acknowledged successfully.",
            "start": "Maintenance work started successfully.",
            "progress": "Maintenance notes updated successfully.",
            "resolve": "Report resolved successfully."
        }

        return jsonify({
            "message": messages[action],
            "result": result
        }), 200

    except LookupError:

        return jsonify({
            "message": "Report not found."
        }), 404

    except ValueError as error:

        return jsonify({
            "message": str(error)
        }), 400

    except Exception:

        current_app.logger.exception(
            "Authority maintenance action failed"
        )

        return jsonify({
            "message": "Unable to update report."
        }), 500