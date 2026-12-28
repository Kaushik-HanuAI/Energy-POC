"""Settings. Every value can be overridden with an environment variable (prefix KP_)."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def _path(name: str, default: Path) -> Path:
    return Path(os.environ.get(name, default)).resolve()


DOCS_DIR = _path("KP_DOCS_DIR", ROOT / "documents")
DATA_DIR = _path("KP_DATA_DIR", ROOT / "backend" / "data")
CONTENT_DIR = _path("KP_CONTENT_DIR", ROOT / "content")
SITE_DIR = _path("KP_SITE_DIR", ROOT / "frontend" / "out")
MODEL_CACHE = _path("KP_MODEL_CACHE", ROOT / "backend" / "models")

EMBED_MODEL = os.environ.get("KP_EMBED_MODEL", "BAAI/bge-small-en-v1.5")
# Prefix recommended for this model family when embedding a search query.
QUERY_PREFIX = os.environ.get(
    "KP_QUERY_PREFIX", "Represent this sentence for searching relevant passages: "
)

# When set, admin calls need the header "X-Admin-Token: <value>".
# When empty, admin calls are accepted from this computer only.
ADMIN_TOKEN = os.environ.get("KP_ADMIN_TOKEN", "")
CORS_ORIGINS = [
    o.strip()
    for o in os.environ.get(
        "KP_CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if o.strip()
]
MAX_UPLOAD_MB = int(os.environ.get("KP_MAX_UPLOAD_MB", "60"))
WATCH = os.environ.get("KP_WATCH", "1") == "1"
RESCAN_SECONDS = int(os.environ.get("KP_RESCAN_SECONDS", "60"))
# Convert Word/PowerPoint to PDF (needs LibreOffice) so results can link to a page.
MAKE_PREVIEWS = os.environ.get("KP_PREVIEWS", "1") == "1"

CHUNK_WORDS = 190
TOP_K = 5
# Below this similarity the interface warns that the match is weak.
WEAK_SCORE = float(os.environ.get("KP_WEAK_SCORE", "0.65"))

# Created on first start. Any other sub-folder becomes a category automatically.
DEFAULT_CATEGORIES = [
    "Solar Plant", "Hydrogen", "Equipment", "Operations",
    "Degradation", "Technical Reports", "Proposals",
]
UNCATEGORISED = "Uncategorised"
