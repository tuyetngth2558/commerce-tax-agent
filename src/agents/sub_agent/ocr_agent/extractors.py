from __future__ import annotations

import re
from typing import Any, Dict, List, Optional


TAX_ROW_KEYS = [
    ("goods", "Cung cấp hàng hóa", "10"),
    ("services", "Cung cấp dịch vụ", "11"),
    ("transport_attached_to_goods", "Vận tải, dịch vụ có gắn với hàng hóa", "12"),
    ("other_business", "Hoạt động kinh doanh khác", "13"),
    ("total", "Tổng cộng", "14"),
]


def _normalize_spaces(text: str) -> str:
    text = text.replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _strip_value(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    value = re.sub(r"\s+", " ", value).strip(" .:\n\t")
    return value or None


def _search(pattern: str, text: str, flags: int = re.IGNORECASE) -> Optional[str]:
    m = re.search(pattern, text, flags)
    if not m:
        return None
    return _strip_value(m.group(1))


def _find_all_money_tokens(text: str) -> List[str]:
    """
    Lấy các số dạng tiền như:
    570,000,000
    5,700,000
    2,850,000
    8,550,000
    """
    return re.findall(r"\d{1,3}(?:,\d{3})+", text)


def _clean_line_noise(line: str) -> str:
    """
    Làm sạch line OCR bị vỡ.
    """
    line = line.replace("thuê", "thuế")
    line = line.replace("tố chức", "tổ chức")
    line = line.replace("Vụ", "vụ")
    line = re.sub(r"\s+", " ", line).strip()
    return line


def _join_pages_text(ocr_json: Dict[str, Any]) -> str:
    pages = ocr_json.get("pages", [])
    texts: List[str] = []
    for page in pages:
        txt = page.get("text", "") or ""
        texts.append(txt)
    return "\n\n===PAGE_BREAK===\n\n".join(texts)


def _extract_header_fields(full_text: str) -> Dict[str, Any]:
    """
    Trích các field ở phần đầu chứng từ.
    """
    result = {
        "document_type": "ecommerce_tax_withholding_certificate",
        "symbol": _search(r"Ký hiệu:\s*([A-Z0-9/\-]+)", full_text),
        "form_no": _search(r"Mẫu số:\s*(01/CTKT-TMĐT)", full_text),
        "document_no": _search(r"Ký hiệu:\s*[A-Z0-9/\-]+\s*Số:\s*([0-9]{1,20})", full_text, flags=re.IGNORECASE | re.DOTALL),
    }
    return result

def _get_page_texts(ocr_json: Dict[str, Any]) -> List[str]:
    """
    Lấy text theo từng trang
    """
    pages = ocr_json.get("pages", [])
    return [(p.get("text", "") or "") for p in pages]


def _extract_org_fields(full_text: str) -> Dict[str, Any]:
    """
    Trích phần I. THÔNG TIN TỔ CHỨC KHẤU TRỪ THUẾ
    """
    result = {
        "withholding_org_name": _search(
            r"\[01\]\s*Tên t[ổo] chức trả thu nhập:\s*(.+?)(?=\n\s*\[02\])",
            full_text,
            flags=re.IGNORECASE | re.DOTALL,
        ),
        "withholding_org_tax_code": _search(
            r"\[02\]\s*Mã số thuế:\s*([0-9\-]+)",
            full_text,
        ),
        "withholding_org_address": _search(
            r"\[03\]\s*Địa chỉ:\s*(.+?)(?=\n\s*\[04\])",
            full_text,
            flags=re.IGNORECASE | re.DOTALL,
        ),
        "withholding_org_phone": _search(
            r"\[04\]\s*Điện thoại:\s*([0-9]+)",
            full_text,
        ),
    }
    return result


def _extract_seller_fields(full_text: str) -> Dict[str, Any]:
    """
    Trích phần II. THÔNG TIN HỘ KINH DOANH, CÁ NHÂN KINH DOANH
    """
    result = {
        "seller_name": _search(
            r"\[05\]\s*Họ và tên:\s*(.+?)(?=\n\s*\[06\])",
            full_text,
            flags=re.IGNORECASE | re.DOTALL,
        ),
        "seller_tax_code": _search(
            r"\[06\]\s*Mã số thuế:\s*([0-9\-]+)",
            full_text,
        ),
        "nationality": _search(
            r"\[07\]\s*Quốc tịch:\s*(.+?)(?=\n\s*\[08\])",
            full_text,
            flags=re.IGNORECASE | re.DOTALL,
        ),
        "contact": _search(
            r"\[08\]\s*Địa chỉ hoặc điện thoại liên hệ:\s*(.+?)(?=\n\s*\[09\])",
            full_text,
            flags=re.IGNORECASE | re.DOTALL,
        ),
        "id_no": _search(
            r"\[09\].*?:\s*([A-Z0-9]+)",
            full_text,
        ),
    }
    return result


def _extract_issue_date(full_text: str) -> Dict[str, Any]:
    """
    Trích ngày ở cuối chứng từ, ví dụ:
    Hà Nội, ngày 01 tháng 03 năm 2026
    Điện Biên, ngày 06 tháng 04 năm 2026
    """
    place = _search(
        r"([A-ZÀ-Ỵa-zà-ỵ\s]+),\s*ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{4}",
        full_text,
    )
    day = _search(r"ngày\s+(\d{1,2})\s+tháng\s+\d{1,2}\s+năm\s+\d{4}", full_text)
    month = _search(r"ngày\s+\d{1,2}\s+tháng\s+(\d{1,2})\s+năm\s+\d{4}", full_text)
    year = _search(r"ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+(\d{4})", full_text)

    issue_date_text = None
    if day and month and year:
        issue_date_text = f"{int(day):02d}/{int(month):02d}/{year}"

    return {
        "issue_place": _strip_value(place),
        "issue_date_text": issue_date_text,
    }
def _extract_tax_table_from_noisy_text(full_text: str, page_texts: Optional[List[str]] = None) -> Dict[str, Any]:
    """
    Case OCR bị vỡ bảng nặng:
    - page 1 có dòng hàng hóa + 4 số
    - page 2 có phần còn lại, thường có nhiều số 0 và 1/11/113 bị OCR sai
    - tổng cộng thường có 4 số cuối cùng ở gần cuối page 2

    Logic:
    1. Tìm row 'goods' bằng anchor 'Cung cấp' gần cụm số đầu tiên.
    2. Các row còn lại trong mẫu này thường = 0 nếu OCR không đọc rõ.
    3. Tìm row total bằng cách lấy 4 số tiền cuối cùng gần 'Tổng cộng'.
    """
    rows: Dict[str, Dict[str, Optional[str]]] = {
        "goods": {
            "label": "Cung cấp hàng hóa",
            "code": "10",
            "revenue": None,
            "vat_tax": None,
            "pit_tax": None,
            "total_tax": None,
        },
        "services": {
            "label": "Cung cấp dịch vụ",
            "code": "11",
            "revenue": None,
            "vat_tax": None,
            "pit_tax": None,
            "total_tax": None,
        },
        "transport_attached_to_goods": {
            "label": "Vận tải, dịch vụ có gắn với hàng hóa",
            "code": "12",
            "revenue": None,
            "vat_tax": None,
            "pit_tax": None,
            "total_tax": None,
        },
        "other_business": {
            "label": "Hoạt động kinh doanh khác",
            "code": "13",
            "revenue": None,
            "vat_tax": None,
            "pit_tax": None,
            "total_tax": None,
        },
        "total": {
            "label": "Tổng cộng",
            "code": "14",
            "revenue": None,
            "vat_tax": None,
            "pit_tax": None,
            "total_tax": None,
        },
    }

    text = _normalize_spaces(full_text)
    p1 = _normalize_spaces(page_texts[0]) if page_texts and len(page_texts) >= 1 else text
    p2 = _normalize_spaces(page_texts[1]) if page_texts and len(page_texts) >= 2 else text

    # 1) Goods row: ưu tiên bắt ở page 1, quanh code [10]
    goods_patterns = [
        r"Cung cấp\s*hàng\s*hóa\s*\[10\]\s*(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)",
        r"1\s*Cung cấp\s*hàng\s*hóa.*?\[10\]\s*(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)",
        r"\[10\]\s*(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)",
    ]
    for pat in goods_patterns:
        m = re.search(pat, p1, re.IGNORECASE | re.DOTALL)
        if m:
            rows["goods"]["revenue"] = m.group(1)
            rows["goods"]["vat_tax"] = m.group(2)
            rows["goods"]["pit_tax"] = m.group(3)
            rows["goods"]["total_tax"] = m.group(4)
            break

    # 2) Total row: ưu tiên bắt ở page 2
    total_patterns = [
        r"Tổng cộng:?\s*\[14\]\s*(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)",
        r"Tổng cộng:?\s*(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)\s+(\d{1,3}(?:,\d{3})+)",
    ]
    for pat in total_patterns:
        m = re.search(pat, p2, re.IGNORECASE | re.DOTALL)
        if m:
            rows["total"]["revenue"] = m.group(1)
            rows["total"]["vat_tax"] = m.group(2)
            rows["total"]["pit_tax"] = m.group(3)
            rows["total"]["total_tax"] = m.group(4)
            break

    # 3) fallback total = 4 số cuối
    if rows["total"]["revenue"] is None:
        money_tokens = _find_all_money_tokens(text)
        if len(money_tokens) >= 4:
            last4 = money_tokens[-4:]
            rows["total"]["revenue"] = last4[0]
            rows["total"]["vat_tax"] = last4[1]
            rows["total"]["pit_tax"] = last4[2]
            rows["total"]["total_tax"] = last4[3]

    # 4) services / transport / other thường là 0
    zero_block_patterns = {
        "services": r"Cung cấp dịch\s*vụ.*?0\s+0\s+0\s+0",
        "transport_attached_to_goods": r"Vận tải.*?gắn với.*?hàng hóa.*?0\s+0\s+0\s+0",
        "other_business": r"Hoạt động.*?kinh doanh.*?khác.*?0\s+0\s+0\s+0",
    }
    for key, pattern in zero_block_patterns.items():
        if re.search(pattern, text, re.IGNORECASE | re.DOTALL):
            rows[key]["revenue"] = "0"
            rows[key]["vat_tax"] = "0"
            rows[key]["pit_tax"] = "0"
            rows[key]["total_tax"] = "0"

    # 5) fallback rất thực dụng cho mẫu này:
    # nếu goods chưa ra nhưng total đã ra, copy total sang goods
    if rows["goods"]["revenue"] is None and rows["total"]["revenue"] is not None:
        rows["goods"]["revenue"] = rows["total"]["revenue"]
        rows["goods"]["vat_tax"] = rows["total"]["vat_tax"]
        rows["goods"]["pit_tax"] = rows["total"]["pit_tax"]
        rows["goods"]["total_tax"] = rows["total"]["total_tax"]

    return rows

def extract_tax_withholding_certificate(ocr_json: Dict[str, Any]) -> Dict[str, Any]:
    """
    Hàm chính cho file CTKT-TMĐT.
    Input:
        ocr_json = {
            "source_file": "...pdf",
            "pages": [
                {"image": "...", "text": "..."},
                {"image": "...", "text": "..."}
            ]
        }

    Output:
        dict đã trích xuất đủ dữ liệu thô để đưa sang normalizer.
    """
    full_text = _join_pages_text(ocr_json)
    full_text = _normalize_spaces(full_text)
    page_texts = _get_page_texts(ocr_json)

    result: Dict[str, Any] = {
        "source_file": ocr_json.get("source_file"),
        "page_count": len(ocr_json.get("pages", [])),
    }

    result.update(_extract_header_fields(full_text))
    result.update(_extract_org_fields(full_text))
    result.update(_extract_seller_fields(full_text))
    result.update(_extract_issue_date(full_text))
    result["tax_breakdown"] = _extract_tax_table_from_noisy_text(full_text, page_texts)

    return result