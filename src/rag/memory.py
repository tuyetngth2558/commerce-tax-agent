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