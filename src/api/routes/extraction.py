"""
Endpoint 2 — GET /api/{job_id}/extraction
Trả về kết quả sau bước trích xuất: CSV và OCR.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any, Optional

from ..session_store import get_session

router = APIRouter()


class ExtractionResponse(BaseModel):
    job_id:     str
    status:     str
    csv_result: Optional[dict[str, Any]] = None
    ocr_result: Optional[dict[str, Any]] = None


@router.get("/{job_id}/extraction", response_model=ExtractionResponse)
def get_extraction(job_id: str):
    """
    **Kết quả trích xuất dữ liệu.**

    Trả về:
    - `csv_result`: ngành, doanh thu gộp, phí sàn, hoàn trả từ file CSV.
    - `ocr_result`: tổng tiền, ngày, mã số thuế từ hóa đơn/chứng từ (nếu có).
    - `status`: `processing` nếu pipeline vẫn đang chạy.
    """
    session = get_session(job_id)
    if session is None:
        raise HTTPException(404, f"Không tìm thấy job_id: '{job_id}'")

    if session.status == "processing":
        return ExtractionResponse(job_id=job_id, status="processing")

    if session.status == "error":
        raise HTTPException(500, f"Pipeline lỗi: {session.error}")

    result = session.result or {}
    csv_r  = result.get("csv_result") or {}
    ocr_r  = result.get("ocr_result") or {}

    # ── Làm gọn CSV: chỉ giữ các trường cần thiết ────────────────────────
    csv_data    = csv_r.get("data") if isinstance(csv_r.get("data"), dict) else {}
    csv_summary = csv_data.get("summary") if isinstance(csv_data.get("summary"), dict) else {}
    records     = csv_data.get("records") or []
    first       = records[0] if records else {}

    def _sum(col: str) -> float:
        stat = csv_summary.get(col)
        if isinstance(stat, dict):
            return float(stat.get("sum", 0) or 0)
        return 0.0

    csv_clean = {
        "row_count":     csv_data.get("row_count", 0),
        "industry":      first.get("industry", "N/A"),
        "period":        first.get("period", "N/A"),
        "platform_name": first.get("platform_name", "N/A"),
        "revenue_raw":   _sum("revenue_raw"),
        "platform_fees": _sum("platform_fees"),
        "refunds":       _sum("refunds"),
    }

    # ── Làm gọn OCR: chỉ giữ 3 trường yêu cầu ───────────────────────────
    ocr_clean: Optional[dict] = None
    if ocr_r:
        ocr_data = ocr_r.get("data") if isinstance(ocr_r.get("data"), dict) else {}
        try:
            total = float(ocr_data.get("total") or 0)
        except (TypeError, ValueError):
            total = 0.0
        ocr_clean = {
            "total":                total,
            "issue_date":           ocr_data.get("issue_date", "N/A"),
            "withholding_org_tax_code": ocr_data.get("withholding_org_tax_code", "N/A"),
            "is_valid":             bool(ocr_r.get("is_valid")),
        }

    return ExtractionResponse(
        job_id     = job_id,
        status     = "done",
        csv_result = csv_clean,
        ocr_result = ocr_clean,
    )
