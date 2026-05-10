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