"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { key, section, useDocByName, useUrls, type RawBlock, type Ref } from "@/lib/api";
import DocBlocks from "./DocBlocks";
import { DataTable, KindTag, Loading, Sources, TONE } from "./ui";
import Widget from "./Widgets";

const Chart = dynamic(() => import("./Chart"), { ssr: false, loading: () => <div className="skeleton h-72 rounded-lg" /> });
const Flow = dynamic(() => import("./Flow"), { ssr: false, loading: () => <div className="skeleton h-72 rounded-lg" /> });
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Block = { type: string; kind?: string; title?: string; note?: string; src?: Ref[]; calc?: string } & Record<string, any>;

const LABEL = /^([A-Z][^:]{2,48}):\s+(.+)$/s;
/** "Label: text" lines of a document section as pairs. */
const pairs = (bs: RawBlock[]) => bs.filter((b) => b.k === "li" || b.k === "p").map((b) => (b.t || "").match(LABEL)).filter(Boolean).map((m) => [m![1], m![2]] as [string, string]);

function Missing({ file }: { file: string }) {
  return <p className="rounded-lg bg-page p-4 text-sm text-soft">This part is read from <span className="font-mono text-xs">{file}</span>. The document is not in the library now.</p>;
}

function DocTable({ b }: { b: Block }) {
  const { detail, missing } = useDocByName(b.file);
  if (missing) return <Missing file={b.file} />;
  if (!detail) return <Loading />;
  const rows = section(detail.blocks, b.section)?.blocks.find((x) => x.k === "table")?.rows;
  return rows ? <DataTable columns={rows[0]} rows={rows.slice(1)} /> : <Missing file={b.file} />;
}

function Components({ b, tone }: { b: Block; tone: string }) {
  const [i, setI] = useState(0);
  const { doc, detail, missing } = useDocByName(b.file);
  const urls = useUrls();
  const it = b.items[i];
  const sec = detail && section(detail.blocks, it.section);
  const table = sec?.blocks.find((x) => x.k === "table")?.rows;
  const [col, setCol] = useState(false);
  const keep = table && (col ? table[0].map((_, n) => n) : table[0].map((h, n) => [h, n] as const).filter(([h]) => !/why|explanation|impact/i.test(h)).map(([, n]) => n));
  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">{b.items.map((x: any, n: number) => <button key={x.name} className="chip" aria-pressed={n === i} onClick={() => setI(n)}>{x.name}</button>)}</div>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div><h4 className="text-xl font-semibold">{it.name}</h4><p className="mt-2 text-soft">{it.job}</p>
          {sec && pairs(sec.blocks).filter(([k]) => /how it works/i.test(k)).map(([k, v]) => <p key={k} className="mt-3 text-sm leading-relaxed"><span className="font-medium">{k}.</span> <span className="text-soft">{v}</span></p>)}
          {doc && <Link className={`mt-4 inline-block text-sm font-medium underline underline-offset-2 ${TONE[tone].text}`} href={`/documents/view/?id=${doc.id}&s=${encodeURIComponent(it.section)}`}>Open this section in the document</Link>}</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <figure><img src={urls.media(it.image)} alt={`Labelled drawing: ${it.name}`} loading="lazy" className="w-full rounded-lg border border-line bg-white" /><figcaption className="mt-1 text-xs text-soft">Simplified drawing made for this site</figcaption></figure>
      </div>
      <div className="mt-6">{missing ? <Missing file={b.file} /> : !table || !keep ? <Loading lines={5} /> : <><div className="mb-2 flex justify-between gap-4"><p className="font-semibold">What we measure</p><button className="text-xs font-medium text-soft underline underline-offset-2" onClick={() => setCol(!col)}>{col ? "Show fewer columns" : "Show reasons and effects"}</button></div><DataTable columns={keep.map((n) => table[0][n])} rows={table.slice(1).map((r) => keep.map((n) => r[n] || ""))} /></>}</div>
    </div>
  );
}

function Factors({ b }: { b: Block }) {
  const { detail, missing } = useDocByName(b.file);
  const [g, setG] = useState("All");
  if (missing) return <Missing file={b.file} />;
  if (!detail) return <Loading lines={6} />;
  const all = b.groups.flatMap((x: any) => { const t = section(detail.blocks, x.section)?.blocks.find((y) => y.k === "table")?.rows; return (t || []).slice(1).map((r) => ({ group: x.name, head: t![0], r })); });
  const list = all.filter((x: any) => g === "All" || x.group === g);
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">{["All", ...b.groups.map((x: any) => x.name)].map((n: string) => <button key={n} className="chip" aria-pressed={g === n} onClick={() => setG(n)}>{n}<span className="opacity-70">{n === "All" ? all.length : all.filter((x: any) => x.group === n).length}</span></button>)}</div>
      <div className="divide-y divide-line border-y border-line">
        {list.map(({ group, head, r }: any) => (
          <details key={r[0]} className="group py-3">
            <summary className="flex cursor-pointer list-none items-start gap-3"><ChevronDown className="mt-1 size-4 shrink-0 text-faint transition-transform group-open:rotate-180" aria-hidden />
              <span className="grid flex-1 gap-x-4 sm:grid-cols-[17rem_1fr]"><span className="font-semibold">{r[0].replace(/^\d+\.\s*/, "")}<span className="block text-xs font-normal text-faint">{group}</span></span><span className="text-sm text-soft">{r[2]}</span></span></summary>
            <dl className="ml-7 mt-3 grid gap-4 text-sm md:grid-cols-2">{[1, 3, 4, 5].map((n) => r[n] && <div key={n}><dt className="font-medium">{head[n]}</dt><dd className="text-soft">{r[n]}</dd></div>)}</dl>
          </details>
        ))}
      </div>
    </div>
  );
}

/** One card per sub-heading of a document section, filled from its "Label: text" lines. */
function SubSections({ b, first, tone }: { b: Block; first: RegExp; tone: string }) {
  const { doc, detail, missing } = useDocByName(b.file);
  const [open, setOpen] = useState<number | null>(null);
  if (missing) return <Missing file={b.file} />;
  if (!detail) return <Loading lines={6} />;
  const s = section(detail.blocks, b.parent);
  if (!s) return <Missing file={b.file} />;
  const lvl = Math.min(...s.blocks.filter((x) => x.k === "h").map((x) => x.lvl || 9));
  const cards: { title: string; rows: [string, string][] }[] = [];
  s.blocks.forEach((x, i) => { if (x.k === "h" && x.lvl === lvl) { let j = i + 1; while (j < s.blocks.length && s.blocks[j].k !== "h") j++; cards.push({ title: x.t!, rows: pairs(s.blocks.slice(i + 1, j)) }); } });
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {cards.map((c, i) => {
        const lead = c.rows.find(([k]) => first.test(k)) || c.rows[0], on = open === i;
        return (
          <div key={c.title} className={`rounded-lg border p-4 ${on ? `md:col-span-2 ${TONE[tone].border}` : "border-line"}`}>
            <button className="flex w-full items-start justify-between gap-3 text-left font-semibold" aria-expanded={on} onClick={() => setOpen(on ? null : i)}>{c.title.replace(/^[\d.]+\s*/, "")}<ChevronDown className={`mt-1 size-4 shrink-0 text-faint transition-transform ${on ? "rotate-180" : ""}`} aria-hidden /></button>
            {!on ? <p className="mt-1.5 line-clamp-3 text-sm text-soft">{lead?.[1]}</p> : <><dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">{c.rows.map(([k, v]) => <div key={k}><dt className="font-medium">{k}</dt><dd className="text-soft">{v}</dd></div>)}</dl>
              {doc && <Link className={`mt-3 inline-block text-sm font-medium underline underline-offset-2 ${TONE[tone].text}`} href={`/documents/view/?id=${doc.id}&s=${encodeURIComponent(c.title)}`}>Read in the document</Link>}</>}
          </div>
        );
      })}
    </div>
  );
}

function Questions({ b }: { b: Block }) {
  const { detail, missing } = useDocByName(b.file);
  const [only, setOnly] = useState(true);
  if (missing) return <Missing file={b.file} />;
  if (!detail) return <Loading lines={6} />;
  const s = section(detail.blocks, b.parent);
  let topic = "";
  const all = (s?.blocks || []).flatMap((x) => { if (x.k === "h") { topic = (x.t || "").replace(/^[\d.]+\s*/, ""); return []; }
    const m = (x.t || "").match(/^\d+\.\s*(\[CRITICAL\])?\s*(.+?\?)\s*—?\s*(?:Why:\s*(.*?))?(?:\s*Influence:.*)?$/s); return m ? [{ topic, critical: !!m[1], q: m[2], why: m[3] || "" }] : []; });
  const list = all.filter((x) => !only || x.critical);
  return (
    <div>
      <div className="mb-4 flex gap-2"><button className="chip" aria-pressed={only} onClick={() => setOnly(true)}>Critical <span className="opacity-70">{all.filter((x) => x.critical).length}</span></button><button className="chip" aria-pressed={!only} onClick={() => setOnly(false)}>All questions <span className="opacity-70">{all.length}</span></button></div>
      <ol className="divide-y divide-line border-y border-line">{list.map((x) => <li key={x.q} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4"><span className="text-sm text-soft">{x.topic}</span><span><span className="font-medium">{x.q}</span>{x.why && <span className="mt-0.5 block text-sm text-soft">Why we ask: {x.why}</span>}</span></li>)}</ol>
    </div>
  );
}

function Timeline({ b, tone }: { b: Block; tone: string }) {
  const [sel, setSel] = useState(0);
  return (
    <div>
      <ol className="space-y-1.5">
        {b.items.map((x: any, i: number) => (
          <li key={x.label}><button onClick={() => setSel(i)} aria-pressed={sel === i} className="grid w-full items-center gap-x-4 rounded-md p-1 text-left hover:bg-page sm:grid-cols-[12rem_1fr]">
            <span className={`text-sm ${sel === i ? "font-semibold" : ""}`}>{x.label}</span>
            <span className="relative block h-7 rounded bg-page"><span className={`absolute inset-y-0 flex items-center rounded ${sel === i ? TONE[tone].bg : "bg-[#8fb9a8]"}`} style={{ left: `${((x.from - 1) / b.max) * 100}%`, width: `${((x.to - x.from + 1) / b.max) * 100}%` }} />
              <span className="absolute inset-y-0 flex items-center whitespace-nowrap px-2 text-xs text-ink" style={x.to > b.max * 0.8 ? { right: `${100 - ((x.from - 1) / b.max) * 100}%` } : { left: `${(x.to / b.max) * 100}%` }}>Week {x.from}–{x.to}</span></span></button></li>
        ))}
      </ol>
      <p className="mt-4 rounded-lg bg-page p-4 text-sm" aria-live="polite"><span className="font-semibold">{b.items[sel].label}</span> <span className="text-soft">{b.items[sel].detail}.</span></p>
    </div>
  );
}

function Body({ b, tone }: { b: Block; tone: string }) {
  const urls = useUrls();
  const t = TONE[tone];
  switch (b.type) {
    case "stats": return <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">{b.items.map((x: any) => <div key={x.label}><dt className="text-sm text-soft">{x.label}</dt><dd className="mt-1 text-3xl font-semibold tracking-tight">{x.value}<span className="ml-1 text-base font-normal text-soft">{x.unit}</span></dd><dd className="mt-1 text-sm text-soft">{x.note}</dd></div>)}</dl>;
    case "bars": case "waterfall": case "range": return <Chart spec={b as any} />;
    case "flow": return <Flow spec={b as any} tone={tone} />;
    case "table": return <DataTable columns={b.columns} rows={b.rows} />;
    case "cards": return <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">{b.items.map((x: any) => <div key={x.title} className={`border-l-2 pl-4 ${t.border}`}>{x.tag && <p className={`text-xs font-medium ${t.text}`}>{x.tag}</p>}<h4 className="font-semibold">{x.title}</h4><p className="mt-1 text-sm leading-relaxed text-soft">{x.body}</p>{x.example && <p className="mt-2 text-sm italic">{x.example}</p>}</div>)}</div>;
    case "layers": return <ol className="space-y-2">{b.items.map((x: any, i: number) => <li key={x.title} className="grid gap-x-6 gap-y-1 rounded-lg p-4 text-white sm:grid-cols-[2rem_17rem_1fr]" style={{ background: ["#0a4f39", "#0b6547", "#0b7350", "#2b7f62"][i] }}><span className="text-lg font-semibold opacity-80">{b.items.length - i}</span><span><span className="block font-semibold">{x.title}</span><span className="block text-sm opacity-85">{x.product}</span></span><span className="text-sm leading-relaxed opacity-95">{x.body}</span></li>)}</ol>;
    case "steps": return <ol className="grid gap-5 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">{b.items.map((x: any, i: number) => <li key={x.title} className="relative border-t-2 border-line pt-4"><span className={`absolute -top-[9px] left-0 size-4 rounded-full border-4 border-card ${t.bg}`} /><p className="font-semibold"><span className="sr-only">Step {i + 1}: </span>{x.title}</p><p className="mt-1 text-sm leading-relaxed text-soft">{x.body}</p></li>)}</ol>;
    case "timeline": return <Timeline b={b} tone={tone} />;
    case "widget": return <Widget name={b.name} data={b.data} />;
    case "media": return <div className="grid gap-5 sm:grid-cols-2">{b.items.map((x: any) => <figure key={x.file}><a href={urls.media(x.file)} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img loading="lazy" src={urls.media(x.file)} alt={x.caption} className="aspect-[16/10] w-full rounded-lg border border-line object-cover object-top" /></a><figcaption className="mt-1.5 text-sm text-soft">{x.caption}</figcaption></figure>)}</div>;
    case "doc-table": return <DocTable b={b} />;
    case "components": return <Components b={b} tone={tone} />;
    case "factors": return <Factors b={b} />;
    case "usecases": return <SubSections b={b} tone={tone} first={/business problem/i} />;
    case "sections-list": return <SubSections b={b} tone={tone} first={/what it does/i} />;
    case "questions": return <Questions b={b} />;
    default: return null;
  }
}

const CHART = new Set(["bars", "waterfall", "range"]);
export default function BlockView({ b, tone }: { b: Block; tone: string }) {
  if (b.type === "callout") {
    const c: Record<string, string> = { example: "bg-[#fdf3ec]", assumption: "bg-[#fdf6e3]", gap: "bg-[#fdeeee]", proposal: "bg-[#e9f5f0]", fact: "bg-[#ecf3fc]" };
    return <aside className={`rounded-xl p-5 ${c[b.kind || "fact"]}`}><KindTag kind={b.kind} /><p className="mt-2 max-w-[75ch] leading-relaxed">{b.text}</p><Sources refs={b.src} /></aside>;
  }
  return (
    <div className="card p-5 sm:p-6">
      <div className={`flex flex-wrap items-baseline justify-between gap-2 ${b.title || b.kind ? "mb-4" : ""}`}>{!CHART.has(b.type) && b.title && <h3 className="text-lg font-semibold">{b.title}</h3>}<KindTag kind={b.kind} /></div>
      <Body b={b} tone={tone} />
      {b.note && <p className="mt-4 max-w-[75ch] text-sm text-soft">{b.note}</p>}
      <Sources refs={b.src} calc={b.calc} />
    </div>
  );
}
export { key, DocBlocks };
