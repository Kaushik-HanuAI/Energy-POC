"""Keeps the index equal to the documents folder. All changes go through one worker thread."""
from __future__ import annotations

import hashlib
import json
import logging
import shutil
import threading
import time
import uuid
from pathlib import Path

import numpy as np

from . import config, insights
from .chunk import chunk, sentence_context, split_sentences
from .extract import SUPPORTED, ExtractError, assign_pages, extract, make_preview
from .store import Store

log = logging.getLogger("knowledge")
IGNORED = {"thumbs.db", "desktop.ini"}


def digest(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for part in iter(lambda: f.read(1 << 20), b""):
            h.update(part)
    return h.hexdigest()


class Ingestor:
    def __init__(self, store: Store, embedder, docs_dir: Path = config.DOCS_DIR, data_dir: Path = config.DATA_DIR):
        self.store, self.embedder = store, embedder
        self.docs_dir, self.data_dir = docs_dir, data_dir
        self.previews = data_dir / "previews"
        self.trash = data_dir / "trash"
        docs_dir.mkdir(parents=True, exist_ok=True)
        if not any(p.is_dir() for p in docs_dir.iterdir()):
            for c in config.DEFAULT_CATEGORIES:
                (docs_dir / c).mkdir(exist_ok=True)
        self.sync_lock = threading.Lock()
        self.wake = threading.Event()
        self.stop_flag = threading.Event()
        self.busy: str | None = None
        self.thread: threading.Thread | None = None
        self.observer = None

    # ---- folder view
    def categories(self) -> list[str]:
        """Sub-folders in the preferred order, then any new ones."""
        names = [p.name for p in self.docs_dir.iterdir() if p.is_dir() and not p.name.startswith((".", "_"))]
        known = [c for c in config.DEFAULT_CATEGORIES if c in names]
        out = known + sorted(n for n in names if n not in known)
        if any(d["category"] == config.UNCATEGORISED for d in self.store.docs()) and config.UNCATEGORISED not in out:
            out.append(config.UNCATEGORISED)
        return out

    def files(self) -> dict[str, Path]:
        out = {}
        for p in sorted(self.docs_dir.rglob("*")):
            rel = p.relative_to(self.docs_dir)
            if any(x.startswith((".", "~$", "_")) for x in rel.parts) or p.name.lower() in IGNORED:
                continue
            if p.is_file() and not p.is_symlink() and not p.name.endswith((".part", ".tmp", ".crdownload")):
                out[rel.as_posix()] = p
        return out

    def category_of(self, rel: str) -> str:
        return rel.split("/")[0] if "/" in rel else config.UNCATEGORISED

    # ---- main step
    def sync(self) -> dict:
        """Compare folder and index, then process only what changed."""
        with self.sync_lock:
            stats = {"added": 0, "updated": 0, "moved": 0, "removed": 0, "failed": 0, "duplicate": 0, "unchanged": 0}
            files = self.files()
            known = {d["rel_path"]: d for d in self.store.docs()}
            work: list[tuple[str, Path, str, str]] = []
            new: list[tuple[str, Path, str]] = []
            for rel, path in files.items():
                try:
                    st = path.stat()
                    d = known.get(rel)
                    if d and d["hash"] and d["size"] == st.st_size and d["mtime"] == st.st_mtime:
                        stats["unchanged"] += 1
                        continue
                    if time.time() - st.st_mtime < 0.7:  # probably still being copied
                        time.sleep(0.8)
                        if path.stat().st_size != st.st_size:
                            self.wake.set()
                            continue
                    h = digest(path)
                except OSError:
                    continue
                if d and d["hash"] == h:  # touched, content is the same
                    self.store.put(d["id"], size=st.st_size, mtime=st.st_mtime)
                    stats["unchanged"] += 1
                elif d:
                    work.append((d["id"], path, h, "updated" if d["hash"] else "added"))
                else:
                    new.append((rel, path, h))
            gone = {rel: d for rel, d in known.items() if rel not in files}
            for rel, path, h in new:
                st = path.stat()
                old = next((d for r, d in gone.items() if d["hash"] == h), None)
                if old:  # moved or renamed: same document, keep its id and vectors
                    del gone[old["rel_path"]]
                    self.store.put(old["id"], rel_path=rel, filename=path.name, category=self.category_of(rel),
                                   ext=path.suffix.lower(), mtime=st.st_mtime, updated_at=time.time())
                    self.store.log("info", "moved", path.name, f"{old['rel_path']} → {rel}")
                    stats["moved"] += 1
                    if path.name != old["filename"] and old["status"] == "indexed":
                        work.append((old["id"], path, h, "moved"))
                    continue
                doc_id = uuid.uuid4().hex[:12]
                self.store.put(doc_id, rel_path=rel, filename=path.name, category=self.category_of(rel), ext=path.suffix.lower(),
                               size=st.st_size, mtime=st.st_mtime, status="queued", added_at=time.time(), updated_at=time.time())
                work.append((doc_id, path, h, "added"))
            for d in gone.values():
                self._forget(d)
                stats["removed"] += 1
            for doc_id, path, h, why in work:
                if self.stop_flag.is_set():
                    break
                result = self._process(doc_id, path, h, why)
                if why != "moved" or result != "added":
                    stats[result] += 1
            if gone:
                self._release_duplicates(stats)
            return stats

    def _forget(self, d: dict) -> None:
        self.store.remove(d["id"])
        (self.previews / f"{d['id']}.pdf").unlink(missing_ok=True)
        self.store.log("info", "removed", d["filename"], "File is no longer in the folder; its passages were deleted")

    def _release_duplicates(self, stats: dict) -> None:
        """If the original of a duplicate is gone, the remaining copy takes its place."""
        ids = {d["id"] for d in self.store.docs()}
        for d in self.store.docs():
            if d["status"] == "duplicate" and d["duplicate_of"] not in ids:
                path = self.docs_dir / d["rel_path"]
                if path.exists():
                    stats[self._process(d["id"], path, digest(path), "added")] += 1

    def _process(self, doc_id: str, path: Path, h: str, why: str) -> str:
        t0, name = time.time(), path.name
        self.busy = name
        before = self.store.doc(doc_id)
        version = (before["version"] or 1) + (1 if why == "updated" else 0)
        base = {"size": 0, "mtime": 0.0, "hash": h, "version": version, "updated_at": time.time()}
        try:
            st = path.stat()
            base |= {"size": st.st_size, "mtime": st.st_mtime}
            twin = next((d for d in self.store.docs() if d["hash"] == h and d["id"] != doc_id and d["status"] == "indexed"), None)
            if twin:
                self.store.clear_chunks(doc_id)
                self.store.put(doc_id, **base, status="duplicate", duplicate_of=twin["id"], blocks="[]", insights="{}",
                               error=f"Same content as {twin['rel_path']}")
                self.store.log("warning", "duplicate", name, f"Same content as {twin['rel_path']}; not indexed twice")
                return "duplicate"
            self.store.put(doc_id, status="processing", error=None, duplicate_of=None)
            blocks, meta = extract(path)
            preview = self.previews / f"{doc_id}.pdf"
            preview.unlink(missing_ok=True)
            if config.MAKE_PREVIEWS and path.suffix.lower() in {".docx", ".pptx"} and make_preview(path, preview):
                if path.suffix.lower() == ".docx":
                    meta["pages"] = assign_pages(blocks, preview)
            chunks = chunk(blocks)
            if not chunks:
                raise ExtractError("No passages could be made from the text")
            stem = path.stem.replace("_", " ")
            texts: dict[str, str] = {}
            for c in chunks:
                full = f"{stem} — {c['section']}\n{c['text']}"
                c["key"] = hashlib.sha1(full.encode()).hexdigest()
                texts[c["key"]] = full
                c["sents"] = []
                for t in split_sentences(c["text"]):
                    ctx = sentence_context(c, t)
                    k = hashlib.sha1(ctx.encode()).hexdigest()
                    texts[k] = ctx
                    c["sents"].append((t, k))
            vec = self.store.vectors_for(list(texts))  # unchanged text keeps its vectors
            todo = sorted((k for k in texts if k not in vec), key=lambda k: len(texts[k]))
            vec.update(zip(todo, self.embedder.passages([texts[k] for k in todo])))
            new = set(todo)
            fresh = sum(c["key"] in new for c in chunks)
            vecs = np.stack([vec[c["key"]] for c in chunks])
            centre = vecs.mean(0)
            centre /= max(float(np.linalg.norm(centre)), 1e-9)
            words = sum(len(c["text"].split()) for c in chunks)
            title = meta.get("title") or next((b["t"] for b in blocks if b["k"] == "h"), "") or stem
            info = {
                "words": words, "tables": sum(b["k"] == "table" for b in blocks),
                "diagrams": sum(b["k"] == "mermaid" for b in blocks), "figures": sum(b["k"] == "img" for b in blocks),
                "sections": sum(b["k"] == "h" for b in blocks), "key_figures": insights.key_figures(blocks),
                "charts": insights.charts(blocks), "summary": insights.summary(chunks, vecs, self.embedder.passages),
            }
            self.store.replace_chunks(
                doc_id, chunks, vec, **base, status="indexed", error=None, duplicate_of=None, indexed_at=time.time(),
                title=title[:200], meta=json.dumps(meta), blocks=json.dumps(blocks, ensure_ascii=False),
                insights=json.dumps(info, ensure_ascii=False), centroid=centre.astype("float32").tobytes())
            self.store.log("success", why, name,
                           f"{len(chunks)} passages, {fresh} newly embedded, {len(chunks) - fresh} reused, {time.time() - t0:.1f} s")
            return why if why in {"added", "updated"} else "added"
        except Exception as e:
            if not isinstance(e, ExtractError):
                log.exception("Ingestion failed for %s", name)
            # A failed update must not leave passages of the old version behind.
            self.store.clear_chunks(doc_id)
            self.store.put(doc_id, **base, status="failed", error=str(e) or type(e).__name__, blocks="[]", insights="{}")
            self.store.log("error", "failed", name, str(e) or type(e).__name__)
            return "failed"
        finally:
            self.busy = None

    def reprocess(self, doc_id: str | None = None) -> None:
        """Force a new extraction. With no id, every document is processed again."""
        with self.store.lock:
            for d in self.store.docs():
                if doc_id in (None, d["id"]):
                    self.store.put(d["id"], hash=None, status="queued", error=None)
        self.wake.set()

    def to_trash(self, rel: str) -> None:
        src = self.docs_dir / rel
        if src.exists():
            self.trash.mkdir(parents=True, exist_ok=True)
            shutil.move(str(src), self.trash / f"{time.strftime('%Y%m%d-%H%M%S')}_{uuid.uuid4().hex[:4]}_{src.name}")

    # ---- background work
    def start(self) -> None:
        self.thread = threading.Thread(target=self._loop, name="ingest", daemon=True)
        self.thread.start()
        if config.WATCH:
            from watchdog.events import FileSystemEventHandler
            from watchdog.observers import Observer

            wake = self.wake

            class Handler(FileSystemEventHandler):
                def on_any_event(self, event):
                    if event.event_type not in {"opened", "closed_no_write"}:
                        wake.set()

            self.observer = Observer()
            self.observer.schedule(Handler(), str(self.docs_dir), recursive=True)
            self.observer.start()

    def _loop(self) -> None:
        self.wake.set()
        while not self.stop_flag.is_set():
            self.wake.wait(config.RESCAN_SECONDS)  # the timer also covers network drives without events
            if self.stop_flag.is_set():
                return
            time.sleep(0.6)  # let a group of file events finish
            self.wake.clear()
            try:
                self.sync()
            except Exception:
                log.exception("Folder sync failed")

    def stop(self) -> None:
        self.stop_flag.set()
        self.wake.set()
        if self.observer:
            self.observer.stop()
            self.observer.join(5)
        if self.thread:
            self.thread.join(30)
