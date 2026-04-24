"""
Endpoint 1 - POST /api/upload
Nhan mot file CSV/PDF/anh, luu vao tmp/, tao session va chay pipeline ngam.
Frontend co the goi endpoint nay nhieu lan dong thoi de xu ly nhieu file.
"""

from __future__ import annotations

import logging
import shutil
import uuid
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, File, HTTPException, UploadFile
from pydantic import BaseModel

from ..session_store import SessionData, set_session, update_session

logger = logging.getLogger(__name__)

router = APIRouter()

_UPLOAD_DIR = Path(__file__).parent.parent.parent.parent / "tmp" / "uploads"
_CSV_EXTS = {".csv"}
_DOCUMENT_EXTS = {".pdf", ".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff", ".tif"}


class UploadResponse(BaseModel):
    job_id: str
    status: str
    message: str
    filename: Optional[str] = None
    file_kind: Optional[str] = None


def _save_upload(file: UploadFile, dest_dir: Path, prefix: str) -> Path:
    suffix = Path(file.filename or "").suffix.lower()
    dest = dest_dir / f"{prefix}{suffix}"
    with dest.open("wb") as f:
        shutil.copyfileobj(file.file, f)
    return dest


def _run_pipeline(job_id: str, csv_path: Optional[str], invoice_path: Optional[str]) -> None:
    """Chay trong background thread sau khi upload."""
    from ...main import main  # lazy import tranh circular

    try:
        logger.info("[Upload] Bat dau pipeline - job_id=%s", job_id)
        result = main(image_path=invoice_path, csv_path=csv_path)
        update_session(job_id, status="done", result=result)
        logger.info("[Upload] Pipeline hoan tat - job_id=%s", job_id)
    except Exception as exc:
        logger.error("[Upload] Pipeline loi - job_id=%s | %s", job_id, exc)
        update_session(job_id, status="error", error=str(exc))


@router.post("/upload", response_model=UploadResponse, status_code=202)
async def upload_files(
    background_tasks: BackgroundTasks,
    file: Optional[UploadFile] = File(None, description="File CSV, PDF hoac anh"),
    csv_file: Optional[UploadFile] = File(None, description="File CSV doanh thu san TMĐT"),
    invoice_file: Optional[UploadFile] = File(None, description="Hoa don / chung tu PDF hoac anh"),
):
    """
    Upload mot file dau vao va khoi dong pipeline.

    Ho tro field moi `file`; van giu `csv_file` va `invoice_file` de tuong thich cu.
    """
    upload = file or csv_file or invoice_file
    if upload is None:
        raise HTTPException(400, "Can chon it nhat mot file CSV, PDF hoac anh.")

    ext = Path(upload.filename or "").suffix.lower()
    if ext in _CSV_EXTS:
        file_kind = "csv"
    elif ext in _DOCUMENT_EXTS:
        file_kind = "document"
    else:
        allowed = sorted(_CSV_EXTS | _DOCUMENT_EXTS)
        raise HTTPException(400, f"Dinh dang '{ext}' khong ho tro. Ho tro: {', '.join(allowed)}")

    job_id = str(uuid.uuid4())
    dest_dir = _UPLOAD_DIR / job_id
    dest_dir.mkdir(parents=True, exist_ok=True)

    saved_path = str(_save_upload(upload, dest_dir, file_kind))
    csv_path: Optional[str] = saved_path if file_kind == "csv" else None
    invoice_path: Optional[str] = saved_path if file_kind == "document" else None

    set_session(SessionData(
        job_id=job_id,
        csv_path=csv_path,
        invoice_path=invoice_path,
        filename=upload.filename,
        file_kind=file_kind,
        status="processing",
    ))
    background_tasks.add_task(_run_pipeline, job_id, csv_path, invoice_path)

    return UploadResponse(
        job_id=job_id,
        status="processing",
        filename=upload.filename,
        file_kind=file_kind,
        message="Pipeline dang chay. Dung job_id de lay ket qua tai cac endpoint 2-4.",
    )
