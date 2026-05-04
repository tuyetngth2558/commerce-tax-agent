"""
Endpoint 5 - POST /api/{job_id}/correction
Accept UI-style edits and recalculate tax synchronously.
"""
from __future__ import annotations

import logging
from copy import deepcopy
from typing import Any, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from ..session_store import get_session, update_session
from ..ui_contract import build_dashboard_payload

logger = logging.getLogger(__name__)
router = APIRouter()

class CorrectionBody(BaseModel):
    revenue_raw:        Optional[float] = Field(None, description="Doanh thu gop (VND)")
    platform_fees:      Optional[float] = Field(None, description="Phi san TMDT (VND)")
    refunds:            Optional[float] = Field(None, description="Hoan tra / hoan hang (VND)")
    industry:           Optional[str]   = Field(None, description="goods | services | manufacturing | transport | other")
    period:             Optional[str]   = Field(None, description="YYYY-MM | YYYY-QN | YYYY")
    tax_withheld_gtgt:  Optional[float] = Field(None, description="Thue GTGT da khau tru (VND)")
    tax_withheld_tncn:  Optional[float] = Field(None, description="Thue TNCN da khau tru (VND)")
    total_amount:       Optional[float] = Field(None, description="Tong tien hoa don / VLM value (VND)")
    issue_date:         Optional[str]   = Field(None, description="Ngay hoa don (YYYY-MM-DD)")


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
    ocr_result:          dict[str, Any]


def _safe_float(value: Any, default: float = 0.0) -> float:
    try:
        if value is None:
            return default
        return float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return default


def _ocr_field_float(ocr_data: dict[str, Any], tr: dict[str, Any], ocr_keys: tuple[str, ...], tr_key: str) -> float:
    for k in ocr_keys:
        if k in ocr_data:
            v = ocr_data[k]
            if v not in (None, "", "N/A"):
                return _safe_float(v, 0.0)
    return _safe_float(tr.get(tr_key), 0.0)


def _csv_inputs_from_result(result: dict[str, Any]) -> dict[str, Any]:
    from ...sub_agent.tax_agent import aggregate_csv_inputs_for_correction

    csv_r = result.get("csv_result") or {}
    csv_data = csv_r.get("data") if isinstance(csv_r.get("data"), dict) else {}
    return aggregate_csv_inputs_for_correction(csv_data)


def _ocr_inputs_from_result(result: dict[str, Any]) -> dict[str, Any]:
    ocr_r = result.get("ocr_result") or {}
    ocr_data = ocr_r.get("data") if isinstance(ocr_r.get("data"), dict) else {}
    tr = result.get("tax_result") or {}
    return {
        "tax_withheld_gtgt": _ocr_field_float(ocr_data, tr, ("vat_tax", "vat_amount"), "tax_withheld_gtgt"),
        "tax_withheld_tncn": _ocr_field_float(ocr_data, tr, ("pit_tax", "pit_amount"), "tax_withheld_tncn"),
        "revenue_extracted": _safe_float(ocr_data.get("revenue") or ocr_data.get("subtotal"), 0.0),
        "total_amount": _safe_float(ocr_data.get("total"), 0.0),
        "confidence": ocr_data.get("confidence") if isinstance(ocr_data.get("confidence"), dict) else {},
        "vendor": ocr_data.get("withholding_org_name") or ocr_data.get("vendor", "N/A"),
        "document_no": ocr_data.get("document_no") or ocr_data.get("invoice_number", "N/A"),
        "issue_date": ocr_data.get("issue_date") or ocr_data.get("date", "N/A"),
        "document_type": ocr_data.get("document_type") or "N/A",
        "withholding_org_tax_code": ocr_data.get("withholding_org_tax_code") or ocr_data.get("vendor_tax_code") or "N/A",
        "seller_tax_code": ocr_data.get("seller_tax_code") or "N/A",
        "doc_type": ocr_data.get("doc_type") or "N/A",
        "extraction_quality": ocr_data.get("extraction_quality") or "N/A",
        "found": bool(ocr_data),
    }


def _apply_ui_correction(
    updates: dict[str, Any],
    csv_inputs: dict[str, Any],
    ocr_inputs: dict[str, Any],
) -> None:
    if "total_amount" in updates:
        old_total = _safe_float(ocr_inputs.get("total_amount"), 0.0)
        new_total = _safe_float(updates["total_amount"], 0.0)
        delta = new_total - old_total

        ocr_inputs["total_amount"] = new_total
        ocr_inputs["revenue_extracted"] = new_total

        # UI correction drawer currently edits VLM total and expects tax preview to change.
        if "revenue_raw" not in updates:
            csv_inputs["revenue_raw"] = max(0.0, _safe_float(csv_inputs.get("revenue_raw"), 0.0) + delta)

    if "issue_date" in updates and updates["issue_date"]:
        ocr_inputs["issue_date"] = updates["issue_date"]

    for field_name, value in updates.items():
        if field_name in ("tax_withheld_gtgt", "tax_withheld_tncn"):
            ocr_inputs[field_name] = _safe_float(value, 0.0)
        elif field_name in ("revenue_raw", "platform_fees", "refunds", "industry", "period"):
            csv_inputs[field_name] = value


def _recalculate(
    csv_inputs: dict[str, Any],
    ocr_inputs: dict[str, Any],
    changed_fields: list[str],
) -> dict[str, Any]:
    from ...compliance_score import compute_compliance_score
    from ...main import _build_alert_explanations, _build_final_tax_output
    from ...sub_agent.tax_agent import (
        _build_explain_tax,
        _build_validation,
        _count_missing_required_fields,
        _parse_period_months,
        _reconciliation_discrepancy_ratio,
        _vlm_needs_confirmation,
        _withholding_offset_eligible,
        calculate_tax,
    )

    explicit_wh = any(k in changed_fields for k in ("tax_withheld_gtgt", "tax_withheld_tncn"))
    if explicit_wh:
        tax_withheld_gtgt = _safe_float(ocr_inputs.get("tax_withheld_gtgt"), 0.0)
        tax_withheld_tncn = _safe_float(ocr_inputs.get("tax_withheld_tncn"), 0.0)
    elif _withholding_offset_eligible(ocr_inputs):
        tax_withheld_gtgt = _safe_float(ocr_inputs.get("tax_withheld_gtgt"), 0.0)
        tax_withheld_tncn = _safe_float(ocr_inputs.get("tax_withheld_tncn"), 0.0)
    else:
        tax_withheld_gtgt = 0.0
        tax_withheld_tncn = 0.0

    period_months = _parse_period_months(csv_inputs.get("period"))
    core = calculate_tax(
        revenue_raw=csv_inputs["revenue_raw"],
        platform_fees=csv_inputs["platform_fees"],
        refunds=csv_inputs["refunds"],
        industry=csv_inputs["industry"],
        period_months=period_months,
        tax_withheld_gtgt=tax_withheld_gtgt,
        tax_withheld_tncn=tax_withheld_tncn,
    )

    validation, alerts = _build_validation(csv_inputs, core, ocr_inputs)
    explain_tax = _build_explain_tax({"changed_fields": changed_fields}, csv_inputs, ocr_inputs, core)

    missing_req = _count_missing_required_fields(csv_inputs, ocr_inputs)
    vlm_confirm = _vlm_needs_confirmation(ocr_inputs)
    disc_ratio = _reconciliation_discrepancy_ratio(csv_inputs, ocr_inputs, float(core.get("net_revenue") or 0))
    compliance = compute_compliance_score(
        missing_required_fields=missing_req,
        vlm_needs_confirmation=vlm_confirm,
        discrepancy_ratio=disc_ratio,
        annualized_revenue=float(core.get("annualized_revenue") or 0),
        correction_count_last_30d=0,
        days_since_last_upload=0,
    )

    tax_calc = {
        "tax_result": core,
        "validation": validation,
        "alerts": alerts,
        "explain_tax": explain_tax,
        "dashboard": {
            "alerts_count": len(alerts),
            "risk_level": validation["risk_level"],
            "pct_of_threshold": core["pct_of_threshold"],
            "net_revenue": core["net_revenue"],
            "total_tax_due": core["total_tax_due"],
            "compliance_score": compliance["score"],
            "compliance_band": compliance["band"],
            "compliance_label_vi": compliance["label_vi"],
            "compliance_penalties": compliance["penalties"],
            "compliance_inputs": compliance["inputs"],
        },
    }

    final_output = _build_final_tax_output(tax_calc)
    alert_explanations = _build_alert_explanations(tax_calc)
    final_dashboard = dict(final_output.get("dashboard") or {})
    final_dashboard.update({
        "risk_level": validation["risk_level"],
        "pct_of_threshold": core["pct_of_threshold"],
    })
    return {
        "tax_result": final_output.get("tax_result") or {},
        "dashboard": final_dashboard,
        "alerts": alerts,
        "alert_explanations": alert_explanations,
    }


def _update_result_cache(
    result: dict[str, Any],
    updates: dict[str, Any],
    recalc: dict[str, Any],
    csv_inputs: dict[str, Any],
    ocr_inputs: dict[str, Any],
) -> dict[str, Any]:
    new_result = deepcopy(result)
    new_result["tax_result"] = recalc.get("tax_result") or {}
    new_result["dashboard"] = recalc.get("dashboard") or {}
    new_result["alerts"] = recalc.get("alerts") or []
    new_result["alert_explanations"] = recalc.get("alert_explanations") or []

    if isinstance(new_result.get("ocr_result"), dict):
        ocr_result = deepcopy(new_result["ocr_result"])
        ocr_data = ocr_result.get("data") if isinstance(ocr_result.get("data"), dict) else {}
        if "total_amount" in updates:
            ocr_data["total"] = _safe_float(ocr_inputs.get("total_amount"), 0.0)
            ocr_data["revenue"] = _safe_float(ocr_inputs.get("revenue_extracted"), 0.0)
            ocr_data["subtotal"] = _safe_float(ocr_inputs.get("revenue_extracted"), 0.0)
        if "issue_date" in updates:
            ocr_data["issue_date"] = ocr_inputs.get("issue_date", "N/A")
            ocr_data["date"] = ocr_inputs.get("issue_date", "N/A")
        ocr_result["data"] = ocr_data
        new_result["ocr_result"] = ocr_result

    if isinstance(new_result.get("csv_result"), dict):
        csv_result = deepcopy(new_result["csv_result"])
        csv_data = csv_result.get("data") if isinstance(csv_result.get("data"), dict) else {}
        summary = csv_data.get("summary") if isinstance(csv_data.get("summary"), dict) else {}
        records = csv_data.get("records") if isinstance(csv_data.get("records"), list) else []
        for key in ("revenue_raw", "platform_fees", "refunds"):
            if key in updates and isinstance(summary.get(key), dict):
                summary[key]["sum"] = _safe_float(csv_inputs.get(key), 0.0)
        if records:
            first = dict(records[0])
            for key in ("industry", "period"):
                if key in updates:
                    first[key] = csv_inputs.get(key)
            records[0] = first
        csv_data["summary"] = summary
        csv_data["records"] = records
        csv_result["data"] = csv_data
        new_result["csv_result"] = csv_result

    return new_result


@router.post("/{job_id}/correction", response_model=CorrectionResponse)
def post_correction(job_id: str, body: CorrectionBody):
    session = get_session(job_id)
    if session is None:
        raise HTTPException(404, f"Khong tim thay job_id: '{job_id}'")

    if session.status == "processing":
        raise HTTPException(409, "Pipeline van dang chay, vui long doi.")

    if session.status == "error":
        raise HTTPException(500, f"Pipeline loi: {session.error}")

    result = session.result or {}
    csv_inputs = _csv_inputs_from_result(result)
    ocr_inputs = _ocr_inputs_from_result(result)

    updates = body.model_dump(exclude_none=True)
    changed_fields = list(updates.keys())
    if not changed_fields:
        raise HTTPException(422, "Khong co field nao duoc cung cap de sua.")

    _apply_ui_correction(updates, csv_inputs, ocr_inputs)

    logger.info("[Correction] job_id=%s | changed=%s", job_id, changed_fields)
    recalc = _recalculate(csv_inputs, ocr_inputs, changed_fields)
    new_result = _update_result_cache(result, updates, recalc, csv_inputs, ocr_inputs)
    update_session(job_id, result=new_result, corrections=updates)

    tr = recalc.get("tax_result") or {}
    dash = recalc.get("dashboard") or {}
    raw_alerts = [a for a in (recalc.get("alerts") or []) if isinstance(a, dict)]
    alerts = [
        AlertItem(
            level=a.get("level", "N/A"),
            code=a.get("code", "N/A"),
            message=a.get("message", ""),
        )
        for a in raw_alerts
    ]

    explains: list[ExplanationItem] = []
    for item in (recalc.get("alert_explanations") or []):
        if not isinstance(item, dict):
            continue
        ex = item.get("explanation") if isinstance(item.get("explanation"), dict) else {}
        explains.append(ExplanationItem(
            code=item.get("code", "N/A"),
            level=item.get("level", "N/A"),
            message=item.get("message", ""),
            conclusion=ex.get("conclusion", ""),
            reason=ex.get("reason", ""),
            data_used=ex.get("data_used") if isinstance(ex.get("data_used"), dict) else {},
            recommended_action=ex.get("recommended_action", ""),
        ))

    return CorrectionResponse(
        job_id=job_id,
        changed_fields=changed_fields,
        tax_result={
            "net_revenue": tr.get("net_revenue", 0),
            "annualized_revenue": tr.get("annualized_revenue", 0),
            "gtgt_due": tr.get("gtgt_due", 0),
            "tncn_due": tr.get("tncn_due", 0),
            "total_tax_due": tr.get("total_tax_due", 0),
            "tax_withheld_gtgt": tr.get("tax_withheld_gtgt", 0),
            "tax_withheld_tncn": tr.get("tax_withheld_tncn", 0),
        },
        dashboard=build_dashboard_payload(tr, dash, raw_alerts),
        alerts=alerts,
        alert_explanations=explains,
        ocr_result={
            "total": _safe_float(ocr_inputs.get("total_amount"), 0.0),
            "issue_date": ocr_inputs.get("issue_date", "N/A"),
            "review_value": _safe_float(ocr_inputs.get("total_amount"), 0.0),
        },
    )
