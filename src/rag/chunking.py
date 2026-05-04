"""
Chunking Strategies — Production RAG
=====================================
Hai chiến lược chunking cho pipeline RAG trên văn bản pháp luật thuế Việt Nam.

Strategies:
    structure_aware  — chunk theo markdown header, giữ nguyên table/list/code block,
                       duy trì breadcrumb path H1→H2→H3 trong metadata.
    hierarchical     — parent (context window lớn) + child (precision window nhỏ)
                       với parent_id liên kết; index child → retrieve parent.

Usage:
    from src.rag.chunking import chunk_structure_aware, chunk_hierarchical, Chunk
"""

from __future__ import annotations

import glob
import os
import re
import sys
from dataclasses import dataclass, field
from typing import Generator

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import (
    DATA_DIR,
    HIERARCHICAL_CHILD_SIZE,
    HIERARCHICAL_PARENT_SIZE,
)


# ─── Data model ──────────────────────────────────────────


@dataclass
class Chunk:
    """Đơn vị chunk dùng trong RAG pipeline."""

    text: str
    metadata: dict = field(default_factory=dict)
    parent_id: str | None = None

    def __len__(self) -> int:
        return len(self.text)


# ─── Document loader ─────────────────────────────────────


def load_documents(data_dir: str = DATA_DIR) -> list[dict]:
    """Load tất cả file .md từ data_dir, trả về list[{"text", "metadata"}]."""
    docs: list[dict] = []
    for fp in sorted(glob.glob(os.path.join(data_dir, "**", "*.md"), recursive=True)):
        with open(fp, encoding="utf-8-sig") as f:  # utf-8-sig tự strip BOM (\ufeff)
            docs.append({
                "text": f.read(),
                "metadata": {
                    "source": os.path.basename(fp),
                    "path": os.path.relpath(fp, data_dir),
                },
            })
    return docs


# ─── Strategy 1: Structure-Aware Chunking ────────────────
#
# Ý tưởng: văn bản pháp luật có cấu trúc header rõ ràng (Chương, Điều, Khoản…).
# Mỗi section = 1 chunk; giữ nguyên table, code block, list để tránh mất nghĩa.
# Breadcrumb (H1 > H2 > H3) được ghi vào metadata giúp LLM hiểu ngữ cảnh phân cấp.


_HEADER_RE = re.compile(r"^(#{1,6})\s+(.+)$", re.MULTILINE)
_BLOCK_FENCE_RE = re.compile(r"^```", re.MULTILINE)

# Các loại block cần bảo vệ — không được cắt giữa chừng
_PROTECTED_BLOCK_RE = re.compile(
    r"(```[\s\S]*?```"        # fenced code block
    r"|^\|.+\|$(?:\n^\|.+\|$)*"  # markdown table (consecutive pipe rows)
    r")",
    re.MULTILINE,
)


def _is_inside_protected_block(pos: int, text: str) -> bool:
    """Trả True nếu vị trí pos nằm bên trong code fence (``` ... ```)."""
    fences = [m.start() for m in _BLOCK_FENCE_RE.finditer(text)]
    inside = False
    for fence in fences:
        if fence > pos:
            break
        inside = not inside
    return inside


def _breadcrumb(header_stack: list[tuple[int, str]]) -> str:
    """Tạo chuỗi 'H1 title > H2 title > H3 title' từ stack hiện tại."""
    return " > ".join(title for _, title in header_stack)


def _iter_sections(text: str) -> Generator[tuple[list[tuple[int, str]], str], None, None]:
    """
    Yield (header_stack, section_body) cho từng section trong markdown.

    header_stack: danh sách (level, title) theo chiều sâu — e.g. [(1, "Chương I"), (2, "Điều 1")]
    section_body: nội dung text của section đó (không kể header line)
    """
    matches = [m for m in _HEADER_RE.finditer(text) if not _is_inside_protected_block(m.start(), text)]

    if not matches:
        if text.strip():
            yield [], text.strip()
        return

    # Nội dung trước header đầu tiên (preamble)
    preamble = text[: matches[0].start()].strip()
    if preamble:
        yield [], preamble

    header_stack: list[tuple[int, str]] = []

    for i, m in enumerate(matches):
        level = len(m.group(1))
        title = m.group(2).strip()

        # Cắt ngắn stack đến level hiện tại
        header_stack = [(lvl, t) for lvl, t in header_stack if lvl < level]
        header_stack.append((level, title))

        # Thân section = từ sau header đến trước header tiếp theo (hoặc EOF)
        body_start = m.end()
        body_end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        body = text[body_start:body_end].strip()

        # Ghép header line vào đầu body
        section_text = f"{m.group(0)}\n{body}".strip()

        if section_text:
            yield list(header_stack), section_text


def chunk_structure_aware(
    text: str,
    metadata: dict | None = None,
    min_chars: int = 30,
) -> list[Chunk]:
    """
    Chunk văn bản markdown theo cấu trúc header (H1–H6).

    Mỗi chunk tương ứng với một section hoàn chỉnh. Tables, fenced code blocks
    và lists được giữ nguyên — không bao giờ bị cắt giữa chừng.

    Args:
        text:      Nội dung markdown cần chunk.
        metadata:  Metadata gốc từ tài liệu (source, path, …).
        min_chars: Bỏ qua chunk ngắn hơn ngưỡng này (whitespace / separators).

    Returns:
        list[Chunk] — metadata mỗi chunk có:
            "strategy"   : "structure_aware"
            "chunk_index": thứ tự trong tài liệu
            "section"    : header của section hiện tại (e.g. "## Điều 1")
            "breadcrumb" : đường dẫn đầy đủ (e.g. "Chương I > Điều 1")
            "depth"      : độ sâu header (1 = H1, 2 = H2, …; 0 = preamble)

    Dùng khi: văn bản có cấu trúc header rõ (luật, nghị định, thông tư, hướng dẫn kỹ thuật).
    """
    metadata = metadata or {}
    chunks: list[Chunk] = []

    for idx, (header_stack, section_text) in enumerate(_iter_sections(text)):
        if len(section_text) < min_chars:
            continue

        depth = header_stack[-1][0] if header_stack else 0
        section_title = header_stack[-1][1] if header_stack else ""
        breadcrumb = _breadcrumb(header_stack)

        chunks.append(Chunk(
            text=section_text,
            metadata={
                **metadata,
                "strategy": "structure_aware",
                "chunk_index": idx,
                "section": section_title,
                "breadcrumb": breadcrumb,
                "depth": depth,
            },
        ))

    # Re-index để chunk_index liên tục sau khi lọc min_chars
    for i, ch in enumerate(chunks):
        ch.metadata["chunk_index"] = i

    return chunks


# ─── Strategy 2: Hierarchical Chunking ──────────────────
#
# Ý tưởng: tách tài liệu thành 2 cấp —
#   Parent (≈2 048 chars): đủ context cho LLM generate câu trả lời.
#   Child  (≈512 chars):   nhỏ → embedding chính xác → retrieval tốt hơn.
#
# Quy trình RAG:
#   1. Index CHILDREN vào vector DB.
#   2. Query → k nearest children → lookup parent_id → lấy PARENT text gửi LLM.
#
# Splitting: ưu tiên cắt tại ranh giới đoạn văn (double newline) thay vì giữa câu.
# Overlap 10% child_size để không mất context tại ranh giới chunk.


def _split_at_word_boundary(text: str, max_chars: int) -> tuple[str, str]:
    """
    Tách `text` tại ranh giới từ gần nhất <= max_chars.
    Trả về (head, tail). Nếu text ngắn hơn max_chars trả về (text, "").
    """
    if len(text) <= max_chars:
        return text, ""

    # Thử cắt tại khoảng trắng gần nhất từ phải
    cut = text.rfind(" ", 0, max_chars)
    if cut == -1:
        cut = max_chars  # không có khoảng trắng → hard cut

    return text[:cut].rstrip(), text[cut:].lstrip()


def _build_parents(
    text: str,
    parent_size: int,
    metadata: dict,
) -> list[Chunk]:
    """
    Chia text thành parent chunks, ưu tiên cắt tại ranh giới đoạn văn.
    Mỗi parent có parent_id dạng 'parent_<index>'.
    """
    paragraphs = [p.strip() for p in re.split(r"\n{2,}", text) if p.strip()]
    parents: list[Chunk] = []
    buffer = ""
    p_idx = 0

    def flush(buf: str) -> None:
        nonlocal p_idx
        pid = f"parent_{p_idx}"
        parents.append(Chunk(
            text=buf.strip(),
            metadata={
                **metadata,
                "strategy": "hierarchical",
                "chunk_type": "parent",
                "parent_id": pid,
                "chunk_index": p_idx,
            },
        ))
        p_idx += 1

    for para in paragraphs:
        candidate = f"{buffer}\n\n{para}".strip() if buffer else para
        if len(candidate) > parent_size and buffer:
            # Nếu thêm para vượt kích thước → flush buffer trước
            flush(buffer)
            buffer = para
        else:
            buffer = candidate

    # Nếu buffer còn lớn hơn parent_size (đoạn văn đơn rất dài) → hard-split
    while len(buffer) > parent_size:
        head, buffer = _split_at_word_boundary(buffer, parent_size)
        flush(head)

    if buffer:
        flush(buffer)

    return parents


def _build_children(
    parent: Chunk,
    child_size: int,
    overlap: int,
    metadata: dict,
) -> list[Chunk]:
    """
    Sliding-window split parent text thành children.

    Overlap = số ký tự được lặp lại giữa hai child liền kề.
    Cắt tại ranh giới từ để câu không bị cắt ngang.
    """
    pid = parent.metadata["parent_id"]
    text = parent.text
    text_len = len(text)
    children: list[Chunk] = []
    c_idx = 0
    start = 0
    stride = max(1, child_size - overlap)

    while start < text_len:
        end = min(start + child_size, text_len)

        # Snap end đến ranh giới từ (không cắt giữa từ)
        if end < text_len:
            snap = text.rfind(" ", start, end)
            if snap > start:
                end = snap

        child_text = text[start:end].strip()
        if child_text:
            children.append(Chunk(
                text=child_text,
                metadata={
                    **metadata,
                    "strategy": "hierarchical",
                    "chunk_type": "child",
                    "parent_id": pid,
                    "chunk_index": c_idx,
                },
                parent_id=pid,
            ))
            c_idx += 1

        start += stride

    return children


def chunk_hierarchical(
    text: str,
    parent_size: int = HIERARCHICAL_PARENT_SIZE,
    child_size: int = HIERARCHICAL_CHILD_SIZE,
    overlap: int | None = None,
    metadata: dict | None = None,
) -> tuple[list[Chunk], list[Chunk]]:
    """
    Tách tài liệu thành 2 cấp parent–child phục vụ Small-to-Big Retrieval.

    Parents (context): gom các đoạn văn đến parent_size ký tự — đủ ngữ cảnh cho LLM.
    Children (index):  sliding window child_size với overlap — embedding chính xác hơn.

    Args:
        text:        Nội dung văn bản cần chunk.
        parent_size: Kích thước tối đa parent (default 2 048 chars).
        child_size:  Kích thước tối đa child (default 512 chars).
        overlap:     Số ký tự overlap giữa 2 child liền kề.
                     Mặc định 10% child_size.
        metadata:    Metadata gốc từ tài liệu.

    Returns:
        (parents, children)
            parents  — Chunk với metadata["chunk_type"] == "parent"
            children — Chunk với metadata["chunk_type"] == "child"
                       và child.parent_id trỏ đến parent.metadata["parent_id"]

    RAG pattern:
        vector_db.index(children)
        results = vector_db.query(question, top_k=k)
        contexts = [parent_map[c.parent_id] for c in results]
        llm.generate(question, contexts)
    """
    metadata = metadata or {}
    if overlap is None:
        overlap = max(0, child_size // 10)

    parents = _build_parents(text, parent_size, metadata)

    children: list[Chunk] = []
    for parent in parents:
        children.extend(_build_children(parent, child_size, overlap, metadata))

    return parents, children


# ─── Convenience: build lookup map ───────────────────────


def build_parent_map(parents: list[Chunk]) -> dict[str, Chunk]:
    """
    Trả về dict {parent_id → Chunk} để tra cứu nhanh từ child.

    Usage:
        parents, children = chunk_hierarchical(text)
        parent_map = build_parent_map(parents)
        context = parent_map[child.parent_id].text
    """
    return {ch.metadata["parent_id"]: ch for ch in parents}


# ─── CLI demo ────────────────────────────────────────────

def _preview(text: str, max_chars: int = 300) -> str:
    """Hiển thị preview text — cắt tại ranh giới dòng, không cắt ngang URL."""
    if len(text) <= max_chars:
        return text
    # Cố gắng cắt tại cuối dòng để URL không bị chặt giữa chừng
    cut = text.rfind("\n", 0, max_chars)
    if cut == -1:
        cut = max_chars
    return text[:cut] + " …"


if __name__ == "__main__":
    docs = load_documents()
    if not docs:
        print(f"Không tìm thấy tài liệu trong {DATA_DIR}")
        sys.exit(1)

    print(f"Loaded {len(docs)} documents từ {DATA_DIR}\n")
    print("=" * 70)

    for doc in docs[:2]:
        text = doc["text"]
        meta = doc["metadata"]
        name = meta["source"]

        struct = chunk_structure_aware(text, metadata=meta)
        parents, children = chunk_hierarchical(text, metadata=meta)
        parent_map = build_parent_map(parents)

        avg_struct = sum(len(c.text) for c in struct) // max(len(struct), 1)
        avg_parent = sum(len(c.text) for c in parents) // max(len(parents), 1)
        avg_child = sum(len(c.text) for c in children) // max(len(children), 1)

        print(f"Document : {name}")
        print(f"  structure_aware : {len(struct):>4} chunks  | avg {avg_struct:>5} chars")
        print(f"  hierarchical    : {len(parents):>4} parents | avg {avg_parent:>5} chars")
        print(f"                    {len(children):>4} children| avg {avg_child:>5} chars")

        if struct:
            s = struct[0]
            print(f"\n  [structure_aware] chunk[0]")
            print(f"    breadcrumb : {s.metadata['breadcrumb']!r}")
            print(f"    depth      : {s.metadata['depth']}")
            print(f"    text preview:")
            for line in _preview(s.text).splitlines():
                print(f"      {line}")

        if children:
            c = children[0]
            parent_text = parent_map[c.parent_id].text
            print(f"\n  [hierarchical] child[0]  (parent_id={c.parent_id!r})")
            print(f"    child  text preview:")
            for line in _preview(c.text).splitlines():
                print(f"      {line}")
            print(f"    parent text preview:")
            for line in _preview(parent_text).splitlines():
                print(f"      {line}")

        print("-" * 70)
