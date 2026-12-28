"""The document folder drives everything: add, change, copy, move, remove, broken files."""
import time

import openpyxl
import pytest
from docx import Document
from fastapi.testclient import TestClient
from pptx import Presentation
from reportlab.pdfgen import canvas

from app import config, main
from app.embed import Embedder

WIND = "# Wind turbine gearbox\n\nThe gearbox oil of the wind turbine must stay below 80 °C. Hot oil damages the bearings of the gearbox quickly.\n"
SOLAR = "# Panel cleaning\n\nDust on solar panels blocks sunlight. Clean the panels when the soiling loss is above 3 percent.\n"


@pytest.fixture(scope="module")
def embedder():
    return Embedder()


@pytest.fixture
def kp(tmp_path, monkeypatch, embedder):
    monkeypatch.setattr(config, "DOCS_DIR", tmp_path / "documents")
    monkeypatch.setattr(config, "DATA_DIR", tmp_path / "data")
    monkeypatch.setattr(config, "MAKE_PREVIEWS", False)
    monkeypatch.setattr(main, "Embedder", lambda: embedder)
    from app.ingest import Ingestor
    from app.store import Store
    svc = main.svc
    svc.embedder = embedder
    svc.store = Store(config.DATA_DIR / "knowledge.db", embedder.dim, config.EMBED_MODEL)
    svc.ingest = Ingestor(svc.store, embedder, config.DOCS_DIR, config.DATA_DIR)
    return svc


def put(cat, name, text):
    p = config.DOCS_DIR / cat / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, "utf-8")
    return p


def ask(q, **kw):
    return main.do_search(main.Query(query=q, **kw))["results"]


def names(q):
    return [r["document"]["filename"] for r in ask(q)]


def test_add_and_new_category(kp):
    put("Solar Plant", "cleaning.md", SOLAR)
    put("Wind", "gearbox.md", WIND)
    assert kp.ingest.sync()["added"] == 2
    top = ask("Why is hot oil a problem in a turbine?")[0]
    assert top["document"]["filename"] == "gearbox.md" and top["document"]["category"] == "Wind"
    assert top["section"] and top["reason"] and 0 < top["score"] <= 1
    assert "Wind" in [c["name"] for c in main.documents()["categories"]]
    assert all(r["document"]["category"] == "Wind" for r in ask("dust on panels", category="Wind"))


def test_update_keeps_id_and_leaves_nothing_old(kp):
    p = put("Solar Plant", "a.md", SOLAR)
    kp.ingest.sync()
    before = kp.store.docs()[0]
    p.write_text(WIND)
    assert kp.ingest.sync()["updated"] == 1
    after = kp.store.docs()[0]
    assert after["id"] == before["id"] and after["version"] == before["version"] + 1
    assert not any("Dust" in r["text"] for r in ask("dust blocks sunlight on panels"))


def test_unchanged_files_are_not_processed_again(kp):
    put("Solar Plant", "a.md", SOLAR)
    kp.ingest.sync()
    t = kp.store.docs()[0]["indexed_at"]
    s = kp.ingest.sync()
    assert s["unchanged"] == 1 and s["added"] == s["updated"] == 0 and kp.store.docs()[0]["indexed_at"] == t


def test_move_keeps_id(kp):
    p = put("Solar Plant", "a.md", SOLAR)
    kp.ingest.sync()
    i = kp.store.docs()[0]["id"]
    (config.DOCS_DIR / "Operations").mkdir(exist_ok=True)
    p.rename(config.DOCS_DIR / "Operations" / "b.md")
    assert kp.ingest.sync()["moved"] == 1
    d = kp.store.docs()[0]
    assert (d["id"], d["filename"], d["category"]) == (i, "b.md", "Operations")


def test_duplicate_is_not_indexed_twice_and_takes_over(kp):
    a = put("Solar Plant", "a.md", SOLAR)
    kp.ingest.sync()
    put("Reports", "copy.md", SOLAR)
    assert kp.ingest.sync()["duplicate"] == 1
    assert names("dust on panels") == ["a.md"]
    a.unlink()
    kp.ingest.sync()
    assert names("dust on panels") == ["copy.md"]


def test_removed_file_leaves_the_search(kp):
    p = put("Solar Plant", "a.md", SOLAR)
    kp.ingest.sync()
    p.unlink()
    assert kp.ingest.sync()["removed"] == 1
    assert ask("dust on panels") == [] and kp.store.passages() == 0


def test_broken_file_fails_alone(kp):
    put("Reports", "broken.pdf", "this is not a pdf")
    put("Solar Plant", "a.md", SOLAR)
    kp.ingest.sync()
    by = {d["filename"]: d for d in kp.store.docs()}
    assert by["broken.pdf"]["status"] == "failed" and by["broken.pdf"]["error"]
    assert by["a.md"]["status"] == "indexed"


def test_index_survives_restart(kp, embedder):
    put("Wind", "gearbox.md", WIND)
    kp.ingest.sync()
    from app.store import Store
    kp.store = Store(config.DATA_DIR / "knowledge.db", embedder.dim, config.EMBED_MODEL)
    assert names("gearbox oil temperature") == ["gearbox.md"]


def test_office_and_pdf_formats(kp):
    d = config.DOCS_DIR / "Reports"
    d.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(d / "r.pdf"))
    c.drawString(72, 760, "The introduction page describes the site and the general goals of the report.")
    c.showPage()
    c.drawString(72, 760, "Transformer moisture must be tested every year by an oil laboratory.")
    c.save()
    wb = openpyxl.Workbook()
    wb.active.title = "Cables"
    for r in (["Cable", "Resistance"], ["Export feeder", "0.12 ohm"], ["String cable", "0.5 ohm"]):
        wb.active.append(r)
    wb.save(d / "c.xlsx")
    p = Presentation()
    s = p.slides.add_slide(p.slide_layouts[1])
    s.shapes.title.text, s.placeholders[1].text = "Battery cooling", "The battery rack needs a working fan at all times."
    p.save(d / "b.pptx")
    w = Document()
    w.add_heading("Meter calibration", 1)
    w.add_paragraph("The revenue meter is calibrated by an accredited company every eight years.")
    w.save(d / "m.docx")
    kp.ingest.sync()
    assert {x["status"] for x in kp.store.docs()} == {"indexed"}
    r = ask("How often is the transformer oil tested for moisture?")[0]
    assert r["document"]["filename"] == "r.pdf" and r["page"] == 2
    assert ask("resistance of the export feeder")[0]["document"]["filename"] == "c.xlsx"
    r = ask("cooling fan of the battery")[0]
    assert r["document"]["filename"] == "b.pptx" and r["page"] == 1
    r = ask("revenue meter calibration interval")[0]
    assert r["document"]["filename"] == "m.docx" and r["section"] == "Meter calibration"


# ---- through the API, with the folder watcher running
H = {"X-Requested-With": "test"}


@pytest.fixture
def web(kp):
    with TestClient(main.app, client=("127.0.0.1", 1), base_url="http://127.0.0.1") as c:
        yield c


def until(c, check, seconds=25):
    end = time.time() + seconds
    while time.time() < end:
        s = c.get("/api/admin/status", headers=H).json()
        if check(s):
            return s
        time.sleep(0.2)
    raise AssertionError(s)


def ready(*want):
    return lambda s: sorted(d["filename"] for d in s["documents"] if d["status"] == "indexed") == sorted(want)


def test_api_life_of_a_document(web):
    up = lambda text, **k: web.post("/api/admin/upload", headers=H, files={"file": ("gearbox.md", text)}, data={"category": "Wind", **k})
    assert up(WIND).status_code == 200
    s = until(web, ready("gearbox.md"))
    i = s["documents"][0]["id"]
    find = lambda q: web.post("/api/search", json={"query": q}).json()["results"]
    assert find("turbine oil temperature")[0]["document"]["id"] == i
    assert up(WIND).status_code == 409
    assert web.put(f"/api/admin/documents/{i}", headers=H, files={"file": ("new.md", SOLAR)}).status_code == 200
    until(web, lambda s: s["documents"][0]["version"] == 2 and s["documents"][0]["status"] == "indexed")
    assert "Dust" in find("dust on panels")[0]["text"] and not any("gearbox oil" in r["text"] for r in find("gearbox oil"))
    d = web.get(f"/api/documents/{i}").json()
    assert d["blocks"] and d["passages"]
    f = web.get(f"/api/documents/{i}/file")
    assert "sandbox" in f.headers["content-security-policy"]
    assert web.delete(f"/api/admin/documents/{i}", headers=H).status_code == 200
    assert find("dust on panels") == []
    until(web, ready())
    assert web.get(f"/api/documents/{i}").status_code == 404


def test_watcher_finds_a_dropped_file(web):
    until(web, ready())
    start = time.time()
    put("Wind", "gearbox.md", WIND)
    until(web, ready("gearbox.md"))
    assert time.time() - start < 20


def test_admin_is_protected(web, monkeypatch):
    assert web.get("/api/admin/status").status_code in (401, 403)  # a foreign web page cannot send the header
    for bad in ("../../evil.md", ".hidden", "x.exe"):
        r = web.post("/api/admin/upload", headers=H, files={"file": (bad, "x")}, data={"category": "Wind"})
        assert r.status_code == 400 or (config.DOCS_DIR / "Wind" / "evil.md").exists(), bad
    assert not list(config.DOCS_DIR.parent.glob("evil*"))
    r = web.post("/api/admin/upload", headers=H, files={"file": ("a.md", "x")}, data={"category": "../../out"})
    assert r.status_code == 400 or not (config.DOCS_DIR.parent.parent / "out").exists()
    monkeypatch.setattr(config, "ADMIN_TOKEN", "secret")
    assert web.get("/api/admin/status", headers=H).status_code == 401
    assert web.get("/api/admin/status", headers={"X-Admin-Token": "secret"}).status_code == 200
    monkeypatch.setattr(config, "ADMIN_TOKEN", "")
    with TestClient(main.app, client=("10.0.0.9", 1)) as far:
        assert far.get("/api/admin/status", headers=H).status_code in (401, 403)
