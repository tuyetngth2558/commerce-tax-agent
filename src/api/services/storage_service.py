from __future__ import annotations

import os
import logging
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)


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

    # Optional cloud upload: if Google Cloud client/env is unavailable,
    # keep pipeline running and return a local file URI as fallback.
    try:
        from google.cloud import storage  # type: ignore
    except Exception as exc:
        logger.warning("Cloud storage client unavailable (%s). Fallback to local URI.", exc)
        return path.resolve().as_uri()

    try:
        client = storage.Client()
        bucket = client.bucket(_bucket_name())
        blob = bucket.blob(object_name)
        blob.upload_from_filename(str(path))
        return f"gs://{bucket.name}/{object_name}"
    except Exception as exc:
        logger.warning("Cloud storage upload failed (%s). Fallback to local URI.", exc)
        return path.resolve().as_uri()


def upload_bytes_to_storage(
    content: bytes,
    object_name: str,
    content_type: str | None = None,
) -> str:
    if not content:
        raise ValueError("Upload content is empty.")

    try:
        from google.cloud import storage  # type: ignore
    except Exception as exc:
        raise RuntimeError(f"Cloud storage client unavailable: {exc}") from exc

    try:
        client = storage.Client()
        bucket = client.bucket(_bucket_name())
        blob = bucket.blob(object_name)
        blob.upload_from_string(content, content_type=content_type)
        return f"gs://{bucket.name}/{object_name}"
    except Exception as exc:
        raise RuntimeError(f"Cloud storage upload failed: {exc}") from exc


def download_storage_bytes(gs_url: str) -> tuple[bytes, str]:
    if not gs_url.startswith("gs://"):
        raise ValueError("Only gs:// URLs are supported.")

    rest = gs_url[5:]
    bucket_name, _, blob_name = rest.partition("/")
    if not bucket_name or not blob_name:
        raise ValueError("Invalid gs:// URL.")

    try:
        from google.cloud import storage  # type: ignore
    except Exception as exc:
        raise RuntimeError(f"Cloud storage client unavailable: {exc}") from exc

    blob = storage.Client().bucket(bucket_name).blob(blob_name)
    content = blob.download_as_bytes()
    return content, blob.content_type or "application/octet-stream"
