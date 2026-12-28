"""Saves the documents and page content as plain files, so the website also works without the API (search stays off).

python -m app.snapshot <target folder>      e.g. ../frontend/out/snapshot
"""
import json
import shutil
import sys
from pathlib import Path

from . import config, main


def export(target: Path) -> int:
    svc = main.open_service(start=False)
    if target.exists():
        shutil.rmtree(target)
    (target / "files").mkdir(parents=True)

    def write(name: str, data) -> None:
        (target / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False), "utf-8")

    listing = main.documents()
    write("documents", listing)
    n = 0
    for d in listing["documents"]:
        if d["status"] != "indexed":
            continue
        write(f"documents-{d['id']}", main.document(d["id"]))
        src = config.DOCS_DIR / svc.store.doc(d["id"])["rel_path"]
        shutil.copyfile(src, target / "files" / f"{d['id']}{d['ext']}")
        if d["has_preview"] and d["ext"] != ".pdf":
            shutil.copyfile(config.DATA_DIR / "previews" / f"{d['id']}.pdf", target / "files" / f"{d['id']}.preview.pdf")
        n += 1
    for p in [*config.CONTENT_DIR.glob("*.json"), *(config.CONTENT_DIR / "pages").glob("*.json")]:
        if p.stem not in {"sources", "documents"}:
            write(f"content-{p.stem}", main.load_content(p.stem))
    shutil.copytree(config.CONTENT_DIR / "media", target / "media")
    return n


if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else config.SITE_DIR / "snapshot").resolve()
    if out.name != "snapshot":
        sys.exit("The target folder must be called “snapshot”, because it is emptied first.")
    print(f"{export(out)} documents saved in {out}")
