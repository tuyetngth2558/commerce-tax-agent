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
    RERANK_TOP_K,
    SYSTEM_PROMPT_PATH,
)
from rag.langsmith_trace import trace, traceable
from rag.rerank import JinaReranker, RerankResult
from rag.ingest import expand_retrieval_context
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


def _build_user_message(query: str, context_block: str) -> str:
    """Ghép context + câu hỏi thành user message gửi LLM."""
    return (
        f"{context_block}\n\n"
        f"[CÂU HỎI]\n{query.strip()}\n\n"
        "Hãy trả lời câu hỏi trên dựa HOÀN TOÀN vào các đoạn trong [NGỮ CẢNH], "
        "bằng Markdown hợp lệ theo đúng định dạng trong system prompt."
    )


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
    "không có trong cơ sở dữ liệu",
    "không tìm thấy",
    "cần tham khảo thêm",
    "vui lòng liên hệ",
]


def _check_hallucination(
    answer: str,
    contexts: list[RerankResult],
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
        if not JINA_API_KEY:
            raise ValueError(
                "JINA_API_KEY chưa được set — rerank chỉ dùng Jina API.\n"
                "Thêm vào .env: JINA_API_KEY=<key từ https://jina.ai>"
            )
        self._reranker = JinaReranker()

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

    @traceable(name="rag.retrieve", run_type="retriever")
    def _retrieve(
        self,
        query: str,
        top_k: int,
        metadata_filter: dict | None = None,
    ) -> list[SearchResult]:
        """Bước 1: Hybrid search (BM25 + Pinecone + RRF)."""
        searcher = self._get_searcher()
        return searcher.search(query, top_k=top_k, filter=metadata_filter)

    def _expand_search_results(self, results: list[SearchResult]) -> list[SearchResult]:
        """Child hit → full section (Điều) hoặc parent trước rerank/LLM."""
        expanded: list[SearchResult] = []
        for r in results:
            text = expand_retrieval_context(r.text, r.metadata)
            expanded.append(SearchResult(
                text=text,
                score=r.score,
                metadata=r.metadata,
                method=r.method,
            ))
        return expanded

    @traceable(name="rag.rerank", run_type="chain")
    def _rerank(
        self,
        query: str,
        results: list[SearchResult],
    ) -> list[RerankResult]:
        """Bước 2: Rerank qua Jina API → giữ top-k tốt nhất."""
        results = self._expand_search_results(results)
        docs = [
            {"text": r.text, "score": r.score, "metadata": r.metadata}
            for r in results
        ]
        return self._reranker.rerank(query, docs, top_k=self.rerank_top_k)

    @traceable(name="rag.build_prompt", run_type="chain")
    def _build_user_prompt(self, query: str, contexts: list[RerankResult]) -> str:
        """Ghép ngữ cảnh + câu hỏi thành user message gửi LLM."""
        context_block = _format_context_block(contexts)
        return _build_user_message(query, context_block)

    @traceable(name="rag.llm", run_type="llm")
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

    def _iter_llm_stream(
        self,
        user_message: str,
        usage_holder: list[int] | None = None,
    ) -> Iterator[str]:
        """
        Stream token từ LLM. Dùng context manager `trace` để ghi đúng thời gian
        đọc toàn bộ stream (generator) lên LangSmith.
        """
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
                    {"role": "user",   "content": user_message},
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
    ) -> tuple[str, list[Citation], bool, str]:
        """Hallucination guard + trích citations."""
        is_risk, risk_reason = _check_hallucination(raw_answer, contexts)
        answer = raw_answer
        citations = _extract_citations(raw_answer, contexts)
        return answer, citations, is_risk, risk_reason

    # ── Public API ───────────────────────────────────────────────────────────

    @traceable(name="rag.answer", run_type="chain")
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
        search_results = self._retrieve(
            query, retrieve_top_k, metadata_filter=metadata_filter
        )

        # ── 2. Rerank ─────────────────────────────────────────────────────────
        contexts: list[RerankResult] = []
        if search_results:
            contexts = self._rerank(query, search_results)

        # ── 3. Build prompt ───────────────────────────────────────────────────
        user_message = self._build_user_prompt(query, contexts)

        # ── 4. Call LLM ───────────────────────────────────────────────────────
        raw_answer, tokens_used = self._call_llm(user_message)

        # ── 5–6. Guard + citations ───────────────────────────────────────────
        answer, citations, is_risk, risk_reason = self._finalize(
            raw_answer, contexts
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
        )

    @traceable(name="rag.stream", run_type="chain")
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
        search_results = self._retrieve(
            query, retrieve_top_k, metadata_filter=metadata_filter
        )
        contexts = self._rerank(query, search_results) if search_results else []

        user_message = self._build_user_prompt(query, contexts)
        yield from self._iter_llm_stream(user_message)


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
