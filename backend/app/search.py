"""Semantic search: nearest passages by meaning, duplicate copies folded, reasons attached."""
from __future__ import annotations

import json
import re

import numpy as np

from . import config

STOP = set("a an the of to in on for and or is are was be does do how what why when which who with by from over at as it its this that "
           "can could should would we i you our their there than then into about between if not no more most show me tell explain give "
           "happen happens work works use used using".split())


def _stem(w: str) -> str:
    w = w.lower()
    for s in ("ations", "ation", "ings", "ing", "ies", "ness", "ment", "ers", "ed", "es", "er", "ly", "s", "e"):
        if w.endswith(s) and len(w) - len(s) >= 4:
            return w[: -len(s)]
    return w


def _terms(t: str) -> dict[str, str]:
    return {_stem(w): w for w in re.findall(r"[A-Za-z][A-Za-z0-9-]{2,}|\d+(?:\.\d+)?", t) if w.lower() not in STOP}


def location(doc: dict, c: dict) -> str:
    bits = []
    if c["page"]:
        bits.append(("Slide " if doc["ext"] == ".pptx" else "Page ") + str(c["page"]))
    if c["section"]:
        bits.append(c["section"].split(" › ")[-1])
    elif c["line"]:
        bits.append(f"Line {c['line']}")
    return " · ".join(bits) or "Whole document"


def _page_of(doc: dict, c: dict, sentence: str) -> int | None:
    """A passage can run over a page break: use the page that holds the matching sentence."""
    want = re.sub(r"\W+", "", sentence.lower())[:60]
    for b in json.loads(doc["blocks"] or "[]")[c["b0"]:c["b1"] + 1]:
        text = b.get("t", "") + " ".join(x for r in b.get("rows", []) for x in r)
        if want and want in re.sub(r"\W+", "", text.lower()):
            return b.get("page") or c["page"]
    return c["page"]


def search(store, embedder, query: str, k: int = config.TOP_K, category: str | None = None) -> dict:
    q = embedder.query(query)
    hits = store.search(q, max(60, k * 10), category)
    docs = {d["id"]: d for d in store.docs()}
    picked: list[dict] = []
    for c, score in hits:
        if c["doc_id"] not in docs:
            continue
        v = np.frombuffer(c["vec"], "float32")
        words = set(re.findall(r"\w+", c["text"].lower()))
        copy = None
        for p in picked:
            other = p["words"]
            same = len(words & other) / max(len(words | other), 1)
            if same > .8 or (float(v @ p["v"]) > .985 and same > .6):
                copy = p
                break
        if copy:
            # Of two equal copies, show the one with page numbers: it can be opened at the right page.
            if c["page"] and not copy["c"]["page"] and copy["score"] - score < .02 and not copy["also"]:
                old, copy["c"] = copy["c"], c
                c = old
            d = docs[c["doc_id"]]
            if d["id"] != copy["c"]["doc_id"] and all(a["document_id"] != d["id"] for a in copy["also"]):
                copy["also"].append({"document_id": d["id"], "filename": d["filename"], "location": location(d, c), "chunk_id": c["id"]})
            continue
        if len(picked) < k:
            picked.append({"c": c, "score": score, "v": v, "words": words, "also": []})
    q_terms = _terms(query)
    results = []
    for rank, p in enumerate(picked, 1):
        rows = store.sentences(p["c"]["id"])
        sents, s = [t for t, _ in rows], np.array([float(v @ q) for _, v in rows])
        c, d = p["c"], docs[p["c"]["doc_id"]]
        best = sorted(np.argsort(-s)[:2].tolist()) if len(sents) > 2 else [int(np.argmax(s))] if len(sents) else []
        if c["page"] and best:
            c = {**c, "page": _page_of(store.doc(d["id"]), c, sents[int(np.argmax(s))])}
        text_terms = _terms(c["section"] + " " + c["text"])
        shared = [w for t, w in q_terms.items() if t in text_terms]
        missing = [w for t, w in q_terms.items() if t not in text_terms]
        where = c["section"].split(" › ")[-1] if c["section"] else d["filename"]
        reason = f"The section “{where}” is close in meaning to your question. "
        if shared:
            reason += "It covers " + ", ".join(shared) + "."
            if missing:
                reason += " It does not use the word" + ("s " if len(missing) > 1 else " ") + ", ".join(missing) + "."
        else:
            reason += "It shares no key words with it, so the match is by meaning only."
        results.append({
            "rank": rank, "score": round(p["score"], 4), "weak": p["score"] < config.WEAK_SCORE,
            "document": {k2: d[k2] for k2 in ("id", "filename", "category", "ext", "title")},
            "chunk_id": c["id"], "section": c["section"], "page": c["page"], "line": c["line"], "location": location(d, c),
            "sentences": [{"text": t, "match": i in best, "score": round(float(s[i]), 3)} for i, t in enumerate(sents)],
            "text": c["text"], "shared_terms": shared, "reason": reason, "also_in": p["also"], "block": c["b0"],
        })
    return {"query": query, "category": category, "model": config.EMBED_MODEL, "passages_searched": store.passages(),
            "weak": not results or results[0]["score"] < config.WEAK_SCORE, "results": results}
