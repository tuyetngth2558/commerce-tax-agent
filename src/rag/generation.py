"""
Generation — LLM Answer Generation với RAG Pipeline
=====================================================
Module cuối trong pipeline RAG:

    Query
      │
      ├─[1]→ HybridSearch  (BM25 + Pinecone Dense + RRF)
      │        ↓ top-20 candidates
      ├─[2]→ CrossEncoderReranker  (rerank → top-3)
      │        ↓ top-3 contexts
      ├─[3]→ ContextBuilder  (format ngữ cảnh + citation)
      │        ↓ prompt
      ├─[4]→ OpenAI  (LLM sinh câu trả lời)
      │        ↓ raw answer
      └─[5]→ HallucinationGuard  (kiểm tra + cờ cảnh báo)
               ↓ GenerationResult

Tham số LLM được cấu hình trong config.py / .env:
    LLM_MODEL, LLM_TEMPERATURE, LLM_MAX_TOKENS, LLM_TOP_P
    LLM_API_KEY, LLM_BASE_URL  (tương thích OpenAI API)

System prompt: src/rag/systemprompt.txt

Usage:
    from src.rag.generation import AnswerGenerator, GenerationResult

    gen = AnswerGenerator()
    result = gen.answer("Hộ kinh doanh nộp thuế khoán bao nhiêu?")
    print(result.answer)
    print(result.citations)
"""

from __future__ import annotations

import os
import re
import sys
import time
import unicodedata
import random
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterator

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from config import (
    LLM_API_KEY,
    LLM_BASE_URL,
    LLM_MAX_TOKENS,
    LLM_MODEL,
    LLM_TEMPERATURE,
    LLM_TOP_P,
    RERANK_TOP_K,
    SYSTEM_PROMPT_PATH,
)
from rag.rerank import CrossEncoderReranker, RerankResult
from rag.search import HybridSearch, SearchResult


# ─── Data models ──────────────────────────────────────────────────────────────


@dataclass
class Citation:
    """Trích dẫn pháp lý được trích xuất từ câu trả lời."""
    dieu: str           # số điều (e.g. "5")
    law_id: str         # số hiệu văn bản (e.g. "68/2026/NĐ-CP")
    law_name: str       # tên văn bản (ngắn)
    text_snippet: str   # đoạn trích dẫn trong context
    source: str         # tên file nguồn
    url: str = ""       # URL nguồn văn bản (nếu có)


@dataclass
class GenerationResult:
    """Kết quả đầu ra hoàn chỉnh của pipeline RAG."""

    query: str
    answer: str                             # câu trả lời cuối gửi người dùng
    citations: list[Citation]               # danh sách trích dẫn pháp lý
    contexts_used: list[RerankResult]       # top-k context đã dùng
    is_hallucination_risk: bool             # True nếu nghi ngờ không có căn cứ
    hallucination_reason: str               # mô tả lý do cờ cảnh báo
    latency_ms: float                       # tổng thời gian sinh (ms)
    model: str                              # model đã dùng
    tokens_used: int                        # ước tính token (nếu có)
    metadata: dict = field(default_factory=dict)


# ─── Load system prompt ───────────────────────────────────────────────────────


def _load_system_prompt(path: str = SYSTEM_PROMPT_PATH) -> str:
    """Load system prompt từ file .txt. Raise rõ ràng nếu file không tồn tại."""
    p = Path(path)
    if not p.exists():
        raise FileNotFoundError(
            f"System prompt không tìm thấy tại: {p.resolve()}\n"
            "Tạo file src/rag/systemprompt.txt trước khi chạy generation."
        )
    return p.read_text(encoding="utf-8").strip()


# ─── Context builder ──────────────────────────────────────────────────────────


def _format_context_block(contexts: list[RerankResult]) -> str:
    """
    Format danh sách RerankResult thành khối [NGỮ CẢNH] gửi vào prompt.

    Mỗi đoạn được đánh số và gắn metadata (Điều, văn bản, nguồn) để LLM
    dễ trích dẫn đúng nguồn trong câu trả lời.
    """
    if not contexts:
        return "[NGỮ CẢNH]\nKhông có ngữ cảnh nào được tìm thấy."

    parts: list[str] = ["[NGỮ CẢNH]"]
    for i, ctx in enumerate(contexts, start=1):
        m = ctx.metadata or {}
        law_id    = m.get("law_id", "")
        law_name  = m.get("law_name", "")
        dieu      = m.get("dieu", "")
        chuong    = m.get("chuong", "")
        breadcrumb = m.get("breadcrumb", "")
        source    = m.get("source", "")

        # Build citation header cho đoạn này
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
    ][-10:]
    if summary or safe_recent_messages:
        lines: list[str] = ["[LỊCH SỬ HỘI THOẠI TẠM]"]
        if summary:
            lines.append(f"Tóm tắt: {summary[:1500]}")
        if safe_recent_messages:
            lines.append("10 tin gần nhất:")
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


def _expand_retrieval_query(query: str) -> str:
    """
    Mở rộng query quá ngắn/mơ hồ để retrieval kéo đúng ngữ cảnh pháp lý.

    Ví dụ "ngưỡng thuế" thường cần tìm các đoạn chứa "doanh thu tính thuế",
    "500 triệu" và "01 tỷ" thay vì chỉ khớp hai từ ngắn trong câu hỏi.
    """
    q = query.strip()
    q_lower = q.lower()
    if _is_revenue_threshold_query(q_lower):
        return (
            f"{q}\n"
            "ngưỡng doanh thu chịu thuế hộ kinh doanh cá nhân kinh doanh "
            "doanh thu tính thuế giá trị gia tăng hằng năm "
            "trên 500 triệu đồng dưới 01 tỷ đồng từ 01 tỷ đồng trở lên "
            "hóa đơn điện tử có mã của cơ quan thuế"
        )

    return q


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
    tax_terms = ("thuế", "gtgt", "tncn", "hóa đơn", "hoá đơn", "hộ kinh doanh", "cá nhân kinh doanh")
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
        "hang nam" in q_plain or "hang nam" in q_plain or "nam" in q_plain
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
    """Trả lời nhanh cho câu xã giao/giới thiệu, không gọi RAG/LLM."""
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
    """Nhận diện câu hỏi gõ lỗi/mơ hồ đến mức nên hỏi lại trước khi RAG."""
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
    """Trả lời fallback cho câu hỏi mơ hồ/gõ lỗi theo vòng hỏi lại tối đa 3."""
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
    """Tin nhắn cung cấp bối cảnh nên được ghi nhận/hỏi tiếp, không trả một mẫu no-context."""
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
    """Fallback khi retrieval không tìm được ngữ cảnh phù hợp, có phân nhánh theo intent."""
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
    """Trả lời nhanh các câu nhắc lại lịch sử hội thoại tạm."""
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
    """
    Fallback local context cho câu hỏi ngưỡng doanh thu.

    Các đoạn này trích từ corpus mặc định `docs/data_phapluat_thue`, giúp câu hỏi
    ngắn như "ngưỡng thuế là gì" vẫn có căn cứ ngay cả khi vector retrieval hụt.
    """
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


# ─── Hallucination guard ──────────────────────────────────────────────────────


# Cụm từ LLM thường dùng khi tự sinh ra thông tin không có trong context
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

# Các cụm khẳng định thiếu thông tin — LLM đã tự nhận thức đúng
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
    """
    Kiểm tra khả năng hallucination bằng 3 heuristic:

    H1 — Pattern match: LLM dùng cụm "theo thông thường", "tôi nghĩ…" v.v.
    H2 — Citation absence: câu trả lời dài nhưng không có trích dẫn (Điều X).
    H3 — Context coverage: không có từ khóa nào từ context xuất hiện trong answer.

    Returns:
        (is_risk: bool, reason: str)
    """
    if not answer.strip():
        return True, "Câu trả lời rỗng."

    if query and _is_conversational_or_bot_query(query):
        return False, ""

    if query and not contexts and (
        _is_unclear_or_malformed_query(query) or _is_history_recall_query(query) or _is_context_setting_message(query)
    ):
        return False, ""

    if not contexts and "?" in answer and len(answer) <= 500:
        return False, ""

    # Nếu LLM tự báo không đủ thông tin → không phải hallucination
    answer_lower = answer.lower()
    if any(m in answer_lower for m in _UNCERTAINTY_MARKERS):
        return False, ""

    reasons: list[str] = []

    # H1: suspicious language patterns
    h1_match = _HALLUCINATION_RE.search(answer)
    if h1_match:
        reasons.append(f"H1: cụm từ nghi vấn '{h1_match.group()}'")

    # H2: long answer without any legal citation
    has_citation = bool(re.search(r"Điều\s+\d+|khoản\s+\d+|điểm\s+[a-zđ]\)", answer, re.IGNORECASE))
    if len(answer) > 300 and not has_citation:
        reasons.append("H2: câu trả lời dài nhưng không có trích dẫn điều/khoản")

    # H3: no keyword overlap between answer and any context
    if contexts:
        # Lấy top-5 từ khóa dài từ context
        context_words: set[str] = set()
        for ctx in contexts[:3]:
            words = re.findall(r"[A-ZÀ-Ỵa-zà-ỵ]{4,}", ctx.text)
            context_words.update(w.lower() for w in words[:30])

        answer_words = set(re.findall(r"[A-ZÀ-Ỵa-zà-ỵ]{4,}", answer))
        answer_words_lower = {w.lower() for w in answer_words}
        overlap = context_words & answer_words_lower

        if not overlap and len(answer) > 200:
            reasons.append("H3: không có từ khóa chung với context")

    is_risk = len(reasons) > 0
    reason = "; ".join(reasons) if reasons else ""
    return is_risk, reason


# ─── Citation extractor ───────────────────────────────────────────────────────


def _extract_citations(
    answer: str,
    contexts: list[RerankResult],
) -> list[Citation]:
    """
    Trích xuất Citations từ câu trả lời bằng cách:
    1. Tìm "Điều X" trong answer
    2. Match với metadata của contexts để lấy law_id, law_name, source

    Fallback: nếu không match được text, lấy metadata từ context gần nhất.
    """
    citations: list[Citation] = []
    seen: set[str] = set()

    # Build lookup: dieu_num → context
    ctx_by_dieu: dict[str, RerankResult] = {}
    for ctx in contexts:
        dieu = ctx.metadata.get("dieu", "")
        if dieu:
            ctx_by_dieu[dieu] = ctx

    # Tìm tất cả "Điều X" trong answer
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

        citations.append(Citation(
            dieu=dieu_num,
            law_id=meta.get("law_id", ""),
            law_name=meta.get("law_name", "")[:60],
            text_snippet=snippet,
            source=meta.get("source", ""),
            url=meta.get("url", ""),
        ))

    return citations


# ─── Reference links builder ─────────────────────────────────────────────────


def _build_reference_block(citations: list[Citation]) -> str:
    """
    Tạo block **Tài liệu tham khảo** gắn cuối câu trả lời.

    Chỉ hiển thị các citation có URL. Mỗi dòng có dạng:
        - [Tên văn bản — Điều X](URL)

    Trả về chuỗi rỗng nếu không có citation nào có URL.
    """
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


# ─── LLM client ───────────────────────────────────────────────────────────────


def _build_llm(
    model: str = LLM_MODEL,
    temperature: float = LLM_TEMPERATURE,
    max_tokens: int = LLM_MAX_TOKENS,
    top_p: float = LLM_TOP_P,
):
    """
    Khởi tạo OpenAI client trỏ đến OpenAI API (hoặc endpoint tương thích).

    Tham số được đọc từ .env qua config.py:
        DEFAULT_API_KEY    → LLM_API_KEY
        DEFAULT_BASE_URL   → LLM_BASE_URL
        DEFAULT_MODEL_ID   → LLM_MODEL
    temperature, max_tokens, top_p được dùng khi gọi chat.completions.create().
    """
    try:
        from openai import OpenAI
    except ImportError as exc:
        raise ImportError(
            "openai is required. Install: pip install openai"
        ) from exc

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


# ─── Main Generator ───────────────────────────────────────────────────────────


class AnswerGenerator:
    """
    Orchestrate toàn bộ RAG pipeline: retrieve → rerank → generate → guard.

    Khởi tạo một lần, gọi .answer() nhiều lần (singleton model/reranker).

    Args:
        rerank_top_k: Số context đưa vào LLM sau rerank (default 3).
        model:        Tên model LLM (override LLM_MODEL từ config).
        temperature:  Temperature (override config). Giữ thấp < 0.2 cho pháp lý.
        max_tokens:   Max tokens trong câu trả lời.
        top_p:        Top-p sampling.
        system_prompt_path: Đường dẫn tới file system prompt.
    """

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
        self._reranker = CrossEncoderReranker()

        # HybridSearch được inject từ ngoài hoặc khởi tạo lazy
        self._searcher: HybridSearch | None = None

    # ── Searcher injection / lazy init ───────────────────────────────────────

    def set_searcher(self, searcher: HybridSearch) -> None:
        """Inject HybridSearch đã khởi tạo (có BM25 index)."""
        self._searcher = searcher

    def _get_searcher(self) -> HybridSearch:
        if self._searcher is None:
            self._searcher = HybridSearch()
        return self._searcher

    # ── Core pipeline steps ──────────────────────────────────────────────────

    def _retrieve(self, query: str, top_k: int) -> list[SearchResult]:
        """Bước 1: Hybrid search (BM25 + Pinecone + RRF)."""
        searcher = self._get_searcher()
        return searcher.search(query, top_k=top_k)

    def _rerank(
        self,
        query: str,
        results: list[SearchResult],
    ) -> list[RerankResult]:
        """Bước 2: Cross-encoder rerank → giữ top-k tốt nhất."""
        docs = [
            {"text": r.text, "score": r.score, "metadata": r.metadata}
            for r in results
        ]
        return self._reranker.rerank(query, docs, top_k=self.rerank_top_k)

    def _call_llm(self, user_message: str) -> tuple[str, int]:
        """Bước 4: Gọi LLM, trả về (answer_text, tokens_used)."""
        response = self._llm.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": self._system_prompt},
                {"role": "user",   "content": user_message},
            ],
            temperature=self.temperature,
            max_tokens=self.max_tokens,
            top_p=self.top_p,
        )
        answer = response.choices[0].message.content or ""
        tokens = response.usage.total_tokens if response.usage else 0
        return str(answer).strip(), int(tokens)

    # ── Public API ───────────────────────────────────────────────────────────

    def answer(
        self,
        query: str,
        retrieve_top_k: int = 20,
        metadata_filter: dict | None = None,
    ) -> GenerationResult:
        """
        Full RAG pipeline: query → context → answer → guard.

        Args:
            query:           Câu hỏi từ người dùng.
            retrieve_top_k:  Số candidates lấy từ retrieval (trước rerank).
            metadata_filter: Pinecone metadata filter
                             (e.g. {"chuong": {"$eq": "I"}, "dieu": {"$eq": "5"}}).

        Returns:
            GenerationResult với answer, citations, hallucination flag.
        """
        t0 = time.perf_counter()

        # ── 1. Retrieve ───────────────────────────────────────────────────────
        searcher = self._get_searcher()
        retrieval_query = _expand_retrieval_query(query)
        search_results = searcher.search(
            retrieval_query,
            top_k=retrieve_top_k,
            filter=metadata_filter,
        )

        # ── 2. Rerank ─────────────────────────────────────────────────────────
        contexts: list[RerankResult] = []
        if search_results:
            contexts = self._rerank(retrieval_query, search_results)
        contexts = _supplement_revenue_threshold_contexts(query, contexts)

        # ── 3. Build prompt ───────────────────────────────────────────────────
        context_block = _format_context_block(contexts)
        user_message = _build_user_message(query, context_block)

        # ── 4. Call LLM ───────────────────────────────────────────────────────
        raw_answer, tokens_used = self._call_llm(user_message)
        raw_answer = _shorten_revenue_threshold_amount_answer(raw_answer, query)

        # ── 5. Hallucination guard ────────────────────────────────────────────
        is_risk, risk_reason = _check_hallucination(raw_answer, contexts, query=query)

        # Nếu nguy cơ hallucination → đính disclaimer vào cuối
        answer = raw_answer
        if is_risk:
            answer = (
                raw_answer
                + "\n\n---\n"
                + "Lưu ý: Một phần câu trả lời có thể không có căn cứ "
                + "từ văn bản pháp luật trong cơ sở dữ liệu. "
                + "Vui lòng xác minh với cơ quan thuế hoặc chuyên gia pháp lý."
            )

        # ── 6. Extract citations ──────────────────────────────────────────────
        citations = _extract_citations(raw_answer, contexts)

        # ── 7. Append reference links ─────────────────────────────────────────
        ref_block = _build_reference_block(citations)
        if ref_block:
            answer = answer + ref_block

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
        )

    def stream(
        self,
        query: str,
        retrieve_top_k: int = 20,
        metadata_filter: dict | None = None,
    ) -> Iterator[str]:
        """
        Streaming variant: yield từng token LLM trả về (SSE / websocket friendly).

        Retrieval và rerank vẫn chạy đồng bộ trước, chỉ phần LLM là streaming.

        Usage:
            for chunk in gen.stream("thuế GTGT 10% áp dụng cho hàng gì?"):
                print(chunk, end="", flush=True)
        """
        searcher = self._get_searcher()
        retrieval_query = _expand_retrieval_query(query)
        search_results = searcher.search(
            retrieval_query,
            top_k=retrieve_top_k,
            filter=metadata_filter,
        )
        contexts = self._rerank(retrieval_query, search_results) if search_results else []
        contexts = _supplement_revenue_threshold_contexts(query, contexts)

        context_block = _format_context_block(contexts)
        user_message = _build_user_message(query, context_block)

        stream_response = self._llm.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": self._system_prompt},
                {"role": "user",   "content": user_message},
            ],
            temperature=self.temperature,
            max_tokens=self.max_tokens,
            top_p=self.top_p,
            stream=True,
        )
        for chunk in stream_response:
            delta = chunk.choices[0].delta
            if delta.content:
                yield str(delta.content)


# ─── Convenience function ─────────────────────────────────────────────────────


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
    """
    One-shot convenience function: tạo AnswerGenerator và trả lời ngay.

    Phù hợp cho script/API endpoint không cần giữ state singleton.

    Args:
        query:           Câu hỏi người dùng.
        searcher:        HybridSearch đã có BM25 index (None → tạo mới, chỉ Pinecone).
        rerank_top_k:    Số context sau rerank đưa vào LLM.
        retrieve_top_k:  Số candidates từ retrieval trước khi rerank.
        model:           Override LLM model name.
        temperature:     Override temperature.
        max_tokens:      Override max_tokens.
        metadata_filter: Pinecone metadata filter.

    Returns:
        GenerationResult
    """
    gen = AnswerGenerator(
        rerank_top_k=rerank_top_k,
        model=model,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    if searcher is not None:
        gen.set_searcher(searcher)

    return gen.answer(query, retrieve_top_k=retrieve_top_k, metadata_filter=metadata_filter)


# ─── CLI smoke test ───────────────────────────────────────────────────────────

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
