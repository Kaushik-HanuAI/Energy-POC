"""SQLite holds documents, passages and their vectors. FAISS holds the searchable index.

FAISS is rebuilt from SQLite at start-up, so the two can never disagree and a
deleted document cannot survive in an old index file.

Each passage has one vector for the whole text and one per sentence. A passage scores
as well as its best vector, so one precise sentence in a long passage is still found.
"""
from __future__ import annotations

import json
import sqlite3
import threading
import time
from pathlib import Path

import faiss
import numpy as np

SENT = 1 << 40  # sentence ids are shifted so both kinds fit in one index

SCHEMA = """
CREATE TABLE IF NOT EXISTS documents(
  id TEXT PRIMARY KEY, rel_path TEXT UNIQUE NOT NULL, filename TEXT NOT NULL, category TEXT NOT NULL,
  ext TEXT NOT NULL, size INTEGER, mtime REAL, hash TEXT, version INTEGER DEFAULT 1,
  status TEXT NOT NULL, error TEXT, duplicate_of TEXT, added_at REAL, updated_at REAL, indexed_at REAL,
  title TEXT, meta TEXT DEFAULT '{}', blocks TEXT DEFAULT '[]', insights TEXT DEFAULT '{}', centroid BLOB);
CREATE TABLE IF NOT EXISTS chunks(
  id INTEGER PRIMARY KEY AUTOINCREMENT, doc_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  ord INTEGER, section TEXT, heading TEXT, page INTEGER, line INTEGER, b0 INTEGER, b1 INTEGER,
  text TEXT NOT NULL, key TEXT NOT NULL, vec BLOB NOT NULL);
CREATE INDEX IF NOT EXISTS chunk_doc ON chunks(doc_id);
CREATE TABLE IF NOT EXISTS sents(
  id INTEGER PRIMARY KEY AUTOINCREMENT, chunk_id INTEGER NOT NULL REFERENCES chunks(id) ON DELETE CASCADE,
  doc_id TEXT NOT NULL, ord INTEGER, text TEXT NOT NULL, key TEXT NOT NULL, vec BLOB NOT NULL);
CREATE INDEX IF NOT EXISTS sent_chunk ON sents(chunk_id);
CREATE INDEX IF NOT EXISTS sent_doc ON sents(doc_id);
CREATE INDEX IF NOT EXISTS sent_key ON sents(key);
CREATE INDEX IF NOT EXISTS chunk_key ON chunks(key);
CREATE TABLE IF NOT EXISTS events(
  id INTEGER PRIMARY KEY AUTOINCREMENT, at REAL, level TEXT, action TEXT, filename TEXT, detail TEXT);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);
"""


class Store:
    def __init__(self, path: Path, dim: int, model: str):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.lock = threading.RLock()
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("PRAGMA foreign_keys=ON")
        self.db.executescript(SCHEMA)
        old = self.db.execute("SELECT v FROM settings WHERE k='model'").fetchone()
        self.model_changed = bool(old and old["v"] != model)
        if self.model_changed:  # vectors from another model cannot be compared
            self.db.execute("DELETE FROM sents")
            self.db.execute("DELETE FROM chunks")
            self.db.execute("UPDATE documents SET hash=NULL, status='queued'")
        self.db.execute("INSERT OR REPLACE INTO settings VALUES('model',?)", (model,))
        self.db.commit()
        self.dim = dim
        self.index = faiss.IndexIDMap2(faiss.IndexFlatIP(dim))
        for table, shift in (("chunks", 0), ("sents", SENT)):
            rows = self.db.execute(f"SELECT id, vec FROM {table}").fetchall()
            if rows:
                self.index.add_with_ids(
                    np.frombuffer(b"".join(r["vec"] for r in rows), "float32").reshape(len(rows), dim).copy(),
                    np.array([r["id"] + shift for r in rows], "int64"))

    # ---- documents
    def docs(self) -> list[dict]:
        with self.lock:
            return [dict(r) for r in self.db.execute(
                "SELECT id,rel_path,filename,category,ext,size,mtime,hash,version,status,error,duplicate_of,added_at,"
                "updated_at,indexed_at,title,meta,insights,(SELECT COUNT(*) FROM chunks c WHERE c.doc_id=d.id) AS chunks "
                "FROM documents d ORDER BY category, filename")]

    def doc(self, doc_id: str) -> dict | None:
        with self.lock:
            r = self.db.execute("SELECT * FROM documents WHERE id=?", (doc_id,)).fetchone()
            return dict(r) if r else None

    def put(self, doc_id: str, **f) -> None:
        with self.lock:
            if self.db.execute("SELECT 1 FROM documents WHERE id=?", (doc_id,)).fetchone():
                self.db.execute(f"UPDATE documents SET {','.join(k + '=?' for k in f)} WHERE id=?", (*f.values(), doc_id))
            else:
                f = {"id": doc_id, **f}
                self.db.execute(f"INSERT INTO documents({','.join(f)}) VALUES({','.join('?' * len(f))})", tuple(f.values()))
            self.db.commit()

    def remove(self, doc_id: str) -> None:
        with self.lock:
            self._drop_chunks(doc_id)
            self.db.execute("DELETE FROM documents WHERE id=?", (doc_id,))
            self.db.commit()

    # ---- passages
    def _drop_chunks(self, doc_id: str) -> None:
        ids = [r["id"] for r in self.db.execute("SELECT id FROM chunks WHERE doc_id=?", (doc_id,))]
        ids += [r["id"] + SENT for r in self.db.execute("SELECT id FROM sents WHERE doc_id=?", (doc_id,))]
        if ids:
            self.index.remove_ids(np.array(ids, "int64"))
            self.db.execute("DELETE FROM sents WHERE doc_id=?", (doc_id,))
            self.db.execute("DELETE FROM chunks WHERE doc_id=?", (doc_id,))

    def clear_chunks(self, doc_id: str) -> None:
        with self.lock:
            self._drop_chunks(doc_id)
            self.db.commit()

    def vectors_for(self, keys: list[str]) -> dict[str, np.ndarray]:
        """Vectors already stored for the same text, in any document, so nothing is embedded twice."""
        out: dict[str, np.ndarray] = {}
        with self.lock:
            for i in range(0, len(keys), 400):
                part = keys[i:i + 400]
                marks = ",".join("?" * len(part))
                for r in self.db.execute(f"SELECT key, vec FROM chunks WHERE key IN ({marks}) UNION ALL "
                                         f"SELECT key, vec FROM sents WHERE key IN ({marks})", (*part, *part)):
                    out[r["key"]] = np.frombuffer(r["vec"], "float32")
        return out

    def replace_chunks(self, doc_id: str, chunks: list[dict], vec: dict[str, np.ndarray], **doc_fields) -> None:
        """Swap a document's passages in one step: a search sees the old set or the new set, never both.

        Each chunk carries its "key" and "sents" (list of (text, key)); `vec` maps a key to its vector.
        """
        with self.lock:
            self._drop_chunks(doc_id)
            ids, vecs = [], []
            for i, c in enumerate(chunks):
                cid = self.db.execute(
                    "INSERT INTO chunks(doc_id,ord,section,heading,page,line,b0,b1,text,key,vec) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                    (doc_id, i, c["section"], c["heading"], c["page"], c["line"], c["b0"], c["b1"], c["text"], c["key"],
                     vec[c["key"]].tobytes())).lastrowid
                ids.append(cid)
                vecs.append(vec[c["key"]])
                for j, (text, key) in enumerate(c["sents"]):
                    sid = self.db.execute("INSERT INTO sents(chunk_id,doc_id,ord,text,key,vec) VALUES(?,?,?,?,?,?)",
                                          (cid, doc_id, j, text, key, vec[key].tobytes())).lastrowid
                    ids.append(sid + SENT)
                    vecs.append(vec[key])
            if ids:
                self.index.add_with_ids(np.stack(vecs).astype("float32"), np.array(ids, "int64"))
            self.db.execute(f"UPDATE documents SET {','.join(k + '=?' for k in doc_fields)} WHERE id=?",
                            (*doc_fields.values(), doc_id))
            self.db.commit()

    def chunks(self, doc_id: str) -> list[dict]:
        with self.lock:
            return [dict(r) for r in self.db.execute(
                "SELECT id,ord,section,heading,page,line,b0,b1,text FROM chunks WHERE doc_id=? ORDER BY ord", (doc_id,))]

    def passages(self) -> int:
        with self.lock:
            return self.db.execute("SELECT COUNT(*) FROM chunks").fetchone()[0]

    def search(self, q: np.ndarray, k: int, category: str | None = None) -> list[tuple[dict, float]]:
        """The k best passages, each with the score of its best vector."""
        with self.lock:
            if not self.index.ntotal:
                return []
            params = None
            if category:
                ids = [r["id"] for r in self.db.execute(
                    "SELECT c.id FROM chunks c JOIN documents d ON d.id=c.doc_id WHERE d.category=?", (category,))]
                ids += [r["id"] + SENT for r in self.db.execute(
                    "SELECT s.id FROM sents s JOIN documents d ON d.id=s.doc_id WHERE d.category=?", (category,))]
                if not ids:
                    return []
                params = faiss.SearchParameters(sel=faiss.IDSelectorBatch(np.array(ids, "int64")))
            scores, ids = self.index.search(q.reshape(1, -1).astype("float32"), min(k * 8, self.index.ntotal), params=params)
            best: dict[int, float] = {}
            for s, i in zip(scores[0], ids[0]):
                if i < 0:
                    continue
                if i >= SENT:
                    r = self.db.execute("SELECT chunk_id FROM sents WHERE id=?", (int(i - SENT),)).fetchone()
                    if not r:
                        continue
                    i = r["chunk_id"]
                best.setdefault(int(i), float(s))  # results arrive best first
                if len(best) >= k:
                    break
            out = []
            for i, s in best.items():
                r = self.db.execute("SELECT id,doc_id,ord,section,heading,page,line,b0,b1,text,vec FROM chunks WHERE id=?", (i,)).fetchone()
                if r:
                    out.append((dict(r), s))
            return out

    def sentences(self, chunk_id: int) -> list[tuple[str, np.ndarray]]:
        with self.lock:
            return [(r["text"], np.frombuffer(r["vec"], "float32")) for r in
                    self.db.execute("SELECT text, vec FROM sents WHERE chunk_id=? ORDER BY ord", (chunk_id,))]

    # ---- history
    def log(self, level: str, action: str, filename: str, detail: str = "") -> None:
        with self.lock:
            self.db.execute("INSERT INTO events(at,level,action,filename,detail) VALUES(?,?,?,?,?)",
                            (time.time(), level, action, filename, detail))
            self.db.execute("DELETE FROM events WHERE id < (SELECT MAX(id) FROM events) - 1000")
            self.db.commit()

    def events(self, n: int = 60) -> list[dict]:
        with self.lock:
            return [dict(r) for r in self.db.execute("SELECT * FROM events ORDER BY id DESC LIMIT ?", (n,))]


def loads(s: str | None, default):
    return json.loads(s) if s else default
