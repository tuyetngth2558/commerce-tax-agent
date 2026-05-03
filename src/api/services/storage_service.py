from __future__ import annotations

import os
from pathlib import Path
from typing import Optional


def _bucket_name() -> str:
    for name in ("GCS_BUCKET_NAME", "GOOGLE_CLOUD_STORAGE_BUCKET", "STORAGE_BUCKET"):
        value = os.getenv(name, "").strip()
        if value:
            return value
    raise RuntimeError(
        "Missing storage bucket env. Set GCS_BUCKET_NAME, GOOGLE_CLOUD_STORAGE_BUCKET, or STORAGE_BUCKET."
    )


def upload_file_to_storage(local_path: Optional[str], object_name: str) -> Optional[str]:
    if not local_path:
        return None
    path = Path(local_path)
    if not path.is_file():
        raise FileNotFoundError(f"Upload file not found: {local_path}")

    from google.cloud import storage

    client = storage.Client()
    bucket = client.bucket(_bucket_name())
    blob = bucket.blob(object_name)
    blob.upload_from_filename(str(path))
    return f"gs://{bucket.name}/{object_name}"
