from __future__ import annotations

import base64
import json
import logging
import operator
import os
import re
from pathlib import Path
from typing import Optional

from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage
from typing_extensions import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END

from ..agentState import AgentState

logger = logging.getLogger(__name__)


# ═════════════════════════════════════════════════════════════════════════════
# Hằng
# ═════════════════════════════════════════════════════════════════════════════

_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
_PDF_EXT    = ".pdf"
_ALL_EXTS   = _IMAGE_EXTS | {_PDF_EXT}

_MIME: dict[str, str] = {
    ".jpg":  "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png":  "image/png",
    ".webp": "image/webp",
    ".gif":  "image/gif",
}

# Số trang PDF tối đa gửi VLM (tránh vượt token limit)
_MAX_PDF_PAGES = 4

_PDF_OUTPUT_FIELDS = (
    "doc_type",
    "source_file",
    "ocr_debug_file",
    "page_count",
    "document_type",
    "form_no",
    "symbol",
    "document_no",
    "issue_date",
    "withholding_org_name",
    "withholding_org_tax_code",
    "withholding_org_address",
    "withholding_org_phone",
    "seller_name",
    "seller_tax_code",
    "nationality",
    "contact",
    "id_no",
    "issue_place",
    "tax_breakdown",
    "revenue",
    "vat_tax",
    "pit_tax",
    "total_tax",
    "warnings",
    "is_valid",
)



_VLM_SYSTEM = (
    "Bạn là chuyên gia kế toán Việt Nam. "
    "Nhiệm vụ: trích xuất thông tin từ hóa đơn hoặc chứng từ kế toán. "
    "Chỉ trả về JSON thuần (không markdown, không giải thích)."
)

_VLM_PROMPT = """\
Trích xuất toàn bộ thông tin từ hóa đơn / chứng từ và trả về JSON theo đúng cấu trúc sau:

{
  "vendor":           "tên tổ chức phát hành hóa đơn",
  "vendor_tax_code":  "mã số thuế tổ chức phát hành",
  "vendor_address":   "địa chỉ tổ chức phát hành",
  "invoice_number":   "số hóa đơn",
  "invoice_symbol":   "ký hiệu hóa đơn",
  "date":             "ngày phát hành dạng YYYY-MM-DD",
  "seller_name":      "tên người bán / hộ kinh doanh",
  "seller_tax_code":  "mã số thuế người bán",
  "buyer_name":       "tên người mua",
  "buyer_tax_code":   "mã số thuế người mua",
  "items": [
    {
      "description": "tên hàng hóa / dịch vụ",
      "quantity":    <số lượng dạng số>,
      "unit":        "đơn vị tính",
      "unit_price":  <đơn giá VND dạng số nguyên>,
      "amount":      <thành tiền VND dạng số nguyên>
    }
  ],
  "subtotal":    <tổng trước thuế VND dạng số nguyên>,
  "vat_rate":    <thuế suất GTGT dạng số thập phân, vd 0.10>,
  "vat_amount":  <CHỈ tiền thuế GTGT/VAT: nhãn "Thuế GTGT", "VAT", "Tiền thuế GTGT" — KHÔNG ghi số thuế TNCN vào đây>,
  "pit_amount":  <CHỈ tiền thuế TNCN/khấu trừ TNC: nhãn "Thuế TNCN", "TNC", "Thuế thu nhập cá nhân", "Thu nhập cá nhân từ TMĐT" — KHÔNG ghi số thuế GTGT vào đây>,
  "total_tax":   <tổng thuế GTGT+TNCN đã khấu trừ trên chứng từ (VND, số nguyên) — thường bằng vat_amount+pit_amount>,
  "total":       <chỉ dùng cho hóa đơn bán hàng: tổng thanh toán; trên mẫu 01/CTKT-TMĐT hoặc chứng từ khấu trừ TMĐT thì để null hoặc bằng total_tax — KHÔNG nhầm tổng thuế khấu trừ với doanh thu>,
  "revenue":     <tùy chọn, bằng subtotal nếu là chứng từ khấu trừ: doanh thu chịu thuế / doanh thu báo cáo trên CT>,
  "industry_rows": [ { "industry_group": "...", "revenue": 0, "gtgt": 0, "tncn": 0, "total": 0 } ],
  "currency":    "VND"
}

Quy tắc:
- Mọi số tiền phải là số nguyên (bỏ dấu phẩy, bỏ chữ "VND").
- Với chứng từ khấu trừ thuế TMĐT (vd. 01/CTKT-TMĐT): subtotal/revenue = doanh thu báo cáo trên chứng từ; total_tax = tổng thuế đã khấu trừ; không điền số thuế vào trường total như thể đó là doanh thu.
- Trên chứng từ khấu trừ TMĐT, thường có HAI dòng thuế riêng: GTGT và TNCN — phải gán đúng trường JSON, không đảo vat_amount với pit_amount.
- Trường nào không có trong tài liệu thì để null.
- Trả về JSON thuần, KHÔNG dùng code fence, KHÔNG giải thích.\
"""


# ═════════════════════════════════════════════════════════════════════════════
# 1. State nội bộ
# ═════════════════════════════════════════════════════════════════════════════

class OCRAgentState(TypedDict):
    file_path:  str                               # đầu vào từ AgentState.image_path
    pages_b64:  Optional[list[dict]]              # [{"mime": ..., "b64": ...}, ...]
    vlm_raw:    Optional[str]                     # chuỗi JSON thô từ VLM
    extracted:  Optional[dict]                    # dict đã parse
    result:     Optional[dict]                    # worker_result cuối
    errors:     Annotated[list[str], operator.add]


# ═════════════════════════════════════════════════════════════════════════════
# 2. Nodes
# ═════════════════════════════════════════════════════════════════════════════

def _load_node(state: OCRAgentState) -> dict:
    """
    Node 1 — Đọc file và chuyển thành danh sách ảnh base64.

    - Ảnh : đọc trực tiếp → 1 phần tử trong pages_b64
    - PDF : render từng trang → N phần tử (tối đa _MAX_PDF_PAGES)
    """
    file_path = state["file_path"]
    path      = Path(file_path)

    if not path.exists() or not path.is_file():
        return {"errors": [f"File không tồn tại: {file_path}"]}

    ext = path.suffix.lower()
    if ext not in _ALL_EXTS:
        return {
            "errors": [
                f"Định dạng '{ext}' không hỗ trợ. "
                f"Hỗ trợ: {sorted(_ALL_EXTS)}"
            ]
        }

    # ── Ảnh thông thường ──────────────────────────────────────────────────
    if ext in _IMAGE_EXTS:
        try:
            raw = path.read_bytes()
        except Exception as exc:
            return {"errors": [f"Không đọc được ảnh '{path.name}': {exc}"]}

        b64  = base64.standard_b64encode(raw).decode()
        mime = _MIME[ext]
        logger.info("[OCRAgent] Đọc ảnh %s (%d bytes)", path.name, len(raw))
        return {"pages_b64": [{"mime": mime, "b64": b64}]}

    # ── PDF — render qua pymupdf ──────────────────────────────────────────
    try:
        import fitz  # pymupdf
    except ImportError:
        return {
            "errors": [
                "Cần cài pymupdf để xử lý PDF: pip install pymupdf\n"
                "Hoặc chuyển file PDF sang ảnh JPG/PNG trước khi dùng."
            ]
        }

    try:
        doc = fitz.open(str(path))
        doc_page_count = len(doc)
        pages = []
        total = min(doc_page_count, _MAX_PDF_PAGES)
        for i in range(total):
            page = doc[i]
            # Render ở độ phân giải 2x (144 dpi) để OCR chính xác hơn
            pix  = page.get_pixmap(matrix=fitz.Matrix(2, 2))
            png  = pix.tobytes("png")
            b64  = base64.standard_b64encode(png).decode()
            pages.append({"mime": "image/png", "b64": b64})
        doc.close()
        logger.info(
            "[OCRAgent] PDF '%s' — render %d/%d trang",
            path.name,
            total,
            doc_page_count,
        )
        return {"pages_b64": pages}

    except Exception as exc:
        return {"errors": [f"Không render được PDF '{path.name}': {exc}"]}


def _vlm_extract_node(state: OCRAgentState) -> dict:
    """
    Node 2 — Gọi ChatOpenAI (LangChain) với nội dung ảnh, nhận JSON thô.

    Ưu tiên env vars: OCR_* → DEFAULT_* → hard-coded fallback.
    """
    pages = state.get("pages_b64") or []
    if not pages:
        return {"errors": ["_vlm_extract_node: không có ảnh để xử lý."]}

    api_key = (
        os.getenv("OCR_API_KEY")
        or os.getenv("DEFAULT_API_KEY")
        or os.getenv("OPENAI_API_KEY")
    )
    base_url = (
        os.getenv("OCR_BASE_URL")
        or os.getenv("DEFAULT_BASE_URL")
        or os.getenv("OPENAI_BASE_URL")
    )
    model = (
        os.getenv("OCR_MODEL_ID")
        or os.getenv("DEFAULT_MODEL_ID")
        or os.getenv("OPENAI_MODEL")
        or "gpt-4o-mini"
    )

    if not api_key:
        return {"errors": ["Thiếu API key cho OCR (OCR_API_KEY/DEFAULT_API_KEY/OPENAI_API_KEY)."]}

    llm = ChatOpenAI(
        model=model,
        api_key=api_key,
        base_url=base_url or None,
        temperature=0,
        max_tokens=2048,
    )

    # ── Xây content: mỗi trang là 1 image_url block ──────────────────────
    content: list[dict] = []
    for page in pages:
        content.append({
            "type": "image_url",
            "image_url": {
                "url":    f"data:{page['mime']};base64,{page['b64']}",
                "detail": "high",
            },
        })

    # Khi PDF nhiều trang: hướng dẫn model gộp thông tin
    if len(pages) > 1:
        prompt = (
            f"Tài liệu có {len(pages)} trang. "
            "Hãy xem xét TẤT CẢ trang và gộp thông tin thành MỘT JSON duy nhất.\n\n"
        ) + _VLM_PROMPT
    else:
        prompt = _VLM_PROMPT

    content.append({"type": "text", "text": prompt})

    messages = [
        SystemMessage(content=_VLM_SYSTEM),
        HumanMessage(content=content),
    ]

    try:
        response = llm.invoke(messages)
        raw = response.content or ""
        logger.info("[OCRAgent] VLM (%s) phản hồi %d ký tự", model, len(raw))
        return {"vlm_raw": raw}

    except Exception as exc:
        return {"errors": [f"VLM gọi thất bại (model={model}): {exc}"]}


def _parse_json_node(state: OCRAgentState) -> dict:
    """Node 3 — Parse chuỗi JSON thô từ VLM thành dict Python."""
    raw = state.get("vlm_raw") or ""
    if not raw.strip():
        return {"errors": ["_parse_json_node: VLM trả về chuỗi rỗng."]}

    # Bóc JSON nếu model vẫn bọc trong code fence
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", raw)
    text  = fence.group(1).strip() if fence else raw.strip()

    try:
        extracted = json.loads(text)
        logger.info(
            "[OCRAgent] Parse JSON — vendor: %s | date: %s",
            extracted.get("vendor"), extracted.get("date"),
        )
        return {"extracted": extracted}
    except json.JSONDecodeError as exc:
        preview = raw[:300].replace("\n", " ")
        return {"errors": [f"Không parse được JSON: {exc} | preview='{preview}'"]}


def _build_result_node(state: OCRAgentState) -> dict:
    """Node 4 — Map extracted dict → worker_result format cho aggregate_node."""
    ext    = state.get("extracted") or {}
    errors = [e for e in (state.get("errors") or []) if e]

    data = _normalize_pdf_output(ext=ext, state=state, errors=errors)

    result = {
        "source": "image_ocr",
        "data": data,
        "is_valid": bool(data.get("is_valid")),
        "warnings": data.get("warnings", []),
    }

    logger.info(
        "[OCRAgent] build_result — vendor=%s | subtotal=%s VND | is_valid=%s",
        result["data"]["vendor"],
        f"{result['data']['subtotal']:,.0f}",
        result["is_valid"],
    )
    return {"result": result}


# ─── Helper ───────────────────────────────────────────────────────────────────

def _to_float(v) -> Optional[float]:
    if v is None:
        return None
    try:
        return float(str(v).replace(",", "").strip())
    except (ValueError, TypeError):
        return None


def _n_a(v):
    return "N/A" if v is None or (isinstance(v, str) and not v.strip()) else v


def _as_num_or_na(v):
    n = _to_float(v)
    if n is None:
        return "N/A"
    return int(n) if float(n).is_integer() else round(n, 2)


def _maybe_unswap_vlm_gtgt_tncn(
    v: Optional[float], p: Optional[float]
) -> tuple[Optional[float], Optional[float]]:
    """
    VLM đôi khi đảo hai cột thuế trên chứng từ khấu trừ (dòng TNCN đi trước dòng GTGT).
    Với cùng cơ sở chịu thuế TMĐT, tiền GTGT khấu trừ gần như luôn >= tiền TNCN (tỷ lệ tối thiểu ~2:1 theo bảng suất phổ biến).
    Nếu pit > vat * 1.35 thì coi như đã đảo và hoán đổi trước khi đưa vào tax agent.
    """
    if v is None or p is None or v <= 0 or p <= 0:
        return v, p
    if p > v * 1.35:
        logger.info(
            "[OCRAgent] Hoán GTGT/TNCN: pit (%.0f) > vat (%.0f)*1.35 — có thể VLM đảo cột.",
            p, v,
        )
        return p, v
    return v, p


def _normalize_pdf_output(ext: dict, state: OCRAgentState, errors: list[str]) -> dict:
    """
    Chuẩn hóa output OCR theo schema PDF trong field.md.
    Field thiếu sẽ trả về 'N/A'.
    Đồng thời giữ alias để aggregate_node/main.py đọc được.
    """
    issue_date = _n_a(ext.get("issue_date") or ext.get("date"))
    symbol = _n_a(ext.get("symbol") or ext.get("invoice_symbol"))
    document_no = _n_a(ext.get("document_no") or ext.get("invoice_number"))
    revenue = _as_num_or_na(ext.get("revenue") or ext.get("subtotal"))
    raw_vat = _to_float(ext.get("vat_tax"))
    if raw_vat is None:
        raw_vat = _to_float(ext.get("vat_amount"))
    raw_pit = _to_float(ext.get("pit_tax"))
    if raw_pit is None:
        raw_pit = _to_float(ext.get("pit_amount"))
    raw_vat, raw_pit = _maybe_unswap_vlm_gtgt_tncn(raw_vat, raw_pit)
    vat_tax = _as_num_or_na(raw_vat)
    pit_tax = _as_num_or_na(raw_pit)
    tt_from_ext = _to_float(ext.get("total_tax"))
    if tt_from_ext is not None and tt_from_ext > 0:
        combined_wh = float(tt_from_ext)
    else:
        combined_wh = (raw_vat or 0.0) + (raw_pit or 0.0)
    total_tax = _as_num_or_na(combined_wh) if combined_wh > 0 else _as_num_or_na(ext.get("total_tax"))

    industry_rows = ext.get("industry_rows") if isinstance(ext.get("industry_rows"), list) else []
    page_count = len(state.get("pages_b64") or [])

    data = {
        "doc_type": "tax_withholding_certificate",
        "source_file": state.get("file_path") or "N/A",
        "ocr_debug_file": "N/A",
        "page_count": page_count if page_count > 0 else "N/A",
        "document_type": _n_a(ext.get("document_type")),
        "form_no": _n_a(ext.get("form_no")),
        "symbol": symbol,
        "document_no": document_no,
        "issue_date": issue_date,
        "withholding_org_name": _n_a(ext.get("withholding_org_name") or ext.get("vendor")),
        "withholding_org_tax_code": _n_a(ext.get("withholding_org_tax_code") or ext.get("vendor_tax_code")),
        "withholding_org_address": _n_a(ext.get("withholding_org_address") or ext.get("vendor_address")),
        "withholding_org_phone": _n_a(ext.get("withholding_org_phone")),
        "seller_name": _n_a(ext.get("seller_name")),
        "seller_tax_code": _n_a(ext.get("seller_tax_code")),
        "nationality": _n_a(ext.get("nationality")),
        "contact": _n_a(ext.get("contact")),
        "id_no": _n_a(ext.get("id_no")),
        "issue_place": _n_a(ext.get("issue_place")),
        "tax_breakdown": ext.get("tax_breakdown") if isinstance(ext.get("tax_breakdown"), dict) else "N/A",
        "revenue": revenue,
        "vat_tax": vat_tax,
        "pit_tax": pit_tax,
        "total_tax": total_tax,
        # Schema TMĐT / 01-CTKT: đồng bộ với UI & đối soát
        "revenue_reported": revenue,
        "withheld_gtgt": vat_tax,
        "withheld_tncn": pit_tax,
        "withheld_total": total_tax,
        "issuer_name": _n_a(ext.get("withholding_org_name") or ext.get("vendor")),
        "issuer_tax_code": _n_a(ext.get("withholding_org_tax_code") or ext.get("vendor_tax_code")),
        "taxpayer_name": _n_a(ext.get("seller_name")),
        "taxpayer_tax_code": _n_a(ext.get("seller_tax_code")),
        "industry_rows": industry_rows,
        "warnings": errors if errors else [],
        "is_valid": not errors and bool(ext),
        # Aliases for main.py backward compatibility
        "vendor": _n_a(ext.get("vendor") or ext.get("withholding_org_name")),
        "vendor_tax_code": _n_a(ext.get("vendor_tax_code") or ext.get("withholding_org_tax_code")),
        "vendor_address": _n_a(ext.get("vendor_address") or ext.get("withholding_org_address")),
        "invoice_number": document_no,
        "invoice_symbol": symbol,
        "date": issue_date,
        "items": ext.get("items") if isinstance(ext.get("items"), list) else [],
        "subtotal": revenue if revenue != "N/A" else 0.0,
        "vat_rate": _to_float(ext.get("vat_rate")) or 0.0,
        "vat_amount": vat_tax if vat_tax != "N/A" else 0.0,
        "pit_amount": pit_tax if pit_tax != "N/A" else 0.0,
        "total": _as_num_or_na(ext.get("total")),
        "currency": _n_a(ext.get("currency") or "VND"),
    }

    # Đảm bảo mọi field khai báo đều tồn tại
    for f in _PDF_OUTPUT_FIELDS:
        if f not in data:
            data[f] = "N/A"
    return data


# ═════════════════════════════════════════════════════════════════════════════
# 3. Routing
# ═════════════════════════════════════════════════════════════════════════════

def _route_after_load(state: OCRAgentState) -> str:
    if state.get("errors") or not state.get("pages_b64"):
        return "build_result"
    return "vlm_extract"


def _route_after_vlm(state: OCRAgentState) -> str:
    if state.get("errors") or not state.get("vlm_raw"):
        return "build_result"
    return "parse_json"


# ═════════════════════════════════════════════════════════════════════════════
# 4. Graph — compile một lần khi import
# ═════════════════════════════════════════════════════════════════════════════

def _build_ocr_graph():
    """
    Topology:
        START → load → vlm_extract → parse_json → build_result → END
                  ↓(err)    ↓(err)
             build_result  build_result
    """
    g = StateGraph(OCRAgentState)

    g.add_node("load",         _load_node)
    g.add_node("vlm_extract",  _vlm_extract_node)
    g.add_node("parse_json",   _parse_json_node)
    g.add_node("build_result", _build_result_node)

    g.add_edge(START, "load")
    g.add_conditional_edges("load",        _route_after_load, ["vlm_extract", "build_result"])
    g.add_conditional_edges("vlm_extract", _route_after_vlm,  ["parse_json",  "build_result"])
    g.add_edge("parse_json",   "build_result")
    g.add_edge("build_result", END)

    return g.compile()


_OCR_GRAPH = _build_ocr_graph()


# ═════════════════════════════════════════════════════════════════════════════
# 5. OCRAgent — interface duy nhất main.py gọi
# ═════════════════════════════════════════════════════════════════════════════

class OCRAgent:
    """
    Sub-agent OCR sử dụng ChatOpenAI (LangChain).

    main.py gọi:  ocr_agent.run(state)  →  {"worker_results": [result], "errors": [...]}
    aggregate_node đọc source == "image_ocr" từ worker_results.
    """

    def run(self, state: AgentState) -> dict:
        file_path = state.get("image_path") or ""
        if not file_path:
            return {"errors": ["OCRAgent: thieu image_path trong state."]}

        final: OCRAgentState = _OCR_GRAPH.invoke({
            "file_path": file_path,
            "pages_b64": None,
            "vlm_raw":   None,
            "extracted": None,
            "result":    None,
            "errors":    [],
        })

        errors = [e for e in (final.get("errors") or []) if e]
        result = final.get("result") or {
            "source":   "image_ocr",
            "data": {
                "vendor": "N/A", "invoice_number": "N/A", "date": "N/A",
                "subtotal": 0.0, "vat_amount": 0.0, "pit_amount": 0.0,
                "total_tax": 0.0, "total": 0.0, "currency": "VND", "items": [],
            },
            "is_valid": False,
            "warnings": errors,
        }

        if errors:
            logger.warning("[OCRAgent] Loi: %s", errors)
        return {"worker_results": [result], "errors": errors if errors else []}


# ═════════════════════════════════════════════════════════════════════════════
# 6. Backward-compat — src/sub_agent/__init__.py import run_ocr
# ═════════════════════════════════════════════════════════════════════════════

def run_ocr(image_path: str) -> dict:
    """Wrapper backward-compat cho src/sub_agent/__init__.py."""
    agent   = OCRAgent()
    output  = agent.run({"image_path": image_path, "worker_results": [], "errors": []})
    results = output.get("worker_results", [])
    return results[0] if results else {"source": "image_ocr", "data": {}, "is_valid": False}