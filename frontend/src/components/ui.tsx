"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  Atom, Ban, Battery, Bell, BookOpen, Box, Brain, Calculator, Check, CircleHelp, Cloud, Cpu, Cylinder, Database, Droplet, Euro, Factory, File as FileIcon,
  FileCode, FileSpreadsheet, FileText, Filter, FlaskConical, Folder, Gauge, Hash, Headset, House, Image as ImageIcon, Key, Layers, Lightbulb, Link as LinkIcon,
  List, Lock, Monitor, Plug, Presentation, Router, Search, Send, Shield, SlidersHorizontal, Sparkles, Sun, Target, TrendingDown, Undo2, User, Workflow, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";
import { useLibrary, type Ref } from "@/lib/api";

const ICONS: Record<string, LucideIcon> = {
  atom: Atom, ban: Ban, battery: Battery, bell: Bell, box: Box, brain: Brain, check: Check, cloud: Cloud, cpu: Cpu, cylinder: Cylinder, database: Database,
  droplet: Droplet, euro: Euro, factory: Factory, file: FileIcon, filter: Filter, folder: Folder, gauge: Gauge, hash: Hash, headset: Headset, home: House, key: Key,
  layers: Layers, link: LinkIcon, list: List, lock: Lock, monitor: Monitor, plug: Plug, router: Router, search: Search, send: Send, shield: Shield,
  sliders: SlidersHorizontal, sparkles: Sparkles, sun: Sun, trend: TrendingDown, undo: Undo2, user: User, workflow: Workflow, wrench: Wrench, zap: Zap,
};
export function Icon({ name, className = "size-5" }: { name?: string; className?: string }) {
  const I = ICONS[name || ""] || Box;
  return <I className={className} aria-hidden strokeWidth={1.75} />;
}

export function FileTypeIcon({ ext, className = "size-5" }: { ext: string; className?: string }) {
  const I = [".png", ".jpg", ".jpeg", ".webp", ".gif"].includes(ext) ? ImageIcon
    : [".xlsx", ".csv", ".tsv", ".xlsm"].includes(ext) ? FileSpreadsheet
    : [".html", ".htm", ".py", ".js", ".ts", ".json", ".sql"].includes(ext) ? FileCode
    : ext === ".pptx" ? Presentation : FileText;
  return <I className={className} aria-hidden strokeWidth={1.75} />;
}

/** Tone = colour family of a main section. */
export const TONE: Record<string, { text: string; bg: string; soft: string; border: string; hex: string }> = {
  brand: { text: "text-brand", bg: "bg-brand", soft: "bg-[#e6f0f4]", border: "border-brand", hex: "#17597a" },
  docs: { text: "text-docs", bg: "bg-docs", soft: "bg-[#e8f0fb]", border: "border-docs", hex: "#1b64be" },
  solution: { text: "text-solution", bg: "bg-solution", soft: "bg-[#e3f3ec]", border: "border-solution", hex: "#0b7350" },
  degradation: { text: "text-degradation", bg: "bg-degradation", soft: "bg-[#fbeee5]", border: "border-degradation", hex: "#b04a12" },
  ai: { text: "text-ai", bg: "bg-ai", soft: "bg-[#eeebfc]", border: "border-ai", hex: "#5a3fd0" },
  search: { text: "text-search", bg: "bg-search", soft: "bg-[#e2f1f3]", border: "border-search", hex: "#0f6a78" },
};

const KIND: Record<string, { label: string; icon: LucideIcon; cls: string; help: string }> = {
  fact: { label: "Documented", icon: BookOpen, cls: "text-[#1b64be]", help: "Stated in the source document" },
  sample: { label: "Sample data", icon: FlaskConical, cls: "text-[#5a3fd0]", help: "Synthetic or illustrative values from a source document" },
  assumption: { label: "Assumption or target", icon: CircleHelp, cls: "text-[#8a5a00]", help: "Not proven. Must be confirmed" },
  proposal: { label: "Proposed solution", icon: Target, cls: "text-[#0b7350]", help: "What we suggest to build or do" },
  derived: { label: "Calculated here", icon: Calculator, cls: "text-[#0f6a78]", help: "Computed on this page from documented values" },
  example: { label: "Practical example", icon: Lightbulb, cls: "text-[#b04a12]", help: "A real-life picture of the idea" },
  gap: { label: "Not in the documents", icon: Ban, cls: "text-[#a8292a]", help: "The sources do not cover this" },
};
export function KindTag({ kind }: { kind?: string }) {
  const k = KIND[kind || ""];
  if (!k) return null;
  return <span title={k.help} className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${k.cls}`}><k.icon className="size-3.5" aria-hidden />{k.label}</span>;
}
export function KindLegend() {
  return (
    <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
      {Object.entries(KIND).map(([k, v]) => <div key={k} className="flex flex-col"><dt><KindTag kind={k} /></dt><dd className="text-sm text-soft">{v.help}.</dd></div>)}
    </dl>
  );
}

/** Source line: original file name and section, linked to the place in the document. */
export function Sources({ refs, calc }: { refs?: Ref[]; calc?: string }) {
  const { data } = useLibrary();
  const [all, setAll] = useState(false);
  if (!refs?.length && !calc) return null;
  const shown = all ? refs || [] : (refs || []).slice(0, 2);
  return (
    <div className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-soft">
      {calc && <p className="mb-1"><span className="font-medium text-ink">Calculation:</span> {calc}</p>}
      {!!refs?.length && (
        <ul className="space-y-0.5">
          {shown.map((r, i) => {
            const d = data?.documents.find((x) => x.filename === r.file && x.status === "indexed");
            const label = <><span className="font-mono text-[11px]">{r.file}</span>{r.section && <> · {r.section}</>}</>;
            return <li key={i} className="[overflow-wrap:anywhere]"><span className="font-medium text-ink">{i === 0 ? "Source: " : "and "}</span>
              {d ? <Link className="underline decoration-line underline-offset-2 hover:text-ink hover:decoration-ink" href={`/documents/view/?id=${d.id}&s=${encodeURIComponent(r.section)}`}>{label}</Link>
                : <span>{label}{data && " (no longer in the library)"}</span>}</li>;
          })}
          {(refs.length > 2) && <li><button className="font-medium underline underline-offset-2" onClick={() => setAll(!all)}>{all ? "Show fewer" : `${refs.length - 2} more source${refs.length > 3 ? "s" : ""}`}</button></li>}
        </ul>
      )}
    </div>
  );
}

export function DataTable({ columns, rows, dense }: { columns: string[]; rows: string[][]; dense?: boolean }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1" tabIndex={0} role="region" aria-label="Table">
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <thead><tr>{columns.map((c, i) => <th key={i} scope="col" className="border-b border-faint/50 py-2 pr-4 align-bottom font-semibold">{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line last:border-0">{r.map((c, j) => <td key={j} className={`${dense ? "py-1.5" : "py-2.5"} pr-4 align-top ${j ? "text-soft" : "font-medium"}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Loading({ lines = 3 }: { lines?: number }) {
  return <div className="space-y-3" role="status" aria-label="Loading">{Array.from({ length: lines }, (_, i) => <div key={i} className="skeleton h-5 rounded" style={{ width: `${90 - i * 14}%` }} />)}</div>;
}
export function Problem({ text, retry }: { text: string; retry?: () => void }) {
  return (
    <div className="card p-6" role="alert">
      <p className="font-medium">{text}</p>
      <p className="mt-1 text-sm text-soft">Start the service with <code className="font-mono text-xs">./run.sh</code> in the project folder, or export a saved copy with <code className="font-mono text-xs">./run.sh snapshot</code>.</p>
      {retry && <button className="btn mt-4" onClick={retry}>Try again</button>}
    </div>
  );
}
export function PageHead({ tone = "brand", title, lead, children }: { tone?: string; title: string; lead?: string; children?: ReactNode }) {
  return (
    <header className="reveal mb-8">
      <div className={`mb-4 h-1 w-14 rounded-full ${TONE[tone].bg}`} />
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {lead && <p className="mt-3 max-w-[62ch] text-lg leading-relaxed text-soft">{lead}</p>}
      {children}
    </header>
  );
}
