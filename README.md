# Power Plant Knowledge

A website that explains the power plant documents, presents the solar solution proposal, and searches all documents by meaning.

## Start

```bash
./run.sh            # http://localhost:8000 (website and API together)
./run.sh build      # build the website again after a change in frontend/
./run.sh snapshot   # website that works without the API (search off), result in frontend/out
./run.sh test       # all checks
```

Needs Python 3.12+ and Node 22+. The first start downloads the embedding model (needs internet once). LibreOffice is
used for page previews of Word and PowerPoint files, and Tesseract for text in pictures. Without them, those two features are skipped.

## Add documents

Copy files into `documents/<category>/`, or open **Manage documents** on the website. The service notices new, changed,
moved and deleted files, and updates the Document Explorer and the search without a restart. A new sub-folder is a new category.

- Formats: PDF, DOCX, XLSX, PPTX, CSV, Markdown, HTML, text, code and pictures.
- Only changed passages are embedded again. An exact copy of a file is marked as a duplicate and not indexed twice.
- Deleting on the website moves the file to `backend/data/trash`.
- A file that cannot be read is marked as failed, with the reason. The others continue.

## Folders

| Folder | Content |
|---|---|
| `documents/` | The source documents, one sub-folder per category |
| `content/` | Text of the explained pages (JSON). Every block names its source documents |
| `backend/` | Python API: extraction, passages, embeddings, FAISS index, search, admin |
| `backend/data/` | Database, page previews, trash. Can be deleted; it is built again from `documents/` |
| `frontend/` | Next.js website, exported as static files |

New documents appear in the Document Explorer with an automatic summary, key figures, charts and diagrams. The written
pages in `content/pages/` do not change on their own. `backend/tests/test_content.py` checks that every source section
and number on those pages exists in the documents it names.

## Host the website and the API separately

1. Upload `frontend/out` to any static host.
2. Set the API address in `out/config.json`: `{ "apiUrl": "https://api.example.com" }`.
3. On the API server set `KP_CORS_ORIGINS=https://www.example.com` and `KP_ADMIN_TOKEN`.

## Settings (environment variables)

| Name | Default | Meaning |
|---|---|---|
| `KP_ADMIN_TOKEN` | empty | Password for **Manage documents**. When empty, it works only from this computer |
| `KP_DOCS_DIR`, `KP_DATA_DIR` | see above | Other places for documents and index |
| `KP_CORS_ORIGINS` | localhost:3000 | Websites that may call the API |
| `KP_EMBED_MODEL` | BAAI/bge-small-en-v1.5 | Embedding model. A change rebuilds the index |
| `KP_WEAK_SCORE` | 0.65 | Below this similarity a result is marked as a weak match |
| `HOST`, `PORT` | 127.0.0.1, 8000 | Address for `run.sh` |

Reading and search have **no login**. Put the service behind your own login or VPN before it is reachable from outside.
