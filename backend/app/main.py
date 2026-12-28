"""HTTP API. Run with:  uvicorn app.main:app --port 8000"""
from __future__ import annotations

import json
import logging
import mimetypes
import re
import secrets
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import quote

import numpy as np
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import config
from .embed import Embedder
from .extract import SUPPORTED
from .ingest import Ingestor
from .search import search
from .store import Store, loads

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")


class Service:
    store: Store
    embedder: Embedder
    ingest: Ingestor


svc = Service()


def open_service(start: bool = True) -> Service:
    svc.embedder = Embedder()
    svc.store = Store(config.DATA_DIR / "knowledge.db", svc.embedder.dim, config.EMBED_MODEL)
    svc.ingest = Ingestor(svc.store, svc.embedder, config.DOCS_DIR, config.DATA_DIR)
    if start:
        svc.ingest.start()
    return svc


@asynccontextmanager
async def lifespan(_: FastAPI):
    open_service()
    yield
    svc.ingest.stop()


app = FastAPI(title="Power plant knowledge API", version="1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_methods=["GET", "POST", "PUT", "DELETE"],
                   allow_headers=["Content-Type", "X-Admin-Token", "X-Requested-With"])


# ---------------------------------------------------------------- read
def _notes() -> dict:
    """Optional hand-written introductions, by file name. Documents without one use the automatic summary."""
    p = config.CONTENT_DIR / "documents.json"
    return json.loads(p.read_text("utf-8")) if p.is_file() else {}


def public(d: dict) -> dict:
    info, meta = loads(d.get("insights"), {}), loads(d.get("meta"), {})
    return {**{k: d[k] for k in ("id", "filename", "category", "ext", "size", "version", "status", "error", "duplicate_of",
                                 "added_at", "updated_at", "indexed_at", "title")},
            "path": d["rel_path"], "chunks": d.get("chunks", 0), "meta": meta,
            "stats": {k: info.get(k, 0) for k in ("words", "tables", "diagrams", "figures", "sections")},
            "summary": info.get("summary", []), "note": _notes().get(d["filename"]), "has_preview": (svc.ingest.previews / f"{d['id']}.pdf").exists() or d["ext"] == ".pdf"}


def need(doc_id: str) -> dict:
    d = svc.store.doc(doc_id)
    if not d:
        raise HTTPException(404, "Document not found")
    return d


@app.get("/api/health")
def health():
    docs = svc.store.docs()
    count = lambda s: sum(d["status"] == s for d in docs)
    return {"ok": True, "documents": len(docs), "indexed": count("indexed"), "failed": count("failed"), "duplicates": count("duplicate"),
            "waiting": count("queued") + count("processing"), "passages": svc.store.passages(), "working_on": svc.ingest.busy,
            "model": config.EMBED_MODEL, "vector_store": "FAISS", "admin_needs_token": bool(config.ADMIN_TOKEN),
            "supported": sorted(SUPPORTED)}


@app.get("/api/documents")
def documents():
    docs = [public(d) for d in svc.store.docs()]
    return {"categories": [{"name": c, "count": sum(d["category"] == c for d in docs)} for c in svc.ingest.categories()], "documents": docs}


def _cited_by(filename: str) -> list[dict]:
    """Sections of this site that explain or use the document."""
    out = []
    for p in sorted((config.CONTENT_DIR / "pages").glob("*.json")):
        page = load_content(p.stem)
        for s in page.get("sections", []):
            if any(r["file"] == filename for b in s["blocks"] for r in b.get("src", [])):
                out.append({"page": page["id"], "page_title": page["title"], "section": s["id"], "title": s["title"]})
    return out


def _related(doc_id: str, n: int = 5) -> list[dict]:
    me = svc.store.doc(doc_id)
    if not me or not me["centroid"]:
        return []
    v, out = np.frombuffer(me["centroid"], "float32"), []
    for d in svc.store.docs():
        if d["id"] != doc_id and d["status"] == "indexed":
            c = svc.store.doc(d["id"])["centroid"]
            if c:
                out.append({"id": d["id"], "filename": d["filename"], "category": d["category"], "ext": d["ext"],
                            "score": round(float(v @ np.frombuffer(c, "float32")), 3)})
    return sorted(out, key=lambda x: -x["score"])[:n]


@app.get("/api/documents/{doc_id}")
def document(doc_id: str):
    d = need(doc_id)
    info = loads(d["insights"], {})
    chunks = svc.store.chunks(doc_id)
    related = _related(doc_id)
    # The same text in another format (Word and Markdown) is explained in the same places.
    twin = next((r["filename"] for r in related if r["score"] > .995), None)
    return {**public({**d, "chunks": len(chunks)}), "blocks": loads(d["blocks"], []), "key_figures": info.get("key_figures", []),
            "charts": info.get("charts", []), "related": related, "cited_by": _cited_by(d["filename"]) or (_cited_by(twin) if twin else []),
            "passages": [{k: c[k] for k in ("id", "section", "page", "b0", "b1")} for c in chunks]}


@app.get("/api/documents/{doc_id}/file")
def original(doc_id: str, download: bool = False):
    """The original file. Active content is sandboxed: it cannot act as this site."""
    d = need(doc_id)
    path = config.DOCS_DIR / d["rel_path"]
    if not path.is_file():
        raise HTTPException(404, "The file is no longer in the folder")
    kind = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    if d["ext"] in {".md", ".markdown", ".py", ".js", ".ts", ".sql", ".sh", ".csv", ".tsv", ".txt", ".log", ".yaml", ".yml", ".ini", ".toml", ".rst", ".xml"}:
        kind = "text/plain; charset=utf-8"
    show = not download and (kind.startswith(("text/", "image/")) or kind in {"application/pdf", "application/json"})
    headers = {"Content-Disposition": f"{'inline' if show else 'attachment'}; filename*=UTF-8''{quote(path.name)}",
               "X-Content-Type-Options": "nosniff"}
    if kind != "application/pdf":
        headers["Content-Security-Policy"] = "sandbox allow-scripts allow-popups allow-forms allow-modals allow-downloads"
    return FileResponse(path, media_type=kind, headers=headers)


@app.get("/api/documents/{doc_id}/preview")
def preview(doc_id: str):
    d = need(doc_id)
    path = config.DOCS_DIR / d["rel_path"] if d["ext"] == ".pdf" else svc.ingest.previews / f"{d['id']}.pdf"
    if not path.is_file():
        raise HTTPException(404, "No page preview is available for this document")
    return FileResponse(path, media_type="application/pdf", headers={"Content-Disposition": "inline", "X-Content-Type-Options": "nosniff"})


class Query(BaseModel):
    query: str = Field(min_length=2, max_length=600)
    category: str | None = None
    k: int = Field(default=config.TOP_K, ge=1, le=20)


@app.post("/api/search")
def do_search(q: Query):
    return search(svc.store, svc.embedder, q.query.strip(), q.k, q.category or None)


def _expand(node, names: dict):
    """Content files name a source as "CP | section"; the site needs the real file name."""
    if isinstance(node, list):
        return [_expand(x, names) for x in node]
    if not isinstance(node, dict):
        return node
    out = {k: _expand(v, names) for k, v in node.items()}
    if isinstance(node.get("src"), list):
        out["src"] = [{"file": names.get(a.strip(), a.strip()), "section": b.strip()}
                      for a, _, b in (str(r).partition("|") for r in node["src"])]
    if isinstance(node.get("file"), str):
        out["file"] = names.get(node["file"], node["file"])
    return out


def load_content(name: str) -> dict:
    if not re.fullmatch(r"[a-z0-9-]+", name):
        raise HTTPException(404, "Not found")
    names = json.loads((config.CONTENT_DIR / "sources.json").read_text("utf-8"))
    for p in (config.CONTENT_DIR / "pages" / f"{name}.json", config.CONTENT_DIR / f"{name}.json"):
        if p.is_file():
            return _expand(json.loads(p.read_text("utf-8")), names)
    raise HTTPException(404, "Not found")


@app.get("/api/content/{name}")
def content(name: str):
    return load_content(name)


@app.get("/api/media/{name}")
def media(name: str):
    path = config.CONTENT_DIR / "media" / Path(name).name
    if path.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"} or not path.is_file():
        raise HTTPException(404, "Not found")
    return FileResponse(path)


# ---------------------------------------------------------------- admin
def admin(request: Request):
    if config.ADMIN_TOKEN:
        if not secrets.compare_digest(request.headers.get("x-admin-token", "").encode(), config.ADMIN_TOKEN.encode()):
            raise HTTPException(401, "A valid admin token is required")
        return
    host = request.client.host if request.client else ""
    name = (request.headers.get("host") or "").rsplit(":", 1)[0]
    if host not in {"127.0.0.1", "::1", "testclient"} or name not in {"localhost", "127.0.0.1", "[::1]", "testserver"} \
            or request.headers.get("x-forwarded-for"):
        raise HTTPException(403, "Admin is limited to this computer until KP_ADMIN_TOKEN is set")
    # A custom header cannot be sent by another web site without permission from CORS.
    if not request.headers.get("x-requested-with"):
        raise HTTPException(403, "Missing X-Requested-With header")


def safe_name(name: str) -> str:
    name = re.sub(r"[\x00-\x1f<>:\"/\\|?*]", "_", Path(name.replace("\\", "/")).name).strip(" .")
    if not name or name.startswith(("_", "~$")):
        raise HTTPException(400, "The file name is not valid")
    if Path(name).suffix.lower() not in SUPPORTED:
        raise HTTPException(415, f"File type {Path(name).suffix or '(none)'} is not supported")
    if len(name.encode()) > 200:
        raise HTTPException(400, "The file name is too long")
    return name


def safe_category(name: str) -> str:
    name = re.sub(r"\s+", " ", name).strip()
    if not re.fullmatch(r"[^\W_][\w &+()-]{0,59}", name):
        raise HTTPException(400, "Use letters, digits, spaces, & + ( ) or - in a category name")
    return name


async def _receive(upload: UploadFile, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    part = target.with_name(f".{secrets.token_hex(6)}.part")
    size = 0
    try:
        with part.open("wb") as f:
            while data := await upload.read(1 << 20):
                size += len(data)
                if size > config.MAX_UPLOAD_MB << 20:
                    raise HTTPException(413, f"The file is larger than {config.MAX_UPLOAD_MB} MB")
                f.write(data)
        if not size:
            raise HTTPException(400, "The file is empty")
        part.replace(target)  # the watcher only ever sees complete files
    finally:
        part.unlink(missing_ok=True)


@app.get("/api/admin/status", dependencies=[Depends(admin)])
def admin_status():
    return {**health(), "documents": [public(d) for d in svc.store.docs()], "categories": svc.ingest.categories(),
            "events": svc.store.events(), "folder": str(config.DOCS_DIR), "max_upload_mb": config.MAX_UPLOAD_MB}


@app.post("/api/admin/upload", dependencies=[Depends(admin)])
async def upload(file: UploadFile = File(...), category: str = Form(...), replace: bool = Form(False)):
    name, cat = safe_name(file.filename or ""), safe_category(category)
    target = config.DOCS_DIR / cat / name
    if target.exists() and not replace:
        raise HTTPException(409, f"“{name}” already exists in {cat}. Choose replace to upload a new version.")
    await _receive(file, target)
    svc.ingest.wake.set()
    return {"ok": True, "path": f"{cat}/{name}"}


@app.put("/api/admin/documents/{doc_id}", dependencies=[Depends(admin)])
async def replace_document(doc_id: str, file: UploadFile = File(...)):
    """New content for an existing document. Its id, name and category stay the same."""
    d = need(doc_id)
    if Path(safe_name(file.filename or "")).suffix.lower() != d["ext"]:
        raise HTTPException(400, f"The replacement must also be a {d['ext']} file")
    await _receive(file, config.DOCS_DIR / d["rel_path"])
    svc.ingest.wake.set()
    return {"ok": True}


@app.post("/api/admin/documents/{doc_id}/reprocess", dependencies=[Depends(admin)])
def reprocess(doc_id: str):
    need(doc_id)
    svc.ingest.reprocess(doc_id)
    return {"ok": True}


@app.post("/api/admin/sync", dependencies=[Depends(admin)])
def sync_now(everything: bool = False):
    if everything:
        svc.ingest.reprocess()
    svc.ingest.wake.set()
    return {"ok": True}


@app.post("/api/admin/categories", dependencies=[Depends(admin)])
def add_category(name: str = Form(...)):
    (config.DOCS_DIR / safe_category(name)).mkdir(parents=True, exist_ok=True)
    return {"categories": svc.ingest.categories()}


@app.delete("/api/admin/documents/{doc_id}", dependencies=[Depends(admin)])
def delete(doc_id: str):
    """Removes the document from search at once; the file goes to backend/data/trash."""
    d = need(doc_id)
    svc.ingest.to_trash(d["rel_path"])
    svc.store.clear_chunks(doc_id)
    svc.ingest.wake.set()
    return {"ok": True}


@app.exception_handler(404)
async def not_found(request: Request, exc):
    page = config.SITE_DIR / "404.html"
    if not request.url.path.startswith("/api") and page.is_file():
        return FileResponse(page, status_code=404)
    return JSONResponse({"detail": getattr(exc, "detail", "Not found")}, 404)


# The built website, if present, is served from the same address. It can also be hosted elsewhere.
if config.SITE_DIR.is_dir():
    app.mount("/", StaticFiles(directory=config.SITE_DIR, html=True), name="site")
