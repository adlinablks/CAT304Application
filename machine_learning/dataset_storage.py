
import os

from pathlib import Path
from functools import lru_cache
from dotenv import load_dotenv
from supabase import create_client


# Project directory
PROJECT_DIR = Path(__file__).resolve().parents[1]

# Load environment variables
load_dotenv(PROJECT_DIR / ".env")


# Supabase bucket for flood candidate datasets
BUCKET_NAME = "flood-datasets"


# Connect to Supabase
@lru_cache(maxsize=1)
def get_supabase_client():

    supabase_url = os.getenv("SUPABASE_URL")
    secret_key = os.getenv("SUPABASE_SECRET_KEY")

    if not supabase_url or not secret_key:
        raise ValueError(
            "Supabase Storage credentials are missing"
        )

    return create_client(
        supabase_url,
        secret_key
    )


# Access the private flood dataset bucket
def get_dataset_bucket():

    client = get_supabase_client()

    return client.storage.from_(BUCKET_NAME)


# Upload a candidate file
def upload_candidate_file(
    file_path,
    version_id,
    filename
):

    file_path = Path(file_path)

    if not file_path.is_file():
        raise FileNotFoundError(
            "Candidate file not found"
        )

    storage_path = f"{version_id}/{filename}"

    content_type = "application/octet-stream"

    if filename.endswith(".csv"):
        content_type = "text/csv"

    elif filename.endswith(".json"):
        content_type = "application/json"

    bucket = get_dataset_bucket()

    with open(file_path, "rb") as file:

        bucket.upload(
            path=storage_path,
            file=file.read(),
            file_options={
                "content-type": content_type,
                "upsert": "true"
            }
        )

    return storage_path


# Download a candidate file
def download_candidate_file(
    version_id,
    filename,
    destination_path
):

    storage_path = f"{version_id}/{filename}"

    bucket = get_dataset_bucket()

    file_data = bucket.download(storage_path)

    destination_path = Path(destination_path)

    destination_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with open(destination_path, "wb") as file:

        file.write(file_data)

    return destination_path


# Retrieve candidate dataset version folders
def list_candidate_version_ids():

    bucket = get_dataset_bucket()

    version_ids = []

    offset = 0
    limit = 100

    while True:

        folders = bucket.list(
            path="",
            options={
                "limit": limit,
                "offset": offset
            }
        )

        if not folders:
            break

        for folder in folders:

            name = folder.get("name", "")

            if name.startswith("DS-"):
                version_ids.append(name)

        if len(folders) < limit:
            break

        offset += limit

    return version_ids
