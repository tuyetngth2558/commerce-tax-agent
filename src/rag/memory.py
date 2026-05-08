from sentence_transformers import SentenceTransformer
from qdrant_client import QdrantClient
from qdrant_client.models import (
    PointStruct,
    VectorParams,
    Distance,
    Filter,
    FieldCondition,
    MatchValue
)

import uuid
import time


class MemoryManager:

    def __init__(self):

        self.embedding_model = SentenceTransformer(
            "BAAI/bge-small-en-v1.5"
        )

        self.client = QdrantClient(
            host="localhost",
            port=6333
        )

        self.collection_name = "memory_store"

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

        return self.embedding_model.encode(text).tolist()

    def save_memory(
        self,
        user_id,
        text,
        role="user"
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
                        "role": role,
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
                    "score": r.score
                })

        return memories
# retrieve memory
memories = memory_manager.retrieve_memory(
    user_id=user_id,
    query=query
)

memory_context = "\n".join([
    m["text"] for m in memories
])

# retrieve docs
docs = retriever.retrieve(query)

# rerank docs
reranked = reranker.rerank(query, docs)

# build final context
final_context = f"""
Relevant memories:
{memory_context}

Relevant documents:
{reranked}
"""

# generate
answer = llm.generate(
    query=query,
    context=final_context
)

# save new interaction
memory_manager.save_memory(
    user_id=user_id,
    text=query,
    role="user"
)

memory_manager.save_memory(
    user_id=user_id,
    text=answer,
    role="assistant"
)
IMPORTANT_KEYWORDS = [
    "my name",
    "i like",
    "i prefer",
    "working on",
    "project",
]

def should_store_memory(text):

    text = text.lower()

    return any(
        k in text
        for k in IMPORTANT_KEYWORDS
    )