from functools import wraps

from flask import (
    Blueprint,
    request,
    jsonify,
    session,
    current_app
)

from routes.admin_routes import is_admin
from services.infrastructure_assignment import ALLOWED_CATEGORIES

from models.infrastructure_admin_model import (
    get_all_reports,
    get_admin_report_details,
    get_available_authorities,
    verify_report,
    reject_report,
    assign_report
)

from services.infrastructure_storage import (
    generate_signed_url
)


infrastructure_admin_bp = Blueprint(
    "infrastructure_admin",
    __name__
)


ALLOWED_PRIORITIES = [
    "Low",
    "Medium",
    "High",
    "Critical"
]


# Protect administrator endpoints
def admin_required(function):

    @wraps(function)
    def wrapper(*args, **kwargs):

        if not session.get("user_id"):
            return jsonify({
                "message": "Please log in first"
            }), 401

        if not is_admin():
            return jsonify({
                "message": "Admin access required"
            }), 403

        return function(*args, **kwargs)

    return wrapper


# Retrieve all infrastructure reports
@infrastructure_admin_bp.route(
    "/reports",
    methods=["GET"]
)
@admin_required
def list_reports():

    try:
        reports = get_all_reports()

        return jsonify({
            "reports": reports
        }), 200

    except Exception:
        current_app.logger.exception(
            "Failed to retrieve admin reports"
        )

        return jsonify({
            "message": "Unable to retrieve reports"
        }), 500


# Retrieve report details and multimedia evidence
@infrastructure_admin_bp.route(
    "/reports/<uuid:report_id>",
    methods=["GET"]
)
@admin_required
def report_details(report_id):

    try:
        report = get_admin_report_details(
            str(report_id)
        )

        if not report:
            return jsonify({
                "message": "Report not found"
            }), 404

        # Generate temporary URLs for private media
        for item in report["media"]:
            item["url"] = generate_signed_url(
                item["storage_path"]
            )

        return jsonify({
            "report": report
        }), 200

    except Exception:
        current_app.logger.exception(
            "Failed to retrieve admin report details"
        )

        return jsonify({
            "message": "Unable to retrieve report details"
        }), 500


# Retrieve available authorities
@infrastructure_admin_bp.route(
    "/authorities",
    methods=["GET"]
)
@admin_required
def list_authorities():

    try:
        category = request.args.get("category")

        authorities = get_available_authorities(category)

        return jsonify({
            "authorities": authorities
        }), 200

    except Exception:
        current_app.logger.exception(
            "Failed to retrieve authorities"
        )

        return jsonify({
            "message": "Unable to retrieve authorities"
        }), 500


# Verify and classify a report
@infrastructure_admin_bp.route(
    "/reports/<uuid:report_id>/verify",
    methods=["POST"]
)
@admin_required
def verify(report_id):

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data"
        }), 400

    category = data.get("category")
    priority = data.get("priority")

    if category not in ALLOWED_CATEGORIES:
        return jsonify({
            "message": "Invalid report category"
        }), 400

    if priority not in ALLOWED_PRIORITIES:
        return jsonify({
            "message": "Invalid report priority"
        }), 400

    try:
        verify_report(
            str(report_id),
            session["user_id"],
            category,
            priority
        )

        return jsonify({
            "message": "Report verified successfully"
        }), 200

    except LookupError as error:
        return jsonify({
            "message": str(error)
        }), 404

    except ValueError as error:
        return jsonify({
            "message": str(error)
        }), 400

    except Exception:
        current_app.logger.exception(
            "Report verification failed"
        )

        return jsonify({
            "message": "Unable to verify report"
        }), 500


# Reject a report
@infrastructure_admin_bp.route(
    "/reports/<uuid:report_id>/reject",
    methods=["POST"]
)
@admin_required
def reject(report_id):

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data"
        }), 400

    reason = data.get("reason", "")

    if not isinstance(reason, str) or not reason.strip():
        return jsonify({
            "message": "Rejection reason is required"
        }), 400

    reason = reason.strip()

    if len(reason) > 2000:
        return jsonify({
            "message": "Rejection reason is too long"
        }), 400

    try:
        reject_report(
            str(report_id),
            session["user_id"],
            reason
        )

        return jsonify({
            "message": "Report rejected successfully"
        }), 200

    except LookupError as error:
        return jsonify({
            "message": str(error)
        }), 404

    except ValueError as error:
        return jsonify({
            "message": str(error)
        }), 400

    except Exception:
        current_app.logger.exception(
            "Report rejection failed"
        )

        return jsonify({
            "message": "Unable to reject report"
        }), 500


# Assign report to a responsible authority
@infrastructure_admin_bp.route(
    "/reports/<uuid:report_id>/assign",
    methods=["POST"]
)
@admin_required
def assign(report_id):

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data"
        }), 400

    authority_id = data.get("authority_id")

    if (
        type(authority_id) is not int
        or not 0 < authority_id <= 9223372036854775807
    ):
        return jsonify({
            "message": "Please select a valid authority"
        }), 400

    try:
        assign_report(
            str(report_id),
            session["user_id"],
            authority_id
        )

        return jsonify({
            "message": "Report assigned successfully"
        }), 200

    except LookupError as error:
        return jsonify({
            "message": str(error)
        }), 404

    except ValueError as error:
        return jsonify({
            "message": str(error)
        }), 400

    except Exception:
        current_app.logger.exception(
            "Report assignment failed"
        )

        return jsonify({
            "message": "Unable to assign report"
        }), 500