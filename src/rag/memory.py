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