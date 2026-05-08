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