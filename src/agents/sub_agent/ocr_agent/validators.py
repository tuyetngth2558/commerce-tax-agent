from typing import Any, Dict, List


def validate_tax_withholding_certificate(fields: Dict[str, Any]) -> Dict[str, Any]:
    warnings: List[str] = []

    required_top_fields = [
        "document_type",
        "document_no",
        "seller_name",
        "seller_tax_code",
        "withholding_org_name",
        "withholding_org_tax_code",
        "issue_date",
    ]

    for field_name in required_top_fields:
        if not fields.get(field_name):
            warnings.append(f"{field_name} missing")

    tax_breakdown = fields.get("tax_breakdown", {})
    total_row = tax_breakdown.get("total", {})

    for metric in ["revenue", "vat_tax", "pit_tax", "total_tax"]:
        if total_row.get(metric) is None:
            warnings.append(f"tax_breakdown.total.{metric} missing")

    # check total_tax = vat_tax + pit_tax
    vat = total_row.get("vat_tax")
    pit = total_row.get("pit_tax")
    total_tax = total_row.get("total_tax")
    if (
        vat is not None
        and pit is not None
        and total_tax is not None
        and vat + pit != total_tax
    ):
        warnings.append("tax_breakdown.total.total_tax mismatch")

    # check goods row if present
    goods_row = tax_breakdown.get("goods", {})
    if goods_row:
        g_vat = goods_row.get("vat_tax")
        g_pit = goods_row.get("pit_tax")
        g_total = goods_row.get("total_tax")
        if (
            g_vat is not None
            and g_pit is not None
            and g_total is not None
            and g_vat + g_pit != g_total
        ):
            warnings.append("tax_breakdown.goods.total_tax mismatch")

    return {
        "is_valid": len(warnings) == 0,
        "warnings": warnings,
    }