"""
Endpoint 1 — POST /api/upload
Nhận file CSV (bắt buộc) + file hóa đơn PDF/ảnh (tùy chọn).
Lưu file vào tmp/, tạo session, chạy pipeline ngầm.
Trả về job_id.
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
_CSV_EXTS     = {".csv"}
_INVOICE_EXTS = {".pdf", ".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff", ".tif"}


class UploadResponse(BaseModel):
    job_id: str
    status: str
    message: str


def _save_upload(file: UploadFile, dest_dir: Path, job_id: str) -> Path:
    suffix = Path(file.filename or "").suffix.lower()
    dest   = dest_dir / f"{job_id}{suffix}"
    with dest.open("wb") as f:
        shutil.copyfileobj(file.file, f)
    return dest


def _run_pipeline(job_id: str, csv_path: str, invoice_path: Optional[str]) -> None:
    """Chạy trong background thread sau khi upload."""
    from ...main import main  # lazy import tránh circular

    try:
        logger.info("[Upload] Bắt đầu pipeline — job_id=%s", job_id)
        result = main(image_path=invoice_path, csv_path=csv_path)
        update_session(job_id, status="done", result=result)
        logger.info("[Upload] Pipeline hoàn tất — job_id=%s", job_id)
    except Exception as exc:
        logger.error("[Upload] Pipeline lỗi — job_id=%s | %s", job_id, exc)
        update_session(job_id, status="error", error=str(exc))


@router.post("/upload", response_model=UploadResponse, status_code=202)
async def upload_files(
    background_tasks: BackgroundTasks,
    csv_file: UploadFile      = File(...,  description="File CSV doanh thu sàn TMĐT (bắt buộc)"),
    invoice_file: Optional[UploadFile] = File(None, description="Hóa đơn / chứng từ PDF hoặc ảnh (tùy chọn)"),
):
    """
    **Upload file đầu vào và khởi động pipeline.**

    - `csv_file` (required): file CSV doanh thu từ sàn TMĐT.
    - `invoice_file` (optional): hóa đơn khấu trừ dạng PDF hoặc ảnh.

    Trả về `job_id` để dùng cho các endpoint tiếp theo.
    Pipeline chạy ngầm; dùng các endpoint 2–4 để lấy kết quả.
    """
    # ── Kiểm tra định dạng CSV ────────────────────────────────────────────
    csv_ext = Path(csv_file.filename or "").suffix.lower()
    if csv_ext not in _CSV_EXTS:
        raise HTTPException(400, f"csv_file phải là .csv (nhận: '{csv_ext}')")

    # ── Kiểm tra định dạng hóa đơn ───────────────────────────────────────
    if invoice_file:
        inv_ext = Path(invoice_file.filename or "").suffix.lower()
        if inv_ext not in _INVOICE_EXTS:
            raise HTTPException(
                400,
                f"invoice_file phải là PDF hoặc ảnh "
                f"({', '.join(sorted(_INVOICE_EXTS))}). Nhận: '{inv_ext}'"
            )

    # ── Lưu file ──────────────────────────────────────────────────────────
    job_id   = str(uuid.uuid4())
    dest_dir = _UPLOAD_DIR / job_id
    dest_dir.mkdir(parents=True, exist_ok=True)

    csv_path     = str(_save_upload(csv_file, dest_dir, "csv"))
    invoice_path: Optional[str] = None
    if invoice_file:
        invoice_path = str(_save_upload(invoice_file, dest_dir, "invoice"))

    # ── Tạo session + chạy pipeline ngầm ─────────────────────────────────
    set_session(SessionData(
        job_id       = job_id,
        csv_path     = csv_path,
        invoice_path = invoice_path,
        status       = "processing",
    ))
    background_tasks.add_task(_run_pipeline, job_id, csv_path, invoice_path)

    return UploadResponse(
        job_id  = job_id,
        status  = "processing",
        message = "Pipeline đang chạy. Dùng job_id để lấy kết quả tại các endpoint 2–4.",
    )
