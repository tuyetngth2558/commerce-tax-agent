# 1. save memory
embedding = model.encode(text)

vectordb.add(
    id=id,
    vector=embedding,
    payload={
        "text": text,
        "user_id": user_id
    }
)

# 2. retrieve memory
query_embedding = model.encode(query)

memories = vectordb.search(
    query_embedding,
    top_k=3
)

# 3. inject to prompt
prompt = f"""
Relevant memories:
{memories}

Question:
{query}
"""