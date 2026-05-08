from qdrant_client import QdrantClient
from qdrant_client.models import (
    VectorParams,
    Distance,
    PointStruct
)

from sentence_transformers import SentenceTransformer
import uuid

COLLECTION_NAME = "rag_memory"

# embedding model
embedding_model = SentenceTransformer(
    "BAAI/bge-small-en-v1.5"
)

# qdrant local
client = QdrantClient(":memory:")

# create collection
client.recreate_collection(
    collection_name=COLLECTION_NAME,
    vectors_config=VectorParams(
        size=384,
        distance=Distance.COSINE
    )
)

def embed_text(text: str):
    return embedding_model.encode(text).tolist()


def save_memory(user_id: str, text: str):

    vector = embed_text(text)

    point = PointStruct(
        id=str(uuid.uuid4()),
        vector=vector,
        payload={
            "user_id": user_id,
            "text": text
        }
    )

    client.upsert(
        collection_name=COLLECTION_NAME,
        points=[point]
    )


def retrieve_memory(
    user_id: str,
    query: str,
    top_k: int = 3
):

    query_vector = embed_text(query)

    results = client.search(
        collection_name=COLLECTION_NAME,
        query_vector=query_vector,
        limit=top_k
    )

    memories = []

    for r in results:

        payload = r.payload

        if payload["user_id"] == user_id:
            memories.append(payload["text"])

    return memories
def generate_response(query, memories):

    memory_context = "\n".join(memories)

    prompt = f"""
You are an AI assistant.

Relevant memories:
{memory_context}

User question:
{query}
"""

    # mock response
    return {
        "prompt_used": prompt,
        "answer": f"AI response for: {query}"
    }
from fastapi import FastAPI
from pydantic import BaseModel

from memory import (
    save_memory,
    retrieve_memory
)

from llm import generate_response

app = FastAPI()


class ChatRequest(BaseModel):
    user_id: str
    message: str


@app.post("/chat")
def chat(req: ChatRequest):

    # 1. retrieve memory
    memories = retrieve_memory(
        user_id=req.user_id,
        query=req.message
    )

    # 2. generate response
    response = generate_response(
        query=req.message,
        memories=memories
    )

    # 3. save new memory
    save_memory(
        user_id=req.user_id,
        text=req.message
    )

    return {
        "memories": memories,
        "response": response
    }