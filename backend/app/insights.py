"""Automatic visual summary of any document: key figures, chartable tables, short summary."""
from __future__ import annotations

import re

import numpy as np

UNIT = (r"%(?:/yr|/year)?|MWp?|MWh|kWp?|kWh(?:/kg|/kWp|/m²)?|kVA|MVA|kVAR|GW|V DC|V/cell|kV|mV|V|mA|A|Hz|°C|bar\(g\)|bar|kg/h|kg|L/h|ppmv|ppm|"
        r"µS/cm|W/m²|m/s|mm|MΩ|Ω|min(?:utes)?|hours?|h|weeks?|months?|years?|days?|ms|€/MWh|Wp")
NUM = r"[−–-]?\d{1,3}(?:[ ,]\d{3})+(?:\.\d+)?|[−–-]?\d+(?:\.\d+)?"
FIGURE = re.compile(rf"(?<![\w.])(?P<v>(?:{NUM})(?:\s?[–-]\s?(?:{NUM}))?)\s?(?P<u>{UNIT})(?![\w/])")


def key_figures(blocks: list[dict], limit: int = 12) -> list[dict]:
    """Label/value pairs from tables first, then figures inside short sentences."""
    out, seen, sec = [], set(), ""

    def add(label, value, i):
        label = re.sub(r"\s+", " ", label).strip(" :·-")
        k = (label.lower()[:40], value)
        if 3 <= len(label) <= 70 and k not in seen and len(out) < 60:
            seen.add(k)
            out.append({"label": label, "value": value, "section": sec, "block": i})

    for i, b in enumerate(blocks):
        if b["k"] == "h":
            sec = b["t"]
        elif b["k"] == "table" and len(b["rows"]) > 1:
            head = b["rows"][0]
            for r in b["rows"][1:]:
                for j, c in enumerate(r[1:], 1):
                    m = FIGURE.search(c)
                    if m and len(c) < 45 and r[0]:
                        col = head[j] if j < len(head) and len(head) > 2 else ""
                        add(f"{r[0]}{' · ' + col if col else ''}", c, i)
                        break
        elif b["k"] in {"p", "li"} and ":" in b["t"][:60]:
            label, rest = b["t"].split(":", 1)
            m = FIGURE.search(rest[:90])
            if m:
                add(label, m.group().strip(), i)
    # Spread over the document instead of taking only its beginning.
    if len(out) > limit:
        out = [out[int(i)] for i in np.linspace(0, len(out) - 1, limit)]
    return out


def _number(c: str) -> float | None:
    c = c.strip().replace("−", "-")
    m = re.fullmatch(rf"[~≈+€$]?\s*(-?\d{{1,3}}(?:[ ,]\d{{3}})+(?:\.\d+)?|-?\d+(?:\.\d+)?)\s*(?:{UNIT}|/ \d+)?", c)
    return float(re.sub(r"[ ,]", "", m.group(1))) if m else None


def charts(blocks: list[dict], limit: int = 6) -> list[dict]:
    """Any table with a text column and a numeric column in one unit becomes a bar chart."""
    out, sec = [], ""
    for i, b in enumerate(blocks):
        if b["k"] == "h":
            sec = b["t"]
        if b["k"] != "table" or not 3 <= len(b["rows"]) <= 26:
            continue
        head, rows = b["rows"][0], b["rows"][1:]
        for j in range(1, len(head)):
            if re.search(r"\b(id|no|date|year|page|link|url|version|rev)\b", head[j], re.I):
                continue
            cells = [r[j] if j < len(r) else "" for r in rows]
            vals = [_number(c) for c in cells]
            units = {re.sub(r"[\d.,\s+~≈−-]", "", c) for c in cells if c}
            if all(v is not None for v in vals) and len(units) <= 1 and len(set(vals)) > 1:
                out.append({"title": head[j], "section": sec, "block": i, "unit": next(iter(units), ""),
                            "labels": [r[0][:60] for r in rows], "values": vals})
                break
        if len(out) >= limit:
            break
    return out


def summary(chunks: list[dict], vecs: np.ndarray, embed, n: int = 3) -> list[str]:
    """The sentences closest to the centre of the document, in reading order."""
    if not len(chunks):
        return []
    centre = vecs.mean(0)
    near = np.argsort(-(vecs @ centre))[:8]
    sents, order = [], []
    for ci in sorted(near):
        for s in re.split(r"(?<=[.!?])\s+|\n", chunks[ci]["text"]):
            if 9 <= len(s.split()) <= 45 and s[:1].isupper() and s.rstrip()[-1:] in ".!?":
                sents.append(s.strip())
                order.append(len(order))
    sents = list(dict.fromkeys(sents))[:40]
    if not sents:
        return []
    score = embed(sents) @ centre
    return [sents[i] for i in sorted(np.argsort(-score)[:n])]
