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

from ..session_store import SessionData, delete_session, set_session, update_session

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
    csv_filename: Optional[str] = None
    invoice_filename: Optional[str] = None


class DeleteUploadResponse(BaseModel):
    job_id: str
    status: str
    message: str


def _save_upload(file: UploadFile, dest_dir: Path, prefix: str) -> Path:
    suffix = Path(file.filename or "").suffix.lower()
    dest = dest_dir / f"{prefix}{suffix}"
    with dest.open("wb") as f:
        shutil.copyfileobj(file.file, f)
    return dest


def _kind_for_upload(upload: UploadFile) -> str:
    ext = Path(upload.filename or "").suffix.lower()
    if ext in _CSV_EXTS:
        return "csv"
    if ext in _DOCUMENT_EXTS:
        return "document"
    allowed = sorted(_CSV_EXTS | _DOCUMENT_EXTS)
    raise HTTPException(400, f"Dinh dang '{ext}' khong ho tro. Ho tro: {', '.join(allowed)}")


def _run_pipeline(job_id: str, csv_path: Optional[str], invoice_path: Optional[str]) -> None:
    """Chay trong background thread sau khi upload."""
    from ...io_encoding import ensure_stdio_utf8

    ensure_stdio_utf8()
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
    job_id = str(uuid.uuid4())
    dest_dir = _UPLOAD_DIR / job_id
    dest_dir.mkdir(parents=True, exist_ok=True)
    csv_path: Optional[str] = None
    invoice_path: Optional[str] = None
    file_kind: Optional[str] = None
    filename: Optional[str] = None
    csv_filename: Optional[str] = None
    invoice_filename: Optional[str] = None

    # Legacy single-field mode: FE gui qua `file`.
    if file is not None:
        ext = Path(file.filename or "").suffix.lower()
        if ext in _CSV_EXTS:
            file_kind = "csv"
            filename = file.filename
            csv_filename = file.filename
            csv_path = str(_save_upload(file, dest_dir, "csv"))
        elif ext in _DOCUMENT_EXTS:
            file_kind = "document"
            filename = file.filename
            invoice_filename = file.filename
            invoice_path = str(_save_upload(file, dest_dir, "document"))
        else:
            allowed = sorted(_CSV_EXTS | _DOCUMENT_EXTS)
            raise HTTPException(400, f"Dinh dang '{ext}' khong ho tro. Ho tro: {', '.join(allowed)}")
    else:
        # Preferred mode: gui dang `csv_file` + `invoice_file` cung 1 request.
        if csv_file is None and invoice_file is None:
            raise HTTPException(400, "Can chon it nhat mot file CSV, PDF hoac anh.")

        if csv_file is not None:
            csv_ext = Path(csv_file.filename or "").suffix.lower()
            if csv_ext not in _CSV_EXTS:
                raise HTTPException(400, f"csv_file phai la .csv (nhan: '{csv_ext}')")
            csv_filename = csv_file.filename
            csv_path = str(_save_upload(csv_file, dest_dir, "csv"))

        if invoice_file is not None:
            doc_ext = Path(invoice_file.filename or "").suffix.lower()
            if doc_ext not in _DOCUMENT_EXTS:
                allowed_docs = ", ".join(sorted(_DOCUMENT_EXTS))
                raise HTTPException(400, f"invoice_file phai la mot trong: {allowed_docs} (nhan: '{doc_ext}')")
            invoice_filename = invoice_file.filename
            invoice_path = str(_save_upload(invoice_file, dest_dir, "document"))

        if csv_path and invoice_path:
            file_kind = "bundle"
            filename = f"{csv_file.filename} + {invoice_file.filename}"
        elif csv_path:
            file_kind = "csv"
            filename = csv_file.filename if csv_file else None
        else:
            file_kind = "document"
            filename = invoice_file.filename if invoice_file else None

    set_session(SessionData(
        job_id=job_id,
        csv_path=csv_path,
        invoice_path=invoice_path,
        filename=filename,
        file_kind=file_kind,
        status="processing",
    ))
    background_tasks.add_task(_run_pipeline, job_id, csv_path, invoice_path)

    return UploadResponse(
        job_id=job_id,
        status="processing",
        filename=filename,
        file_kind=file_kind,
        csv_filename=csv_filename,
        invoice_filename=invoice_filename,
        message="Pipeline dang chay. Dung job_id de lay ket qua tai cac endpoint 2-4.",
    )


@router.delete("/upload/{job_id}", response_model=DeleteUploadResponse)
def delete_upload(job_id: str):
    session = delete_session(job_id)
    upload_dir = _UPLOAD_DIR / job_id

    if session is None and not upload_dir.exists():
        raise HTTPException(404, f"Khong tim thay job_id: '{job_id}'")

    if upload_dir.exists():
        shutil.rmtree(upload_dir)

    logger.info("[Upload] Da xoa upload/session - job_id=%s", job_id)
    return DeleteUploadResponse(
        job_id=job_id,
        status="deleted",
        message="Da xoa file upload va session lien quan.",
    )
