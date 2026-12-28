"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { num, useData, useLibrary, useUrls, type Doc, type Ref } from "@/lib/api";
import type { Site } from "./Shell";
import { FileTypeIcon, Loading, PageHead, Problem, Sources } from "./ui";

export default function Explorer() {
  const { data, error, reload } = useLibrary();
  const { data: site } = useData<Site>("/content/site", 600000);
  const { data: notes } = useData<{ title: string; intro: string; items: { title: string; text: string; src: Ref[] }[] }>("/content/notes");
  const [cat, setCat] = useState(""), [text, setText] = useState("");
  const urls = useUrls();
  useEffect(() => { setCat(new URLSearchParams(location.search).get("category") || ""); const t = setInterval(reload, 20000); return () => clearInterval(t); }, [reload]);
  const show = (d: Doc) => d.status === "indexed" && (!cat || d.category === cat) && (d.filename + " " + (d.note?.about || d.summary.join(" "))).toLowerCase().includes(text.toLowerCase());
  const total = data?.documents.filter((d) => d.status === "indexed").length || 0;
  return (
    <>
      <PageHead title="Document Explorer" tone="docs" lead="Open any document to see it as key figures, charts and diagrams, read its text, or view the original file. New files appear here on their own." />
      {error ? <Problem text={error} retry={reload} /> : !data ? <Loading lines={6} /> : <>
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Category"><button className="chip" aria-pressed={!cat} onClick={() => setCat("")}>All <span className="opacity-70">{total}</span></button>{data.categories.map((c) => <button key={c.name} className="chip" aria-pressed={cat === c.name} onClick={() => setCat(c.name)}>{c.name} <span className="opacity-70">{c.count}</span></button>)}</div>
          <input className="field lg:max-w-64" placeholder="Filter by name" aria-label="Filter by name" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        {data.categories.filter((c) => !cat || c.name === cat).map((c) => {
          const docs = data.documents.filter((d) => d.category === c.name && show(d)), pics = docs.length > 0 && docs.every((d) => /\.(png|jpe?g|webp|gif)$/.test(d.ext));
          if (!docs.length && text) return null;
          return (
            <section key={c.name} className="mb-12"><h2 className="text-xl font-semibold">{c.name}</h2><p className="mb-4 text-sm text-soft">{site?.categories[c.name]}</p>
              {!docs.length ? <p className="rounded-xl border border-dashed border-[#b9c5cc] p-5 text-sm text-soft">No documents here yet.{c.name === "Degradation" && <> The topic is explained in <Link className="font-medium underline underline-offset-2" href="/degradation/">Degradation Analysis</Link>, using the proposal and hydrogen documents.</>}</p>
                : pics ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{docs.map((d) => <Link key={d.id} href={`/documents/view/?id=${d.id}`} className="card overflow-hidden transition-colors hover:border-faint">{/* eslint-disable-next-line @next/next/no-img-element */}<img loading="lazy" src={urls.file(d)} alt="" className="aspect-[16/10] w-full border-b border-line object-contain" /><span className="block truncate px-3 py-2 font-mono text-xs" title={d.filename}>{d.filename}</span></Link>)}</div>
                : <div className="grid gap-4 lg:grid-cols-2">{docs.map((d) => <Link key={d.id} href={`/documents/view/?id=${d.id}`} className="card flex gap-4 p-5 transition-colors hover:border-faint"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#e8f0fb] text-docs"><FileTypeIcon ext={d.ext} /></span><span className="min-w-0"><span className="block break-words font-semibold leading-snug">{d.filename}</span><span className="mt-1.5 line-clamp-3 block text-sm leading-relaxed text-soft">{d.note?.about || d.summary.join(" ")}</span><span className="mt-2.5 block text-xs text-faint">{[d.meta.pages && `${d.meta.pages} pages`, `${num(d.stats.words)} words`, d.stats.tables && `${d.stats.tables} tables`, d.stats.diagrams && `${d.stats.diagrams} diagrams`].filter(Boolean).join(" · ")}</span></span></Link>)}</div>}
            </section>
          );
        })}
        {notes && !cat && !text && <details className="card group p-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{notes.title}<ChevronDown className="size-5 text-faint transition-transform group-open:rotate-180" aria-hidden /></summary><p className="mt-2 text-sm text-soft">{notes.intro}</p><div className="mt-4 grid gap-6 md:grid-cols-2">{notes.items.map((n) => <div key={n.title}><h3 className="font-semibold">{n.title}</h3><p className="mt-1 text-sm text-soft">{n.text}</p><Sources refs={n.src} /></div>)}</div></details>}
      </>}
    </>
  );
}
