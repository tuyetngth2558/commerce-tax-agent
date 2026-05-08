from sentence_transformers import SentenceTransformer

from qdrant_client import QdrantClient
from qdrant_client.models import (
    VectorParams,
    Distance,
    PointStruct,
    Filter,
    FieldCondition,
    MatchValue
)

import uuid
import time

 from collections import deque


class ShortTermMemory:

    def __init__(self, max_messages=10):

        self.max_messages = max_messages

        self.memory = {}

    def add_message(
        self,
        user_id,
        role,
        content
    ):

        if user_id not in self.memory:

            self.memory[user_id] = deque(
                maxlen=self.max_messages
            )

        self.memory[user_id].append({
            "role": role,
            "content": content
        })

    def get_history(self, user_id):

        if user_id not in self.memory:
            return []

        return list(self.memory[user_id])
class LongTermMemory:

    def __init__(self):

        self.collection_name = "assistant_memory"

        self.embedding_model = SentenceTransformer(
            "BAAI/bge-small-en-v1.5"
        )

        self.client = QdrantClient(
            host="localhost",
            port=6333
        )

        self._create_collection()

    def _create_collection(self):

        collections = self.client.get_collections()

        existing = [
            c.name for c in collections.collections
        ]

        if self.collection_name not in existing:

            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=VectorParams(
                    size=384,
                    distance=Distance.COSINE
                )
            )

    def embed(self, text):

        return self.embedding_model.encode(
            text
        ).tolist()

    def save_memory(
        self,
        user_id,
        text,
        memory_type="semantic",
        importance=0.5
    ):

        vector = self.embed(text)

        self.client.upsert(
            collection_name=self.collection_name,
            points=[
                PointStruct(
                    id=str(uuid.uuid4()),
                    vector=vector,
                    payload={
                        "user_id": user_id,
                        "text": text,
                        "memory_type": memory_type,
                        "importance": importance,
                        "timestamp": time.time()
                    }
                )
            ]
        )

    def retrieve_memory(
        self,
        user_id,
        query,
        top_k=5
    ):

        query_vector = self.embed(query)

        results = self.client.search(
            collection_name=self.collection_name,
            query_vector=query_vector,
            limit=top_k,
            query_filter=Filter(
                must=[
                    FieldCondition(
                        key="user_id",
                        match=MatchValue(
                            value=user_id
                        )
                    )
                ]
            )
        )

        memories = []

        for r in results:

            if r.score > 0.7:

                memories.append({
                    "text": r.payload["text"],
                    "score": r.score,
                    "importance": r.payload[
                        "importance"
                    ]
                })

        return memories
IMPORTANT_PATTERNS = [
    "my name is",
    "i like",
    "i prefer",
    "working on",
    "my project",
    "deadline",
    "favorite",
    "i use",
    "i am building",
    "tech stack"
]


def should_store_memory(text):

    text = text.lower()

    return any(
        p in text
        for p in IMPORTANT_PATTERNS
    )


def calculate_importance(text):

    text = text.lower()

    score = 0.5

    if "deadline" in text:
        score += 0.3

    if "project" in text:
        score += 0.2

    if "important" in text:
        score += 0.3

    return min(score, 1.0)
def build_prompt(
    query,
    documents,
    memory_context
):

    short_term_text = "\n".join([
        f"{m['role']}: {m['content']}"
        for m in memory_context["short_term"]
    ])

    long_term_text = "\n".join([
        m["text"]
        for m in memory_context["long_term"]
    ])

    document_text = "\n".join(documents)

    prompt = f"""
You are a helpful AI assistant.

=== SHORT TERM MEMORY ===
{short_term_text}

=== LONG TERM MEMORY ===
{long_term_text}

=== RETRIEVED DOCUMENTS ===
{document_text}

=== USER QUESTION ===
{query}
"""

    return prompt
def build_prompt(
    query,
    documents,
    memory_context
):

    short_term_text = "\n".join([
        f"{m['role']}: {m['content']}"
        for m in memory_context["short_term"]
    ])

    long_term_text = "\n".join([
        m["text"]
        for m in memory_context["long_term"]
    ])

    document_text = "\n".join(documents)

    prompt = f"""
You are a helpful AI assistant.

=== SHORT TERM MEMORY ===
{short_term_text}

=== LONG TERM MEMORY ===
{long_term_text}

=== RETRIEVED DOCUMENTS ===
{document_text}

=== USER QUESTION ===
{query}
"""

    return prompt