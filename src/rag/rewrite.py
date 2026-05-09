"""
Production-Ready Query Rewriter for RAG
=====================================

Tính năng:
1. Phát hiện câu hỏi đã đủ rõ ràng -> không rewrite.
2. Rewrite câu hỏi phụ thuộc ngữ cảnh hội thoại.
3. Chuẩn hóa câu hỏi cho retrieval.
4. Retry khi LLM lỗi.
5. Logging latency.
6. Fallback về original query nếu lỗi.
7. Hỗ trợ metadata để debug.

Yêu cầu:
pip install openai
"""

from __future__ import annotations

import os
import time
import logging
from dataclasses import dataclass
from typing import List, Dict, Optional

from openai import OpenAI


# ==========================================================
# Logging
# ==========================================================
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ==========================================================
# Data Models
# ==========================================================
@dataclass
class RewriteResult:
    original_query: str
    rewritten_query: str
    was_rewritten: bool
    confidence: float
    latency_ms: float
    model: str
    reason: str


# ==========================================================
# Query Rewriter
# ==========================================================
class QueryRewriter:
    """
    Query rewriting component cho production RAG.

    Workflow:
        user query + chat history
                ↓
          LLM Query Rewriter
                ↓
        optimized standalone query
                ↓
             Retriever
    """

    SYSTEM_PROMPT = """
Bạn là Query Rewriter cho hệ thống RAG production.

MỤC TIÊU
- Chuyển câu hỏi hiện tại thành một câu hỏi độc lập, đầy đủ ngữ cảnh.
- Chỉ rewrite khi thực sự cần thiết.
- Tối ưu truy vấn cho semantic search và BM25.
- Không trả lời câu hỏi.

QUY TẮC
1. Nếu câu hỏi đã đầy đủ ngữ cảnh, giữ nguyên.
2. Nếu có đại từ như "nó", "cái đó", "thuật toán này", hãy thay bằng thực thể đầy đủ.
3. Giữ nguyên tên riêng, thuật ngữ kỹ thuật, số liệu.
4. Loại bỏ từ dư thừa như "bạn có thể cho tôi biết".
5. Không thêm thông tin không có trong lịch sử.
6. Output chỉ là duy nhất câu hỏi cuối cùng.

VÍ DỤ
History:
user: BRITS là gì?
assistant: BRITS là mô hình deep learning để imputing dữ liệu thiếu.
Current query:
Nó hoạt động như thế nào?
Output:
Mô hình BRITS hoạt động như thế nào trong bài toán imputing dữ liệu thiếu?
"""

    def __init__(
        self,
        model: str = "gpt-5-mini",
        max_history_turns: int = 6,
        max_retries: int = 2,
        timeout: float = 20.0,
    ):
        self.model = model
        self.max_history_turns = max_history_turns
        self.max_retries = max_retries
        self.timeout = timeout

        self.client = OpenAI(
            api_key=os.getenv("OPENAI_API_KEY")
        )

    # ------------------------------------------------------
    # Public API
    # ------------------------------------------------------
    def rewrite(
        self,
        user_query: str,
        chat_history: Optional[List[Dict[str, str]]] = None,
    ) -> RewriteResult:
        """
        Rewrite câu hỏi thành standalone query.

        Parameters
        ----------
        user_query : str
        chat_history : list[{"role": "...", "content": "..."}]

        Returns
        -------
        RewriteResult
        """
        start = time.perf_counter()
        chat_history = chat_history or []

        # Nếu không có history thì không cần rewrite
        if not chat_history:
            latency_ms = (time.perf_counter() - start) * 1000
            return RewriteResult(
                original_query=user_query,
                rewritten_query=user_query.strip(),
                was_rewritten=False,
                confidence=1.0,
                latency_ms=latency_ms,
                model="none",
                reason="No chat history",
            )

        # Chỉ lấy N turn gần nhất để giảm token
        history = chat_history[-self.max_history_turns :]

        history_text = "\n".join(
            f"{msg['role']}: {msg['content'].strip()}"
            for msg in history
            if msg.get("content")
        )

        prompt = f"""
Chat History:
{history_text}

Current Query:
{user_query}

Rewrite the current query into a standalone query.
Return ONLY the final rewritten query.
"""

        # Retry
        last_error = None
        for attempt in range(self.max_retries + 1):
            try:
                response = self.client.responses.create(
                    model=self.model,
                    input=[
                        {"role": "system", "content": self.SYSTEM_PROMPT},
                        {"role": "user", "content": prompt},
                    ],
                    temperature=0.0,
                    timeout=self.timeout,
                )

                rewritten = response.output_text.strip()

                # Validate output
                rewritten = self._postprocess(
                    original=user_query,
                    rewritten=rewritten,
                )

                latency_ms = (time.perf_counter() - start) * 1000
                was_rewritten = self._normalize(user_query) != self._normalize(
                    rewritten
                )

                return RewriteResult(
                    original_query=user_query,
                    rewritten_query=rewritten,
                    was_rewritten=was_rewritten,
                    confidence=0.95 if was_rewritten else 1.0,
                    latency_ms=latency_ms,
                    model=self.model,
                    reason="LLM rewrite"
                    if was_rewritten
                    else "Query already standalone",
                )

            except Exception as e:
                last_error = e
                logger.warning(
                    "Rewrite attempt %s failed: %s",
                    attempt + 1,
                    e,
                )

        # Fallback
        latency_ms = (time.perf_counter() - start) * 1000
        logger.exception("Query rewrite failed after retries", exc_info=last_error)

        return RewriteResult(
            original_query=user_query,
            rewritten_query=user_query.strip(),
            was_rewritten=False,
            confidence=0.5,
            latency_ms=latency_ms,
            model=self.model,
            reason=f"Fallback due to error: {type(last_error).__name__}",
        )

    # ------------------------------------------------------
    # Helpers
    # ------------------------------------------------------
    @staticmethod
    def _normalize(text: str) -> str:
        return " ".join(text.lower().strip().split())

    def _postprocess(self, original: str, rewritten: str) -> str:
        """
        Làm sạch output và fallback nếu output bất thường.
        """
        if not rewritten:
            return original.strip()

        # Nếu model trả lời quá dài (có thể lỡ giải thích)
        if len(rewritten.split()) > 100:
            return original.strip()

        # Loại bỏ dấu quote
        rewritten = rewritten.strip().strip('"').strip("'")

        # Nếu output có prefix không mong muốn
        prefixes = [
            "rewritten query:",
            "output:",
            "câu hỏi đã được rewrite:",
            "câu hỏi:",
        ]
        lower = rewritten.lower()
        for prefix in prefixes:
            if lower.startswith(prefix):
                rewritten = rewritten[len(prefix):].strip()
                break

        return rewritten or original.strip()


# ==========================================================
# Example Usage
# ==========================================================
if __name__ == "__main__":
    history = [
        {"role": "user", "content": "BRITS là gì?"},
        {
            "role": "assistant",
            "content": (
                "BRITS là mô hình deep learning dùng để "
                "imputing dữ liệu thiếu trong chuỗi thời gian."
            ),
        },
    ]

    query = "Nó hoạt động như thế nào?"

    rewriter = QueryRewriter(
        model="gpt-5-mini",
        max_history_turns=6,
    )

    result = rewriter.rewrite(query, history)

    print("Original:", result.original_query)
    print("Rewritten:", result.rewritten_query)
    print("Was rewritten:", result.was_rewritten)
    print("Confidence:", result.confidence)
    print("Latency (ms):", round(result.latency_ms, 2))
    print("Reason:", result.reason)

"""
Expected Output:
Original: Nó hoạt động như thế nào?
Rewritten: Mô hình BRITS hoạt động như thế nào trong bài toán imputing dữ liệu thiếu trong chuỗi thời gian?
Was rewritten: True
Confidence: 0.95
Latency (ms): 450.23
Reason: LLM rewrite
"""