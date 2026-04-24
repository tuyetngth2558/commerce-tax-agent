from __future__ import annotations

from typing import Any


def format_number_vi(value: Any) -> str:
    try:
        return f"{float(value or 0):,.0f}".replace(",", ".")
    except (TypeError, ValueError):
        return "0"


def build_dashboard_payload(
    tax_result: dict[str, Any] | None,
    dashboard: dict[str, Any] | None,
    alerts: list[dict[str, Any]] | None,
) -> dict[str, Any]:
    tr = tax_result or {}
    dash = dashboard or {}
    alert_items = alerts or []

    risk_level = str(dash.get("risk_level", "N/A"))
    alerts_count = int(dash.get("alerts_count", len(alert_items) or 0))
    annualized_revenue = float(tr.get("annualized_revenue", 0) or 0)
    total_tax_due = float(tr.get("total_tax_due", 0) or 0)
    pct_of_threshold = float(dash.get("pct_of_threshold", 0) or 0)

    if pct_of_threshold == 0 and annualized_revenue > 0:
        pct_of_threshold = round(annualized_revenue / 500_000_000 * 100, 2)

    if risk_level == "N/A":
        levels = {str(item.get("level", "")) for item in alert_items if isinstance(item, dict)}
        if "WARNING" in levels:
            risk_level = "WARNING"
        elif "CONFIRM" in levels:
            risk_level = "CONFIRM"
        else:
            risk_level = "OK"

    if risk_level == "WARNING":
        status_tone = "danger"
        status_text = "Can xac nhan du lieu OCR"
    elif risk_level == "CONFIRM":
        status_tone = "warning"
        status_text = "Can doi soat truoc khi chot"
    else:
        status_tone = "success"
        status_text = "Du lieu da san sang"

    return {
        "risk_level": risk_level,
        "pct_of_threshold": pct_of_threshold,
        "alerts_count": alerts_count,
        "revenue": format_number_vi(annualized_revenue),
        "tax": format_number_vi(total_tax_due),
        "alerts": str(alerts_count),
        "statusTone": status_tone,
        "statusText": status_text,
        "revenue_value": annualized_revenue,
        "tax_value": total_tax_due,
    }


def build_legal_basis(tax_result: dict[str, Any] | None) -> list[str]:
    tr = tax_result or {}
    gtgt_rate = float(tr.get("gtgt_rate", 0) or 0) * 100
    tncn_rate = float(tr.get("tncn_rate", 0) or 0) * 100
    industry = str(tr.get("industry", "other"))

    basis = [
        "Nguong doanh thu nam 500.000.000 VND duoc theo doi tren doanh thu quy doi nam.",
        "Thue preview duoc tinh tren doanh thu thuan sau phi san va hoan tra, co tru phan da khau tru neu co.",
    ]
    if gtgt_rate > 0 or tncn_rate > 0:
        basis.insert(1, f"Nhom nganh {industry} ap dung GTGT {gtgt_rate:.0f}% va TNCN {tncn_rate:.1f}%.")
    else:
        basis.insert(1, "Ty le GTGT/TNCN duoc ap theo nhom nganh kinh doanh ma he thong xac dinh.")
    return basis


def build_confirmation_message(
    result: dict[str, Any] | None,
    alert_explanations: list[dict[str, Any]] | None,
) -> str:
    data = result or {}
    explanations = alert_explanations or []

    threshold_warning = data.get("threshold_warning")
    if isinstance(threshold_warning, str) and threshold_warning.strip():
        return threshold_warning

    if explanations:
        first = explanations[0]
        explanation = first.get("explanation") if isinstance(first, dict) else None
        if isinstance(explanation, dict):
            conclusion = explanation.get("conclusion")
            if isinstance(conclusion, str) and conclusion.strip():
                return conclusion

    return "He thong da phan tich du lieu va san sang giai thich cac canh bao hien tai."


def build_data_tags(
    tax_result: dict[str, Any] | None,
    first_explanation: dict[str, Any] | None = None,
) -> list[str]:
    tr = tax_result or {}
    tags = [
        "Net Revenue",
        "Annualized Revenue",
        f"Industry: {tr.get('industry', 'other')}",
        f"Withholding: {format_number_vi((tr.get('tax_withheld_gtgt', 0) or 0) + (tr.get('tax_withheld_tncn', 0) or 0))}",
    ]

    explanation = first_explanation or {}
    data_used = explanation.get("data_used") if isinstance(explanation, dict) else None
    if isinstance(data_used, dict):
        for key in data_used.keys():
            label = str(key).replace("_", " ").title()
            if label not in tags:
                tags.append(label)

    return tags
