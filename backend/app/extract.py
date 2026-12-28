"""Turn a file into an ordered list of blocks, keeping headings, tables, pages and lines.

Block keys: k (h, p, li, table, code, mermaid, img), t (text), lvl (heading level),
rows (table rows, first row = header), page, line, loc (sheet / slide / function name).
"""
from __future__ import annotations

import csv
import io
import re
import shutil
import subprocess
import tempfile
from collections import Counter
from pathlib import Path

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".tif", ".tiff"}
TEXT_EXT = {".txt", ".log", ".rst", ".json", ".yaml", ".yml", ".xml", ".toml", ".ini"}
CODE_EXT = {".py", ".js", ".ts", ".sql", ".sh"}
SUPPORTED = (
    {".md", ".markdown", ".docx", ".pdf", ".xlsx", ".xlsm", ".csv", ".tsv", ".pptx", ".html", ".htm"}
    | IMAGE_EXT | TEXT_EXT | CODE_EXT
)


class ExtractError(Exception):
    pass


def clean(s: str) -> str:
    return re.sub(r"[ \t\u00a0]+", " ", (s or "").replace("\ufeff", "")).strip()


def extract(path: Path) -> tuple[list[dict], dict]:
    """Return (blocks, metadata)."""
    ext = path.suffix.lower()
    if ext not in SUPPORTED:
        raise ExtractError(f"File type {ext or '(none)'} is not supported")
    if path.stat().st_size == 0:
        raise ExtractError("The file is empty")
    try:
        if ext in {".md", ".markdown"}:
            out = _markdown(_read(path)), {}
        elif ext == ".docx":
            out = _docx(path)
        elif ext == ".pdf":
            out = _pdf(path)
        elif ext in {".xlsx", ".xlsm"}:
            out = _xlsx(path)
        elif ext in {".csv", ".tsv"}:
            out = _csv(path)
        elif ext == ".pptx":
            out = _pptx(path)
        elif ext in {".html", ".htm"}:
            out = _html(_read(path))
        elif ext in IMAGE_EXT:
            out = _image(path)
        elif ext == ".py":
            out = _python(_read(path)), {}
        else:
            out = _plain(_read(path)), {}
    except ExtractError:
        raise
    except Exception as e:  # damaged or password-protected files end up here
        raise ExtractError(f"Could not read the file: {type(e).__name__}: {e}") from e
    blocks, meta = out
    blocks = [b for b in blocks if b.get("rows") or b.get("t") or b["k"] == "img"]
    if not any(b["k"] != "img" for b in blocks):
        raise ExtractError("No readable text was found in the file")
    return blocks, meta


def _read(path: Path) -> str:
    raw = path.read_bytes()
    for enc in ("utf-8-sig", "utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8", "cp1252"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("latin-1")


# ---------------------------------------------------------------- Markdown
def md_inline(s: str) -> str:
    """Readable text from inline Markdown and simple LaTeX."""
    s = re.sub(r"!\[([^\]]*)\]\([^)]*\)", r"\1", s)
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)
    s = re.sub(r"<br\s*/?>", " ", s)
    s = re.sub(r"</?[a-zA-Z][^>]*>", "", s)

    def math(m: re.Match) -> str:
        t = m.group(1)
        for _ in range(3):
            t = re.sub(r"\\frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}", r"(\1) / (\2)", t)
            t = re.sub(r"\\(?:text|mathrm|sqrt)\{([^{}]*)\}", r"\1", t)
        for a, b in {"\\times": "×", "\\Delta": "Δ", "\\eta": "η", "\\cos": "cos ", "\\phi": "φ", "\\circ": "°",
                     "\\text{–}": "–", "\\Omega": "Ω", "\\sum": "Σ", "\\left": "", "\\right": "", "\\%": "%", "\\,": " ", "\\longrightarrow": "→", "\\rightarrow": "→"}.items():
            t = t.replace(a, b)
        t = re.sub(r"\^\{?°\}?", "°", t)
        t = t.replace("^2", "²")
        t = re.sub(r"_\{([^{}]*)\}", r"_\1", t)
        return re.sub(r"[{}\\]", "", t).replace("_", " ") if "=" in t else re.sub(r"[{}\\]", "", t).replace("_", "")

    s = re.sub(r"\${1,2}([^$\n]+)\${1,2}", math, s)
    s = re.sub(r"^[*•]\s+", "", s)
    s = re.sub(r"(\*\*|__)(.+?)\1", r"\2", s)
    s = re.sub(r"(?<![\w*])\*(?!\s)([^*\n]+?)\*(?![\w*])", r"\1", s)
    s = re.sub(r"`([^`]*)`", r"\1", s)
    s = re.sub(r"\\([|*_#<>-])", r"\1", s)
    return clean(s)


def _split_row(line: str) -> list[str]:
    line = line.strip().strip("|")
    return [md_inline(c) for c in re.split(r"(?<!\\)\|", line)]


def _markdown(text: str) -> list[dict]:
    out: list[dict] = []
    lines = text.splitlines()
    i, para, start = 0, [], 0

    def flush():
        nonlocal para
        if para:
            out.append({"k": "p", "t": md_inline(" ".join(para)), "line": start + 1})
            para = []

    while i < len(lines):
        ln = lines[i]
        fence = re.match(r"^\s*(```+|~~~+)\s*(\w*)", ln)
        if fence:
            flush()
            j = i + 1
            while j < len(lines) and not lines[j].strip().startswith(fence.group(1)[:3]):
                j += 1
            lang = fence.group(2).lower()
            out.append({"k": "mermaid" if lang == "mermaid" else "code",
                        "t": "\n".join(lines[i + 1:j]), "line": i + 1})
            i = j + 1
            continue
        h = re.match(r"^(#{1,6})\s+(.*?)\s*#*$", ln)
        if h:
            flush()
            out.append({"k": "h", "lvl": len(h.group(1)), "t": md_inline(h.group(2)), "line": i + 1})
        elif ln.lstrip().startswith("|") and i + 1 < len(lines) and re.match(r"^\s*\|?[\s:|-]+\|?\s*$", lines[i + 1]) and "-" in lines[i + 1]:
            flush()
            rows, j = [_split_row(ln)], i + 2
            while j < len(lines) and lines[j].lstrip().startswith("|"):
                rows.append(_split_row(lines[j]))
                j += 1
            out.append({"k": "table", "rows": rows, "line": i + 1})
            i = j
            continue
        elif (im := re.match(r"^\s*!\[([^\]]*)\]\(([^)\s]+)[^)]*\)\s*$", ln)):
            flush()
            out.append({"k": "img", "t": clean(im.group(1)), "src": Path(im.group(2)).name, "line": i + 1})
        elif (li := re.match(r"^(\s*)(?:[-*+]|\d+[.)])\s+(.*)$", ln)):
            flush()
            mark = re.match(r"^\s*(\d+[.)])", ln)
            t = md_inline(li.group(2))
            out.append({"k": "li", "t": (mark.group(1) + " " if mark else "") + t,
                        "lvl": len(li.group(1)) // 2, "line": i + 1})
        elif not ln.strip() or re.match(r"^\s*([-*_])(\s*\1){2,}\s*$", ln):
            flush()
        elif ln.startswith("  ") and out and out[-1]["k"] == "li" and not para:
            out[-1]["t"] += " " + md_inline(ln)
        else:
            if not para:
                start = i
            para.append(ln.strip().lstrip("> "))
        i += 1
    flush()
    return out


# ---------------------------------------------------------------- Word
def _docx(path: Path) -> tuple[list[dict], dict]:
    import docx
    from docx.table import Table
    from docx.text.paragraph import Paragraph

    d = docx.Document(str(path))
    out: list[dict] = []

    def walk(parent):
        for el in parent.iterchildren():
            tag = el.tag.split("}")[-1]
            if tag == "p":
                p = Paragraph(el, d)
                t = clean(p.text)
                style = (p.style.name if p.style is not None else "") or ""
                m = re.match(r"(?:Heading|heading|Überschrift)\s*(\d)", style)
                if el.xpath(".//pic:pic"):
                    out.append({"k": "img", "t": t or "Embedded picture"})
                    if not t:
                        continue
                if not t:
                    continue
                if style == "Title" or m:
                    out.append({"k": "h", "lvl": int(m.group(1)) if m else 1, "t": t.replace("`", "")})
                elif "List" in style or el.xpath("./w:pPr/w:numPr"):
                    out.append({"k": "li", "t": md_inline(t), "lvl": 0})
                else:
                    bold = [r for r in p.runs if r.text.strip()]
                    short = len(t) < 90 and not t.endswith((".", ":", ";", ","))
                    if bold and all(r.bold for r in bold) and short:
                        out.append({"k": "h", "lvl": 5, "t": md_inline(t)})
                    else:
                        out.append({"k": "p", "t": md_inline(t)})
            elif tag == "tbl":
                rows = []
                for r in Table(el, d).rows:
                    cells, prev = [], None
                    for c in r.cells:  # merged cells repeat; keep one copy
                        if c._tc is not prev:
                            cells.append(md_inline(re.sub(r"\s*\n\s*", " ", c.text)))
                        prev = c._tc
                    if any(cells):
                        rows.append(cells)
                if len(rows) == 1 or (rows and max(map(len, rows)) == 1):
                    out.extend({"k": "p", "t": " ".join(c for c in r if c)} for r in rows)
                elif rows:
                    out.append({"k": "table", "rows": rows})
            elif tag == "sdt":
                for c in el.iterchildren():
                    if c.tag.endswith("}sdtContent"):
                        walk(c)

    walk(d.element.body)
    cp = d.core_properties
    return out, {k: v for k, v in {"title": cp.title, "author": cp.author,
                                   "created": cp.created.isoformat() if cp.created else None}.items() if v}


# ---------------------------------------------------------------- PDF
def _ocr(img) -> str:
    if not shutil.which("tesseract"):
        return ""
    buf = io.BytesIO()
    img.convert("RGB").save(buf, "PNG")
    r = subprocess.run(["tesseract", "stdin", "stdout", "--psm", "11"], input=buf.getvalue(),
                       capture_output=True, timeout=120)
    return r.stdout.decode("utf-8", "ignore") if r.returncode == 0 else ""


def _pdf(path: Path) -> tuple[list[dict], dict]:
    import pdfplumber

    out: list[dict] = []
    with pdfplumber.open(path) as pdf:
        sizes: Counter = Counter()
        pages = []
        for n, page in enumerate(pdf.pages, 1):
            tables = [t for t in page.find_tables() if len(t.rows) > 1]
            boxes = [t.bbox for t in tables]
            body = page.filter(lambda o: not any(
                b[0] <= o.get("x0", 0) <= b[2] and b[1] <= o.get("top", 0) <= b[3] for b in boxes)) if boxes else page
            lines = body.extract_text_lines(return_chars=True)
            for ln in lines:
                ln["size"] = round(sum(c["size"] for c in ln["chars"]) / len(ln["chars"]), 1)
                ln["bold"] = sum("bold" in c["fontname"].lower() for c in ln["chars"]) > len(ln["chars"]) * .7
                sizes[ln["size"]] += len(ln["text"])
            rows = [(t.bbox[1], [[clean((c or "").replace("\n", " ")) for c in r] for r in t.extract()]) for t in tables]
            ocr = ""
            if not lines and not rows:
                ocr = _ocr(page.to_image(resolution=200).original)
            pages.append((n, lines, rows, ocr))
            page.close()
        normal = sizes.most_common(1)[0][0] if sizes else 10
        # Lines repeated on most pages are running headers or footers.
        rep = Counter(re.sub(r"\d+", "#", ln["text"]) for _, ls, _, _ in pages for ln in ls)
        noise = {t for t, c in rep.items() if len(pages) >= 4 and c > len(pages) * .6}
        big = sorted({s for s in sizes if s > normal * 1.12}, reverse=True)
        for n, lines, tables, ocr in pages:
            items = [(ln["top"], ln) for ln in lines if re.sub(r"\d+", "#", ln["text"]) not in noise]
            items += [(top, {"table": rows}) for top, rows in tables]
            items.sort(key=lambda x: x[0])
            para, last = [], None

            def flush():
                nonlocal para
                if para:
                    out.append({"k": "p", "t": clean(" ".join(para)), "page": n})
                    para = []

            for top, it in items:
                if "table" in it:
                    flush()
                    out.append({"k": "table", "rows": it["table"], "page": n})
                    last = None
                    continue
                t = clean(it["text"])
                head = len(t) < 120 and (it["size"] > normal * 1.12 or (
                    it["bold"] and len(t) < 80 and not t.endswith((".", ",", ";"))))
                if head:
                    flush()
                    lvl = min(big.index(it["size"]) + 1, 4) if it["size"] in big else 5
                    out.append({"k": "h", "lvl": lvl, "t": t, "page": n})
                else:
                    if last is not None and top - last > it["size"] * 1.9:
                        flush()
                    para.append(t)
                last = top
            flush()
            if ocr.strip():
                out.append({"k": "p", "t": clean(re.sub(r"\s+", " ", ocr)), "page": n})
        info = pdf.metadata or {}
        meta = {"pages": len(pdf.pages), **{k.lower(): str(info[k]) for k in ("Title", "Author") if info.get(k)}}
    return out, meta


# ---------------------------------------------------------------- Spreadsheets
def _cell(v) -> str:
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return clean(re.sub(r"\s*\n\s*", " ", str(v)))


def _sheet(rows: list[list[str]], name: str) -> list[dict]:
    """Split a sheet into tables at blank rows; single-cell rows become text."""
    out, cur = [{"k": "h", "lvl": 2, "t": name, "loc": name}], []

    def flush():
        nonlocal cur
        if cur:
            keep = [i for i in range(max(map(len, cur))) if any(i < len(r) and r[i] for r in cur)]
            cur = [[r[i] if i < len(r) else "" for i in keep] for r in cur]
            if len(cur) > 1:
                out.append({"k": "table", "rows": cur, "loc": name})
            else:
                out.append({"k": "p", "t": " · ".join(c for c in cur[0] if c), "loc": name})
        cur = []

    for r in rows:
        filled = [c for c in r if c]
        if not filled:
            flush()
        elif len(filled) == 1 and not cur:
            out.append({"k": "p", "t": filled[0], "loc": name})
        else:
            cur.append(r)
    flush()
    return out


def _xlsx(path: Path) -> tuple[list[dict], dict]:
    import openpyxl

    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    out = []
    for ws in wb.worksheets:
        rows = [[_cell(v) for v in r] for r in ws.iter_rows(values_only=True)]
        if any(any(r) for r in rows):
            out += _sheet(rows, ws.title)
    meta = {"sheets": len(wb.sheetnames)}
    wb.close()
    return out, meta


def _csv(path: Path) -> tuple[list[dict], dict]:
    text = _read(path)
    if path.suffix.lower() == ".tsv":
        dialect: type[csv.Dialect] | csv.Dialect = csv.excel_tab
    else:
        try:
            dialect = csv.Sniffer().sniff(text[:4096], delimiters=",;\t|")
        except csv.Error:
            dialect = csv.excel
    rows = [[_cell(c) for c in r] for r in csv.reader(io.StringIO(text), dialect)]
    return _sheet(rows, path.stem.replace("_", " ")), {"rows": max(len(rows) - 1, 0)}


# ---------------------------------------------------------------- PowerPoint
def _pptx(path: Path) -> tuple[list[dict], dict]:
    from pptx import Presentation

    prs = Presentation(str(path))
    out: list[dict] = []

    def shapes(items):
        for s in items:
            if s.shape_type == 6:
                yield from shapes(s.shapes)
            else:
                yield s

    for n, slide in enumerate(prs.slides, 1):
        title = slide.shapes.title
        name = clean(title.text_frame.text) if title is not None else ""
        out.append({"k": "h", "lvl": 2, "t": name or f"Slide {n}", "page": n})
        for s in shapes(slide.shapes):
            if title is not None and s.shape_id == title.shape_id:
                continue
            if s.has_text_frame:
                for p in s.text_frame.paragraphs:
                    t = clean("".join(r.text for r in p.runs))
                    if t:
                        out.append({"k": "li" if p.level else "p", "t": t, "lvl": p.level, "page": n})
            elif getattr(s, "has_table", False) and s.has_table:
                out.append({"k": "table", "page": n,
                            "rows": [[clean(c.text.replace("\n", " ")) for c in r.cells] for r in s.table.rows]})
            elif getattr(s, "has_chart", False) and s.has_chart:
                ch = s.chart
                plot = ch.plots[0]
                head = ["Category"] + [str(x.name) for x in plot.series]
                rows = [[str(c)] + [_cell(list(x.values)[i]) for x in plot.series] for i, c in enumerate(plot.categories)]
                out.append({"k": "table", "rows": [head] + rows, "page": n})
        if slide.has_notes_slide:
            t = clean(slide.notes_slide.notes_text_frame.text)
            if t:
                out.append({"k": "p", "t": "Speaker notes: " + t, "page": n})
    return out, {"slides": len(prs.slides)}


# ---------------------------------------------------------------- HTML (page text and script data)
def _html(text: str) -> tuple[list[dict], dict]:
    from bs4 import BeautifulSoup, NavigableString

    text = re.sub(r"data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+", "", text)
    soup = BeautifulSoup(text, "html.parser")
    out: list[dict] = []
    scripts = [s.string or "" for s in soup.find_all("script")
               if not s.get("src") and (s.get("type") or "text/javascript") in {"text/javascript", "module", "application/javascript"}]
    title = clean(soup.title.string) if soup.title and soup.title.string else ""
    for s in soup(["script", "style", "noscript", "template", "title"]):
        s.decompose()
    inline = {"a", "b", "i", "em", "strong", "span", "code", "small", "sub", "sup", "br", "u", "abbr", "mark", "time", "kbd", "tspan"}
    buf: list[str] = []

    def flush():
        t = clean(re.sub(r"\s+", " ", " ".join(buf)))
        buf.clear()
        if len(t) > 1:
            out.append({"k": "p", "t": t})

    def walk(el):
        for c in el.children:
            if isinstance(c, NavigableString):
                if type(c) is NavigableString and c.strip():
                    buf.append(str(c))
                continue
            name = c.name
            txt = lambda: clean(re.sub(r"\s+", " ", c.get_text(" ")))
            if re.fullmatch(r"h[1-6]", name):
                flush()
                out.append({"k": "h", "lvl": int(name[1]), "t": txt()})
            elif name == "table":
                flush()
                rows = [[clean(re.sub(r"\s+", " ", x.get_text(" "))) for x in r.find_all(["td", "th"])] for r in c.find_all("tr")]
                rows = [r for r in rows if any(r)]
                if len(rows) > 1:
                    out.append({"k": "table", "rows": rows})
            elif name == "li":
                flush()
                out.append({"k": "li", "t": txt(), "lvl": 0})
            elif name == "option":
                out.append({"k": "li", "t": txt(), "lvl": 0})
            elif name in inline and not c.find(["div", "p", "table"]):
                buf.append(c.get_text(" "))
            else:
                flush()
                walk(c)
                flush()

    walk(soup.body or soup)
    flush()
    for js in scripts:
        out += _script(js)
    return out, {"title": title} if title else {}


_JS_TOKEN = re.compile(r"""'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|//[^\n]*|/\*.*?\*/""", re.S)


def _unquote(lit: str) -> str:
    s = lit[1:-1]
    s = re.sub(r"\$\{(?:[^{}]|\{[^{}]*\})*\}", " ", s) if lit[0] == "`" else s
    s = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1), 16)), s)
    s = re.sub(r"\\n", " ", s)
    s = re.sub(r"\\(.)", r"\1", s)
    s = re.sub(r"<[^>]*>?", " ", s)
    s = re.sub(r"^[^<>]*>", " ", s) if ">" in s else s
    return clean(re.sub(r"\s+", " ", s.replace("&nbsp;", " ").replace("&amp;", "&")))


def _human(name: str) -> str:
    return clean(re.sub(r"([a-z])([A-Z])", r"\1 \2", name).replace("_", " ")).lower()


def _js_value(src: str) -> str:
    """Readable text from a JS array/object literal: keeps every string and number."""
    parts, pos = [], 0
    for m in _JS_TOKEN.finditer(src):
        parts.append(src[pos:m.start()])
        parts.append("" if m.group()[0] == "/" else "\x01" + _unquote(m.group()) + "\x02")
        pos = m.end()
    parts.append(src[pos:])
    s = "".join(parts)
    s = re.sub(r"\]\s*,\s*\[|\}\s*,\s*\{", "\n", s)
    s = "".join(ch if inside else re.sub(r"[\[\]{}()]", " ", ch)
                for ch, inside in _spans(s))
    s = s.replace("\x01", "").replace("\x02", "")
    return "\n".join(x for x in (clean(re.sub(r"\s*,\s*,?\s*", ", ", ln)).strip(", ;") for ln in s.split("\n")) if x)


def _spans(s: str):
    inside = False
    for part in re.split(r"([\x01\x02])", s):
        if part == "\x01":
            inside = True
        elif part == "\x02":
            inside = False
        else:
            yield part, inside


def _script(js: str) -> list[dict]:
    """Interactive pages keep their content in script data. Read top-level statements."""
    js = re.sub(r"[A-Za-z0-9+/=]{400,}", "", js)
    masked = _JS_TOKEN.sub(lambda m: re.sub(r"[^\n]", " ", m.group()), js)
    out: list[dict] = []
    heads = list(re.finditer(r"^(?:export\s+)?(?:(const|let|var|function|class|async function)\s+)([\w$]+)", masked, re.M))
    for i, h in enumerate(heads):
        end = heads[i + 1].start() if i + 1 < len(heads) else len(js)
        body, mbody = js[h.end():end], masked[h.end():end]
        line = js.count("\n", 0, h.start()) + 1
        name = _human(h.group(2))
        is_data = h.group(1) in {"const", "let", "var"} and re.match(r"\s*=\s*[\[{]", mbody)
        texts: list[str] = []
        if is_data and "=>" not in mbody[:80]:
            val = _js_value(body.lstrip(" =").rstrip().rstrip(";"))
            texts = [t for t in val.split("\n") if re.search(r"[A-Za-z]{2}", t)]
        else:
            # Small tables and series written inside the code, e.g. a day's readings.
            for m in re.finditer(r"(?:\b(?:const|let)\s+|,)?(\b[A-Za-z]\w*)?\s*=?\s*(\[[^\[\]]*\])", mbody):
                raw = body[m.start(2):m.end(2)]
                if len(re.findall(r"\d+", mbody[m.start(2):m.end(2)])) < 2 or re.search(r"=>|\$\{|\?|\w\.\w+\(", raw) or raw.count(",") < 3:
                    continue
                t = re.sub(r"\b(?:btn|pill|entry|ago)\b", "", _js_value(raw)).replace("\n", "; ")
                texts.append(clean((_human(m.group(1)) + ": " if m.group(1) else "") + t))
            for m in _JS_TOKEN.finditer(body):
                if m.group()[0] == "/":
                    continue
                t = _unquote(m.group())
                if len(re.findall(r"[A-Za-z]{2,}", t)) >= 5 and not re.search(r"[{};]\s|\$\{|\?\s*$|\)\}|var\(--|=>|\b(?:px|rem)\b", t):
                    texts.append(t)
        texts = [t for t in dict.fromkeys(texts) if re.sub(r"https?://\S+", "", t).strip(" ,&;=")]
        if sum(map(len, texts)) < 40:
            continue
        out.append({"k": "h", "lvl": 3, "t": f"Screen content: {name}", "line": line})
        out += [{"k": "li", "t": t, "lvl": 0, "line": line} for t in texts]
    return out


# ---------------------------------------------------------------- Python, plain text, images
def _python(text: str) -> list[dict]:
    import ast

    out: list[dict] = []
    lines = text.splitlines()
    try:
        tree = ast.parse(text)
    except SyntaxError:
        return [{"k": "code", "t": text, "line": 1}]
    doc = ast.get_docstring(tree)
    if doc:
        out += [{"k": "h", "lvl": 2, "t": "Module description", "line": 1}, {"k": "p", "t": clean(re.sub(r"\s+", " ", doc)), "line": 1}]
    rest: list[str] = []
    first = 1

    def flush():
        nonlocal rest
        if any(r.strip() for r in rest):
            out.append({"k": "h", "lvl": 2, "t": "Rules and constants", "line": first})
            out.append({"k": "code", "t": "\n".join(rest).strip("\n"), "line": first})
        rest = []

    for node in tree.body:
        if isinstance(node, ast.Expr) and isinstance(node.value, ast.Constant):
            continue
        a = min([node.lineno] + [d.lineno for d in getattr(node, "decorator_list", [])])
        code = "\n".join(lines[a - 1:node.end_lineno])
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            flush()
            kind = "Class" if isinstance(node, ast.ClassDef) else "Function"
            out.append({"k": "h", "lvl": 2, "t": f"{kind} {node.name}", "line": a})
            if ast.get_docstring(node):
                out.append({"k": "p", "t": clean(re.sub(r"\s+", " ", ast.get_docstring(node))), "line": a})
            out.append({"k": "code", "t": code, "line": a})
        else:
            if not rest:
                first = a
            rest.append(code)
    flush()
    return out


def _plain(text: str) -> list[dict]:
    out, line = [], 1
    for para in re.split(r"(\n\s*\n)", text):
        if para.strip():
            out.append({"k": "p", "t": clean(re.sub(r"\s+", " ", para)), "line": line})
        line += para.count("\n")
    return out


def _image(path: Path) -> tuple[list[dict], dict]:
    from PIL import Image

    with Image.open(path) as im:
        w, h = im.size
        big = im.convert("RGB").resize((min(w * 2, 3600), int(h * min(w * 2, 3600) / w))) if w < 2400 else im.convert("RGB")
    words = re.sub(r"^\d+[_\s-]*", "", path.stem).replace("_", " ").replace("-", " ")
    text = [clean(t) for t in _ocr(big).splitlines()]
    text = [t for t in text if re.search(r"[A-Za-z]{2}|\d", t)]
    out = [{"k": "h", "lvl": 1, "t": words[:1].upper() + words[1:]},
           {"k": "img", "t": words, "src": path.name}]
    out.append({"k": "p", "t": f"Picture: {words}. Text read from the picture: " + " · ".join(text) if text else f"Picture: {words}."})
    return out, {"width": w, "height": h}


# ---------------------------------------------------------------- page previews
def make_preview(path: Path, target: Path) -> bool:
    """Create a PDF copy of an Office file so that results can open at a page."""
    office = shutil.which("soffice") or shutil.which("libreoffice")
    if not office:
        return False
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / ("in" + path.suffix.lower())
        shutil.copyfile(path, src)
        try:
            subprocess.run([office, f"-env:UserInstallation=file://{tmp}/profile", "--headless",
                            "--convert-to", "pdf", "--outdir", tmp, str(src)],
                           capture_output=True, timeout=180, check=True)
        except (subprocess.SubprocessError, OSError):
            return False
        pdf = Path(tmp) / "in.pdf"
        if not pdf.exists():
            return False
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(pdf, target)
    return True


def assign_pages(blocks: list[dict], pdf_path: Path) -> int:
    """Find the preview page of each block by matching its opening words in order."""
    import pdfplumber

    squash = lambda s: re.sub(r"\W+", "", s).lower()
    with pdfplumber.open(pdf_path) as pdf:
        pages = []
        for p in pdf.pages:
            pages.append(squash(p.extract_text() or ""))
            p.close()
    # Skip contents pages: their headings would otherwise match too early.
    cur = 0
    for b in blocks:
        text = b.get("t") or " ".join(b["rows"][0] if b.get("rows") else [])
        key = squash(text)[:45]
        if len(key) >= 8:
            for n in range(cur, min(cur + 6, len(pages))):
                if key in pages[n]:
                    cur = n
                    break
        b["page"] = cur + 1
    return len(pages)
