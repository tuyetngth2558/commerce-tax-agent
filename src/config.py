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
HIERARCHICAL_PARENT_SIZE: int = 2048   # chars per parent chunk
HIERARCHICAL_CHILD_SIZE: int = 512     # chars per child chunk
