"""
Tax Agent — Tính thuế GTGT + TNCN cho hộ kinh doanh TMĐT Việt Nam.

Nguồn logic: src/sub_agent/tax.md
Input : AgentState.worker_results (csv_extractor + image_ocr)
Output: AgentState.tax_result     (tax_result + validation + alerts + dashboard)
"""

from __future__ import annotations

import logging
from typing import Any, Optional

from langgraph.graph import END

from ..agentState import AgentState

logger = logging.getLogger(__name__)


# ══════════════════════════════════════════════════════════════════════════════
# 1. Bảng thuế suất theo nhóm ngành (tax.md §3)
# ══════════════════════════════════════════════════════════════════════════════

_INDUSTRY_RATES: dict[str, dict] = {
    "goods": {
        "gtgt_rate": 0.01,
        "tncn_rate": 0.005,
        "label": "Phân phối / cung cấp hàng hóa",
    },
    "services": {
        "gtgt_rate": 0.05,
        "tncn_rate": 0.02,
        "label": "Dịch vụ (không bao thầu nguyên vật liệu)",
    },
    "manufacturing": {
        "gtgt_rate": 0.03,
        "tncn_rate": 0.015,
        "label": "Sản xuất / dịch vụ gắn hàng hóa / xây dựng có bao thầu NVL",
    },
    "transport": {
        "gtgt_rate": 0.03,
        "tncn_rate": 0.015,
        "label": "Vận tải",
    },
    "other": {
        "gtgt_rate": 0.02,
        "tncn_rate": 0.01,
        "label": "Hoạt động kinh doanh khác",
    },
}

# Chuẩn hoá tên ngành về internal key
_INDUSTRY_ALIASES: dict[str, str] = {
    "goods":          "goods",
    "hang_hoa":       "goods",
    "hanghoa":        "goods",
    "distribution":   "goods",
    "retail":         "goods",
    "services":       "services",
    "dich_vu":        "services",
    "dichvu":         "services",
    "service":        "services",
    "manufacturing":  "manufacturing",
    "san_xuat":       "manufacturing",
    "sanxuat":        "manufacturing",
    "transport":      "transport",
    "van_tai":        "transport",
    "vantai":         "transport",
}

# Ngưỡng doanh thu năm 500 triệu VND
_THRESHOLD_ANNUAL: int = 500_000_000

# Tỷ lệ cảnh báo (% của ngưỡng)
_PCT_APPROACHING: float = 80.0   # CONFIRM: >= 80% ngưỡng
_REFUND_RATE_WARN: float = 0.30  # WARNING: hoàn trả > 30% doanh thu gộp
_FEE_RATE_CONFIRM: float = 0.10  # CONFIRM: phí sàn > 10% doanh thu gộp


# ══════════════════════════════════════════════════════════════════════════════
# 2. Helpers
# ══════════════════════════════════════════════════════════════════════════════

def _safe_float(v: Any, default: float = 0.0) -> float:
    try:
        if v is None or str(v).strip() in ("", "N/A", "n/a"):
            return default
        return float(str(v).replace(",", "").replace(".", "").strip()
                     if str(v).count(".") > 1
                     else str(v).replace(",", "").strip())
    except (TypeError, ValueError):
        return default


def _r2(v: float) -> float:
    return round(v, 2)


def _normalize_industry(raw: Any) -> str:
    if not raw:
        return "other"
    key = str(raw).lower().strip().replace(" ", "_")
    return _INDUSTRY_ALIASES.get(key, "other")


def _parse_period_months(period_str: Optional[str]) -> int:
    """
    Chuyển chuỗi period thành số tháng:
      "2026-04"  → 1   "2026-Q1"  → 3   "2026"     → 12   None       → 1
    """
    if not period_str:
        return 1
    s = str(period_str).strip()
    if len(s) == 7 and s[4] == "-" and s[5:].isdigit():
        return 1
    if "Q" in s.upper() or "q" in s:
        return 3
    if len(s) == 4 and s.isdigit():
        return 12
    return 1


# ══════════════════════════════════════════════════════════════════════════════
# 3. Trích xuất dữ liệu từ AgentState
# ══════════════════════════════════════════════════════════════════════════════

def _extract_csv_inputs(state: AgentState) -> dict:
    """
    Đọc kết quả csv_extractor từ worker_results.
    Trả về aggregated totals + metadata từ dòng đầu tiên.
    """
    out: dict[str, Any] = {
        "seller_id":        "N/A",
        "period":           "N/A",
        "industry":         "other",
        "platform_name":    "N/A",
        "revenue_raw":      0.0,
        "platform_fees":    0.0,
        "refunds":          0.0,
        "tax_withheld_gtgt": 0.0,
        "tax_withheld_tncn": 0.0,
        "row_count":        0,
        "found":            False,
    }

    for result in (state.get("worker_results") or []):
        if not isinstance(result, dict) or result.get("source") != "csv_extractor":
            continue

        data    = result.get("data", {})
        summary = data.get("summary", {})
        records = data.get("records") or []

        def _sum(field: str) -> float:
            entry = summary.get(field)
            if isinstance(entry, dict):
                return _safe_float(entry.get("sum"), 0.0)
            return _safe_float(entry, 0.0)

        out["revenue_raw"]   = _sum("revenue_raw")
        out["platform_fees"] = _sum("platform_fees")
        out["refunds"]       = _sum("refunds")
        out["row_count"]     = data.get("row_count", len(records))
        out["found"]         = True

        # Metadata từ dòng đầu (không aggregated)
        for rec in records:
            if not isinstance(rec, dict):
                continue
            raw_sid = rec.get("seller_id")
            if raw_sid and str(raw_sid).strip() not in ("", "N/A"):
                out["seller_id"]     = str(raw_sid).strip()
                out["period"]        = str(rec.get("period", "N/A")).strip()
                out["industry"]      = str(rec.get("industry", "other")).strip()
                out["platform_name"] = str(rec.get("platform_name", "N/A")).strip()
                break
        break  # chỉ xử lý csv_extractor đầu tiên

    return out


def _extract_ocr_inputs(state: AgentState) -> dict:
    """
    Đọc kết quả image_ocr từ worker_results.
    Trả về tax_withheld (GTGT, TNCN) nếu có.
    """
    out: dict[str, Any] = {
        "tax_withheld_gtgt": 0.0,
        "tax_withheld_tncn": 0.0,
        "revenue_extracted": 0.0,
        "total_amount":      0.0,
        "confidence":        {},
        "vendor":            "N/A",
        "document_no":       "N/A",
        "issue_date":        "N/A",
        "found":             False,
    }

    for result in (state.get("worker_results") or []):
        if not isinstance(result, dict) or result.get("source") != "image_ocr":
            continue
        data = result.get("data", {})
        out["tax_withheld_gtgt"] = _safe_float(data.get("vat_tax") or data.get("vat_amount"), 0.0)
        out["tax_withheld_tncn"] = _safe_float(data.get("pit_tax"), 0.0)
        out["revenue_extracted"] = _safe_float(data.get("revenue") or data.get("subtotal"), 0.0)
        out["total_amount"]      = _safe_float(data.get("total"), 0.0)
        out["confidence"]        = data.get("confidence") if isinstance(data.get("confidence"), dict) else {}
        out["vendor"]      = data.get("withholding_org_name") or data.get("vendor", "N/A")
        out["document_no"] = data.get("document_no") or data.get("invoice_number", "N/A")
        out["issue_date"]  = data.get("issue_date") or data.get("date", "N/A")
        out["found"]       = True
        break

    return out


def _build_explain_tax(
    state: AgentState,
    csv_inputs: dict,
    ocr_inputs: dict,
    tax: dict,
) -> list[dict[str, Any]]:
    """
    Chỉ sinh giải thích cho case có thể hành động được.
    Nếu chưa vượt ngưỡng doanh thu năm, kết thúc luồng giải thích.
    """
    if not tax.get("is_above_threshold"):
        return []

    explain_items: list[dict[str, Any]] = []

    annualized = tax.get("annualized_revenue", 0.0)
    threshold = tax.get("threshold_annual", _THRESHOLD_ANNUAL)
    explain_items.append({
        "case": "ABOVE_THRESHOLD",
        "conclusion": "Doanh thu quy đổi năm đã chạm hoặc vượt ngưỡng chịu thuế.",
        "reason": (
            f"annualized_revenue={annualized:,.0f} VND >= threshold_annual={threshold:,.0f} VND, "
            "nên hệ thống kích hoạt cảnh báo nghĩa vụ thuế."
        ),
        "data_used": {
            "revenue_raw": csv_inputs.get("revenue_raw", 0.0),
            "platform_fees": csv_inputs.get("platform_fees", 0.0),
            "refunds": csv_inputs.get("refunds", 0.0),
            "net_revenue": tax.get("net_revenue", 0.0),
            "period": csv_inputs.get("period", "N/A"),
            "annualized_revenue": annualized,
            "threshold_annual": threshold,
        },
        "recommended_action": (
            "Kiểm tra và sửa dữ liệu gốc tại CSV settlement review "
            "(revenue_raw/platform_fees/refunds/industry/period), sau đó bấm Tính lại."
        ),
    })

    # Case 2.2 - CSV và OCR/VLM lệch dữ liệu
    csv_revenue = _safe_float(csv_inputs.get("revenue_raw"), 0.0)
    vlm_revenue = _safe_float(ocr_inputs.get("revenue_extracted"), 0.0)
    if csv_revenue > 0 and vlm_revenue > 0:
        diff = abs(csv_revenue - vlm_revenue)
        diff_ratio = diff / max(csv_revenue, 1.0)
        if diff_ratio >= 0.10:
            explain_items.append({
                "case": "CSV_VLM_MISMATCH",
                "conclusion": "Doanh thu từ CSV và dữ liệu trích xuất từ ảnh/PDF đang lệch đáng kể.",
                "reason": (
                    f"Chênh {diff:,.0f} VND ({diff_ratio*100:.1f}%) giữa revenue_raw (CSV) "
                    "và revenue_extracted (VLM)."
                ),
                "data_used": {
                    "csv_revenue_raw": csv_revenue,
                    "vlm_revenue_extracted": vlm_revenue,
                    "difference": diff,
                    "difference_ratio_pct": round(diff_ratio * 100, 2),
                    "comparison_priority": "CSV được ưu tiên cho tính thuế hiện tại.",
                },
                "recommended_action": (
                    "Mở Document review/correction drawer để đối chiếu total_amount và chứng từ; "
                    "đồng thời kiểm tra lại file CSV import rồi Tính lại."
                ),
            })

    # Case 2.3 - confidence thấp (nếu OCR có trả confidence)
    conf = ocr_inputs.get("confidence") or {}
    total_amount_conf = _safe_float(conf.get("total_amount"), -1.0) if isinstance(conf, dict) else -1.0
    if 0.0 <= total_amount_conf < 0.8:
        explain_items.append({
            "case": "LOW_EXTRACTION_CONFIDENCE",
            "conclusion": "VLM đã trích xuất được dữ liệu nhưng độ tin cậy còn thấp.",
            "reason": (
                f"confidence.total_amount={total_amount_conf:.2f} < 0.80 nên cần user xác nhận "
                "trước khi chốt kết quả."
            ),
            "data_used": {
                "field": "total_amount",
                "confidence": total_amount_conf,
                "ocr_document_no": ocr_inputs.get("document_no", "N/A"),
                "ocr_issue_date": ocr_inputs.get("issue_date", "N/A"),
            },
            "recommended_action": (
                "Vào Document review/correction drawer để xác nhận hoặc sửa total_amount, "
                "invoice_date, tax_code rồi bấm Tính lại."
            ),
        })

    # Case 2.4 - Có thuế đã khấu trừ
    withheld_gtgt = _safe_float(tax.get("tax_withheld_gtgt"), 0.0)
    withheld_tncn = _safe_float(tax.get("tax_withheld_tncn"), 0.0)
    if withheld_gtgt > 0 or withheld_tncn > 0:
        explain_items.append({
            "case": "HAS_WITHHELD_TAX",
            "conclusion": "Có thuế đã khấu trừ tại nguồn nên số thuế còn phải nộp đã giảm.",
            "reason": (
                "GTGT/TNCN phải nộp được offset bởi phần đã khấu trừ, "
                "sau đó mới ra số thuế còn lại."
            ),
            "data_used": {
                "tax_withheld_gtgt": withheld_gtgt,
                "tax_withheld_tncn": withheld_tncn,
                "gtgt_due_after_offset": tax.get("gtgt_due", 0.0),
                "tncn_due_after_offset": tax.get("tncn_due", 0.0),
                "total_tax_due": tax.get("total_tax_due", 0.0),
            },
            "recommended_action": (
                "Kiểm tra chứng từ khấu trừ và chỉnh lại tax_withheld_gtgt/tax_withheld_tncn "
                "nếu hệ thống nhận chưa đúng, rồi Tính lại."
            ),
        })

    # Case 2.5 - Sau khi user sửa dữ liệu (nếu state có metadata chỉnh sửa)
    changed_fields = state.get("changed_fields") or state.get("corrected_fields") or []
    if isinstance(changed_fields, list) and changed_fields:
        explain_items.append({
            "case": "USER_RECALC_AFTER_EDIT",
            "conclusion": "Hệ thống đã ghi nhận dữ liệu vừa sửa và cập nhật kết quả thuế.",
            "reason": "Các field gốc đã thay đổi, vì vậy tax preview và cảnh báo được tính lại.",
            "data_used": {
                "changed_fields": changed_fields,
                "new_total_tax_due": tax.get("total_tax_due", 0.0),
            },
            "recommended_action": (
                "So sánh warning còn lại với trước khi sửa; nếu vẫn còn cảnh báo, "
                "tiếp tục chỉnh tại field gốc liên quan."
            ),
        })

    return explain_items


# ══════════════════════════════════════════════════════════════════════════════
# 4. Core tax calculation  (tax.md §3 — Derived fields)
# ══════════════════════════════════════════════════════════════════════════════

def calculate_tax(
    revenue_raw:       float,
    platform_fees:     float,
    refunds:           float,
    industry:          str,
    period_months:     int   = 1,
    tax_withheld_gtgt: float = 0.0,
    tax_withheld_tncn: float = 0.0,
) -> dict[str, Any]:
    """
    Công thức theo tax.md:
      net_revenue         = revenue_raw - platform_fees - refunds
      annualized_revenue  = net_revenue * 12 / period_months
      gtgt_due            = max(0, net_revenue * gtgt_rate - tax_withheld_gtgt)
      tncn_due            = max(0, net_revenue * tncn_rate - tax_withheld_tncn)
      total_tax_due       = gtgt_due + tncn_due
    """
    industry_key = _normalize_industry(industry)
    rates        = _INDUSTRY_RATES.get(industry_key, _INDUSTRY_RATES["other"])

    net_revenue        = max(0.0, revenue_raw - platform_fees - refunds)
    annualized_revenue = net_revenue * 12 / max(period_months, 1)
    is_above_threshold = annualized_revenue > _THRESHOLD_ANNUAL
    pct_of_threshold   = _r2(annualized_revenue / _THRESHOLD_ANNUAL * 100)

    gtgt_due   = max(0.0, net_revenue * rates["gtgt_rate"] - tax_withheld_gtgt)
    tncn_due   = max(0.0, net_revenue * rates["tncn_rate"] - tax_withheld_tncn)
    total_due  = gtgt_due + tncn_due

    return {
        "industry":            industry_key,
        "industry_label":      rates["label"],
        "period_months":       period_months,
        "revenue_raw":         _r2(revenue_raw),
        "platform_fees":       _r2(platform_fees),
        "refunds":             _r2(refunds),
        "net_revenue":         _r2(net_revenue),
        "annualized_revenue":  _r2(annualized_revenue),
        "threshold_annual":    _THRESHOLD_ANNUAL,
        "is_above_threshold":  is_above_threshold,
        "pct_of_threshold":    pct_of_threshold,
        "gtgt_rate":           rates["gtgt_rate"],
        "tncn_rate":           rates["tncn_rate"],
        "tax_withheld_gtgt":   _r2(tax_withheld_gtgt),
        "tax_withheld_tncn":   _r2(tax_withheld_tncn),
        "gtgt_due":            _r2(gtgt_due),
        "tncn_due":            _r2(tncn_due),
        "total_tax_due":       _r2(total_due),
        "note":                "Tax preview — không phải số liệu kê khai chính thức",
    }


# ══════════════════════════════════════════════════════════════════════════════
# 5. Validation & alerts  (tax.md §4.2, §6)
# ══════════════════════════════════════════════════════════════════════════════

def _build_validation(
    csv_inputs: dict,
    tax: dict,
) -> tuple[dict[str, Any], list[dict]]:
    """
    Sinh warnings / confirmations / alerts dựa trên kết quả tính thuế.

    risk_level: OK < CONFIRM < WARNING < BLOCK
    """
    warnings:      list[str]  = []
    confirmations: list[str]  = []
    alerts:        list[dict] = []

    pct         = tax.get("pct_of_threshold", 0.0)
    is_above    = tax.get("is_above_threshold", False)
    net_rev     = tax.get("net_revenue", 0.0)
    revenue_raw = csv_inputs.get("revenue_raw", 0.0)
    refunds     = csv_inputs.get("refunds", 0.0)
    fees        = csv_inputs.get("platform_fees", 0.0)

    # ── [1] Ngưỡng doanh thu 500 triệu (tax.md §6.1) ───────────────────────
    if is_above:
        msg = (
            f"Doanh thu quy đổi năm {tax['annualized_revenue']:,.0f} VND "
            f"VƯỢT NGƯỠNG 500 triệu — phát sinh nghĩa vụ kê khai và nộp thuế."
        )
        warnings.append(msg)
        alerts.append({"level": "WARNING", "code": "ABOVE_THRESHOLD", "message": msg})

    elif pct >= _PCT_APPROACHING:
        msg = (
            f"Doanh thu quy đổi năm đạt {pct:.1f}% ngưỡng 500 triệu "
            f"({tax['annualized_revenue']:,.0f} VND) — sắp đến ngưỡng chịu thuế."
        )
        confirmations.append(msg)
        alerts.append({"level": "CONFIRM", "code": "APPROACHING_THRESHOLD", "message": msg})

    # ── [2] Tỷ lệ hoàn trả cao (tax.md §6.3) ───────────────────────────────
    if revenue_raw > 0:
        refund_ratio = refunds / revenue_raw
        if refund_ratio > _REFUND_RATE_WARN:
            msg = (
                f"Tỷ lệ hoàn trả / hoàn hàng cao: {refund_ratio*100:.1f}% doanh thu gộp "
                f"({refunds:,.0f} VND) — kiểm tra lại dữ liệu."
            )
            warnings.append(msg)
            alerts.append({"level": "WARNING", "code": "HIGH_REFUND_RATIO", "message": msg})

        # ── [3] Phí sàn cao ─────────────────────────────────────────────────
        fee_ratio = fees / revenue_raw
        if fee_ratio > _FEE_RATE_CONFIRM:
            msg = (
                f"Phí sàn chiếm {fee_ratio*100:.1f}% doanh thu gộp "
                f"({fees:,.0f} VND) — xác nhận lại mức phí sàn."
            )
            confirmations.append(msg)
            alerts.append({"level": "CONFIRM", "code": "HIGH_PLATFORM_FEE", "message": msg})

    # ── [4] Doanh thu thuần âm / bằng 0 ─────────────────────────────────────
    if net_rev <= 0:
        msg = "Doanh thu thuần = 0 hoặc âm — kiểm tra lại revenue_raw, platform_fees, refunds."
        warnings.append(msg)
        alerts.append({"level": "WARNING", "code": "ZERO_NET_REVENUE", "message": msg})

    # ── [5] Không có dữ liệu CSV ─────────────────────────────────────────────
    if not csv_inputs.get("found"):
        msg = "Không tìm thấy dữ liệu CSV — kết quả thuế là 0 (không thể tính)."
        warnings.append(msg)
        alerts.append({"level": "WARNING", "code": "NO_CSV_DATA", "message": msg})

    # ── Risk level tổng hợp ──────────────────────────────────────────────────
    levels = {a["level"] for a in alerts}
    if "BLOCK" in levels:
        risk_level = "BLOCK"
    elif "WARNING" in levels:
        risk_level = "WARNING"
    elif "CONFIRM" in levels:
        risk_level = "CONFIRM"
    else:
        risk_level = "OK"

    validation = {
        "risk_level":    risk_level,
        "warnings":      warnings,
        "confirmations": confirmations,
    }
    return validation, alerts


# ══════════════════════════════════════════════════════════════════════════════
# 6. TaxAgent — interface chuẩn sub-agent
# ══════════════════════════════════════════════════════════════════════════════

class TaxAgent:
    """
    Tax sub-agent: tính GTGT + TNCN theo luật Việt Nam cho hộ kinh doanh TMĐT.

    Interface chuẩn MiAI: run(state: AgentState) -> {"tax_result": dict}

    Luồng:
      worker_results (csv_extractor + image_ocr)
          ↓ _extract_csv_inputs / _extract_ocr_inputs
      calculate_tax() → core numbers
          ↓
      _build_validation() → warnings / alerts / risk_level
          ↓
      {"tax_result": {seller_id, period, tax_result, validation, alerts, dashboard}}
    """

    def run(self, state: AgentState) -> dict:
        csv_inputs = _extract_csv_inputs(state)
        ocr_inputs = _extract_ocr_inputs(state)

        # OCR tax withheld offset (tax.md §7 — luôn offset nếu có)
        tax_withheld_gtgt = ocr_inputs["tax_withheld_gtgt"] or csv_inputs["tax_withheld_gtgt"]
        tax_withheld_tncn = ocr_inputs["tax_withheld_tncn"] or csv_inputs["tax_withheld_tncn"]
        period_months     = _parse_period_months(csv_inputs["period"])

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
        explain_tax = _build_explain_tax(state, csv_inputs, ocr_inputs, core)

        result: dict[str, Any] = {
            "source":      "tax_agent",
            "seller_id":   csv_inputs["seller_id"],
            "period":      csv_inputs["period"],
            "row_count":   csv_inputs["row_count"],
            # OCR reference nếu có
            "ocr_ref": {
                "vendor":      ocr_inputs["vendor"],
                "document_no": ocr_inputs["document_no"],
                "issue_date":  ocr_inputs["issue_date"],
            } if ocr_inputs["found"] else None,
            # ── Kết quả tính thuế ──────────────────────────────────────────
            "tax_result":  core,
            # ── Validation & cảnh báo ngưỡng ──────────────────────────────
            "validation":  validation,
            "alerts":      alerts,
            "explain_tax": explain_tax,
            # ── Dashboard summary ──────────────────────────────────────────
            "dashboard": {
                "alerts_count":     len(alerts),
                "threshold_annual": _THRESHOLD_ANNUAL,
                "pct_of_threshold": core["pct_of_threshold"],
                "risk_level":       validation["risk_level"],
                "net_revenue":      core["net_revenue"],
                "total_tax_due":    core["total_tax_due"],
            },
        }

        logger.info(
            "[TaxAgent] %s | period=%s | net=%s VND | GTGT=%s | TNCN=%s | risk=%s",
            csv_inputs["seller_id"],
            csv_inputs["period"],
            f"{core['net_revenue']:,.0f}",
            f"{core['gtgt_due']:,.0f}",
            f"{core['tncn_due']:,.0f}",
            validation["risk_level"],
        )
        return {"tax_result": result}


# Backward-compatible alias
class TaxCalculatorMCP(TaxAgent):
    """Alias để tương thích với code cũ."""


# ══════════════════════════════════════════════════════════════════════════════
# 7. LangGraph node + routing
# ══════════════════════════════════════════════════════════════════════════════

_default_tax_agent = TaxAgent()


def tax_graph_node(state: AgentState) -> dict:
    """Node LangGraph duy nhất cho bước thuế."""
    return _default_tax_agent.run(state)


def route_after_aggregate_tax(state: AgentState) -> str:
    """
    Chạy node 'tax' nếu có kết quả CSV (cần thiết để tính thuế TMĐT).
    Bỏ qua nếu không có dữ liệu đầu vào hợp lệ.
    """
    results = state.get("worker_results") or []
    has_csv = any(
        isinstance(r, dict) and r.get("source") == "csv_extractor"
        for r in results
    )
    if has_csv:
        return "tax"

    fs = state.get("financial_summary") or {}
    if _safe_float(fs.get("total_revenue"), 0.0) > 0:
        return "tax"

    logger.info("[TaxAgent] Bỏ qua bước thuế — không có dữ liệu CSV hợp lệ.")
    return END


# ══════════════════════════════════════════════════════════════════════════════
# 8. Helpers cho main.py  (build prompt + pipeline output)
# ══════════════════════════════════════════════════════════════════════════════

def build_pipeline_tax_calculations(final_state: dict[str, Any]) -> dict[str, Any]:
    """Trả về toàn bộ tax_result dict để đưa vào pipeline_result."""
    return final_state.get("tax_result") or {}


def format_tax_prompt_block(tax_calculations: dict[str, Any]) -> str:
    """Tạo đoạn text thuế cho LLM prompt từ tax_result dict."""
    if not tax_calculations:
        return ""

    tr         = tax_calculations.get("tax_result") or {}
    validation = tax_calculations.get("validation") or {}
    dashboard  = tax_calculations.get("dashboard") or {}
    alerts     = tax_calculations.get("alerts") or []
    explain_tax = tax_calculations.get("explain_tax") or []

    if not tr:
        return ""

    def fmt(v: Any) -> str:
        try:
            return f"{float(v):,.0f} VND"
        except (TypeError, ValueError):
            return str(v)

    lines: list[str] = [
        "",
        "[KẾT QUẢ THUẾ — TAX AGENT]",
        f"  Ngành kinh doanh      : {tr.get('industry_label', 'N/A')}",
        f"  Doanh thu gộp         : {fmt(tr.get('revenue_raw', 0))}",
        f"  Phí sàn               : {fmt(tr.get('platform_fees', 0))}",
        f"  Hoàn trả / hoàn hàng  : {fmt(tr.get('refunds', 0))}",
        f"  Doanh thu thuần        : {fmt(tr.get('net_revenue', 0))}",
        f"  Doanh thu quy đổi năm : {fmt(tr.get('annualized_revenue', 0))}",
        f"  % ngưỡng 500 triệu    : {tr.get('pct_of_threshold', 0):.1f}%",
        f"  Vượt ngưỡng 500 triệu : {'CÓ' if tr.get('is_above_threshold') else 'CHƯA'}",
        f"  Thuế GTGT ({int(tr.get('gtgt_rate', 0)*100)}%)         : {fmt(tr.get('gtgt_due', 0))}",
        f"  Thuế TNCN ({tr.get('tncn_rate', 0)*100:.1f}%)        : {fmt(tr.get('tncn_due', 0))}",
        f"  Tổng thuế phải nộp    : {fmt(tr.get('total_tax_due', 0))}",
        f"  Mức rủi ro            : {dashboard.get('risk_level', 'N/A')}",
    ]

    if validation.get("warnings"):
        lines.append("  Cảnh báo:")
        for w in validation["warnings"]:
            lines.append(f"    ! {w}")

    if validation.get("confirmations"):
        lines.append("  Cần xác nhận:")
        for c in validation["confirmations"]:
            lines.append(f"    ? {c}")

    if tr.get("note"):
        lines.append(f"  [{tr['note']}]")

    if explain_tax:
        lines.append("  Explain Tax (actionable):")
        for item in explain_tax:
            lines.append(f"    - {item.get('case', 'N/A')}: {item.get('conclusion', '')}")

    return "\n".join(lines)
