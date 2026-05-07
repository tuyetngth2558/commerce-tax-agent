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
from ..compliance_score import compute_compliance_score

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


def _is_missing_meta(value: Any) -> bool:
    s = str(value or "").strip()
    return s in ("", "N/A", "n/a", "None")


_MISSING_SELLER = "__MISSING_SELLER__"
_MISSING_PERIOD = "__MISSING_PERIOD__"


def _records_from_csv_workers(state: AgentState) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for result in (state.get("worker_results") or []):
        if not isinstance(result, dict) or result.get("source") != "csv_extractor":
            continue
        data = result.get("data") or {}
        for rec in data.get("records") or []:
            if isinstance(rec, dict):
                rows.append(rec)
    return rows


def _row_numeric(rec: dict[str, Any], field: str) -> float:
    v = rec.get(field)
    if _is_missing_meta(v):
        return 0.0
    return _safe_float(v, 0.0)


def _aggregate_csv_buckets(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """
    Gộp theo (seller_id, period) — không cộng chéo shop hoặc kỳ.
    """
    acc: dict[tuple[str, str], dict[str, Any]] = {}
    for rec in records:
        sid_raw = str(rec.get("seller_id") or "").strip()
        per_raw = str(rec.get("period") or "").strip()
        key = (
            sid_raw if not _is_missing_meta(sid_raw) else _MISSING_SELLER,
            per_raw if not _is_missing_meta(per_raw) else _MISSING_PERIOD,
        )
        if key not in acc:
            acc[key] = {
                "seller_id": "N/A" if key[0] == _MISSING_SELLER else key[0],
                "period": "N/A" if key[1] == _MISSING_PERIOD else key[1],
                "industry": "other",
                "industry_explicit": False,
                "platform_name": "N/A",
                "revenue_raw": 0.0,
                "platform_fees": 0.0,
                "refunds": 0.0,
                "row_count": 0,
            }
        b = acc[key]
        b["revenue_raw"] += _row_numeric(rec, "revenue_raw")
        b["platform_fees"] += _row_numeric(rec, "platform_fees")
        b["refunds"] += _row_numeric(rec, "refunds")
        b["row_count"] += 1
        ind = rec.get("industry")
        if not _is_missing_meta(ind):
            b["industry"] = str(ind).strip()
            b["industry_explicit"] = True
        pn = rec.get("platform_name")
        if not _is_missing_meta(pn) and b.get("platform_name") == "N/A":
            b["platform_name"] = str(pn).strip()
    return list(acc.values())


def _primary_bucket(buckets: list[dict[str, Any]]) -> dict[str, Any]:
    return max(buckets, key=lambda b: float(b.get("revenue_raw") or 0.0))


def aggregate_csv_inputs_for_correction(csv_data: dict[str, Any]) -> dict[str, Any]:
    """
    Cùng logic bucket như TaxAgent, dùng cho POST /correction (đọc từ session csv_result.data).
    """
    records = csv_data.get("records") if isinstance(csv_data.get("records"), list) else []
    empty: dict[str, Any] = {
        "seller_id": "N/A",
        "period": "N/A",
        "industry": "other",
        "industry_explicit": False,
        "platform_name": "N/A",
        "revenue_raw": 0.0,
        "platform_fees": 0.0,
        "refunds": 0.0,
        "tax_withheld_gtgt": 0.0,
        "tax_withheld_tncn": 0.0,
        "row_count": 0,
        "found": False,
        "bucket_count": 0,
        "buckets": [],
    }
    if not records:
        summary = csv_data.get("summary") if isinstance(csv_data.get("summary"), dict) else {}

        def _sum(field: str) -> float:
            entry = summary.get(field)
            if isinstance(entry, dict):
                return _safe_float(entry.get("sum"), 0.0)
            return _safe_float(entry, 0.0)

        rev = _sum("revenue_raw")
        fees = _sum("platform_fees")
        ref = _sum("refunds")
        if not summary and rev == 0 and fees == 0 and ref == 0:
            return empty
        return {
            "seller_id": "N/A",
            "period": "N/A",
            "industry": "other",
            "industry_explicit": False,
            "platform_name": "N/A",
            "revenue_raw": rev,
            "platform_fees": fees,
            "refunds": ref,
            "tax_withheld_gtgt": 0.0,
            "tax_withheld_tncn": 0.0,
            "row_count": int(csv_data.get("row_count") or 0),
            "found": bool(rev > 0 or fees > 0 or ref > 0),
            "bucket_count": 1,
            "buckets": [],
        }

    buckets = _aggregate_csv_buckets([r for r in records if isinstance(r, dict)])
    primary = _primary_bucket(buckets)
    primary = {**primary, "found": True, "bucket_count": len(buckets), "buckets": buckets, "tax_withheld_gtgt": 0.0, "tax_withheld_tncn": 0.0}
    return primary


# ══════════════════════════════════════════════════════════════════════════════
# 3. Trích xuất dữ liệu từ AgentState
# ══════════════════════════════════════════════════════════════════════════════

def _extract_csv_inputs(state: AgentState) -> dict[str, Any]:
    """
    Gộp mọi khối csv_extractor; aggregate theo (seller_id, period).
    Chọn bucket chính = doanh thu gộp lớn nhất để tax preview đồng nhất với UI.
    """
    records = _records_from_csv_workers(state)
    empty: dict[str, Any] = {
        "seller_id": "N/A",
        "period": "N/A",
        "industry": "other",
        "industry_explicit": False,
        "platform_name": "N/A",
        "revenue_raw": 0.0,
        "platform_fees": 0.0,
        "refunds": 0.0,
        "tax_withheld_gtgt": 0.0,
        "tax_withheld_tncn": 0.0,
        "row_count": 0,
        "found": False,
        "bucket_count": 0,
        "buckets": [],
    }
    if not records:
        return empty

    buckets = _aggregate_csv_buckets(records)
    if not buckets:
        return empty

    primary = _primary_bucket(buckets)
    out = {
        **primary,
        "found": True,
        "bucket_count": len(buckets),
        "buckets": buckets,
        "tax_withheld_gtgt": 0.0,
        "tax_withheld_tncn": 0.0,
    }
    return out


def _withholding_offset_eligible(ocr: dict[str, Any]) -> bool:
    """
    Chỉ offset thuế đã khấu trừ khi chứng từ đủ thông tin tối thiểu (số CT, ngày, MST tổ chức khấu trừ, số tiền).
    """
    if not ocr.get("found"):
        return False
    if _is_missing_meta(ocr.get("document_no")):
        return False
    if _is_missing_meta(ocr.get("issue_date")):
        return False
    tax_code = str(ocr.get("withholding_org_tax_code") or ocr.get("seller_tax_code") or "").strip()
    if _is_missing_meta(tax_code):
        return False
    rev = _safe_float(ocr.get("revenue_extracted"), 0.0)
    wh = _safe_float(ocr.get("withheld_total_extracted"), 0.0)
    if rev <= 0 and wh <= 0:
        return False
    dt = str(ocr.get("document_type") or "").lower()
    if dt and any(x in dt for x in ("hóa đơn bán hàng", "hoa don ban hang", "sales invoice")):
        return False
    return True


def _extract_ocr_inputs(state: AgentState) -> dict[str, Any]:
    """
    Đọc image_ocr đầu tiên: VLM total, ngày, loại CT, MST — phục vụ đối soát & điều kiện offset.
    """
    out: dict[str, Any] = {
        "tax_withheld_gtgt": 0.0,
        "tax_withheld_tncn": 0.0,
        "revenue_extracted": 0.0,
        "withheld_total_extracted": 0.0,
        "total_amount": 0.0,
        "confidence": {},
        "vendor": "N/A",
        "document_no": "N/A",
        "issue_date": "N/A",
        "document_type": "N/A",
        "withholding_org_tax_code": "N/A",
        "seller_tax_code": "N/A",
        "doc_type": "N/A",
        "extraction_quality": "N/A",
        "found": False,
    }

    for result in (state.get("worker_results") or []):
        if not isinstance(result, dict) or result.get("source") != "image_ocr":
            continue
        data = result.get("data", {})
        out["tax_withheld_gtgt"] = _safe_float(data.get("vat_tax") or data.get("vat_amount"), 0.0)
        out["tax_withheld_tncn"] = _safe_float(data.get("pit_tax") or data.get("pit_amount"), 0.0)
        out["revenue_extracted"] = _safe_float(
            data.get("revenue") or data.get("revenue_reported") or data.get("subtotal"), 0.0
        )
        doc_wh = _safe_float(data.get("total_tax") or data.get("withheld_total"), 0.0)
        if doc_wh <= 0:
            doc_wh = out["tax_withheld_gtgt"] + out["tax_withheld_tncn"]
        out["withheld_total_extracted"] = doc_wh
        out["total_amount"] = _safe_float(data.get("total"), 0.0)
        out["confidence"] = data.get("confidence") if isinstance(data.get("confidence"), dict) else {}
        out["vendor"] = data.get("withholding_org_name") or data.get("vendor", "N/A")
        out["document_no"] = data.get("document_no") or data.get("invoice_number", "N/A")
        out["issue_date"] = data.get("issue_date") or data.get("date", "N/A")
        out["document_type"] = data.get("document_type") or "N/A"
        out["withholding_org_tax_code"] = data.get("withholding_org_tax_code") or data.get("vendor_tax_code") or "N/A"
        out["seller_tax_code"] = data.get("seller_tax_code") or "N/A"
        out["doc_type"] = data.get("doc_type") or "N/A"
        out["extraction_quality"] = data.get("extraction_quality") or "N/A"
        out["found"] = True
        break

    return out


def _vlm_needs_confirmation(ocr: dict[str, Any]) -> bool:
    if not ocr.get("found"):
        return False
    if str(ocr.get("extraction_quality") or "").lower() == "review":
        return True
    conf = ocr.get("confidence") or {}
    if not isinstance(conf, dict):
        return False
    for key in ("total_amount", "revenue", "subtotal"):
        c = conf.get(key)
        if c is None:
            continue
        try:
            cv = float(c)
        except (TypeError, ValueError):
            continue
        if 0.0 <= cv < 0.8:
            return True
    return False


def _count_missing_required_fields(csv_inputs: dict[str, Any], ocr_inputs: dict[str, Any]) -> int:
    """Theo spec compliance_score_spec_v1 §3.1 (CSV + VLM khi có OCR)."""
    n = 0
    if _is_missing_meta(csv_inputs.get("seller_id")):
        n += 1
    if _is_missing_meta(csv_inputs.get("period")):
        n += 1
    if not csv_inputs.get("industry_explicit", True):
        n += 1
    if _safe_float(csv_inputs.get("revenue_raw"), 0.0) <= 0:
        n += 1
    if ocr_inputs.get("found"):
        if _is_missing_meta(ocr_inputs.get("document_type")):
            n += 1
        if _safe_float(ocr_inputs.get("revenue_extracted"), 0.0) <= 0 and _safe_float(
            ocr_inputs.get("withheld_total_extracted"), 0.0
        ) <= 0:
            n += 1
    return n


def _reconciliation_discrepancy_ratio(csv_inputs: dict[str, Any], ocr_inputs: dict[str, Any], net_revenue: float) -> float:
    csv_amt = _safe_float(csv_inputs.get("revenue_raw"), 0.0)
    vlm_amt = _safe_float(ocr_inputs.get("revenue_extracted"), 0.0)
    if not ocr_inputs.get("found") or csv_amt <= 0 or vlm_amt <= 0:
        return 0.0
    abs_delta = abs(csv_amt - vlm_amt)
    denom = max(float(net_revenue), 1.0)
    return abs_delta / denom


def _build_explain_tax(
    state: AgentState,
    csv_inputs: dict,
    ocr_inputs: dict,
    tax: dict,
) -> list[dict[str, Any]]:
    """
    Chỉ sinh giải thích cho case có thể hành động được.
    """
    explain_items: list[dict[str, Any]] = []

    annualized = tax.get("annualized_revenue", 0.0)
    threshold = tax.get("threshold_annual", _THRESHOLD_ANNUAL)
    if tax.get("is_above_threshold"):
        explain_items.append({
            "case": "ABOVE_THRESHOLD",
            "conclusion": "Doanh thu quy đổi năm đã chạm hoặc vượt ngưỡng chịu thuế.",
            "reason": (
                f"Doanh thu quy đổi năm hiện khoảng {annualized:,.0f} VND, "
                f"đã đạt hoặc vượt mức tham chiếu {threshold:,.0f} VND nên hệ thống cần nhắc bạn kiểm tra nghĩa vụ thuế."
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
                "Kiểm tra lại doanh thu, phí, hoàn trả và kỳ dữ liệu; "
                "nếu có sai khác thì cập nhật rồi bấm Tính lại."
            ),
        })

    # Case 2.2 - CSV và OCR/VLM lệch dữ liệu
    csv_revenue = _safe_float(csv_inputs.get("revenue_raw"), 0.0)
    vlm_revenue = _safe_float(ocr_inputs.get("revenue_extracted"), 0.0)
    if csv_revenue > 0 and vlm_revenue > 0:
        diff = abs(csv_revenue - vlm_revenue)
        diff_ratio = diff / max(csv_revenue, 1.0)
        if diff >= 5_000_000 or diff_ratio >= 0.05:
            explain_items.append({
                "case": "CSV_VLM_MISMATCH",
                "conclusion": "Doanh thu từ CSV và doanh thu trên chứng từ khấu trừ đang lệch đáng kể.",
                "reason": (
                    f"Chênh {diff:,.0f} VND ({diff_ratio*100:.1f}%) giữa revenue_raw (CSV) "
                    "và doanh thu trích xuất từ chứng từ."
                ),
                "data_used": {
                    "csv_revenue_raw": csv_revenue,
                    "vlm_revenue_extracted": vlm_revenue,
                    "difference": diff,
                    "difference_ratio_pct": round(diff_ratio * 100, 2),
                    "comparison_priority": "CSV được ưu tiên cho tính thuế hiện tại.",
                },
                "recommended_action": (
                    "Đối chiếu cột doanh thu trên chứng từ khấu trừ với revenue_raw trong CSV; "
                    "chỉnh sửa nếu lệch rồi Tính lại."
                ),
            })

    doc_wh = _safe_float(ocr_inputs.get("withheld_total_extracted"), 0.0)
    sys_wh = _safe_float(tax.get("tax_withheld_gtgt"), 0.0) + _safe_float(tax.get("tax_withheld_tncn"), 0.0)
    if doc_wh > 0 and sys_wh >= 0 and ocr_inputs.get("found"):
        tdiff = abs(doc_wh - sys_wh)
        tol = max(50_000.0, 0.02 * max(doc_wh, sys_wh, 1.0))
        if tdiff >= tol:
            explain_items.append({
                "case": "WITHHELD_DOC_SYSTEM_MISMATCH",
                "conclusion": "Tổng thuế khấu trừ trên chứng từ và số hệ thống dùng để bù trừ đang lệch.",
                "reason": (
                    f"Chênh {tdiff:,.0f} VND giữa tổng thuế trên chứng từ ({doc_wh:,.0f}) "
                    f"và GTGT+TNCN đã khấu trừ trong tính toán ({sys_wh:,.0f})."
                ),
                "data_used": {
                    "ocr_withheld_total": doc_wh,
                    "system_withheld_gtgt_tncn": sys_wh,
                    "difference": tdiff,
                },
                "recommended_action": (
                    "Kiểm tra lại các dòng thuế GTGT/TNCN trên chứng từ và phần đã khấu trừ trong form sửa dữ liệu, rồi Tính lại."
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
                "Xác nhận hoặc sửa doanh thu trên chứng từ, ngày chứng từ, mã số thuế tổ chức khấu trừ rồi Tính lại."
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
    ocr_inputs: Optional[dict[str, Any]] = None,
) -> tuple[dict[str, Any], list[dict]]:
    """
    Sinh warnings / confirmations / alerts dựa trên kết quả tính thuế.

    risk_level: OK < CONFIRM < WARNING < BLOCK
    """
    warnings:      list[str]  = []
    confirmations: list[str]  = []
    alerts:        list[dict] = []
    ocr_inputs = ocr_inputs or {}

    pct         = tax.get("pct_of_threshold", 0.0)
    is_above    = tax.get("is_above_threshold", False)
    net_rev     = tax.get("net_revenue", 0.0)
    revenue_raw = csv_inputs.get("revenue_raw", 0.0)
    refunds     = csv_inputs.get("refunds", 0.0)
    fees        = csv_inputs.get("platform_fees", 0.0)

    if int(csv_inputs.get("bucket_count") or 1) > 1:
        msg = (
            "Một file CSV chứa nhiều cặp (seller_id, period) — đã gộp theo bucket; "
            "tax preview đang dùng bucket có revenue_raw lớn nhất. Nên tách file hoặc lọc theo shop/kỳ."
        )
        confirmations.append(msg)
        alerts.append({"level": "CONFIRM", "code": "MULTIPLE_PERIOD_OR_SHOP_BUCKETS", "message": msg})

    if _is_missing_meta(csv_inputs.get("period")):
        msg = "Thiếu period (YYYY-MM / quý / năm) — quy đổi năm mặc định 1 tháng, cần bổ sung để đúng kỳ kê khai."
        warnings.append(msg)
        alerts.append({"level": "WARNING", "code": "MISSING_PERIOD", "message": msg})

    if ocr_inputs.get("found"):
        raw_g = _safe_float(ocr_inputs.get("tax_withheld_gtgt"), 0.0)
        raw_t = _safe_float(ocr_inputs.get("tax_withheld_tncn"), 0.0)
        if (raw_g > 0 or raw_t > 0) and not _withholding_offset_eligible(ocr_inputs):
            msg = (
                "OCR có số thuế khấu trừ nhưng chứng từ chưa đủ thông tin (số CT, ngày, MST tổ chức khấu trừ, số tiền) "
                "— không áp dụng offset vào thuế preview."
            )
            warnings.append(msg)
            alerts.append({"level": "WARNING", "code": "WITHHELD_NOT_APPLIED", "message": msg})

        rev_doc = _safe_float(ocr_inputs.get("revenue_extracted"), 0.0)
        if revenue_raw > 0 and rev_doc > 0:
            abs_delta = abs(revenue_raw - rev_doc)
            ratio_delta = abs_delta / max(revenue_raw, 1.0)
            if abs_delta >= 5_000_000 or ratio_delta >= 0.05:
                msg = (
                    f"Chênh doanh thu CSV và doanh thu trên chứng từ khấu trừ: {abs_delta:,.0f} VND "
                    f"({ratio_delta*100:.1f}%). Vui lòng kiểm tra lại."
                )
                warnings.append(msg)
                alerts.append({"level": "WARNING", "code": "CSV_VLM_MISMATCH", "message": msg})

        doc_wh = _safe_float(ocr_inputs.get("withheld_total_extracted"), 0.0)
        sys_wh = _safe_float(tax.get("tax_withheld_gtgt"), 0.0) + _safe_float(tax.get("tax_withheld_tncn"), 0.0)
        if doc_wh > 0 and ocr_inputs.get("found"):
            tdiff = abs(doc_wh - sys_wh)
            tol = max(50_000.0, 0.02 * max(doc_wh, sys_wh, 1.0))
            if tdiff >= tol:
                msg = (
                    f"Chênh thuế khấu trừ: chứng từ {doc_wh:,.0f} VND — hệ thống dùng {sys_wh:,.0f} VND "
                    f"(lệch {tdiff:,.0f} VND)."
                )
                warnings.append(msg)
                alerts.append({"level": "WARNING", "code": "WITHHELD_DOC_SYSTEM_MISMATCH", "message": msg})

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

        raw_gtgt = _safe_float(ocr_inputs.get("tax_withheld_gtgt"), 0.0)
        raw_tncn = _safe_float(ocr_inputs.get("tax_withheld_tncn"), 0.0)
        if _withholding_offset_eligible(ocr_inputs):
            tax_withheld_gtgt = raw_gtgt or _safe_float(csv_inputs.get("tax_withheld_gtgt"), 0.0)
            tax_withheld_tncn = raw_tncn or _safe_float(csv_inputs.get("tax_withheld_tncn"), 0.0)
        else:
            tax_withheld_gtgt = _safe_float(csv_inputs.get("tax_withheld_gtgt"), 0.0)
            tax_withheld_tncn = _safe_float(csv_inputs.get("tax_withheld_tncn"), 0.0)

        period_months = _parse_period_months(csv_inputs["period"])

        core = calculate_tax(
            revenue_raw       = csv_inputs["revenue_raw"],
            platform_fees     = csv_inputs["platform_fees"],
            refunds           = csv_inputs["refunds"],
            industry          = csv_inputs["industry"],
            period_months     = period_months,
            tax_withheld_gtgt = tax_withheld_gtgt,
            tax_withheld_tncn = tax_withheld_tncn,
        )

        validation, alerts = _build_validation(csv_inputs, core, ocr_inputs)
        explain_tax = _build_explain_tax(state, csv_inputs, ocr_inputs, core)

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

        result: dict[str, Any] = {
            "source":      "tax_agent",
            "seller_id":   csv_inputs["seller_id"],
            "period":      csv_inputs["period"],
            "row_count":   csv_inputs["row_count"],
            "bucket_count": csv_inputs.get("bucket_count", 0),
            # OCR reference nếu có
            "ocr_ref": {
                "vendor":      ocr_inputs["vendor"],
                "document_no": ocr_inputs["document_no"],
                "issue_date":  ocr_inputs["issue_date"],
                "document_type": ocr_inputs.get("document_type"),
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
                "compliance_score": compliance["score"],
                "compliance_band": compliance["band"],
                "compliance_label_vi": compliance["label_vi"],
                "compliance_penalties": compliance["penalties"],
                "compliance_inputs": compliance["inputs"],
            },
        }
        if int(csv_inputs.get("bucket_count") or 1) > 1:
            result["aggregation_note"] = "primary_bucket=max(revenue_raw) by (seller_id, period)"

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
