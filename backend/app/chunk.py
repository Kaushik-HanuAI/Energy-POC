"""Split extracted blocks into passages that keep their section, page and table headers."""
from __future__ import annotations

import re

from .config import CHUNK_WORDS


def table_row_text(head: list[str], row: list[str]) -> str:
    cells = []
    for i, c in enumerate(row):
        if not c or c in {"—", "-"}:
            continue
        h = head[i] if i < len(head) else ""
        cells.append(f"{h}: {c}" if h and h != c else c)
    return "; ".join(cells)


def block_units(b: dict) -> list[str]:
    """The text of one block as a list of pieces that must not be cut."""
    if b["k"] == "table":
        rows = b["rows"]
        return [t for t in (table_row_text(rows[0], r) for r in rows[1:]) if t] or [" · ".join(rows[0])]
    if b["k"] == "mermaid":
        labels = [re.sub(r"\\n|<br/?>", " ", x) for x in re.findall(r'"([^"]+)"', b["t"])]
        labels += re.findall(r":\s*([A-Z][^\n]{8,})", b["t"])
        return ["Diagram: " + " → ".join(dict.fromkeys(labels))] if labels else []
    if b["k"] == "img":
        return [f"Figure: {b['t']}"] if b.get("t") and b["t"] != "Embedded picture" else []
    if b["k"] == "code":
        ls, out = b["t"].splitlines(), []
        for i in range(0, len(ls), 22):
            out.append("\n".join(ls[i:i + 22]))
        return out
    return [b["t"]]


def _split_long(t: str, limit: int) -> list[str]:
    if len(t.split()) <= limit:
        return [t]
    out, cur = [], []
    for s in re.split(r"(?<=[.!?;·])\s+", t):
        words = s.split()
        while len(words) > limit:  # a single run-on sentence
            out.append(" ".join(words[:limit]))
            words = words[limit:]
        if cur and sum(len(x.split()) for x in cur) + len(words) > limit:
            out.append(" ".join(cur))
            cur = []
        cur.append(" ".join(words))
    if cur:
        out.append(" ".join(cur))
    return [x for x in out if x.strip()]


def chunk(blocks: list[dict], limit: int = CHUNK_WORDS) -> list[dict]:
    out: list[dict] = []
    path: list[tuple[int, str]] = []
    cur: dict | None = None

    def close():
        nonlocal cur
        if cur and cur["parts"]:
            text = "\n".join(cur["parts"]).strip()
            if len(re.findall(r"\w{2,}", text)) >= 3:
                out.append({**{k: cur[k] for k in ("section", "heading", "page", "line", "b0", "b1")}, "text": text})
        cur = None

    for i, b in enumerate(blocks):
        if b["k"] == "h":
            # A heading closes the passage, unless the passage so far is tiny (kept with what follows).
            close()
            path = [p for p in path if p[0] < b["lvl"]] + [(b["lvl"], b["t"])]
            continue
        section = " › ".join(p[1] for p in path[-3:])
        for unit in block_units(b):
            # A long table row describes one thing (a fault, a phase, a supplier): it is its own passage.
            alone = b["k"] == "table" and len(unit.split()) >= 30
            if alone:
                close()
            for piece in _split_long(unit, limit):
                n = len(piece.split())
                if cur and cur["words"] + n > limit and cur["words"] > 25:
                    tail = cur["parts"][-1] if b["k"] in {"p", "li"} and len(cur["parts"][-1].split()) < 35 else None
                    close()
                    if tail:  # small overlap so that context is not lost at the cut
                        cur = {"parts": [tail], "words": len(tail.split()), "b0": max(i - 1, 0)}
                if cur is None:
                    cur = {"parts": [], "words": 0, "b0": i}
                cur.setdefault("section", section)
                cur.setdefault("heading", path[-1][1] if path else "")
                cur.setdefault("page", b.get("page"))
                cur.setdefault("line", b.get("line"))
                cur["b1"] = i
                cur["parts"].append(piece)
                cur["words"] += n
            if alone:
                close()
    close()
    out = [c for c in out if not re.search(r"(?:^|› )(?:table of )?contents$", c["section"], re.I)]
    return _merge_small(out, limit)


def split_sentences(text: str) -> list[str]:
    out = []
    for line in text.split("\n"):
        parts = re.split(r"(?<=[.!?])(?<!\b\d\.)(?<!\b\d\d\.)(?<!vs\.)\s+(?=[A-Z0-9“\"(])", line)
        for p in parts:
            if len(p.split()) > 45:
                out += [x for x in re.split(r"(?<=;)\s+", p)]
            else:
                out.append(p)
    return [p.strip() for p in out if p.strip()]


def sentence_context(c: dict, sentence: str) -> str:
    """A sentence is embedded with a short lead so that it still says what it is about."""
    lead = re.split(r"[;\n]", c["text"], maxsplit=1)[0][:80]
    head = c["section"].split(" › ")[-1]
    return f"{head if lead in sentence or sentence in lead or not lead else lead}: {sentence}"


def _merge_small(chunks: list[dict], limit: int) -> list[dict]:
    """Join very short neighbours that share a parent section; keep each heading in the text."""
    out: list[dict] = []
    for c in chunks:
        words = len(c["text"].split())
        p = out[-1] if out else None
        parent = lambda s: s.rsplit(" › ", 1)[0]
        if p and c["b0"] != p["b0"] and (words < 40 or len(p["text"].split()) < 40) and words + len(p["text"].split()) <= limit \
                and parent(p["section"]) == parent(c["section"]):
            if c["heading"] and c["heading"] != p["heading"]:
                p["text"] += f"\n{c['heading']}: {c['text']}"
            else:
                p["text"] += "\n" + c["text"]
            p["b1"] = c["b1"]
        else:
            out.append(dict(c))
    return out
