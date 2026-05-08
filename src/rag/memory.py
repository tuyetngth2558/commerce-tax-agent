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