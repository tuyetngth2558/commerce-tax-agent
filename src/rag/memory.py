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