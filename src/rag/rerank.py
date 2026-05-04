"""
Reranking — Cross-encoder top-N → top-K
=========================================
Hai reranker dùng sau retrieval (BM25 / dense / hybrid) để nâng độ chính xác:

    CrossEncoderReranker  — BAAI/bge-reranker-v2-m3 qua sentence-transformers.
                            Chính xác cao, độ trễ ~50–300ms tùy GPU/CPU.

    FlashrankReranker     — flashrank (model nhỏ, quantized).
                            Độ trễ <5ms, không cần GPU; fallback về CrossEncoder
                            khi flashrank chưa cài.

Interface chung:
    reranker.rerank(query, documents, top_k) → list[RerankResult]

    documents: list[{"text": str, "score": float, "metadata": dict}]
               (cấu trúc giống SearchResult từ search.py)

Usage:
    from src.rag.rerank import CrossEncoderReranker, FlashrankReranker, benchmark_reranker

    reranker = CrossEncoderReranker()        # or FlashrankReranker()
    results  = reranker.rerank(query, docs, top_k=3)
    bench    = benchmark_reranker(reranker, query, docs, n_runs=5)
"""

from __future__ import annotations

import os
import sys
import time
from dataclasses import dataclass
from statistics import mean

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import RERANK_TOP_K

# ─── Data model ───────────────────────────────────────────────────────────────


@dataclass
class RerankResult:
    text: str
    original_score: float   # score từ retrieval (BM25 / dense)
    rerank_score: float     # score từ cross-encoder
    metadata: dict
    rank: int               # 1-based final rank


# ─── Helpers ──────────────────────────────────────────────────────────────────


def _safe_float(v: object, default: float = 0.0) -> float:
    """Chuyển giá trị bất kỳ về float an toàn."""
    try:
        return float(v)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return default


def _to_results(
    combined: list[tuple[float, float, dict]],
    top_k: int,
) -> list[RerankResult]:
    """
    Chuyển danh sách (rerank_score, original_score, doc) → list[RerankResult].

    combined phải được sắp xếp trước khi gọi hàm này.
    """
    return [
        RerankResult(
            text=doc.get("text", ""),
            original_score=original_score,
            rerank_score=rerank_score,
            metadata=doc.get("metadata", {}),
            rank=rank,
        )
        for rank, (rerank_score, original_score, doc) in enumerate(
            combined[:top_k], start=1
        )
    ]


def _sort_combined(
    combined: list[tuple[float, float, int, dict]],
) -> list[tuple[float, float, dict]]:
    """
    Sort ổn định theo: rerank_score ↓, original_score ↓, thứ tự gốc ↑.
    Trả về list (rerank_score, original_score, doc) đã sắp xếp.
    """
    combined.sort(key=lambda x: (-x[0], -x[1], x[2]))
    return [(rs, os_, doc) for rs, os_, _, doc in combined]


# ─── CrossEncoder Reranker ─────────────────────────────────────────────────────


class CrossEncoderReranker:
    """
    Reranker dùng sentence-transformers CrossEncoder.

    Model mặc định: BAAI/bge-reranker-v2-m3
        • Hỗ trợ tiếng Việt (multilingual)
        • Tốt hơn các bge-reranker-base / large cho văn bản pháp luật
        • Có thể thay bằng "cross-encoder/ms-marco-MiniLM-L-6-v2" để nhanh hơn

    Singleton model: load một lần, reuse mọi lần gọi rerank().
    """

    def __init__(self, model_name: str = "BAAI/bge-reranker-v2-m3") -> None:
        self.model_name = model_name
        self._model = None

    def _load_model(self):
        if self._model is None:
            try:
                from sentence_transformers import CrossEncoder  # type: ignore[import-untyped]
            except ImportError as exc:
                raise ImportError(
                    "sentence-transformers is required for CrossEncoder reranking.\n"
                    "Install: pip install sentence-transformers"
                ) from exc
            self._model = CrossEncoder(
                self.model_name,
                max_length=512,   # tránh truncation ngầm làm mất nội dung cuối đoạn
            )
        return self._model

    def rerank(
        self,
        query: str,
        documents: list[dict],
        top_k: int = RERANK_TOP_K,
    ) -> list[RerankResult]:
        """
        Rerank top-N candidates về top_k kết quả tốt nhất.

        Args:
            query:     Câu hỏi người dùng.
            documents: list[{"text": str, "score": float, "metadata": dict}]
            top_k:     Số kết quả trả về sau rerank.

        Returns:
            list[RerankResult] sắp xếp theo rerank_score giảm dần.
        """
        if not documents:
            return []

        top_k = min(top_k, len(documents))
        model = self._load_model()

        pairs = [(query, doc.get("text") or "") for doc in documents]
        raw_scores = model.predict(
            pairs,
            show_progress_bar=False,
            convert_to_numpy=True,
        )

        combined = [
            (
                _safe_float(raw_scores[i]),
                _safe_float(doc.get("score")),
                i,
                doc,
            )
            for i, doc in enumerate(documents)
        ]

        return _to_results(_sort_combined(combined), top_k)


# ─── Flashrank Reranker ────────────────────────────────────────────────────────


class FlashrankReranker:
    """
    Lightweight reranker dùng flashrank (quantized model, <5ms latency).

    Không cần GPU, model tự download khi khởi tạo.
    Fallback tự động về CrossEncoderReranker nếu flashrank chưa cài.

    Cài: pip install flashrank
    """

    def __init__(self, model_name: str = "ms-marco-MiniLM-L-12-v2") -> None:
        self.model_name = model_name
        self._model = None
        self._available = self._check_available()

    @staticmethod
    def _check_available() -> bool:
        try:
            import flashrank  # type: ignore[import-untyped]  # noqa: F401
            return True
        except ImportError:
            return False

    def _load_model(self):
        if self._model is None:
            from flashrank import Ranker  # type: ignore[import-untyped]
            self._model = Ranker(model_name=self.model_name)
        return self._model

    def rerank(
        self,
        query: str,
        documents: list[dict],
        top_k: int = RERANK_TOP_K,
    ) -> list[RerankResult]:
        """
        Rerank nhanh với flashrank.

        Fallback về CrossEncoderReranker khi flashrank chưa được cài.
        """
        if not documents:
            return []

        if not self._available:
            return CrossEncoderReranker().rerank(query, documents, top_k=top_k)

        top_k = min(top_k, len(documents))
        from flashrank import RerankRequest  # type: ignore[import-untyped]

        model = self._load_model()
        passages = [
            {
                "id": str(i),
                "text": doc.get("text", ""),
                "meta": {
                    "original_score": _safe_float(doc.get("score")),
                    "metadata": doc.get("metadata", {}),
                },
            }
            for i, doc in enumerate(documents)
        ]

        ranked = model.rerank(RerankRequest(query=query, passages=passages))

        results: list[RerankResult] = []
        for rank, item in enumerate(ranked[:top_k], start=1):
            meta = item.get("meta") or {}
            results.append(RerankResult(
                text=item.get("text", ""),
                original_score=_safe_float(meta.get("original_score")),
                rerank_score=_safe_float(item.get("score")),
                metadata=meta.get("metadata") or {},
                rank=rank,
            ))

        return results


# ─── Benchmark ────────────────────────────────────────────────────────────────


def benchmark_reranker(
    reranker: CrossEncoderReranker | FlashrankReranker,
    query: str,
    documents: list[dict],
    n_runs: int = 5,
    top_k: int = RERANK_TOP_K,
) -> dict:
    """
    Đo latency (ms) của reranker trên n_runs lần chạy.

    Lần đầu (warm-up) bị bỏ qua để không tính thời gian load model.

    Returns:
        {"avg_ms": float, "min_ms": float, "max_ms": float, "runs": int}
    """
    if n_runs <= 0 or not documents:
        return {"avg_ms": 0.0, "min_ms": 0.0, "max_ms": 0.0, "runs": 0}

    times_ms: list[float] = []

    for i in range(n_runs + 1):  # +1 cho warm-up run
        t0 = time.perf_counter()
        reranker.rerank(query, documents, top_k=top_k)
        elapsed = (time.perf_counter() - t0) * 1000.0
        if i > 0:   # bỏ lần warm-up đầu tiên
            times_ms.append(elapsed)

    return {
        "avg_ms": mean(times_ms),
        "min_ms": min(times_ms),
        "max_ms": max(times_ms),
        "runs": n_runs,
    }


# ─── CLI smoke test ───────────────────────────────────────────────────────────

if __name__ == "__main__":
    _query = "Hộ kinh doanh nộp thuế bao nhiêu phần trăm?"
    _docs = [
        {
            "text": "Hộ kinh doanh nộp thuế khoán với tỷ lệ 1-5% doanh thu tuỳ ngành.",
            "score": 0.82,
            "metadata": {"dieu": "5", "law_id": "68/2026/ND-CP"},
        },
        {
            "text": "Cá nhân kinh doanh nộp thuế TNCN theo biểu thuế lũy tiến từng phần.",
            "score": 0.74,
            "metadata": {"dieu": "3", "law_id": "109/2025/QH15"},
        },
        {
            "text": "Mật khẩu tài khoản thuế phải đổi mỗi 90 ngày.",
            "score": 0.61,
            "metadata": {},
        },
        {
            "text": "Thuế GTGT áp dụng mức 10% cho hầu hết hàng hóa dịch vụ.",
            "score": 0.71,
            "metadata": {"dieu": "8", "law_id": "48/2024/QH15"},
        },
    ]

    print(f"Query: {_query}\n")

    for cls in (CrossEncoderReranker, FlashrankReranker):
        r = cls()  # type: ignore[abstract]
        name = cls.__name__
        results = r.rerank(_query, _docs, top_k=3)
        bench = benchmark_reranker(r, _query, _docs, n_runs=3)

        print(f"── {name} ──")
        for res in results:
            print(
                f"  [{res.rank}] rerank={res.rerank_score:+.4f}"
                f" | orig={res.original_score:.2f}"
                f" | {res.text[:70]}"
            )
        print(
            f"  Latency: avg={bench['avg_ms']:.1f}ms"
            f"  min={bench['min_ms']:.1f}ms"
            f"  max={bench['max_ms']:.1f}ms\n"
        )
