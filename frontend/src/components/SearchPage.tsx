"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, ExternalLink, LoaderCircle, Search } from "lucide-react";
import { ApiError, call, num, useData, useLibrary, useUrls, type Hit, type SearchResult } from "@/lib/api";
import { useSearchParams } from "@/lib/params";
import type { Site } from "./Shell";
import { FileTypeIcon, PageHead } from "./ui";

function Result({ h }: { h: Hit }) {
  const urls = useUrls();
  const { data: lib } = useLibrary();
  const [all, setAll] = useState(false);
  const d = h.document, page = lib?.documents.find((x) => x.id === d.id)?.has_preview ? h.page : null;
  // Short view: the matching sentences and the sentence around them.
  const near = h.sentences.map((_, i) => h.sentences.slice(Math.max(0, i - 1), i + 2).some((s) => s.match));
  const long = h.sentences.some((_, i) => !near[i]);
  return (
    <li className="card reveal p-5 sm:p-6" style={{ animationDelay: `${h.rank * 50}ms` }}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e2f1f3] font-semibold text-search">{h.rank}</span>
          <div className="min-w-0"><h3 className="flex items-center gap-2 break-all font-semibold leading-snug"><FileTypeIcon ext={d.ext} className="size-4 shrink-0 text-faint" />{d.filename}</h3><p className="mt-0.5 text-sm text-soft">{d.category} · {h.location}</p></div></div>
        <div className="w-32 shrink-0" title="Cosine similarity between your question and the passage (0 to 1)"><p className="flex justify-between text-sm"><span className="text-soft">Similarity</span><span className="font-semibold tabular-nums">{h.score.toFixed(2)}</span></p><div className="mt-1.5 h-1.5 rounded-full bg-page"><div className="h-1.5 rounded-full bg-search" style={{ width: `${Math.max(4, Math.min(100, h.score * 100))}%` }} /></div>{h.weak && <p className="mt-1 text-xs text-[#8a5a00]">Weak match</p>}</div>
      </div>
      <blockquote className="mt-4 max-w-[78ch] whitespace-pre-line leading-relaxed text-soft">
        {h.sentences.map((s, i) => all || near[i] ? <span key={i}>{s.match ? <mark className="rounded-sm bg-[#fff0c2] px-0.5 text-ink">{s.text}</mark> : s.text} </span> : near[i - 1] || i === 0 ? <span key={i}>… </span> : null)}
      </blockquote>
      {long && <button className="mt-2 text-sm font-medium underline underline-offset-2" onClick={() => setAll(!all)}>{all ? "Show less" : "Show the full passage"}</button>}
      <p className="mt-4 max-w-[78ch] text-sm"><span className="font-medium">Why this matches:</span> <span className="text-soft">{h.reason}</span></p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link className="btn" href={`/documents/view/?id=${d.id}&p=${h.chunk_id}`}><BookOpen className="size-4" aria-hidden />Read in context</Link>
        <a className="btn" target="_blank" rel="noreferrer" href={page ? urls.preview(d, page) : urls.file(d)}><ExternalLink className="size-4" aria-hidden />{page ? `Open original, page ${page}` : "Open original"}</a>
      </div>
      {h.also_in.length > 0 && <p className="mt-3 text-sm text-soft">Same text also in {h.also_in.map((a, i) => <span key={a.document_id}>{i > 0 && ", "}<Link className="underline underline-offset-2" href={`/documents/view/?id=${a.document_id}&p=${a.chunk_id}`}>{a.filename}</Link></span>)}</p>}
    </li>
  );
}

export default function SearchPage() {
  const params = useSearchParams(), router = useRouter();
  const { data: site } = useData<Site>("/content/site", 600000);
  const { data: lib } = useLibrary();
  const [q, setQ] = useState(""), [cat, setCat] = useState(""), [res, setRes] = useState<SearchResult | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const turn = useRef(0);
  const run = useCallback(async (query: string, category: string) => {
    const n = ++turn.current;
    setBusy(true); setErr("");
    try {
      const r: SearchResult = await call("/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, category: category || null }) });
      if (n === turn.current) setRes(r);
    } catch (e) { if (n === turn.current) { setRes(null); setErr(e instanceof ApiError ? "Please write a question with 2 to 600 characters." : "Search needs the knowledge service, and it is not reachable. Start it with ./run.sh and try again."); } }
    finally { if (n === turn.current) setBusy(false); }
  }, []);
  const urlQ = params?.get("q") || "", urlC = params?.get("category") || "";
  useEffect(() => { setQ(urlQ); setCat(urlC); if (urlQ) run(urlQ, urlC); else { turn.current++; setRes(null); setBusy(false); } }, [urlQ, urlC, run]);
  const go = (query: string, category: string) => { if (query.trim()) router.push(`/search/?q=${encodeURIComponent(query.trim())}${category ? `&category=${encodeURIComponent(category)}` : ""}`); };
  return (
    <div className="mx-auto max-w-4xl">
      <PageHead title="Document Search" tone="search" lead="Ask a question in your own words. The search compares meaning, not only words, and shows the five best passages with their source." />
      <form role="search" className="card p-3 sm:p-4" onSubmit={(e) => { e.preventDefault(); if (q.trim() === urlQ && cat === urlC) run(urlQ, urlC); else go(q, cat); }}>
        <div className="flex flex-col gap-2 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3.5 top-3.5 size-5 text-faint" aria-hidden /><input autoFocus value={q} maxLength={600} onChange={(e) => setQ(e.target.value)} aria-label="Your question" placeholder="For example: Why do panels lose power when it is hot?" className="w-full rounded-lg border border-line py-3 pl-11 pr-3 placeholder:text-faint" /></div><button className="btn-main !px-6" disabled={busy || q.trim().length < 2}>{busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}Search</button></div>
        <label className="mt-3 flex items-center gap-2 text-sm text-soft">Search in <select className="field !w-auto !py-1.5" value={cat} onChange={(e) => { setCat(e.target.value); if (urlQ) go(q || urlQ, e.target.value); }}><option value="">all documents</option>{lib?.categories.filter((c) => c.count).map((c) => <option key={c.name}>{c.name}</option>)}</select></label>
      </form>
      <div aria-live="polite" className="mt-8">
        {err && <p className="card p-5" role="alert">{err}</p>}
        {!res && !err && !busy && <><h2 className="mb-3 font-semibold">Try one of these</h2><ul className="grid gap-2 sm:grid-cols-2">{site?.questions.map((x) => <li key={x}><button className="card h-full w-full p-4 text-left text-[15px] transition-colors hover:border-faint" onClick={() => go(x, cat)}>{x}</button></li>)}</ul></>}
        {res && !err && <div className={busy ? "opacity-50 transition-opacity" : "transition-opacity"}>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-xl font-semibold">{res.results.length ? `Top ${res.results.length} passages` : "No passages found"}</h2><p className="text-sm text-soft">{num(res.passages_searched)} passages searched by meaning</p></div>
          {res.weak && res.results.length > 0 && <p className="mb-4 rounded-xl bg-[#fdf6e3] p-4 text-sm">The documents may not answer this question. The closest passages are shown, but the similarity is low.</p>}
          <ol className="space-y-4">{res.results.map((h) => <Result key={h.chunk_id} h={h} />)}</ol></div>}
      </div>
    </div>
  );
}
