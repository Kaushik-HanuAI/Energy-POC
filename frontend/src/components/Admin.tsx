"use client";
import Link from "next/link";
import { AlertDialog } from "radix-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Copy, FolderSync, LoaderCircle, RefreshCw, Replace, Trash2, Upload } from "lucide-react";
import { ApiError, bytes, call, when, type Doc } from "@/lib/api";
import { FileTypeIcon, Loading, PageHead } from "./ui";

type Status = { documents: Doc[]; categories: string[]; events: { id: number; at: number; level: string; action: string; filename: string; detail: string }[]; indexed: number; failed: number; duplicates: number; waiting: number; passages: number; working_on: string | null; folder: string; max_upload_mb: number; supported: string[] };

function State({ d }: { d: Doc }) {
  const m = { indexed: [CircleCheck, "text-[#0b7350]", "Ready"], failed: [CircleAlert, "text-[#a8292a]", "Failed"], duplicate: [Copy, "text-[#8a5a00]", "Duplicate"], processing: [LoaderCircle, "text-docs", "Processing"], queued: [LoaderCircle, "text-soft", "Waiting"] } as const;
  const [I, c, l] = m[d.status as keyof typeof m] || m.queued;
  return <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${c}`}><I className={`size-4 ${I === LoaderCircle ? "animate-spin" : ""}`} aria-hidden />{l}</span>;
}

export default function Admin() {
  const [s, setS] = useState<Status | null>(null), [err, setErr] = useState<{ text: string; status: number } | null>(null), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [token, setToken] = useState(""), [draft, setDraft] = useState(""), [cat, setCat] = useState(""), [fresh, setFresh] = useState(""), [over, setOver] = useState(false), [busy, setBusy] = useState(false), [swap, setSwap] = useState(false), [filter, setFilter] = useState("");
  const pick = useRef<HTMLInputElement>(null), rep = useRef<HTMLInputElement>(null), repId = useRef("");
  useEffect(() => { setToken(sessionStorage.getItem("kp-admin") || ""); }, []);
  const api = useCallback((path: string, init: RequestInit = {}) => call(`/admin${path}`, { ...init, headers: { "X-Requested-With": "site", ...(token ? { "X-Admin-Token": token } : {}) } }), [token]);
  const refresh = useCallback(async () => {
    try { const r = await api("/status"); setS(r); setErr(null); return r as Status; }
    catch (e) { setErr(e instanceof ApiError ? { text: e.message, status: e.status } : { text: "The knowledge service is not reachable. Start it with ./run.sh.", status: 0 }); return null; }
  }, [api]);
  useEffect(() => { let t: ReturnType<typeof setTimeout>, on = true; const loop = async () => { const r = await refresh(); if (on) t = setTimeout(loop, r && (r.waiting || r.working_on) ? 1200 : 5000); }; loop(); return () => { on = false; clearTimeout(t); }; }, [refresh]);
  const act = async (f: () => Promise<unknown>, ok: string) => { try { await f(); setMsg({ ok: true, text: ok }); } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "That did not work" }); } refresh(); };
  const target = cat === "+" ? fresh.trim() : cat || s?.categories[0] || "";
  const send = async (files: FileList | null) => {
    if (!files?.length || !target) { if (files?.length) setMsg({ ok: false, text: "Choose or name a category first." }); return; }
    setBusy(true); const bad: string[] = []; let good = 0;
    for (const f of Array.from(files)) { const b = new FormData(); b.append("file", f); b.append("category", target); b.append("replace", String(swap)); try { await api("/upload", { method: "POST", body: b }); good++; } catch (e) { bad.push(`${f.name}: ${e instanceof Error ? e.message : "failed"}`); } }
    setBusy(false); if (cat === "+" && good) { setCat(target); setFresh(""); } setMsg({ ok: !bad.length, text: [good && `${good} file${good > 1 ? "s" : ""} received. Processing starts now.`, ...bad].filter(Boolean).join(" ") }); refresh();
  };
  const list = s?.documents.filter((d) => d.filename.toLowerCase().includes(filter.toLowerCase())) || [];
  return (
    <>
      <PageHead title="Manage documents" lead="Add, replace or remove documents. Search and the Document Explorer update without a restart." />
      {err && !s && <div className="card max-w-xl p-6" role="alert"><p className="font-medium">{err.text}</p>{(err.status === 401 || err.status === 403) && <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem("kp-admin", draft); setToken(draft); }}><input className="field" type="password" autoComplete="off" aria-label="Admin token" placeholder="Admin token" value={draft} onChange={(e) => setDraft(e.target.value)} /><button className="btn-main">Continue</button></form>}</div>}
      {!s && !err && <Loading lines={6} />}
      {s && <>
        <dl className="mb-8 grid grid-cols-2 gap-6 sm:grid-cols-5">{([["Ready", s.indexed], ["Waiting", s.waiting], ["Failed", s.failed], ["Duplicates", s.duplicates], ["Passages", s.passages]] as const).map(([l, v]) => <div key={l}><dt className="text-sm text-soft">{l}</dt><dd className="text-2xl font-semibold tabular-nums">{v}</dd></div>)}</dl>
        {msg && <p role="status" className={`mb-6 rounded-xl p-4 text-sm ${msg.ok ? "bg-[#e3f3ec]" : "bg-[#fdeeee]"}`}>{msg.text}</p>}
        <section className="mb-10 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="card p-6"><h2 className="font-semibold">Add documents</h2>
            <div className="mt-4 flex flex-wrap items-end gap-3"><label className="text-sm text-soft">Category<select className="field mt-1" value={cat || s.categories[0]} onChange={(e) => setCat(e.target.value)}>{s.categories.filter((c) => c !== "Uncategorised").map((c) => <option key={c}>{c}</option>)}<option value="+">New category…</option></select></label>{cat === "+" && <label className="text-sm text-soft">Name<input className="field mt-1" value={fresh} onChange={(e) => setFresh(e.target.value)} placeholder="Wind" /></label>}
              <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" className="size-4 accent-deep" checked={swap} onChange={(e) => setSwap(e.target.checked)} />Replace files with the same name</label></div>
            <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files); }} className={`mt-4 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${over ? "border-docs bg-[#e8f0fb]" : "border-[#b9c5cc]"}`}><p className="text-sm text-soft">Drop files here, or</p><button className="btn-main mt-3" disabled={busy} onClick={() => pick.current?.click()}>{busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}Choose files</button><input ref={pick} type="file" multiple hidden accept={s.supported.join(",")} onChange={(e) => { send(e.target.files); e.target.value = ""; }} /><p className="mt-3 text-xs text-faint">PDF, Word, Excel, PowerPoint, CSV, Markdown, HTML, text, code and pictures, up to {s.max_upload_mb} MB each</p></div></div>
          <div className="card p-6"><h2 className="font-semibold">Or use the folder</h2><p className="mt-2 text-sm leading-relaxed text-soft">Copy files into a category folder. They are found within seconds. A new sub-folder becomes a new category.</p><p className="mt-3 break-all rounded-lg bg-page p-3 font-mono text-xs">{s.folder}</p><button className="btn mt-4" onClick={() => act(() => api("/sync", { method: "POST" }), "The folder is being checked.")}><FolderSync className="size-4" aria-hidden />Check the folder now</button></div>
        </section>
        <section className="mb-10"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Documents</h2><input className="field max-w-64" placeholder="Filter by name" aria-label="Filter by name" value={filter} onChange={(e) => setFilter(e.target.value)} /></div>
          <div className="card relative overflow-x-auto"><table className="w-full min-w-[60rem] text-left text-sm"><thead><tr className="border-b border-line">{["Document", "Category", "Status", "Version", "Added", "Last update", ""].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
            <tbody>{list.map((d) => <tr key={d.id} className="border-b border-line align-top last:border-0"><td className="w-[25rem] px-4 py-3"><span className="flex gap-2"><FileTypeIcon ext={d.ext} className="mt-0.5 size-4 shrink-0 text-faint" /><span className="min-w-0">{d.status === "indexed" ? <Link className="break-words font-medium hover:underline" href={`/documents/view/?id=${d.id}`}>{d.filename}</Link> : <span className="break-words font-medium">{d.filename}</span>}<span className="block text-xs text-faint">{bytes(d.size)} · {d.chunks} passage{d.chunks === 1 ? "" : "s"}</span>{d.error && <span className="block text-xs text-[#a8292a]">{d.error}</span>}</span></span></td><td className="px-4 py-3 text-soft">{d.category}</td><td className="px-4 py-3"><State d={d} /></td><td className="px-4 py-3 text-soft">{d.version}</td><td className="whitespace-nowrap px-4 py-3 text-soft">{when(d.added_at)}</td><td className="whitespace-nowrap px-4 py-3 text-soft">{when(d.updated_at)}</td>
              <td className="px-4 py-2"><span className="flex justify-end gap-1"><button className="btn !p-2" title="Process again" aria-label={`Process ${d.filename} again`} onClick={() => act(() => api(`/documents/${d.id}/reprocess`, { method: "POST" }), `${d.filename} will be processed again.`)}><RefreshCw className="size-4" aria-hidden /></button><button className="btn !p-2" title="Upload a new version" aria-label={`Upload a new version of ${d.filename}`} onClick={() => { repId.current = d.id; if (rep.current) { rep.current.accept = d.ext; rep.current.click(); } }}><Replace className="size-4" aria-hidden /></button>
                <AlertDialog.Root><AlertDialog.Trigger asChild><button className="btn !p-2" title="Delete" aria-label={`Delete ${d.filename}`}><Trash2 className="size-4" aria-hidden /></button></AlertDialog.Trigger><AlertDialog.Portal><AlertDialog.Overlay className="fixed inset-0 z-50 bg-ink/40" /><AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(28rem,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-6"><AlertDialog.Title className="text-lg font-semibold">Delete this document?</AlertDialog.Title><AlertDialog.Description className="mt-2 break-words text-sm text-soft">{d.filename} and its {d.chunks} passages leave the search at once. The file is kept in the trash folder of the service.</AlertDialog.Description><div className="mt-6 flex justify-end gap-2"><AlertDialog.Cancel className="btn">Keep it</AlertDialog.Cancel><AlertDialog.Action className="inline-flex items-center rounded-lg bg-[#a8292a] px-4 py-2 text-sm font-medium text-white" onClick={() => act(() => api(`/documents/${d.id}`, { method: "DELETE" }), `${d.filename} was deleted.`)}>Delete document</AlertDialog.Action></div></AlertDialog.Content></AlertDialog.Portal></AlertDialog.Root></span></td></tr>)}</tbody></table></div>
          <input ref={rep} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; const b = new FormData(); b.append("file", f); act(() => api(`/documents/${repId.current}`, { method: "PUT", body: b }), "New version received. Processing starts now."); }} /></section>
        <section><h2 className="mb-3 text-xl font-semibold">History</h2><ul className="card max-h-96 divide-y divide-line overflow-y-auto">{s.events.map((e) => <li key={e.id} className="grid gap-x-4 px-4 py-2.5 text-sm sm:grid-cols-[9.5rem_6rem_1fr]"><span className="text-soft">{when(e.at)}</span><span className={`font-medium ${e.level === "error" ? "text-[#a8292a]" : e.level === "warning" ? "text-[#8a5a00]" : ""}`}>{e.action[0].toUpperCase() + e.action.slice(1)}</span><span className="min-w-0 break-words">{e.filename}<span className="block text-soft">{e.detail}</span></span></li>)}</ul></section>
      </>}
    </>
  );
}
