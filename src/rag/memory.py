# Node that *uses* the instructions
def call_model(state: State, store: BaseStore):
    namespace = ("agent_instructions", )
    instructions = store.get(namespace, key="agent_a")[0]
    # Application logic
    prompt = prompt_template.format(instructions=instructions.value["instructions"])
    ...

# Node that updates instructions
def update_instructions(state: State, store: BaseStore):
    namespace = ("instructions",)
    instructions = store.search(namespace)[0]
    # Memory logic
    prompt = prompt_template.format(instructions=instructions.value["instructions"], conversation=state["messages"])
    output = llm.invoke(prompt)
    new_instructions = output['new_instructions']
    store.put(("agent_instructions",), "agent_a", {"instructions": new_instructions})
    ...
from langgraph.store.memory import InMemoryStore


def embed(texts: list[str]) -> list[list[float]]:
    # Replace with an actual embedding function or LangChain embeddings object
    return [[1.0, 2.0] * len(texts)]


# InMemoryStore saves data to an in-memory dictionary. Use a DB-backed store in production use.
store = InMemoryStore(index={"embed": embed, "dims": 2})
user_id = "my-user"
application_context = "chitchat"
namespace = (user_id, application_context)
store.put(
    namespace,
    "a-memory",
    {
        "rules": [
            "User likes short, direct language",
            "User only speaks English & python",
        ],
        "my-key": "my-value",
    },
)
# get the "memory" by ID
item = store.get(namespace, "a-memory")
# search for "memories" within this namespace, filtering on content equivalence, sorted by vector similarity
items = store.search(
    namespace, filter={"my-key": "my-value"}, query="language preferences"
)
from memory.memory_manager import MemoryManager

from rag.retriever import retrieve_docs
from rag.reranker import rerank_docs

from rag.prompt_builder import build_prompt

from llm.generator import generate_answer


memory_manager = MemoryManager()


def chat(user_id, query):

    # 1. retrieve memories
    memory_context = memory_manager.retrieve_context(
        user_id=user_id,
        query=query
    )

    # 2. retrieve docs
    docs = retrieve_docs(query)

    # 3. rerank
    reranked_docs = rerank_docs(
        query,
        docs
    )

    # 4. build prompt
    prompt = build_prompt(
        query=query,
        documents=reranked_docs,
        memory_context=memory_context
    )

    # 5. generate answer
    answer = generate_answer(prompt)

    # 6. save memory
    memory_manager.save_interaction(
        user_id=user_id,
        user_message=query,
        assistant_message=answer
    )

    return answer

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

from memory.short_term import ShortTermMemory
from memory.long_term import LongTermMemory

from memory.memory_classifier import (
    should_store_memory,
    calculate_importance
)


class MemoryManager:

    def __init__(self):

        self.short_memory = ShortTermMemory()

        self.long_memory = LongTermMemory()

    def save_interaction(
        self,
        user_id,
        user_message,
        assistant_message
    ):

        # short-term
        self.short_memory.add_message(
            user_id,
            "user",
            user_message
        )

        self.short_memory.add_message(
            user_id,
            "assistant",
            assistant_message
        )

        # long-term
        if should_store_memory(user_message):

            importance = calculate_importance(
                user_message
            )

            self.long_memory.save_memory(
                user_id=user_id,
                text=user_message,
                importance=importance
            )

    def retrieve_context(
        self,
        user_id,
        query
    ):

        short_term = self.short_memory.get_history(
            user_id
        )

        long_term = self.long_memory.retrieve_memory(
            user_id,
            query
        )

        return {
            "short_term": short_term,
            "long_term": long_term
        }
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