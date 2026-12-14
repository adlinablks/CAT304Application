import os
from pathlib import Path
from uuid import uuid4
from functools import lru_cache

from dotenv import load_dotenv
from supabase import create_client


# Load environment variables
PROJECT_DIR = Path(__file__).resolve().parents[2]

load_dotenv(PROJECT_DIR / ".env")


BUCKET_NAME = "infrastructure-evidence"


# Media formats and size limits
MEDIA_CONFIG = {
    "photo": {
        "folder": "photos",
        "max_size": 5 * 1024 * 1024,
        "types": {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/webp": ".webp"
        }
    },

    "video": {
        "folder": "video",
        "max_size": 20 * 1024 * 1024,
        "types": {
            "video/mp4": ".mp4",
            "video/webm": ".webm"
        }
    },

    "audio": {
        "folder": "audio",
        "max_size": 5 * 1024 * 1024,
        "types": {
            "audio/webm": ".webm",
            "audio/mp4": ".m4a",
            "audio/ogg": ".ogg",
            "audio/wav": ".wav"
        }
    }
}


# Connect to Supabase
@lru_cache(maxsize=1)
def get_supabase_client():

    supabase_url = os.getenv("SUPABASE_URL")
    secret_key = os.getenv("SUPABASE_SECRET_KEY")

    if not supabase_url or not secret_key:
        raise ValueError(
            "Supabase Storage credentials are missing"
        )

    return create_client(supabase_url, secret_key)


# Access the private storage bucket
def get_storage_bucket():

    client = get_supabase_client()

    return client.storage.from_(BUCKET_NAME)


# Validate media files
def validate_media(file, media_type):

    if media_type not in MEDIA_CONFIG:
        raise ValueError("Invalid media type")

    if not file or not file.filename:
        raise ValueError("No file selected")

    config = MEDIA_CONFIG[media_type]

    mime_type = (
        file.content_type or ""
    ).split(";")[0].strip().lower()

    if mime_type not in config["types"]:
        raise ValueError("Unsupported file format")

    file.stream.seek(0, 2)
    file_size = file.stream.tell()
    file.stream.seek(0)

    if file_size <= 0:
        raise ValueError("File is empty")

    if file_size > config["max_size"]:
        raise ValueError(
            "File exceeds the maximum allowed size"
        )

    return {
        "mime_type": mime_type,
        "file_size": file_size,
        "extension": config["types"][mime_type]
    }


# Upload media evidence
def upload_media(file, report_id, media_type):

    metadata = validate_media(file, media_type)

    config = MEDIA_CONFIG[media_type]

    unique_name = (
        f"{uuid4()}{metadata['extension']}"
    )

    storage_path = (
        f"{report_id}/"
        f"{config['folder']}/"
        f"{unique_name}"
    )

    bucket = get_storage_bucket()

    file.stream.seek(0)

    bucket.upload(
        path=storage_path,
        file=file.read(),
        file_options={
            "content-type": metadata["mime_type"],
            "upsert": "false"
        }
    )

    return {
        "media_type": media_type,
        "file_name": file.filename,
        "storage_path": storage_path,
        "file_size": metadata["file_size"],
        "mime_type": metadata["mime_type"]
    }


# Generate temporary access URL
def generate_signed_url(storage_path, expires_in=3600):

    bucket = get_storage_bucket()

    response = bucket.create_signed_url(
        storage_path,
        expires_in
    )

    return response["signedURL"]


# Delete uploaded files
def delete_media(storage_paths):

    if not storage_paths:
        return

    bucket = get_storage_bucket()

    bucket.remove(storage_paths)