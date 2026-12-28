"""Every number and source on the website must exist in the documents it names."""
import json
import re
import sqlite3
from pathlib import Path

import pytest

from app import config
from app.main import load_content

DB = config.DATA_DIR / "knowledge.db"
pytestmark = pytest.mark.skipif(not DB.exists(), reason="run the backend once so that the documents are indexed")
PAGES = sorted(p.stem for p in (config.CONTENT_DIR / "pages").glob("*.json"))
NUM = re.compile(r"\d[\d,]*(?:\.\d+)?|(?<!\d)\.\d+")


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", s.lower())


@pytest.fixture(scope="module")
def docs():
    out = {}
    for name, blocks in sqlite3.connect(DB).execute("SELECT filename, blocks FROM documents WHERE status='indexed'"):
        text, heads = [], []
        for b in json.loads(blocks):
            t = b.get("t", "") + " " + " ".join(c for r in b.get("rows", []) for c in r)
            text.append(t)
            if b["k"] == "h":
                heads.append(b["t"])
        out[name] = {"nums": {float(n.replace(",", "")) for n in NUM.findall(re.sub(r"(\d) (?=\d{3}\b)", r"\1", " ".join(text)) + " " + " ".join(text))},
                     "heads": [norm(h) for h in heads], "text": norm(" ".join(text))}
    return out


def strings(node, skip=("src", "id", "icon", "col", "row", "cols", "rows_", "file", "image", "section", "parent", "calc", "groups", "height", "kind", "type", "name", "max", "title_")):
    if isinstance(node, dict):
        for k, v in node.items():
            if k not in skip and not (k == "rows" and isinstance(v, int)):
                yield from strings(v)
    elif isinstance(node, list):
        for v in node:
            yield from strings(v)
    elif isinstance(node, (str, int, float)) and not isinstance(node, bool):
        yield re.sub(r"\b\d\d:\d\d\b", "", str(node))


def refs(block):
    return [(r["file"], r["section"]) for r in block.get("src", [])]


@pytest.mark.parametrize("page", PAGES)
def test_sources_exist(page, docs):
    bad = []
    for s in load_content(page)["sections"]:
        for b in s["blocks"]:
            assert b.get("src") or "not in the documents" in b.get("text", ""), f"{page}/{s['id']} has a block without a source"
            for f, sec in refs(b):
                if f not in docs:
                    bad.append(f"{s['id']}: file {f}")
                elif sec and not any(norm(sec) in h for h in docs[f]["heads"]):
                    bad.append(f"{s['id']}: {f} has no section “{sec}”")
    assert not bad, "\n".join(bad)


# Results of arithmetic that is shown on the page next to its inputs.
CALCULATED = {("solution", "alerts"): set(), ("ai", "worked-example"): {13.23, 0.21},
              ("degradation", "plant-effect"): {220}, ("overview", "sample"): {9760, 1.7, 3.8},
              ("degradation", "monitoring"): {48}}  # length of the simulated series


@pytest.mark.parametrize("page", PAGES)
def test_numbers_come_from_sources(page, docs):
    bad = []
    for s in load_content(page)["sections"]:
        allowed = CALCULATED.get((page, s["id"]), set())
        for b in s["blocks"]:
            known = set().union(*(docs[f]["nums"] for f, _ in refs(b) if f in docs)) if refs(b) else set()
            for t in strings(b):
                for n in NUM.findall(t):
                    v = float(n.replace(",", ""))
                    if v > 9 and v not in known and v not in allowed or (v <= 9 and v % 1 and v not in known and v not in allowed):
                        bad.append(f"{s['id']} / {b['type']}: {n} in “{t[:80]}”")
    assert not bad, "\n".join(bad)


def test_calculations():
    assert round(4380 / (32 * 171) * 100, 1) == 80.0
    assert 4380 + 3590 + 1790 == 9760 and 32 + 24 + 18 == 74
    assert (4600 - 4380) * 63 == 13860
    assert round(0.210 * 63, 2) == 13.23
    assert round(1000 / 18, 2) == 55.56 and round(1050 / 17, 2) == 61.76
    assert round(33.3 * 18 / 1000 * 100, 1) == 59.9 and round(33.3 * 17 / 1050 * 100, 1) == 53.9
    assert 100 - (2 + 6 + 3 + 2 + 4 + 2 + 2 + 3 + 1) == 75
    assert [round((a / f - 1) * 100, 1) for a, f in ((4380, 4600), (3590, 3530), (1790, 1860))] == [-4.8, 1.7, -3.8]


def test_document_notes_and_open_points(docs):
    notes = load_content("documents")
    assert set(notes) <= set(docs), set(notes) - set(docs)
    for name, n in notes.items():
        for t in (n["about"], n["example"]):
            for x in NUM.findall(t):
                v = float(x.replace(",", ""))
                assert v <= 24 or v in docs[name]["nums"], f"{name}: {x}"
    for i in load_content("notes")["items"]:
        for f, sec in refs(i):
            assert any(norm(sec) in h for h in docs[f]["heads"]), (f, sec)
