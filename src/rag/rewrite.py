"""
Query Rewriting bằng LLM
- Mục đích:
    + Làm rõ câu hỏi mơ hồ của người dùng
    + Bổ sung ngữ cảnh hội thoại trước đó
    + Tối ưu truy vấn cho RAG retrieval

- Input:
    + user_query: câu hỏi hiện tại của người dùng
    + chat_history: lịch sử hội thoại

- Output:
    + rewritten_query: câu hỏi đã được viết lại đầy đủ ngữ cảnh
"""

from typing import List, Dict
from openai import OpenAI

# Khởi tạo client
client = OpenAI(api_key="YOUR_OPENAI_API_KEY")


class QueryRewriter:
    def __init__(self, model: str = "gpt-5-mini"):
        self.model = model

    def rewrite(self, user_query: str, chat_history: List[Dict[str, str]]) -> str:
        """
        Rewrite câu hỏi hiện tại thành một câu hỏi độc lập, rõ ràng.

        Parameters
        ----------
        user_query : str
            Câu hỏi mới nhất của người dùng.
        chat_history : List[Dict[str, str]]
            Danh sách tin nhắn trước đó.
            Ví dụ:
            [
                {"role": "user", "content": "Mô hình BRITS là gì?"},
                {"role": "assistant", "content": "BRITS là mô hình deep learning..."},
                {"role": "user", "content": "Nó hoạt động như thế nào?"}
            ]

        Returns
        -------
        str
            Câu hỏi đã được rewrite.
        """

        # Chuyển lịch sử hội thoại thành text
        history_text = "\n".join(
            [f"{msg['role']}: {msg['content']}" for msg in chat_history]
        )

        system_prompt = """
Bạn là một Query Rewriter cho hệ thống RAG production.

Nhiệm vụ:
1. Viết lại câu hỏi hiện tại thành một câu hỏi độc lập.
2. Bổ sung đầy đủ ngữ cảnh từ lịch sử hội thoại.
3. Giữ nguyên ý định ban đầu.
4. Không trả lời câu hỏi.
5. Chỉ trả về duy nhất câu hỏi đã được rewrite.

Ví dụ:
- Lịch sử:
    user: BRITS là gì?
    assistant: BRITS là mô hình deep learning dùng để imputing dữ liệu thiếu.
- Câu hỏi hiện tại:
    Nó hoạt động như thế nào?
- Output:
    Mô hình BRITS hoạt động như thế nào trong bài toán imputing dữ liệu thiếu?
"""

        user_prompt = f"""
Lịch sử hội thoại:
{history_text}

Câu hỏi hiện tại:
{user_query}

Hãy rewrite câu hỏi trên.
"""

        response = client.responses.create(
            model=self.model,
            input=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.0,
        )

        # OpenAI Responses API
        rewritten_query = response.output_text.strip()
        return rewritten_query


# =========================
# Example Usage
# =========================
if __name__ == "__main__":
    chat_history = [
        {"role": "user", "content": "BRITS là gì?"},
        {
            "role": "assistant",
            "content": "BRITS là mô hình deep learning dùng để điền dữ liệu thiếu.",
        },
    ]

    user_query = "Nó hoạt động như thế nào?"

    rewriter = QueryRewriter()
    rewritten_query = rewriter.rewrite(user_query, chat_history)

    print("Original Query:")
    print(user_query)
    print("\nRewritten Query:")
    print(rewritten_query)

# Kỳ vọng output:
# Mô hình BRITS hoạt động như thế nào trong bài toán điền dữ liệu thiếu?
"""
Query Rewriting bằng LLM
- Mục đích:
    + Làm rõ câu hỏi mơ hồ của người dùng
    + Bổ sung ngữ cảnh hội thoại trước đó
    + Tối ưu truy vấn cho RAG retrieval

- Input:
    + user_query: câu hỏi hiện tại của người dùng
    + chat_history: lịch sử hội thoại

- Output:
    + rewritten_query: câu hỏi đã được viết lại đầy đủ ngữ cảnh
"""

from typing import List, Dict
from openai import OpenAI

# Khởi tạo client
client = OpenAI(api_key="YOUR_OPENAI_API_KEY")


class QueryRewriter:
    def __init__(self, model: str = "gpt-5-mini"):
        self.model = model

    def rewrite(self, user_query: str, chat_history: List[Dict[str, str]]) -> str:
        """
        Rewrite câu hỏi hiện tại thành một câu hỏi độc lập, rõ ràng.

        Parameters
        ----------
        user_query : str
            Câu hỏi mới nhất của người dùng.
        chat_history : List[Dict[str, str]]
            Danh sách tin nhắn trước đó.
            Ví dụ:
            [
                {"role": "user", "content": "Mô hình BRITS là gì?"},
                {"role": "assistant", "content": "BRITS là mô hình deep learning..."},
                {"role": "user", "content": "Nó hoạt động như thế nào?"}
            ]

        Returns
        -------
        str
            Câu hỏi đã được rewrite.
        """

        # Chuyển lịch sử hội thoại thành text
        history_text = "\n".join(
            [f"{msg['role']}: {msg['content']}" for msg in chat_history]
        )

        system_prompt = """
Bạn là một Query Rewriter cho hệ thống RAG production.

Nhiệm vụ:
1. Viết lại câu hỏi hiện tại thành một câu hỏi độc lập.
2. Bổ sung đầy đủ ngữ cảnh từ lịch sử hội thoại.
3. Giữ nguyên ý định ban đầu.
4. Không trả lời câu hỏi.
5. Chỉ trả về duy nhất câu hỏi đã được rewrite.

Ví dụ:
- Lịch sử:
    user: BRITS là gì?
    assistant: BRITS là mô hình deep learning dùng để imputing dữ liệu thiếu.
- Câu hỏi hiện tại:
    Nó hoạt động như thế nào?
- Output:
    Mô hình BRITS hoạt động như thế nào trong bài toán imputing dữ liệu thiếu?
"""

        user_prompt = f"""
Lịch sử hội thoại:
{history_text}

Câu hỏi hiện tại:
{user_query}

Hãy rewrite câu hỏi trên.
"""

        response = client.responses.create(
            model=self.model,
            input=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.0,
        )

        # OpenAI Responses API
        rewritten_query = response.output_text.strip()
        return rewritten_query


# =========================
# Example Usage
# =========================
if __name__ == "__main__":
    chat_history = [
        {"role": "user", "content": "BRITS là gì?"},
        {
            "role": "assistant",
            "content": "BRITS là mô hình deep learning dùng để điền dữ liệu thiếu.",
        },
    ]

    user_query = "Nó hoạt động như thế nào?"

    rewriter = QueryRewriter()
    rewritten_query = rewriter.rewrite(user_query, chat_history)

    print("Original Query:")
    print(user_query)
    print("\nRewritten Query:")
    print(rewritten_query)

# Kỳ vọng output:
# Mô hình BRITS hoạt động như thế nào trong bài toán điền dữ liệu thiếu?