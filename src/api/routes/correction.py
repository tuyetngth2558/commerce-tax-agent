"""
Endpoint 5 — POST /api/{job_id}/correction
Nhận dữ liệu đã sửa, tính lại thuế, trả kết quả mới ngay (đồng bộ).

Các field có thể sửa (không bắt buộc điền đủ):
    revenue_raw, platform_fees, refunds, industry, period   — từ CSV
    tax_withheld_gtgt, tax_withheld_tncn                    — từ chứng từ khấu trừ

Field output (tax_result, alerts_count, ...) KHÔNG được sửa trực tiếp.
"""

from __future__ import annotations

import logging
from typing import Any, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from ..session_store import get_session, update_session

logger = logging.getLogger(__name__)
router = APIRouter()


# ── Request schema ────────────────────────────────────────────────────────────

class CorrectionBody(BaseModel):
    revenue_raw:        Optional[float] = Field(None, description="Doanh thu gộp (VND)")
    platform_fees:      Optional[float] = Field(None, description="Phí sàn TMĐT (VND)")
    refunds:            Optional[float] = Field(None, description="Hoàn trả / hoàn hàng (VND)")
    industry:           Optional[str]   = Field(None, description="Ngành: goods | services | manufacturing | transport | other")
    period:             Optional[str]   = Field(None, description="Kỳ: YYYY-MM | YYYY-QN | YYYY")
    tax_withheld_gtgt:  Optional[float] = Field(None, description="Thuế GTGT đã khấu trừ (VND)")
    tax_withheld_tncn:  Optional[float] = Field(None, description="Thuế TNCN đã khấu trừ (VND)")


# ── Response schema ───────────────────────────────────────────────────────────

class AlertItem(BaseModel):
    level:   str
    code:    str
    message: str


class ExplanationItem(BaseModel):
    code:               str
    level:              str
    message:            str
    conclusion:         str
    reason:             str
    data_used:          dict[str, Any]
    recommended_action: str


class CorrectionResponse(BaseModel):
    job_id:              str
    changed_fields:      list[str]
    tax_result:          dict[str, Any]
    dashboard:           dict[str, Any]
    alerts:              list[AlertItem]
    alert_explanations:  list[ExplanationItem]


# ── Helpers ───────────────────────────────────────────────────────────────────

def _csv_inputs_from_result(result: dict) -> dict:
    """Tái tạo csv_inputs từ kết quả đã cache."""
    csv_r    = result.get("csv_result") or {}
    csv_data = csv_r.get("data") if isinstance(csv_r.get("data"), dict) else {}
    summary  = csv_data.get("summary") if isinstance(csv_data.get("summary"), dict) else {}
    records  = csv_data.get("records") or []
    first    = records[0] if records else {}

    def _s(col: str) -> float:
        stat = summary.get(col)
        if isinstance(stat, dict):
            return float(stat.get("sum", 0) or 0)
        return 0.0

    return {
        "revenue_raw":       _s("revenue_raw"),
        "platform_fees":     _s("platform_fees"),
        "refunds":           _s("refunds"),
        "industry":          first.get("industry", "other"),
        "period":            first.get("period", "N/A"),
        "found":             True,
        "row_count":         csv_data.get("row_count", 0),
        "seller_id":         first.get("seller_id", "N/A"),
        "platform_name":     first.get("platform_name", "N/A"),
        "tax_withheld_gtgt": 0.0,
        "tax_withheld_tncn": 0.0,
    }


def _ocr_inputs_from_result(result: dict) -> dict:
    """Tái tạo ocr_inputs từ kết quả đã cache."""
    tr = result.get("tax_result") or {}
    return {
        "tax_withheld_gtgt": float(tr.get("tax_withheld_gtgt", 0) or 0),
        "tax_withheld_tncn": float(tr.get("tax_withheld_tncn", 0) or 0),
        "revenue_extracted": 0.0,
        "total_amount":      0.0,
        "confidence":        {},
        "vendor":            "N/A",
        "document_no":       "N/A",
        "issue_date":        "N/A",
        "found":             True,
    }


def _recalculate(
    csv_inputs: dict,
    ocr_inputs: dict,
    changed_fields: list[str],
) -> dict:
    """Tính lại thuế + validation + explain với dữ liệu đã sửa."""
    from ...sub_agent.tax_agent import (
        calculate_tax,
        _build_validation,
        _build_explain_tax,
        _parse_period_months,
    )
    from ...main import _build_alert_explanations, _build_final_tax_output

    period_months     = _parse_period_months(csv_inputs.get("period"))
    tax_withheld_gtgt = ocr_inputs.get("tax_withheld_gtgt", 0.0)
    tax_withheld_tncn = ocr_inputs.get("tax_withheld_tncn", 0.0)

    core = calculate_tax(
        revenue_raw       = csv_inputs["revenue_raw"],
        platform_fees     = csv_inputs["platform_fees"],
        refunds           = csv_inputs["refunds"],
        industry          = csv_inputs["industry"],
        period_months     = period_months,
        tax_withheld_gtgt = tax_withheld_gtgt,
        tax_withheld_tncn = tax_withheld_tncn,
    )

    validation, alerts = _build_validation(csv_inputs, core)

    # Truyền changed_fields vào state giả để kích hoạt case USER_RECALC_AFTER_EDIT
    fake_state: dict = {"changed_fields": changed_fields}
    explain_tax = _build_explain_tax(fake_state, csv_inputs, ocr_inputs, core)

    # Đóng gói đúng format mà _build_final_tax_output + _build_alert_explanations cần
    tax_calc = {
        "tax_result":  core,
        "validation":  validation,
        "alerts":      alerts,
        "explain_tax": explain_tax,
        "dashboard": {
            "alerts_count":     len(alerts),
            "risk_level":       validation["risk_level"],
            "pct_of_threshold": core["pct_of_threshold"],
            "net_revenue":      core["net_revenue"],
            "total_tax_due":    core["total_tax_due"],
        },
    }

    final_output       = _build_final_tax_output(tax_calc)
    alert_explanations = _build_alert_explanations(tax_calc)

    return {
        "tax_result":         final_output.get("tax_result") or {},
        "dashboard":          final_output.get("dashboard") or {},
        "alerts":             alerts,
        "alert_explanations": alert_explanations,
        "explain_tax":        explain_tax,
    }


# ── Endpoint ──────────────────────────────────────────────────────────────────

@router.post("/{job_id}/correction", response_model=CorrectionResponse)
def post_correction(job_id: str, body: CorrectionBody):
    """
    **Sửa dữ liệu và tính lại thuế.**

    Chỉ cần gửi các field muốn sửa (còn lại giữ nguyên từ lần tính trước).

    **Field có thể sửa:**
    | Field | Sửa ở đâu |
    |---|---|
    | `revenue_raw`, `platform_fees`, `refunds`, `industry`, `period` | CSV settlement review |
    | `tax_withheld_gtgt`, `tax_withheld_tncn` | Chứng từ khấu trừ |

    Trả về kết quả thuế, cảnh báo và giải thích đã cập nhật ngay lập tức.
    """
    session = get_session(job_id)
    if session is None:
        raise HTTPException(404, f"Không tìm thấy job_id: '{job_id}'")

    if session.status == "processing":
        raise HTTPException(409, "Pipeline vẫn đang chạy, vui lòng đợi.")

    if session.status == "error":
        raise HTTPException(500, f"Pipeline lỗi: {session.error}")

    result = session.result or {}

    # ── Lấy giá trị gốc từ cache ─────────────────────────────────────────
    csv_inputs = _csv_inputs_from_result(result)
    ocr_inputs = _ocr_inputs_from_result(result)

    # ── Áp dụng các field được sửa ───────────────────────────────────────
    updates       = body.model_dump(exclude_none=True)
    changed_fields = list(updates.keys())

    if not changed_fields:
        raise HTTPException(422, "Không có field nào được cung cấp để sửa.")

    for field_name, value in updates.items():
        if field_name in ("tax_withheld_gtgt", "tax_withheld_tncn"):
            ocr_inputs[field_name] = float(value)
        else:
            csv_inputs[field_name] = value

    logger.info(
        "[Correction] job_id=%s | changed=%s",
        job_id, changed_fields,
    )

    # ── Tính lại ─────────────────────────────────────────────────────────
    recalc = _recalculate(csv_inputs, ocr_inputs, changed_fields)

    # ── Cập nhật session với kết quả mới ─────────────────────────────────
    new_result = {**result, **recalc}
    update_session(job_id, result=new_result, corrections=updates)

    # ── Xây response ─────────────────────────────────────────────────────
    tr    = recalc.get("tax_result") or {}
    dash  = recalc.get("dashboard") or {}
    alerts = [
        AlertItem(
            level   = a.get("level", "N/A"),
            code    = a.get("code", "N/A"),
            message = a.get("message", ""),
        )
        for a in (recalc.get("alerts") or [])
        if isinstance(a, dict)
    ]
    explains = []
    for item in (recalc.get("alert_explanations") or []):
        if not isinstance(item, dict):
            continue
        ex = item.get("explanation") if isinstance(item.get("explanation"), dict) else {}
        explains.append(ExplanationItem(
            code               = item.get("code", "N/A"),
            level              = item.get("level", "N/A"),
            message            = item.get("message", ""),
            conclusion         = ex.get("conclusion", ""),
            reason             = ex.get("reason", ""),
            data_used          = ex.get("data_used") if isinstance(ex.get("data_used"), dict) else {},
            recommended_action = ex.get("recommended_action", ""),
        ))

    return CorrectionResponse(
        job_id             = job_id,
        changed_fields     = changed_fields,
        tax_result         = {
            "net_revenue":        tr.get("net_revenue", 0),
            "annualized_revenue": tr.get("annualized_revenue", 0),
            "gtgt_due":           tr.get("gtgt_due", 0),
            "tncn_due":           tr.get("tncn_due", 0),
            "total_tax_due":      tr.get("total_tax_due", 0),
            "tax_withheld_gtgt":  tr.get("tax_withheld_gtgt", 0),
            "tax_withheld_tncn":  tr.get("tax_withheld_tncn", 0),
        },
        dashboard          = {
            "risk_level":       dash.get("risk_level", "N/A"),
            "pct_of_threshold": dash.get("pct_of_threshold", 0),
            "alerts_count":     dash.get("alerts_count", 0),
        },
        alerts             = alerts,
        alert_explanations = explains,
    )
