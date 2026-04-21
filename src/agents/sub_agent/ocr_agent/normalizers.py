import re
from datetime import datetime
from typing import Any, Dict, Optional


def normalize_text(value: Optional[str]) -> Optional[str]:
    if not value:
        return None
    value = re.sub(r"\s+", " ", value).strip()
    return value or None


def normalize_digits(value: Optional[str]) -> Optional[str]:
    if not value:
        return None
    value = re.sub(r"\D", "", value)
    return value or None


def normalize_money(value: Optional[str]) -> Optional[int]:
    if value is None:
        return None
    s = str(value).strip()
    s = s.replace(",", "")
    s = re.sub(r"[^\d\-]", "", s)
    if not s:
        return None
    try:
        return int(s)
    except ValueError:
        return None


def normalize_date_ddmmyyyy(value: Optional[str]) -> Optional[str]:
    if not value:
        return None
    value = value.strip()
    for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y"):
        try:
            return datetime.strptime(value, fmt).strftime("%Y-%m-%d")
        except ValueError:
            pass
    return value


def normalize_tax_breakdown(tax_breakdown: Dict[str, Any]) -> Dict[str, Any]:
    result: Dict[str, Any] = {}

    for key, row in tax_breakdown.items():
        result[key] = {
            "label": normalize_text(row.get("label")),
            "code": normalize_digits(row.get("code")),
            "revenue": normalize_money(row.get("revenue")),
            "vat_tax": normalize_money(row.get("vat_tax")),
            "pit_tax": normalize_money(row.get("pit_tax")),
            "total_tax": normalize_money(row.get("total_tax")),
        }

    return result


def normalize_tax_withholding_certificate(fields: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "source_file": fields.get("source_file"),
        "page_count": fields.get("page_count"),
        "document_type": fields.get("document_type"),
        "form_no": normalize_text(fields.get("form_no")),
        "symbol": normalize_text(fields.get("symbol")),
        "document_no": normalize_digits(fields.get("document_no")),
        "withholding_org_name": normalize_text(fields.get("withholding_org_name")),
        "withholding_org_tax_code": normalize_digits(fields.get("withholding_org_tax_code")),
        "withholding_org_address": normalize_text(fields.get("withholding_org_address")),
        "withholding_org_phone": normalize_digits(fields.get("withholding_org_phone")),
        "seller_name": normalize_text(fields.get("seller_name")),
        "seller_tax_code": normalize_digits(fields.get("seller_tax_code")),
        "nationality": normalize_text(fields.get("nationality")),
        "contact": normalize_text(fields.get("contact")),
        "id_no": normalize_text(fields.get("id_no")),
        "issue_place": normalize_text(fields.get("issue_place")),
        "issue_date": normalize_date_ddmmyyyy(fields.get("issue_date_text")),
        "tax_breakdown": normalize_tax_breakdown(fields.get("tax_breakdown", {})),
    }