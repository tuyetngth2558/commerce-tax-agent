"""
router.py — FastAPI router cho RAG pipeline.

Endpoints:
    GET  /rag/health        — kiểm tra trạng thái pipeline
    POST /rag/stream-rich   — hỏi đáp pháp lý (stream + metadata đầy đủ)
    POST /rag/ingest        — nạp / cập nhật văn bản pháp luật vào Pinecone
"""

from __future__ import annotations

import asyncio
import json
import sys
import os
import re
from functools import lru_cache
from typing import AsyncIterator

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse

# Đảm bảo src/ trong sys.path khi router được import trực tiếp
_src_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if _src_dir not in sys.path:
    sys.path.insert(0, _src_dir)

from config import (  # noqa: E402
    LLM_MODEL,
    PINECONE_INDEX_NAME,
    RERANK_TOP_K,
    DATA_DIR,
)
from rag.generation import AnswerGenerator, Citation  # noqa: E402
from rag.generation import _check_hallucination, _extract_citations  # noqa: E402
from rag.search import HybridSearch  # noqa: E402

from .schemas import (  # noqa: E402
    AskRequest,
    CitationOut,
    ContextOut,
    HealthResponse,
    IngestRequest,
    IngestResponse,
)

router = APIRouter(prefix="/rag", tags=["RAG Pipeline"])


# ─── Singleton AnswerGenerator ────────────────────────────────────────────────


@lru_cache(maxsize=1)
def _get_generator() -> AnswerGenerator:
    """Khởi tạo AnswerGenerator một lần duy nhất cho toàn bộ vòng đời app."""
    return AnswerGenerator()


def get_generator() -> AnswerGenerator:
    return _get_generator()


# ─── Helpers ──────────────────────────────────────────────────────────────────


def _serialize_citation(c: Citation) -> CitationOut:
    return CitationOut(
        dieu=c.dieu,
        law_id=c.law_id,
        law_name=c.law_name,
        text_snippet=c.text_snippet,
        source=c.source,
        url=c.url,
    )


# ─── Routes ───────────────────────────────────────────────────────────────────


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Kiểm tra trạng thái RAG pipeline",
)
def rag_health(gen: AnswerGenerator = Depends(get_generator)) -> HealthResponse:
    searcher: HybridSearch = gen._get_searcher()
    return HealthResponse(
        status="ok",
        pinecone_index=PINECONE_INDEX_NAME,
        dense_ready=searcher._dense_ready,
        model=gen.model or LLM_MODEL,
    )


@router.post(
    "/stream-rich",
    summary="Streaming + metadata đầy đủ (token + citations + diagnostics)",
    description=(
        "Kết hợp ưu điểm của `/rag/stream` và `/rag/ask`:\n\n"
        "- Stream token realtime để UI phản hồi nhanh\n"
        "- Cuối stream trả event `final` chứa answer hoàn chỉnh, citations, "
        "hallucination flag và contexts_used\n\n"
        "SSE event format:\n"
        "- `data: {\"type\":\"token\",\"token\":\"...\"}`\n"
        "- `data: {\"type\":\"final\", ...}`\n"
        "- `data: [DONE]`"
    ),
    response_class=StreamingResponse,
)
def stream_rich(
    req: AskRequest,
    gen: AnswerGenerator = Depends(get_generator),
) -> StreamingResponse:
    def _rich_generator():
        original_top_k = gen.rerank_top_k
        gen.rerank_top_k = req.rerank_top_k

        try:
            # 1) Retrieve + rerank (giống ask)
            searcher = gen._get_searcher()
            search_results = searcher.search(
                req.query,
                top_k=req.retrieve_top_k,
                filter=req.metadata_filter,
            )
            contexts = gen._rerank(req.query, search_results) if search_results else []

            # 2) Build prompt
            from rag.generation import _build_user_message, _format_context_block  # noqa: E402

            context_block = _format_context_block(contexts)
            user_message = _build_user_message(req.query, context_block)

            # 3) Stream token realtime
            answer_parts: list[str] = []
            tokens_used = 0
            stream_response = gen._llm.chat.completions.create(
                model=gen.model,
                messages=[
                    {"role": "system", "content": gen._system_prompt},
                    {"role": "user",   "content": user_message},
                ],
                temperature=gen.temperature,
                max_tokens=gen.max_tokens,
                top_p=gen.top_p,
                stream=True,
                stream_options={"include_usage": True},
            )
            for chunk in stream_response:
                if not chunk.choices:
                    # chunk cuối chứa usage (stream_options)
                    if chunk.usage:
                        tokens_used = chunk.usage.total_tokens or 0
                    continue
                delta = chunk.choices[0].delta
                token = delta.content or ""
                if token:
                    answer_parts.append(token)
                    yield f"data: {json.dumps({'type': 'token', 'token': token}, ensure_ascii=False)}\n\n"

            # 4) Finalize (giống ask)
            raw_answer = "".join(answer_parts).strip()
            is_risk, risk_reason = _check_hallucination(raw_answer, contexts)
            citations = _extract_citations(raw_answer, contexts)

            answer = raw_answer
            if is_risk:
                answer = (
                    raw_answer
                    + "\n\n---\n"
                    + "⚠️ *Lưu ý: Một phần câu trả lời có thể không có căn cứ "
                    + "từ văn bản pháp luật trong cơ sở dữ liệu. "
                    + "Vui lòng xác minh với cơ quan thuế hoặc chuyên gia pháp lý.*"
                )

            final_payload = {
                "type": "final",
                "query": req.query,
                "answer": answer,
                "citations": [_serialize_citation(c).model_dump() for c in citations],
                "contexts_used": [
                    ContextOut(
                        text=ctx.text,
                        rerank_score=ctx.rerank_score,
                        metadata=ctx.metadata or {},
                    ).model_dump()
                    for ctx in contexts
                ],
                "is_hallucination_risk": is_risk,
                "hallucination_reason": risk_reason,
                "model": gen.model,
                "tokens_used": tokens_used,
            }
            yield f"data: {json.dumps(final_payload, ensure_ascii=False)}\n\n"
        except Exception as exc:
            yield f"data: {json.dumps({'type': 'error', 'error': str(exc)}, ensure_ascii=False)}\n\n"
        finally:
            gen.rerank_top_k = original_top_k
            yield "data: [DONE]\n\n"

    return StreamingResponse(
        _rich_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.post(
    "/ingest",
    response_model=IngestResponse,
    summary="Nạp văn bản pháp luật vào Pinecone",
    description=(
        "Load file .md / .txt từ thư mục data, chunk, embed, upsert lên Pinecone.\n\n"
        "Dùng khi mới thêm / cập nhật văn bản pháp luật.\n\n"
        "⚠️ Endpoint này chạy đồng bộ và có thể mất vài phút tuỳ số lượng file."
    ),
)
def ingest(req: IngestRequest) -> IngestResponse:
    import importlib

    try:
        ingest_mod = importlib.import_module("rag.ingest")
    except ModuleNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail=f"Module rag.ingest không tìm thấy: {exc}",
        ) from exc

    data_dir = req.data_dir or DATA_DIR
    if not os.path.isdir(data_dir):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"data_dir không tồn tại: {data_dir}",
        )

    try:
        result = ingest_mod.run_ingest(
            data_dir=data_dir,
            strategy=req.strategy,
            namespace=req.namespace,
            dry_run=req.dry_run,
        )
    except AttributeError:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="rag.ingest chưa export hàm run_ingest(). Xem hướng dẫn trong ingest.py.",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ingest thất bại: {exc}",
        ) from exc

    return IngestResponse(
        status="ok" if not req.dry_run else "dry_run",
        strategy=req.strategy,
        namespace=req.namespace or "(default)",
        chunks_total=result.get("chunks_total", 0),
        chunks_upserted=result.get("chunks_upserted", 0),
        dry_run=req.dry_run,
        message=result.get("message", "Ingest hoàn tất."),
    )
