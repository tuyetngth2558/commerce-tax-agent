import os
from dotenv import load_dotenv

load_dotenv()

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "claude-sonnet-4-20250514")
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")


# --- Paths ---
_SRC_DIR = os.path.dirname(os.path.abspath(__file__))
_ROOT_DIR = os.path.dirname(_SRC_DIR)
DATA_DIR = os.path.join(_ROOT_DIR, "docs", "data_phapluat_thue")

# --- Chunking ---
HIERARCHICAL_PARENT_SIZE: int = 2048   # chars per parent chunk  (~800–1000 tokens VN)
HIERARCHICAL_CHILD_SIZE: int = 512     # chars per child chunk   (~150–250 tokens VN)
HIERARCHICAL_CHILD_OVERLAP: int = 150  # overlap between children (~40–50 tokens VN)
MIN_CHUNK_CHARS: int = 100             # drop chunks shorter than this

# --- Embedding ---
EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "BAAI/bge-m3")
EMBEDDING_DIM: int = 1024

# --- Pinecone ---
PINECONE_API_KEY: str = os.getenv("PINECONE_API_KEY", "")
PINECONE_INDEX_NAME: str = os.getenv("PINECONE_INDEX_NAME", "tax-law")

# --- Search ---
BM25_TOP_K: int = 20
DENSE_TOP_K: int = 20
HYBRID_TOP_K: int = 20
RERANK_TOP_K: int = 3