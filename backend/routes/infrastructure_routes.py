
import json
import math
import time
import threading
from uuid import uuid4
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

from flask import Blueprint, request, jsonify, session, current_app

from services.infrastructure_assignment import ALLOWED_CATEGORIES

from models.infrastructure_model import (
    create_report_with_media,
    get_reports_by_user,
    get_report_by_id,
    get_report_media
)

from services.infrastructure_storage import (
    validate_media,
    upload_media,
    generate_signed_url,
    delete_media
)

from models.infrastructure_model import get_resident_report_tracking

from services.recaptcha_service import verify_recaptcha


infrastructure_bp = Blueprint("infrastructure", __name__)

PHOTON_URL = "https://photon.komoot.io"
NOMINATIM_URL = "https://nominatim.openstreetmap.org"

GEOCODING_TIMEOUT = 15

# Nominatim public service protection
NOMINATIM_USER_AGENT = (
    "KWIFT-Infrastructure-Location/1.0 "
    "(https://cat-304-application.vercel.app)"
)

NOMINATIM_MIN_INTERVAL = 1.1
NOMINATIM_CACHE_DURATION = 86400

_nominatim_lock = threading.Lock()
_nominatim_last_request = 0
_nominatim_cache = {}


# Send a request to a geocoding service
def geocoding_request(url, parameters, user_agent):

    query_string = urlencode(parameters)
    request_url = f"{url}?{query_string}"

    request_object = Request(
        request_url,
        headers={
            "Accept": "application/json",
            "User-Agent": user_agent
        }
    )

    with urlopen(
        request_object,
        timeout=GEOCODING_TIMEOUT
    ) as response:

        return json.loads(
            response.read().decode("utf-8")
        )


# Send a request to Photon
def photon_request(endpoint, parameters):

    return geocoding_request(
        f"{PHOTON_URL}/{endpoint}",
        parameters,
        NOMINATIM_USER_AGENT
    )


# Send a rate-limited and cached request to Nominatim
def nominatim_request(endpoint, parameters):

    global _nominatim_last_request

    cache_key = (
        endpoint,
        tuple(sorted(
            (key, str(value))
            for key, value in parameters.items()
        ))
    )

    with _nominatim_lock:

        # Return cached result when available
        cached = _nominatim_cache.get(cache_key)

        if cached:

            cached_time, cached_data = cached

            if time.time() - cached_time < NOMINATIM_CACHE_DURATION:
                return cached_data

            del _nominatim_cache[cache_key]

        # Respect Nominatim's public request limit
        elapsed = time.monotonic() - _nominatim_last_request

        if elapsed < NOMINATIM_MIN_INTERVAL:
            time.sleep(
                NOMINATIM_MIN_INTERVAL - elapsed
            )

        _nominatim_last_request = time.monotonic()

        data = geocoding_request(
            f"{NOMINATIM_URL}/{endpoint}",
            parameters,
            NOMINATIM_USER_AGENT
        )

        # Keep cache size manageable
        if len(_nominatim_cache) >= 500:
            _nominatim_cache.clear()

        _nominatim_cache[cache_key] = (
            time.time(),
            data
        )

        return data


# Convert a Nominatim address into Photon-compatible properties
def normalize_nominatim_address(result):

    address = result.get("address", {})

    return {
        "name": (
            result.get("name")
            or address.get("road")
            or address.get("suburb")
            or address.get("neighbourhood")
            or address.get("city")
            or "Selected Location"
        ),
        "housenumber": address.get("house_number"),
        "street": (
            address.get("road")
            or address.get("pedestrian")
        ),
        "district": (
            address.get("city_district")
            or address.get("suburb")
            or address.get("neighbourhood")
        ),
        "city": (
            address.get("city")
            or address.get("town")
            or address.get("village")
        ),
        "county": address.get("county"),
        "state": address.get("state"),
        "postcode": address.get("postcode"),
        "country": address.get("country"),
        "countrycode": address.get("country_code", "").upper(),
        "type": result.get("type", ""),
        "osm_id": result.get("osm_id"),
        "osm_type": result.get("osm_type")
    }


# Convert Nominatim results into the GeoJSON format used by the frontend
def normalize_nominatim_results(results):

    features = []

    for result in results:

        try:
            latitude = float(result["lat"])
            longitude = float(result["lon"])

        except (KeyError, TypeError, ValueError):
            continue

        if (
            not math.isfinite(latitude)
            or not math.isfinite(longitude)
            or not -90 <= latitude <= 90
            or not -180 <= longitude <= 180
        ):
            continue

        features.append({
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [
                    longitude,
                    latitude
                ]
            },
            "properties": normalize_nominatim_address(result)
        })

    return {
        "type": "FeatureCollection",
        "features": features
    }


# Retrieve geocoding results using Photon first and Nominatim as backup
def get_geocoding_results(endpoint, parameters):

    try:

        photon_data = photon_request(
            endpoint,
            parameters
        )

        if photon_data.get("features"):
            return photon_data

        current_app.logger.warning(
            "Photon returned no geocoding results. Trying Nominatim."
        )

    except Exception as error:

        current_app.logger.warning(
            "Photon request failed. Trying Nominatim. Error: %s",
            error
        )

    # Use Nominatim when Photon is unavailable
    if endpoint == "reverse":

        nominatim_data = nominatim_request(
            "reverse",
            {
                "lat": parameters["lat"],
                "lon": parameters["lon"],
                "format": "jsonv2",
                "addressdetails": 1
            }
        )

        if not nominatim_data:
            return {
                "type": "FeatureCollection",
                "features": []
            }

        return normalize_nominatim_results([
            nominatim_data
        ])

    search_data = nominatim_request(
        "search",
        {
            "q": parameters["q"],
            "format": "jsonv2",
            "addressdetails": 1,
            "limit": parameters.get("limit", 5),
            "countrycodes": "my"
        }
    )

    return normalize_nominatim_results(search_data)


# Retrieve an address from selected coordinates
@infrastructure_bp.route(
    "/geocode/reverse",
    methods=["GET"]
)
def reverse_geocode():

    try:
        latitude = float(request.args.get("lat"))
        longitude = float(request.args.get("lon"))

    except (TypeError, ValueError, OverflowError):
        return jsonify({
            "message": "Valid coordinates are required."
        }), 400

    if (
        not math.isfinite(latitude)
        or not math.isfinite(longitude)
        or not -90 <= latitude <= 90
        or not -180 <= longitude <= 180
    ):
        return jsonify({
            "message": "Invalid coordinates."
        }), 400

    try:

        data = get_geocoding_results(
            "reverse",
            {
                "lat": latitude,
                "lon": longitude,
                "limit": 1
            }
        )

        return jsonify(data), 200

    except Exception:

        current_app.logger.exception(
            "All reverse geocoding providers failed"
        )

        return jsonify({
            "message": "Unable to retrieve the selected address."
        }), 502


# Search for locations using Photon with Nominatim fallback
@infrastructure_bp.route(
    "/geocode/search",
    methods=["GET"]
)
def search_geocode():

    search_query = request.args.get("q", "").strip()

    if not search_query:
        return jsonify({
            "message": "A location search term is required."
        }), 400

    if len(search_query) > 200:
        return jsonify({
            "message": "Search term is too long."
        }), 400

    try:

        data = get_geocoding_results(
            "api/",
            {
                "q": search_query,
                "lat": 1.5533,
                "lon": 110.3592,
                "limit": 5
            }
        )

        return jsonify(data), 200

    except Exception:

        current_app.logger.exception(
            "All location search providers failed"
        )

        return jsonify({
            "message": "Unable to search locations."
        }), 502


# Submit a new infrastructure report
@infrastructure_bp.route("/reports", methods=["POST"])
def submit_report():

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "message": "Please log in first"
        }), 401

    # Maximum request size: 55 MB
    request.max_content_length = 55 * 1024 * 1024

    # Support both JSON and multimedia submissions
    if request.is_json:
        data = request.get_json(silent=True)

    elif request.mimetype == "multipart/form-data":
        data = request.form.to_dict()

    else:
        return jsonify({
            "message": "Unsupported request format"
        }), 400

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid report data"
        }), 400

    category = data.get("category", "")
    description = data.get("description", "")

    # Validate category
    if category not in ALLOWED_CATEGORIES:
        return jsonify({
            "message": "Invalid issue category"
        }), 400

    # Validate description
    if not isinstance(description, str) or not description.strip():
        return jsonify({
            "message": "Description is required"
        }), 400

    description = description.strip()

    if len(description) > 5000:
        return jsonify({
            "message": "Description is too long"
        }), 400

    # Validate coordinates
    try:
        latitude = float(data.get("latitude"))
        longitude = float(data.get("longitude"))

    except (TypeError, ValueError, OverflowError):
        return jsonify({
            "message": "Valid incident location is required"
        }), 400

    if not math.isfinite(latitude) or not math.isfinite(longitude):
        return jsonify({
            "message": "Invalid coordinates"
        }), 400

    if not (-90 <= latitude <= 90):
        return jsonify({
            "message": "Invalid latitude"
        }), 400

    if not (-180 <= longitude <= 180):
        return jsonify({
            "message": "Invalid longitude"
        }), 400

    # Validate optional location fields
    location_data = {}

    for field in [
        "location_name",
        "location_address",
        "location_details"
    ]:
        value = data.get(field, "")

        if not isinstance(value, str) or len(value) > 2000:
            return jsonify({
                "message": f"Invalid {field}"
            }), 400

        location_data[field] = value.strip()

    # Retrieve optional media attachments
    photos = request.files.getlist("photos")
    videos = request.files.getlist("video")
    audio_files = request.files.getlist("audio")

    # Check attachment quantity
    if len(photos) > 5:
        return jsonify({
            "message": "Maximum 5 photos allowed"
        }), 400

    if len(videos) > 1:
        return jsonify({
            "message": "Maximum 1 video allowed"
        }), 400

    if len(audio_files) > 1:
        return jsonify({
            "message": "Maximum 1 voice recording allowed"
        }), 400

    # Reject unexpected attachment fields
    if set(request.files.keys()) - {"photos", "video", "audio"}:
        return jsonify({
            "message": "Invalid attachment field"
        }), 400

    # JSON requests cannot contain actual media files
    if request.is_json and any(
        data.get(field) for field in ["photos", "video", "audio"]
    ):
        return jsonify({
            "message": "Use multipart form data for attachments"
        }), 400

    # Combine attachments
    attachments = (
        [(photo, "photo") for photo in photos]
        + [(video, "video") for video in videos]
        + [(audio, "audio") for audio in audio_files]
    )

    # Validate all files before uploading
    try:
        for file, media_type in attachments:
            validate_media(file, media_type)

    except ValueError as error:
        return jsonify({
            "message": str(error)
        }), 400

    # Verify reCAPTCHA before saving or uploading anything
    captcha_token = data.get("captcha_token", "")

    if not verify_recaptcha(captcha_token):
        return jsonify({
            "message": "Security verification failed. Please complete reCAPTCHA again."
        }), 400

    # Prepare report data
    report_data = {
        "category": category,
        "description": description,
        "latitude": latitude,
        "longitude": longitude,
        **location_data
    }

    report_id = str(uuid4())

    uploaded_paths = []
    media_records = []

    try:

        # Upload optional media to Supabase Storage
        for file, media_type in attachments:

            media = upload_media(
                file,
                report_id,
                media_type
            )

            uploaded_paths.append(media["storage_path"])
            media_records.append(media)

        # Save report and media metadata together
        report = create_report_with_media(
            report_id,
            user_id,
            report_data,
            media_records
        )

    except Exception:

        current_app.logger.exception(
            "Infrastructure report submission failed"
        )

        # Clean up uploaded files after a failed submission
        try:
            delete_media(uploaded_paths)

        except Exception:
            current_app.logger.exception(
                "Failed to clean up uploaded media"
            )

        return jsonify({
            "message": "Unable to submit report"
        }), 500

    return jsonify({
        "message": "Report submitted successfully",
        "report": report,
        "media_count": len(media_records)
    }), 201


# Retrieve the current user's reports
@infrastructure_bp.route("/reports", methods=["GET"])
def list_reports():

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "message": "Please log in first"
        }), 401

    try:

        reports = get_reports_by_user(user_id)

        for report in reports:

            media = get_report_media(
                str(report["id"]),
                user_id
            )

            # Generate temporary access URLs
            for item in media:

                item["url"] = generate_signed_url(
                    item["storage_path"]
                )

            report["media"] = media

        return jsonify({
            "reports": reports
        }), 200

    except Exception:

        current_app.logger.exception(
            "Failed to retrieve infrastructure reports"
        )

        return jsonify({
            "message": "Unable to retrieve reports"
        }), 500


# Retrieve a specific report
@infrastructure_bp.route(
    "/reports/<uuid:report_id>",
    methods=["GET"]
)
def report_details(report_id):

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "message": "Please log in first"
        }), 401

    try:
        report = get_report_by_id(
            str(report_id),
            user_id
        )

        if not report:
            return jsonify({
                "message": "Report not found"
            }), 404

        media = get_report_media(
            str(report_id),
            user_id
        )

        for item in media:
            item["url"] = generate_signed_url(
                item["storage_path"]
            )

        return jsonify({
            "report": report,
            "media": media
        }), 200

    except Exception:
        current_app.logger.exception(
            "Failed to retrieve report details"
        )

        return jsonify({
            "message": "Unable to retrieve report details"
        }), 500


# Retrieve resident report tracking information
@infrastructure_bp.route(
    "/reports/<uuid:report_id>/tracking",
    methods=["GET"]
)
def resident_report_tracking(report_id):

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "message": "Authentication required."
        }), 401

    try:

        tracking = get_resident_report_tracking(
            str(report_id),
            user_id
        )

        if not tracking:
            return jsonify({
                "message": "Report not found."
            }), 404

        return jsonify({
            "tracking": tracking
        }), 200

    except Exception:

        current_app.logger.exception(
            "Failed to retrieve report tracking."
        )

        return jsonify({
            "message": "Unable to retrieve report tracking."
        }), 500
