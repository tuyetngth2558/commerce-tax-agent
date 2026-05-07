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
    # Lỗi tổng pipeline (OCR/CSV) — hiển thị khi OCR không trích xuất được
    errors:     list[str] = []


@router.get("/{job_id}/extraction", response_model=ExtractionResponse)
def get_extraction(job_id: str):
    """
    **Kết quả trích xuất dữ liệu.**

    Trả về:
    - `csv_result`: ngành, doanh thu gộp, phí sàn, hoàn trả từ file CSV.
    - `ocr_result`: chứng từ khấu trừ TMĐT — doanh thu trên CT, thuế GTGT/TNCN/tổng khấu trừ, số/ký hiệu, bên phát hành.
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
    pipe_errors = [str(e) for e in (result.get("errors") or []) if e]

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

    def _num(d: dict, *keys: str) -> float:
        for k in keys:
            v = d.get(k)
            if v is None or v == "N/A":
                continue
            try:
                return float(str(v).replace(",", "").strip())
            except (TypeError, ValueError):
                continue
        return 0.0

    # ── OCR: schema chứng từ khấu trừ TMĐT (đối soát doanh thu + thuế) ────
    ocr_clean: Optional[dict] = None
    has_ocr_worker = isinstance(ocr_r, dict) and ocr_r.get("source") == "image_ocr"
    if has_ocr_worker:
        ocr_data = ocr_r.get("data") if isinstance(ocr_r.get("data"), dict) else {}
        rev = _num(ocr_data, "revenue_reported", "revenue", "subtotal")
        wg = _num(ocr_data, "withheld_gtgt", "vat_tax", "vat_amount")
        wt = _num(ocr_data, "withheld_tncn", "pit_tax", "pit_amount")
        wtot = _num(ocr_data, "withheld_total", "total_tax")
        if wtot <= 0 and (wg > 0 or wt > 0):
            wtot = wg + wt
        warn_outer = ocr_r.get("warnings") if isinstance(ocr_r.get("warnings"), list) else []
        warn_data = ocr_data.get("warnings") if isinstance(ocr_data.get("warnings"), list) else []
        merged_warn = [str(x) for x in (list(warn_outer) + list(warn_data)) if x]
        ocr_clean = {
            "document_type":        ocr_data.get("document_type", "N/A"),
            "document_no":            ocr_data.get("document_no", ocr_data.get("invoice_number", "N/A")),
            "symbol":                 ocr_data.get("symbol", ocr_data.get("invoice_symbol", "N/A")),
            "issuer_name":            ocr_data.get("issuer_name") or ocr_data.get("withholding_org_name") or ocr_data.get("vendor", "N/A"),
            "issuer_tax_code":        ocr_data.get("issuer_tax_code") or ocr_data.get("withholding_org_tax_code") or ocr_data.get("vendor_tax_code", "N/A"),
            "taxpayer_name":          ocr_data.get("taxpayer_name") or ocr_data.get("seller_name", "N/A"),
            "taxpayer_tax_code":      ocr_data.get("taxpayer_tax_code") or ocr_data.get("seller_tax_code", "N/A"),
            "issue_date":             ocr_data.get("issue_date", ocr_data.get("date", "N/A")),
            "withholding_org_tax_code": ocr_data.get("withholding_org_tax_code", "N/A"),
            "revenue_reported":       rev,
            "withheld_gtgt":          wg,
            "withheld_tncn":          wt,
            "withheld_total":         wtot,
            "total":                  _num(ocr_data, "total"),
            "industry_rows":          ocr_data.get("industry_rows") if isinstance(ocr_data.get("industry_rows"), list) else [],
            "is_valid":               bool(ocr_r.get("is_valid")),
            "warnings":               merged_warn,
        }

    return ExtractionResponse(
        job_id     = job_id,
        status     = "done",
        csv_result = csv_clean,
        ocr_result = ocr_clean,
        errors     = pipe_errors,
    )
