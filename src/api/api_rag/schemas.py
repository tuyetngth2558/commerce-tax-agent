"""
schemas.py — Pydantic request / response models cho RAG API.
"""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


# ─── Request ──────────────────────────────────────────────────────────────────


class AskRequest(BaseModel):
    query: str = Field(..., min_length=3, description="Câu hỏi pháp lý / thuế")
    retrieve_top_k: int = Field(20, ge=1, le=50, description="Số candidates từ retrieval trước rerank")
    rerank_top_k: int = Field(3, ge=1, le=10, description="Số context đưa vào LLM sau rerank")
    clarification_count: int = Field(
        0,
        ge=0,
        le=3,
        description="Số lượt bot đã hỏi lại liên tiếp trong hội thoại hiện tại",
    )
    conversation_summary: str | None = Field(
        None,
        max_length=4000,
        description="Tóm tắt ngắn lịch sử hội thoại do frontend lưu tạm",
    )
    recent_messages: list[dict[str, str]] = Field(
        default_factory=list,
        max_length=20,
        description="Tối đa 10 tin nhắn gần nhất trong hội thoại tạm",
    )
    metadata_filter: dict[str, Any] | None = Field(
        None,
        description=(
            "Pinecone metadata filter (tuỳ chọn). "
            'Ví dụ: {"chuong": {"$eq": "I"}, "dieu": {"$eq": "5"}}'
        ),
    )

    model_config = {"json_schema_extra": {"example": {"query": "Thuế giá trị gia tăng là gì?"}}}


class IngestRequest(BaseModel):
    data_dir: str | None = Field(
        None,
        description="Đường dẫn thư mục chứa file .md/.txt (để trống = dùng DATA_DIR từ config)",
    )
    strategy: str = Field(
        "hierarchical",
        pattern="^(hierarchical|structure_aware)$",
        description="Chiến lược chunking: 'hierarchical' (mặc định) hoặc 'structure_aware'",
    )
    namespace: str = Field("", description="Pinecone namespace (để trống = default namespace)")
    dry_run: bool = Field(False, description="Nếu True, chỉ tính chunk không upsert lên Pinecone")

    model_config = {
        "json_schema_extra": {
            "example": {"strategy": "hierarchical", "namespace": "", "dry_run": False}
        }
    }


class ConversationMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    text: str = Field(..., min_length=1, max_length=2000)


class ConversationSummaryRequest(BaseModel):
    previous_summary: str | None = Field(
        None,
        max_length=4000,
        description="Tóm tắt hội thoại đã có trước đó",
    )
    messages: list[ConversationMessage] = Field(
        default_factory=list,
        max_length=60,
        description="Các tin nhắn mới hoặc toàn bộ phiên tạm cần cập nhật vào summary",
    )


class ConversationSummaryResponse(BaseModel):
    summary: str
    model: str
    tokens_used: int


# ─── Response ─────────────────────────────────────────────────────────────────


class CitationOut(BaseModel):
    dieu: str
    law_id: str
    law_name: str
    text_snippet: str
    source: str
    url: str = ""


class ContextOut(BaseModel):
    text: str
    rerank_score: float
    metadata: dict[str, Any]


class AskResponse(BaseModel):
    query: str
    answer: str
    citations: list[CitationOut]
    contexts_used: list[ContextOut]
    is_hallucination_risk: bool
    hallucination_reason: str
    latency_ms: float
    model: str
    tokens_used: int


class IngestResponse(BaseModel):
    status: str
    strategy: str
    namespace: str
    chunks_total: int
    chunks_upserted: int
    dry_run: bool
    message: str


class HealthResponse(BaseModel):
    status: str
    pinecone_index: str
    dense_ready: bool
    model: str
    version: str = "1.0.0"


class ErrorResponse(BaseModel):
    detail: str
