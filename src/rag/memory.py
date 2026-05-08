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