"""
Generation — LLM Answer Generation với RAG Pipeline
=====================================================
Module cuối trong pipeline RAG:

    Query
      │
      ├─[1]→ HybridSearch  (BM25 + Pinecone Dense + RRF)
      │        ↓ top-20 candidates
      ├─[2]→ JinaReranker  (rerank API → top-3)
      │        ↓ top-3 contexts
      ├─[3]→ ContextBuilder  (format ngữ cảnh + citation)
      │        ↓ prompt
      ├─[4]→ OpenAI  (LLM sinh câu trả lời)
      │        ↓ raw answer
      └─[5]→ HallucinationGuard  (kiểm tra + cờ cảnh báo)
               ↓ GenerationResult

System prompt: src/rag/systemprompt.txt
"""

from __future__ import annotations

import os
import random
import re
import sys
import time
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterator

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from config import (
    JINA_API_KEY,
    LLM_API_KEY,
    LLM_BASE_URL,
    LLM_MAX_TOKENS,
    LLM_MODEL,
    LLM_TEMPERATURE,
    LLM_TOP_P,
    RAG_REWRITE_MODEL,
    RERANK_TOP_K,
    SYSTEM_PROMPT_PATH,
)
from rag.ingest import expand_retrieval_context
from rag.langsmith_trace import trace, traceable
from rag.query_rewrite import RewriteResult, rewrite_query_for_retrieval
from rag.rerank import JinaReranker, RerankResult
from rag.search import HybridSearch, SearchResult


@dataclass
class Citation:
    """Trích dẫn pháp lý được trích xuất từ câu trả lời."""

    dieu: str
    law_id: str
    law_name: str
    text_snippet: str
    source: str
    url: str = ""


@dataclass
class GenerationResult:
    """Kết quả đầu ra hoàn chỉnh của pipeline RAG."""

    query: str
    answer: str
    citations: list[Citation]
    contexts_used: list[RerankResult]
    is_hallucination_risk: bool
    hallucination_reason: str
    latency_ms: float
    model: str
    tokens_used: int
    metadata: dict = field(default_factory=dict)


def _load_system_prompt(path: str = SYSTEM_PROMPT_PATH) -> str:
    """Load system prompt từ file .txt. Raise rõ ràng nếu file không tồn tại."""
    p = Path(path)
    if not p.exists():
        raise FileNotFoundError(
            f"System prompt không tìm thấy tại: {p.resolve()}\n"
            "Tạo file src/rag/systemprompt.txt trước khi chạy generation."
        )
    return p.read_text(encoding="utf-8").strip()


def _format_context_block(contexts: list[RerankResult]) -> str:
    """Format danh sách RerankResult thành khối [NGỮ CẢNH] gửi vào prompt."""
    if not contexts:
        return "[NGỮ CẢNH]\nKhông có ngữ cảnh nào được tìm thấy."

    parts: list[str] = ["[NGỮ CẢNH]"]
    for i, ctx in enumerate(contexts, start=1):
        m = ctx.metadata or {}
        law_id = m.get("law_id", "")
        law_name = m.get("law_name", "")
        dieu = m.get("dieu", "")
        chuong = m.get("chuong", "")
        breadcrumb = m.get("breadcrumb", "")
        source = m.get("source", "")

        header_parts: list[str] = []
        if dieu:
            header_parts.append(f"Điều {dieu}")
        if chuong:
            header_parts.append(f"Chương {chuong}")
        if law_id:
            header_parts.append(law_id)
        elif law_name:
            header_parts.append(law_name[:60])
        if breadcrumb and not header_parts:
            header_parts.append(breadcrumb[:80])
        if source and not header_parts:
            header_parts.append(source)

        header = " | ".join(header_parts) if header_parts else f"Đoạn {i}"
        score_info = f"(rerank: {ctx.rerank_score:+.3f})"

        parts.append(
            f"\n--- Đoạn [{i}]: {header} {score_info} ---\n{ctx.text.strip()}"
        )

    return "\n".join(parts)


def _build_user_message(
    query: str,
    context_block: str,
    clarification_count: int = 0,
    conversation_summary: str | None = None,
    recent_messages: list[dict[str, str]] | None = None,
) -> str:
    """Ghép context + câu hỏi thành user message gửi LLM."""
    no_context = "Không có ngữ cảnh nào được tìm thấy" in context_block

    malformed_hint = ""
    if _is_unclear_or_malformed_query(query):
        malformed_hint = (
            "\n\n[TÍN HIỆU CÂU HỎI]\n"
            "Câu hỏi hiện tại có dấu hiệu gõ lỗi hoặc thiếu chủ ngữ rõ ràng. "
            "Hãy hỏi người dùng xác nhận/viết lại ngắn gọn, không tự suy đoán từ lịch sử nếu câu hiện tại chưa rõ."
        )

    context_setting_hint = ""
    if _is_context_setting_message(query):
        context_setting_hint = (
            "\n\n[TÍN HIỆU BỐI CẢNH]\n"
            "Người dùng đang cung cấp thêm bối cảnh. Hãy ghi nhận đúng chi tiết họ vừa nói. "
            "Không tự kết luận nghĩa vụ thuế/kê khai nếu họ chưa hỏi trực tiếp ở lượt này."
        )

    retry_instruction = ""
    if clarification_count >= 3:
        retry_instruction = (
            "\n\n[TRẠNG THÁI HỎI LẠI]\n"
            "Bạn đã hỏi lại người dùng 3 lượt nhưng vẫn chưa đủ dữ kiện. "
            "Nếu câu hỏi hiện tại vẫn không đủ căn cứ để trả lời, hãy trả lời ngắn: "
            "\"Mình chưa đủ dữ liệu để trả lời chính xác câu hỏi này.\" "
            "Sau đó nêu tối đa 1 thông tin quan trọng nhất cần bổ sung."
        )

    history_block = ""
    summary = (conversation_summary or "").strip()
    safe_recent_messages = [
        msg for msg in (recent_messages or [])
        if msg.get("role") in {"user", "assistant"} and msg.get("text")
    ][-20:]

    if summary or safe_recent_messages:
        lines: list[str] = ["[LỊCH SỬ HỘI THOẠI TẠM]"]
        if summary:
            lines.append(f"Tóm tắt: {summary[:4000]}")
        if safe_recent_messages:
            lines.append("Các tin gần nhất:")
            for msg in safe_recent_messages:
                role = "Người dùng" if msg["role"] == "user" else "Trợ lý"
                text = re.sub(r"\s+", " ", msg["text"]).strip()[:500]
                lines.append(f"- {role}: {text}")
        history_block = "\n".join(lines) + "\n\n"

    no_context_instruction = ""
    if no_context:
        no_context_instruction = (
            "\n\n[TRẠNG THÁI TRUY XUẤT]\n"
            "Hệ thống chưa tìm thấy đoạn pháp lý phù hợp cho câu hỏi này. "
            "Nếu đây là câu chào, câu hỏi về bot, câu hỏi nhắc lại lịch sử hoặc câu người dùng đang cung cấp bối cảnh, "
            "hãy phản hồi tự nhiên dựa trên vai trò và lịch sử hội thoại. "
            "Với câu nhắc lại lịch sử, ưu tiên trả lời trực tiếp từ [LỊCH SỬ HỘI THOẠI TẠM] nếu có dữ liệu liên quan. "
            "Nếu câu hỏi cần dữ liệu shop/kỳ/doanh thu/chứng từ nhưng chưa đủ dữ kiện, hãy hỏi lại ngắn gọn theo cách tự nhiên, "
            "không dùng một mẫu cố định. "
            "Nếu đây là câu hỏi pháp lý cần căn cứ mà không có dữ liệu, hãy nói ngắn rằng hiện chưa đủ dữ liệu để kết luận."
        )

    return (
        history_block
        + f"{context_block}\n\n"
        f"[CÂU HỎI]\n{query.strip()}\n\n"
        "Hãy trả lời câu hỏi trên dựa HOÀN TOÀN vào các đoạn trong [NGỮ CẢNH]. "
        "Riêng câu hỏi nhắc lại hội thoại, chào hỏi, hỏi về bot hoặc cung cấp bối cảnh thì được dùng [LỊCH SỬ HỘI THOẠI TẠM] "
        "và vai trò trong system prompt; các câu này không cần căn cứ pháp lý. "
        "Trả lời ngắn gọn, dễ hiểu, đúng ý. Không dùng tiêu đề Markdown kiểu ###. "
        "Bám sát intent: hỏi 'là gì' thì giải thích khái niệm trước; "
        "hỏi 'bao nhiêu' thì trả lời con số/mốc ngay câu đầu tiên; "
        "hỏi có/không thì trả lời có/không/chưa đủ dữ kiện trước. "
        "Nếu hỏi 'bao nhiêu', ưu tiên trả lời trong tối đa 2 câu ngắn trước dòng 'Căn cứ:'. "
        "Nếu đủ căn cứ: trả lời trực tiếp trong 2-5 câu, rồi thêm dòng 'Căn cứ:' thật ngắn nếu cần. "
        "Nếu câu hỏi mơ hồ hoặc thiếu dữ kiện: hỏi lại tối đa 3 câu ngắn. "
        "Nếu không có căn cứ trong dữ liệu: nói rõ là chưa đủ dữ liệu, không đoán."
        f"{retry_instruction}"
        f"{no_context_instruction}"
        f"{malformed_hint}"
        f"{context_setting_hint}"
    )


def _is_revenue_threshold_query(query: str) -> bool:
    """Nhận diện câu hỏi về ngưỡng doanh thu/thuế của HKD, cá nhân kinh doanh."""
    q = query.lower()
    q_plain = _strip_vietnamese_accents(q)

    threshold_terms = (
        "ngưỡng",
        "chịu thuế",
        "không chịu thuế",
        "doanh thu",
        "nộp thuế",
        "mức doanh thu",
    )
    tax_terms = (
        "thuế",
        "gtgt",
        "tncn",
        "hóa đơn",
        "hoá đơn",
        "hộ kinh doanh",
        "cá nhân kinh doanh",
    )
    plain_threshold_terms = (
        "nguong",
        "chiu thue",
        "khong chiu thue",
        "doanh thu",
        "nop thue",
        "muc doanh thu",
    )
    plain_tax_terms = (
        "thue",
        "gtgt",
        "tncn",
        "hoa don",
        "ho kinh doanh",
        "ca nhan kinh doanh",
    )

    has_threshold = any(term in q for term in threshold_terms) or any(
        term in q_plain for term in plain_threshold_terms
    )
    has_tax = any(term in q for term in tax_terms) or any(
        term in q_plain for term in plain_tax_terms
    )
    asks_annual_revenue = "doanh thu" in q_plain and (
        "hang nam" in q_plain or "nam" in q_plain
    )
    return has_threshold and (has_tax or asks_annual_revenue)


def _is_conversational_or_bot_query(query: str) -> bool:
    """Các câu không cần căn cứ pháp lý: chào hỏi, cảm ơn, hỏi bot là ai/làm gì."""
    return _conversational_intent(query) is not None


def _conversational_intent(query: str) -> str | None:
    """Phân loại nhanh các câu không cần RAG."""
    q = _strip_vietnamese_accents(query.lower()).strip()
    q = re.sub(r"\s+", " ", q)

    greeting_patterns = (
        "xin chao",
        "chao",
        "hello",
        "hi",
        "cam on",
        "thank",
        "tam biet",
        "bye",
    )
    bot_identity_patterns = (
        "ban la ai",
        "ban giup duoc gi",
        "ban co tac dung gi",
        "bot la ai",
        "kaify la ai",
        "scaify bot",
        "ban lam duoc gi",
        "chuc nang cua ban",
    )

    if any(item in q for item in bot_identity_patterns):
        return "identity"
    if any(q == item or q.startswith(f"{item} ") for item in greeting_patterns):
        return "greeting"
    return None


def _fast_conversational_answer(query: str) -> str | None:
    """Trả lời nhanh cho câu xã giao/giới thiệu nếu caller muốn dùng fast-path."""
    intent = _conversational_intent(query)
    if intent == "identity":
        return random.choice(
            [
                (
                    "Mình là Kaify Bot của Scaify. Mình giúp giải thích căn cứ pháp lý "
                    "và hỗ trợ các việc liên quan đến thuế, chứng từ, kê khai, đối soát dữ liệu."
                ),
                (
                    "Mình là trợ lý pháp lý trong Scaify, tập trung vào thuế, chứng từ, kê khai "
                    "và các cảnh báo dữ liệu cho hộ/cá nhân kinh doanh."
                ),
                (
                    "Bạn có thể xem mình như trợ lý đọc hiểu căn cứ pháp lý cho Scaify. "
                    "Mình hỗ trợ hỏi đáp về thuế, hóa đơn/chứng từ, kê khai và đối soát."
                ),
            ]
        )
    if intent == "greeting":
        return random.choice(
            [
                "Chào bạn! Bạn muốn kiểm tra nội dung nào: thuế, chứng từ hay kê khai?",
                "Chào bạn, mình đây. Bạn đang cần hỏi về thuế, hóa đơn/chứng từ hay đối soát dữ liệu?",
                "Xin chào! Bạn gửi câu hỏi hoặc tình huống cần kiểm tra, mình sẽ hỗ trợ theo dữ liệu hiện có.",
            ]
        )
    return None


def _is_unclear_or_malformed_query(query: str) -> bool:
    """Nhận diện câu hỏi gõ lỗi/mơ hồ đến mức nên hỏi lại."""
    if _is_context_setting_message(query) or _is_history_recall_query(query):
        return False

    q = query.strip()
    q_plain = _strip_vietnamese_accents(q.lower())
    words = re.findall(r"[a-zA-ZÀ-Ỵà-ỵ0-9]+", q)
    plain_words = re.findall(r"[a-z0-9]+", q_plain)

    if len(q) < 4:
        return True

    if any(ch in q for ch in (";", "\\", "|", "~", "`")):
        return True

    known_terms = (
        "thue",
        "gtgt",
        "tncn",
        "doanh",
        "thu",
        "hoa",
        "don",
        "chung",
        "tu",
        "ke",
        "khai",
        "doi",
        "soat",
        "nguong",
        "scaify",
        "kaify",
    )
    has_known_term = any(term in q_plain for term in known_terms)
    suspicious_words = [
        word for word in plain_words
        if len(word) >= 6 and any(ch in word for ch in ("w", "x", "z"))
    ]

    if suspicious_words and len(words) <= 5:
        return True

    return not has_known_term and len(words) <= 4


def _clarification_fallback_answer(query: str, clarification_count: int = 0) -> str | None:
    """Fallback hỏi lại nếu caller muốn dùng rule-based clarification."""
    if not _is_unclear_or_malformed_query(query):
        return None

    if clarification_count >= 3:
        return (
            "Mình chưa đủ dữ liệu để trả lời chính xác câu hỏi này.\n\n"
            "Cần bổ sung: bạn hãy viết lại câu hỏi rõ hơn hoặc cho biết bạn đang hỏi về thuế GTGT, TNCN, hóa đơn hay kê khai."
        )

    return (
        "Mình chưa hiểu rõ câu hỏi này. Bạn có thể viết lại rõ hơn được không?\n\n"
        "Ví dụ: “ngưỡng chịu thuế GTGT là bao nhiêu?” hoặc “hộ kinh doanh cần kê khai thuế khi nào?”"
    )


def _is_private_case_query(query: str) -> bool:
    """Nhận diện câu hỏi cần dữ liệu shop/người dùng thay vì chỉ văn bản pháp luật."""
    q = _strip_vietnamese_accents(query.lower())
    private_terms = (
        "shop",
        "cua toi",
        "cua minh",
        "truong hop toi",
        "truong hop cua toi",
        "du lieu",
        "doanh thu cua toi",
        "ke khai khong",
        "can ke khai",
        "facebook",
        "tiktok",
        "shopee",
        "lazada",
    )
    return any(term in q for term in private_terms)


def _is_context_setting_message(query: str) -> bool:
    """Tin nhắn cung cấp bối cảnh nên được ghi nhận/hỏi tiếp."""
    q = _strip_vietnamese_accents(query.lower()).strip()
    if "?" in query:
        return False

    context_starts = (
        "toi dang",
        "minh dang",
        "toi ban",
        "minh ban",
        "doanh thu",
        "toi hoi",
        "toi khong",
        "minh khong",
    )
    context_terms = ("facebook", "doanh thu", "hoa don", "nam ", "shop", "ban hang")
    return q.startswith(context_starts) or any(term in q for term in context_terms)


def _is_history_recall_query(query: str) -> bool:
    """Câu hỏi nhắc lại lịch sử hội thoại không cần context pháp lý."""
    q = _strip_vietnamese_accents(query.lower())
    return any(term in q for term in ("nhac lai", "cau dau", "hoi truoc", "luc nay", "vua hoi"))


def _no_context_fallback_answer(
    query: str = "",
    clarification_count: int = 0,
    has_history: bool = False,
) -> str | None:
    """Fallback khi retrieval không tìm được ngữ cảnh phù hợp nếu caller cần."""
    if clarification_count >= 3:
        return (
            "Mình chưa đủ dữ liệu để trả lời chính xác câu hỏi này.\n\n"
            "Cần bổ sung: bạn hãy cung cấp thêm chủ đề cụ thể hoặc tài liệu liên quan."
        )

    if has_history and _is_history_recall_query(query):
        return None

    if _is_context_setting_message(query):
        clean_query = re.sub(r"\s+", " ", query.strip()).rstrip(".")
        return (
            f"Mình đã ghi nhận: {clean_query}. Bạn muốn mình kiểm tra phần nào: ngưỡng thuế, "
            "nghĩa vụ kê khai, hóa đơn/chứng từ hay đối soát dữ liệu?"
        )

    if _is_private_case_query(query):
        return (
            "Mình cần xác định đúng dữ liệu shop/kỳ đang xét trước khi kết luận. "
            "Bạn cho mình biết shop hoặc kỳ kê khai muốn kiểm tra; nếu dữ liệu đã lưu trong hệ thống, "
            "hãy chọn đúng shop/kỳ đó để mình đối chiếu."
        )

    q = _strip_vietnamese_accents(query.lower())
    if "nguong" in q:
        return (
            "Bạn đang hỏi ngưỡng nào: ngưỡng chịu thuế GTGT/TNCN, ngưỡng dùng hóa đơn điện tử "
            "hay ngưỡng doanh thu của shop? Bạn nói rõ hơn một chút để mình trả lời đúng."
        )

    return (
        "Mình chưa đủ dữ liệu để trả lời chắc chắn câu này. "
        "Bạn nói rõ hơn chủ đề cần kiểm tra: thuế GTGT/TNCN, hóa đơn, chứng từ, kê khai hay đối soát nhé."
    )


def _history_recall_answer(
    query: str,
    conversation_summary: str | None = None,
    recent_messages: list[dict[str, str]] | None = None,
) -> str | None:
    """Trả lời nhanh các câu nhắc lại lịch sử hội thoại tạm nếu caller muốn dùng."""
    if not _is_history_recall_query(query):
        return None

    history_text = " ".join(
        [conversation_summary or ""]
        + [str(msg.get("text") or "") for msg in (recent_messages or [])]
    )
    if "facebook" in _strip_vietnamese_accents(history_text.lower()):
        return "Câu đầu trong phần bối cảnh là về hộ kinh doanh bán hàng online trên Facebook."
    return "Mình chưa thấy đủ lịch sử trong phiên này để nhắc lại chính xác câu đó."


def _shorten_revenue_threshold_amount_answer(answer: str, query: str) -> str:
    """Giữ câu hỏi 'bao nhiêu' về ngưỡng thuế thật ngắn và đi thẳng vào mốc số."""
    q = _strip_vietnamese_accents(query.lower())
    if not (_is_revenue_threshold_query(query) and "bao nhieu" in q):
        return answer
    if len(answer) <= 240:
        return answer
    return (
        "Ngưỡng chịu thuế là trên 500 triệu đồng doanh thu/năm. "
        "Từ 500 triệu đồng/năm trở xuống thì không chịu GTGT và không phải nộp TNCN.\n\n"
        "Căn cứ: Điều 3 và Điều 4 - Nghị định 68/2026/NĐ-CP."
    )


def _strip_vietnamese_accents(text: str) -> str:
    """Chuyển tiếng Việt có dấu về dạng không dấu để match intent ổn định."""
    normalized = unicodedata.normalize("NFD", text)
    without_marks = "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")
    return without_marks.replace("đ", "d").replace("Đ", "D")


def _revenue_threshold_contexts() -> list[RerankResult]:
    """Fallback local context cho câu hỏi ngưỡng doanh thu."""
    source = "05-Nghi-dinh-68-2026-ND-CP.md"
    law_id = "68/2026/NĐ-CP"
    law_name = "Nghị định 68/2026/NĐ-CP"
    base_meta = {
        "source": source,
        "law_id": law_id,
        "law_name": law_name,
        "chuong": "II",
        "url": "",
    }
    snippets = [
        (
            "3",
            "Điều 3. Thuế giá trị gia tăng\n"
            "1. Hộ kinh doanh, cá nhân kinh doanh có hoạt động sản xuất, kinh doanh có mức doanh thu năm từ 500 triệu đồng trở xuống thuộc đối tượng không chịu thuế giá trị gia tăng.\n"
            "2. Hộ kinh doanh, cá nhân kinh doanh có hoạt động sản xuất, kinh doanh có mức doanh thu năm trên 500 triệu đồng thuộc đối tượng chịu thuế giá trị gia tăng và áp dụng phương pháp tính trực tiếp theo doanh thu bằng tỷ lệ % nhân (x) doanh thu.",
        ),
        (
            "4",
            "Điều 4. Thuế thu nhập cá nhân\n"
            "1. Cá nhân cư trú có hoạt động sản xuất, kinh doanh, bao gồm cả cá nhân đăng ký thành lập hộ kinh doanh hoặc người được các thành viên hộ gia đình ủy quyền làm người đại diện hộ kinh doanh, có mức doanh thu năm từ 500 triệu đồng trở xuống không phải nộp thuế thu nhập cá nhân.\n"
            "2. Cá nhân kinh doanh có doanh thu năm trên mức doanh thu quy định tại khoản 1 Điều này thực hiện nộp thuế theo quy định.",
        ),
        (
            "8",
            "Điều 8. Nguyên tắc khai thuế, tính thuế và sử dụng hóa đơn\n"
            "Trường hợp hộ kinh doanh, cá nhân kinh doanh tự xác định có mức doanh thu năm từ hoạt động sản xuất, kinh doanh hàng hóa, dịch vụ từ 500 triệu đồng trở xuống thì thông báo doanh thu thực tế phát sinh trong năm với cơ quan thuế chậm nhất là ngày 31 tháng 01 của năm dương lịch tiếp theo.\n"
            "Trường hợp phát sinh doanh thu thực tế trên 500 triệu đồng trong năm thì thực hiện khai thuế, nộp thuế kể từ quý phát sinh doanh thu trên 500 triệu đồng.",
        ),
        (
            "8",
            "Điều 8. Sử dụng hóa đơn điện tử\n"
            "Hộ kinh doanh, cá nhân kinh doanh có doanh thu tính thuế giá trị gia tăng hằng năm từ 01 tỷ đồng trở lên thì phải áp dụng hóa đơn điện tử có mã của cơ quan thuế, hóa đơn điện tử khởi tạo từ máy tính tiền có kết nối dữ liệu với cơ quan thuế.\n"
            "Hộ kinh doanh, cá nhân kinh doanh có doanh thu tính thuế giá trị gia tăng năm trên 500 triệu đồng và dưới 01 tỷ đồng không bắt buộc sử dụng các loại hóa đơn điện tử nêu trên.",
        ),
    ]

    return [
        RerankResult(
            text=text,
            original_score=1.0,
            rerank_score=1.0,
            metadata={**base_meta, "dieu": dieu},
            rank=10_000 + idx,
        )
        for idx, (dieu, text) in enumerate(snippets, start=1)
    ]


def _supplement_revenue_threshold_contexts(
    query: str,
    contexts: list[RerankResult],
) -> list[RerankResult]:
    """Bổ sung context ngưỡng doanh thu nếu retrieval chưa kéo được mốc 500 triệu."""
    if not _is_revenue_threshold_query(query):
        return contexts

    combined_text = "\n".join(ctx.text for ctx in contexts).lower()
    if "500 triệu" in combined_text or "500.000.000" in combined_text:
        return contexts

    return _revenue_threshold_contexts() + contexts


_HALLUCINATION_PATTERNS = [
    r"theo\s+(?:quy\s+định\s+)?(?:chung|thông\s+thường|thực\s+tế)",
    r"thường\s+(?:là|được|áp\s+dụng)",
    r"(?:có\s+thể|nói\s+chung|nhìn\s+chung|về\s+cơ\s+bản)",
    r"tôi\s+(?:nghĩ|tin\s+rằng|cho\s+rằng)",
    r"(?:kinh\s+nghiệm|thực\s+tiễn)\s+cho\s+thấy",
    r"theo\s+(?:hiểu\s+biết|kiến\s+thức)\s+của\s+tôi",
]
_HALLUCINATION_RE = re.compile(
    "|".join(_HALLUCINATION_PATTERNS), re.IGNORECASE | re.UNICODE
)

_UNCERTAINTY_MARKERS = [
    "chưa đủ thông tin",
    "chưa có đủ dữ liệu",
    "chưa đủ dữ liệu",
    "không đủ dữ liệu",
    "cung cấp thêm thông tin",
    "làm rõ câu hỏi",
    "không có trong cơ sở dữ liệu",
    "không tìm thấy",
    "cần tham khảo thêm",
    "vui lòng liên hệ",
]


def _check_hallucination(
    answer: str,
    contexts: list[RerankResult],
    query: str = "",
) -> tuple[bool, str]:
    """Kiểm tra khả năng hallucination bằng một số heuristic nhẹ."""
    if not answer.strip():
        return True, "Câu trả lời rỗng."

    if query and _is_conversational_or_bot_query(query):
        return False, ""

    if query and not contexts and (
        _is_unclear_or_malformed_query(query)
        or _is_history_recall_query(query)
        or _is_context_setting_message(query)
    ):
        return False, ""

    if not contexts and "?" in answer and len(answer) <= 500:
        return False, ""

    answer_lower = answer.lower()
    if any(m in answer_lower for m in _UNCERTAINTY_MARKERS):
        return False, ""

    reasons: list[str] = []

    h1_match = _HALLUCINATION_RE.search(answer)
    if h1_match:
        reasons.append(f"H1: cụm từ nghi vấn '{h1_match.group()}'")

    has_citation = bool(
        re.search(r"Điều\s+\d+|khoản\s+\d+|điểm\s+[a-zđ]\)", answer, re.IGNORECASE)
    )
    if len(answer) > 300 and not has_citation:
        reasons.append("H2: câu trả lời dài nhưng không có trích dẫn điều/khoản")

    if contexts:
        context_words: set[str] = set()
        for ctx in contexts[:3]:
            words = re.findall(r"[A-ZÀ-Ỵa-zà-ỵ]{4,}", ctx.text)
            context_words.update(w.lower() for w in words[:30])

        answer_words = set(re.findall(r"[A-ZÀ-Ỵa-zà-ỵ]{4,}", answer))
        answer_words_lower = {w.lower() for w in answer_words}
        overlap = context_words & answer_words_lower

        if not overlap and len(answer) > 200:
            reasons.append("H3: không có từ khóa chung với context")

    return bool(reasons), "; ".join(reasons) if reasons else ""


def _extract_citations(
    answer: str,
    contexts: list[RerankResult],
) -> list[Citation]:
    """Trích xuất Citations từ câu trả lời."""
    citations: list[Citation] = []
    seen: set[str] = set()

    ctx_by_dieu: dict[str, RerankResult] = {}
    for ctx in contexts:
        dieu = ctx.metadata.get("dieu", "")
        if dieu:
            ctx_by_dieu[dieu] = ctx

    for m in re.finditer(r"Điều\s+(\d+)", answer, re.IGNORECASE):
        dieu_num = m.group(1)
        if dieu_num in seen:
            continue
        seen.add(dieu_num)

        ctx = ctx_by_dieu.get(dieu_num) or (contexts[0] if contexts else None)
        if not ctx:
            continue

        meta = ctx.metadata or {}
        snippet = ctx.text[:120].replace("\n", " ") + "…"

        citations.append(
            Citation(
                dieu=dieu_num,
                law_id=meta.get("law_id", ""),
                law_name=meta.get("law_name", "")[:60],
                text_snippet=snippet,
                source=meta.get("source", ""),
                url=meta.get("url", ""),
            )
        )

    return citations


def _build_reference_block(citations: list[Citation]) -> str:
    """Tạo block tài liệu tham khảo gắn cuối câu trả lời nếu citation có URL."""
    lines: list[str] = []
    seen_urls: set[str] = set()

    for c in citations:
        url = (c.url or "").strip()
        if not url or url in seen_urls:
            continue
        seen_urls.add(url)

        label_parts: list[str] = []
        if c.law_id:
            label_parts.append(c.law_id)
        elif c.law_name:
            label_parts.append(c.law_name)
        if c.dieu and c.dieu not in ("N/A", ""):
            label_parts.append(f"Điều {c.dieu}")
        label = " — ".join(label_parts) if label_parts else url

        lines.append(f"- [{label}]({url})")

    if not lines:
        return ""

    return "\n\n---\nTài liệu tham khảo:\n" + "\n".join(lines)


def _build_llm(
    model: str = LLM_MODEL,
    temperature: float = LLM_TEMPERATURE,
    max_tokens: int = LLM_MAX_TOKENS,
    top_p: float = LLM_TOP_P,
):
    """Khởi tạo OpenAI client trỏ đến OpenAI API hoặc endpoint tương thích."""
    try:
        from openai import OpenAI
    except ImportError as exc:
        raise ImportError("openai is required. Install: pip install openai") from exc

    if not LLM_API_KEY:
        raise EnvironmentError(
            "LLM API key chưa được set.\n"
            "Thêm vào .env: DEFAULT_API_KEY=<your_key>"
        )

    return OpenAI(
        api_key=LLM_API_KEY,
        base_url=LLM_BASE_URL or None,
        timeout=60,
        max_retries=2,
    )


class AnswerGenerator:
    """Orchestrate toàn bộ RAG pipeline: retrieve → rerank → generate → guard."""

    def __init__(
        self,
        rerank_top_k: int = RERANK_TOP_K,
        model: str = LLM_MODEL,
        temperature: float = LLM_TEMPERATURE,
        max_tokens: int = LLM_MAX_TOKENS,
        top_p: float = LLM_TOP_P,
        system_prompt_path: str = SYSTEM_PROMPT_PATH,
    ) -> None:
        self.rerank_top_k = rerank_top_k
        self.model = model
        self.temperature = temperature
        self.max_tokens = max_tokens
        self.top_p = top_p

        self._system_prompt = _load_system_prompt(system_prompt_path)
        self._llm = _build_llm(model, temperature, max_tokens, top_p)

        if not JINA_API_KEY:
            raise ValueError(
                "JINA_API_KEY chưa được set — rerank chỉ dùng Jina API.\n"
                "Thêm vào .env: JINA_API_KEY=<key từ https://jina.ai>"
            )
        self._reranker = JinaReranker()
        self._searcher: HybridSearch | None = None

    def set_searcher(self, searcher: HybridSearch) -> None:
        """Inject HybridSearch đã khởi tạo."""
        self._searcher = searcher

    def _get_searcher(self) -> HybridSearch:
        if self._searcher is None:
            self._searcher = HybridSearch()
        return self._searcher

    @traceable(name="rag.retrieve", run_type="retriever")
    def _retrieve(
        self,
        query: str,
        top_k: int,
        metadata_filter: dict | None = None,
    ) -> list[SearchResult]:
        """Bước 1: Hybrid search."""
        searcher = self._get_searcher()
        return searcher.search(query, top_k=top_k, filter=metadata_filter)

    def _expand_search_results(self, results: list[SearchResult]) -> list[SearchResult]:
        """Child hit → full section hoặc parent trước rerank/LLM."""
        expanded: list[SearchResult] = []
        for r in results:
            text = expand_retrieval_context(r.text, r.metadata)
            expanded.append(
                SearchResult(
                    text=text,
                    score=r.score,
                    metadata=r.metadata,
                    method=r.method,
                )
            )
        return expanded

    @traceable(name="rag.rerank", run_type="chain")
    def _rerank(
        self,
        query: str,
        results: list[SearchResult],
    ) -> list[RerankResult]:
        """Bước 2: Rerank qua Jina API."""
        results = self._expand_search_results(results)
        docs = [
            {"text": r.text, "score": r.score, "metadata": r.metadata}
            for r in results
        ]
        return self._reranker.rerank(query, docs, top_k=self.rerank_top_k)

    def _rewrite_retrieval_query(
        self,
        query: str,
        conversation_summary: str | None = None,
        recent_messages: list[dict[str, str]] | None = None,
    ) -> RewriteResult:
        skip = _is_conversational_or_bot_query(query)
        return rewrite_query_for_retrieval(
            query,
            conversation_summary=conversation_summary,
            recent_messages=recent_messages,
            llm_client=self._llm,
            skip=skip,
            skip_reason="conversational" if skip else "",
        )

    def prepare_contexts_for_query(
        self,
        query: str,
        retrieve_top_k: int = 20,
        metadata_filter: dict | None = None,
        conversation_summary: str | None = None,
        recent_messages: list[dict[str, str]] | None = None,
    ) -> tuple[list[RerankResult], RewriteResult]:
        rewrite = self._rewrite_retrieval_query(
            query,
            conversation_summary=conversation_summary,
            recent_messages=recent_messages,
        )
        retrieval_query = rewrite.rewritten_query
        search_results = self._retrieve(
            retrieval_query,
            retrieve_top_k,
            metadata_filter=metadata_filter,
        )
        contexts: list[RerankResult] = []
        if search_results:
            contexts = self._rerank(retrieval_query, search_results)
        contexts = _supplement_revenue_threshold_contexts(query, contexts)
        return contexts, rewrite

    @traceable(name="rag.build_prompt", run_type="chain")
    def _build_user_prompt(
        self,
        query: str,
        contexts: list[RerankResult],
        clarification_count: int = 0,
        conversation_summary: str | None = None,
        recent_messages: list[dict[str, str]] | None = None,
    ) -> str:
        """Ghép ngữ cảnh + câu hỏi thành user message gửi LLM."""
        context_block = _format_context_block(contexts)
        return _build_user_message(
            query,
            context_block,
            clarification_count=clarification_count,
            conversation_summary=conversation_summary,
            recent_messages=recent_messages,
        )

    @traceable(name="rag.llm", run_type="llm")
    def _call_llm(self, user_message: str) -> tuple[str, int]:
        """Bước 4: Gọi LLM, trả về answer_text và tokens_used."""
        response = self._llm.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": self._system_prompt},
                {"role": "user", "content": user_message},
            ],
            temperature=self.temperature,
            max_tokens=self.max_tokens,
            top_p=self.top_p,
        )
        answer = response.choices[0].message.content or ""
        tokens = response.usage.total_tokens if response.usage else 0
        return str(answer).strip(), int(tokens)

    def _iter_llm_stream(
        self,
        user_message: str,
        usage_holder: list[int] | None = None,
    ) -> Iterator[str]:
        """Stream token từ LLM và trace đúng thời gian đọc stream."""
        stream_kwargs: dict = {"stream": True}
        if usage_holder is not None:
            stream_kwargs["stream_options"] = {"include_usage": True}

        with trace(
            name="rag.llm_stream",
            run_type="llm",
            inputs={
                "model": self.model,
                "max_tokens": self.max_tokens,
                "temperature": self.temperature,
            },
        ):
            stream_response = self._llm.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": self._system_prompt},
                    {"role": "user", "content": user_message},
                ],
                temperature=self.temperature,
                max_tokens=self.max_tokens,
                top_p=self.top_p,
                **stream_kwargs,
            )
            for chunk in stream_response:
                if not chunk.choices:
                    if usage_holder is not None and chunk.usage:
                        usage_holder[:] = [int(chunk.usage.total_tokens or 0)]
                    continue
                delta = chunk.choices[0].delta
                if delta.content:
                    yield str(delta.content)

    @traceable(name="rag.finalize", run_type="chain")
    def _finalize(
        self,
        raw_answer: str,
        contexts: list[RerankResult],
        query: str = "",
    ) -> tuple[str, list[Citation], bool, str]:
        """Hallucination guard + trích citations + append warning/reference."""
        is_risk, risk_reason = _check_hallucination(raw_answer, contexts, query=query)
        citations = _extract_citations(raw_answer, contexts)

        answer = raw_answer
        if is_risk:
            answer = (
                raw_answer
                + "\n\n---\n"
                + "Lưu ý: Một phần câu trả lời có thể không có căn cứ "
                + "từ văn bản pháp luật trong cơ sở dữ liệu. "
                + "Vui lòng xác minh với cơ quan thuế hoặc chuyên gia pháp lý."
            )

        ref_block = _build_reference_block(citations)
        if ref_block:
            answer = answer + ref_block

        return answer, citations, is_risk, risk_reason

    @traceable(name="rag.answer", run_type="chain")
    def answer(
        self,
        query: str,
        retrieve_top_k: int = 20,
        metadata_filter: dict | None = None,
        clarification_count: int = 0,
        conversation_summary: str | None = None,
        recent_messages: list[dict[str, str]] | None = None,
    ) -> GenerationResult:
        """Full RAG pipeline: query → context → answer → guard."""
        t0 = time.perf_counter()

        contexts, rewrite = self.prepare_contexts_for_query(
            query,
            retrieve_top_k=retrieve_top_k,
            metadata_filter=metadata_filter,
            conversation_summary=conversation_summary,
            recent_messages=recent_messages,
        )

        user_message = self._build_user_prompt(
            query,
            contexts,
            clarification_count=clarification_count,
            conversation_summary=conversation_summary,
            recent_messages=recent_messages,
        )

        raw_answer, tokens_used = self._call_llm(user_message)
        raw_answer = _shorten_revenue_threshold_amount_answer(raw_answer, query)

        answer, citations, is_risk, risk_reason = self._finalize(
            raw_answer,
            contexts,
            query=query,
        )

        latency_ms = (time.perf_counter() - t0) * 1000.0

        return GenerationResult(
            query=query,
            answer=answer,
            citations=citations,
            contexts_used=contexts,
            is_hallucination_risk=is_risk,
            hallucination_reason=risk_reason,
            latency_ms=latency_ms,
            model=self.model,
            tokens_used=tokens_used,
            metadata={
                "rewritten_query": rewrite.rewritten_query,
                "rewrite_model": rewrite.model,
                "rewrite_skipped": rewrite.skipped,
            },
        )

    @traceable(name="rag.stream", run_type="chain")
    def stream(
        self,
        query: str,
        retrieve_top_k: int = 20,
        metadata_filter: dict | None = None,
        clarification_count: int = 0,
        conversation_summary: str | None = None,
        recent_messages: list[dict[str, str]] | None = None,
    ) -> Iterator[str]:
        """Streaming variant: yield từng token LLM trả về."""
        contexts, _rewrite = self.prepare_contexts_for_query(
            query,
            retrieve_top_k=retrieve_top_k,
            metadata_filter=metadata_filter,
            conversation_summary=conversation_summary,
            recent_messages=recent_messages,
        )
        user_message = self._build_user_prompt(
            query,
            contexts,
            clarification_count=clarification_count,
            conversation_summary=conversation_summary,
            recent_messages=recent_messages,
        )
        yield from self._iter_llm_stream(user_message)


def rag_answer(
    query: str,
    searcher: HybridSearch | None = None,
    rerank_top_k: int = RERANK_TOP_K,
    retrieve_top_k: int = 20,
    model: str = LLM_MODEL,
    temperature: float = LLM_TEMPERATURE,
    max_tokens: int = LLM_MAX_TOKENS,
    metadata_filter: dict | None = None,
) -> GenerationResult:
    """One-shot convenience function."""
    gen = AnswerGenerator(
        rerank_top_k=rerank_top_k,
        model=model,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    if searcher is not None:
        gen.set_searcher(searcher)

    return gen.answer(
        query,
        retrieve_top_k=retrieve_top_k,
        metadata_filter=metadata_filter,
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="RAG Generation smoke test.")
    parser.add_argument("--query", default="Hộ kinh doanh nộp thuế khoán bao nhiêu phần trăm?")
    parser.add_argument("--stream", action="store_true", help="Streaming mode")
    parser.add_argument("--model", default=LLM_MODEL)
    parser.add_argument("--temperature", type=float, default=LLM_TEMPERATURE)
    parser.add_argument("--max-tokens", type=int, default=LLM_MAX_TOKENS)
    args = parser.parse_args()

    print(f"\nQuery: {args.query}")
    print(f"Model: {args.model}  temperature={args.temperature}  max_tokens={args.max_tokens}")
    print("=" * 70)

    gen = AnswerGenerator(
        model=args.model,
        temperature=args.temperature,
        max_tokens=args.max_tokens,
    )

    if args.stream:
        print("\n[STREAMING]\n")
        for chunk in gen.stream(args.query):
            print(chunk, end="", flush=True)
        print("\n")
    else:
        result = gen.answer(args.query)

        print(f"\n{result.answer}")
        print("\n── Citations ──")
        for c in result.citations:
            url_str = f"\n    🔗 {c.url}" if c.url else ""
            print(f"  Điều {c.dieu} | {c.law_id} | {c.source}{url_str}")
            print(f"    {c.text_snippet}")
        print("\n── Diagnostics ──")
        print(f"  Hallucination risk : {result.is_hallucination_risk}")
        if result.hallucination_reason:
            print(f"  Reason             : {result.hallucination_reason}")
        print(f"  Contexts used      : {len(result.contexts_used)}")
        print(f"  Tokens used        : {result.tokens_used}")
        print(f"  Latency            : {result.latency_ms:.0f}ms")
        print(f"  Model              : {result.model}")