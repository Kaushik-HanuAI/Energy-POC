"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Tabs } from "radix-ui";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Download, ExternalLink, Lightbulb } from "lucide-react";
import { bytes, key, num, section, useData, useUrls, when, type DocDetail } from "@/lib/api";
import { useSearchParams } from "@/lib/params";
import DocBlocks from "./DocBlocks";
import { FileTypeIcon, Loading, Problem } from "./ui";

const Chart = dynamic(() => import("./Chart"), { ssr: false });
const Mermaid = dynamic(() => import("./Mermaid"), { ssr: false });

export default function Viewer() {
  const params = useSearchParams();
  const id = params?.get("id") || null, passage = params?.get("p"), sec = params?.get("s");
  const { data: d, error, reload } = useData<DocDetail>(id ? `/documents/${id}` : null);
  const [tab, setTab] = useState("visual"), [allCited, setAllCited] = useState(false);
  const urls = useUrls();

  const hit = useMemo<[number, number] | undefined>(() => {
    if (!d) return undefined;
    if (passage) { const p = d.passages.find((x) => String(x.id) === passage); if (p) return [p.b0, p.b1]; }
    if (sec) { const s = section(d.blocks, sec); if (s) return [s.start, s.start]; }
    return undefined;
  }, [d, passage, sec]);
  useEffect(() => { setTab(hit ? "read" : "visual"); }, [hit, id]);
  useEffect(() => {
    if (tab !== "read" || !hit) return;
    // Diagrams and pictures above the target load later and move it, so scroll twice.
    const go = () => document.getElementById(`b${hit[0]}`)?.scrollIntoView({ block: "start", behavior: "instant" });
    const a = setTimeout(go, 60), b = setTimeout(go, 900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [tab, hit]);
  useEffect(() => { if (d) document.title = `${d.filename} | Power Plant Knowledge`; }, [d]);

  if (params && !id) return <p>No document was chosen. <Link className="underline" href="/documents/">Open the Document Explorer</Link>.</p>;
  if (error) return <Problem text={error} retry={reload} />;
  if (!d) return <Loading lines={8} />;
  const heads = d.blocks.map((b, i) => ({ ...b, i })).filter((b) => b.k === "h" && (b.lvl || 1) <= 3);
  const diagrams = d.blocks.map((b, i) => ({ b, i })).filter((x) => x.b.k === "mermaid");
  const headBefore = (i: number) => { for (let j = i; j >= 0; j--) if (d.blocks[j].k === "h") return d.blocks[j].t; return ""; };
  const image = /\.(png|jpe?g|webp|gif)$/.test(d.ext), frame = d.has_preview ? urls.preview(d, hit ? d.blocks[hit[0]]?.page : undefined) : urls.file(d);
  const jump = (i: number) => { setTab("read"); setTimeout(() => document.getElementById(`b${i}`)?.scrollIntoView({ block: "start", behavior: "instant" }), 80); };
  const canFrame = d.has_preview || image || [".html", ".htm", ".md", ".py", ".csv", ".txt", ".json"].includes(d.ext);
  return (
    <>
      <Link href="/documents/" className="mb-5 inline-flex items-center gap-1.5 text-sm text-soft hover:text-ink"><ArrowLeft className="size-4" aria-hidden />All documents</Link>
      <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e8f0fb] text-docs"><FileTypeIcon ext={d.ext} className="size-6" /></span>
          <div className="min-w-0"><h1 className="break-words text-2xl font-semibold leading-tight tracking-tight">{d.filename}</h1><p className="mt-1.5 text-sm text-soft">{[d.category, d.meta.pages && `${d.meta.pages} pages`, `${num(d.stats.words)} words`, bytes(d.size), `version ${d.version}`, `indexed ${when(d.indexed_at)}`].filter(Boolean).join(" · ")}</p></div></div>
        <div className="flex shrink-0 gap-2"><a className="btn" href={urls.file(d)} target="_blank" rel="noreferrer"><ExternalLink className="size-4" aria-hidden />Open original</a><a className="btn" href={urls.download(d)} download={d.filename}><Download className="size-4" aria-hidden />Download</a></div>
      </header>
      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List className="mb-6 flex flex-wrap gap-2" aria-label="Views of this document"><Tabs.Trigger value="visual" className="chip">Visual summary</Tabs.Trigger><Tabs.Trigger value="read" className="chip">Read text</Tabs.Trigger>{canFrame && <Tabs.Trigger value="original" className="chip">{d.has_preview ? "Pages" : "Original view"}</Tabs.Trigger>}</Tabs.List>

        <Tabs.Content value="visual" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0 space-y-6">
            <section className="card p-6"><h2 className="font-semibold">What this document is about</h2>
              {d.note ? <><p className="mt-2 max-w-[70ch] leading-relaxed">{d.note.about}</p><p className="mt-4 flex max-w-[70ch] gap-2.5 rounded-lg bg-[#fdf3ec] p-4 text-sm leading-relaxed"><Lightbulb className="mt-0.5 size-4 shrink-0 text-degradation" aria-hidden />{d.note.example}</p></>
                : d.summary.length ? <><ul className="mt-2 max-w-[70ch] space-y-2 leading-relaxed">{d.summary.map((s) => <li key={s}>{s}</li>)}</ul><p className="mt-3 text-xs text-faint">Chosen automatically: the sentences closest to the main topic of the document.</p></> : <p className="mt-2 text-soft">{d.title}</p>}</section>
            {image && <figure className="card p-4">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={urls.file(d)} alt={d.title || d.filename} className="mx-auto max-h-[36rem]" /></figure>}
            {d.key_figures.length > 0 && <section className="card p-6"><h2 className="mb-4 font-semibold">Key figures in the text</h2><dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3">{d.key_figures.map((k, i) => <div key={i} className="min-w-0"><dt className="text-sm leading-snug text-soft">{k.label}</dt><dd><button onClick={() => jump(k.block)} className="mt-0.5 break-words text-left text-lg font-semibold hover:underline" title={`Section: ${k.section}`}>{k.value}</button></dd></div>)}</dl><p className="mt-4 text-xs text-faint">Found automatically. Select a value to see it in the text.</p></section>}
            {d.charts.map((c, i) => <section key={i} className="card p-6"><Chart spec={{ type: "bars", horizontal: true, title: c.title, unit: c.unit, labels: c.labels, series: [{ name: c.title, data: c.values }] }} /><button onClick={() => jump(c.block)} className="mt-3 text-sm text-soft underline underline-offset-2">From: {c.section || "table"}</button></section>)}
            {diagrams.map(({ b, i }) => <section key={i} className="card p-6"><button className="mb-3 text-left font-semibold hover:underline" onClick={() => jump(i)}>{headBefore(i)}</button><Mermaid code={b.t || ""} /></section>)}
          </div>
          <aside className="space-y-6">
            {d.cited_by.length > 0 && <section><h2 className="mb-2 font-semibold">Explained visually in</h2><ul className="space-y-1.5">{d.cited_by.slice(0, allCited ? undefined : 8).map((c) => <li key={c.page + c.section}><Link href={`${c.page === "overview" ? "/" : `/${c.page}/`}#${c.section}`} className="block text-sm leading-snug hover:underline">{c.title}<span className="block text-xs text-faint">{c.page_title}</span></Link></li>)}</ul>{d.cited_by.length > 8 && <button className="mt-2 text-sm font-medium underline underline-offset-2" onClick={() => setAllCited(!allCited)}>{allCited ? "Show fewer" : `Show all ${d.cited_by.length}`}</button>}</section>}
            {d.related.length > 0 && <section><h2 className="mb-2 font-semibold">Related documents</h2><ul className="space-y-2">{d.related.map((r) => <li key={r.id}><Link href={`/documents/view/?id=${r.id}`} className="block break-words text-sm leading-snug hover:underline">{r.filename}<span className="block text-xs text-faint">{r.category} · {num(r.score * 100)}% similar</span></Link></li>)}</ul></section>}
          </aside>
        </Tabs.Content>

        <Tabs.Content value="read" className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <nav aria-label="Document outline" className="hidden lg:block"><div className="sticky top-24 max-h-[80vh] overflow-y-auto pr-2"><p className="mb-2 text-sm font-semibold">Outline</p>{heads.map((h) => <button key={h.i} onClick={() => jump(h.i)} className="block w-full py-1 text-left text-[13px] leading-snug text-soft hover:text-ink" style={{ paddingLeft: ((h.lvl || 1) - 1) * 10 }}>{h.t}</button>)}</div></nav>
          <article className="card min-w-0 p-5 sm:p-8">{hit && d.has_preview && d.blocks[hit[0]]?.page && <p className="mb-4 text-sm"><a className="font-medium underline underline-offset-2" href={urls.preview(d, d.blocks[hit[0]].page)} target="_blank" rel="noreferrer">Open page {d.blocks[hit[0]].page} of the original layout</a></p>}<DocBlocks blocks={d.blocks} hit={hit} pageBreaks={d.has_preview} /></article>
        </Tabs.Content>

        {canFrame && <Tabs.Content value="original"><iframe key={frame} src={frame} title={d.filename} sandbox={d.has_preview ? undefined : "allow-scripts allow-popups allow-forms allow-modals allow-downloads"} className="h-[80vh] w-full rounded-xl border border-line bg-white" /></Tabs.Content>}
      </Tabs.Root>
    </>
  );
}
export { key };
