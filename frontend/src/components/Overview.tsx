"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { num, useData, useLibrary } from "@/lib/api";
import BlockView from "./Blocks";
import type { Page } from "./ContentPage";
import type { Site } from "./Shell";
import { Icon, KindLegend, Loading, Problem, TONE } from "./ui";

const ABOUT: Record<string, string> = {
  "/documents/": "Every document with key figures, tables, diagrams and its original file.", "/processes/": "Interactive diagrams: power flow, data flow, alarms, hydrogen and grid.",
  "/solution/": "The proposal: architecture, dashboard, KPIs, roadmap and benefits.", "/degradation/": "Causes of lost energy, trends and calculators for panels, heat and stack.",
  "/ai/": "16 practical uses, the data they need and the approval step.", "/search/": "Ask in normal words and get the five best passages.",
};

export default function Overview() {
  const { data, error, reload } = useData<Page>("/content/overview");
  const { data: site } = useData<Site>("/content/site", 600000);
  const { data: lib } = useLibrary();
  const router = useRouter();
  const [q, setQ] = useState("");
  const ok = lib?.documents.filter((d) => d.status === "indexed") || [];
  return (
    <>
      <section className="reveal mb-12 rounded-2xl bg-deep px-6 py-10 text-white sm:px-10 sm:py-12">
        <h1 className="max-w-[24ch] text-3xl font-semibold leading-tight tracking-tight sm:text-[2.75rem]">Understand the power plant, from sunlight to hydrogen</h1>
        <p className="mt-4 max-w-[58ch] text-lg leading-relaxed text-white/80">{data?.lead || "Documents, a solution proposal and search in one place."}</p>
        <form className="mt-7 flex max-w-2xl flex-col gap-2 sm:flex-row" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search/?q=${encodeURIComponent(q.trim())}`); }}>
          <div className="relative flex-1"><Search className="absolute left-4 top-3.5 size-5 text-faint" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Your question" placeholder="Why does a solar plant lose efficiency over time?" className="w-full rounded-lg bg-white py-3 pl-12 pr-4 text-ink placeholder:text-faint" /></div>
          <button className="rounded-lg bg-[#f7c04a] px-6 py-3 font-medium text-ink hover:bg-[#ffd06a]">Search</button>
        </form>
        {ok.length > 0 && <p className="mt-6 text-sm text-white/70">{ok.length} documents and figures in {lib!.categories.filter((c) => c.count).length} categories, {num(ok.reduce((a, d) => a + d.chunks, 0))} searchable passages</p>}
      </section>

      <section className="mb-14" aria-label="Main sections"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {(site?.nav || []).filter((n) => ABOUT[n.href]).map((n) => <Link key={n.href} href={n.href} className="card group flex gap-4 p-5 transition-colors hover:border-faint"><span className={`grid size-11 shrink-0 place-items-center rounded-lg ${TONE[n.tone].soft} ${TONE[n.tone].text}`}><Icon name={n.icon} /></span><span><span className="flex items-center gap-1.5 font-semibold">{n.label}<ArrowRight className="size-4 text-faint transition-transform group-hover:translate-x-1" aria-hidden /></span><span className="mt-1 block text-sm leading-relaxed text-soft">{ABOUT[n.href]}</span></span></Link>)}
      </div></section>

      {error ? <Problem text={error} retry={reload} /> : !data ? <Loading lines={6} /> : data.sections.map((s) => <section key={s.id} id={s.id} className="mb-14"><h2 className="text-2xl font-semibold tracking-tight">{s.title}</h2>{s.intro && <p className="mt-2 max-w-[65ch] leading-relaxed text-soft">{s.intro}</p>}<div className="mt-5 space-y-5">{s.blocks.map((b, i) => <BlockView key={i} b={b} tone="brand" />)}</div></section>)}

      <section><h2 className="text-2xl font-semibold tracking-tight">How to read the labels</h2><p className="mb-5 mt-2 text-soft">Each block shows what kind of information it holds and links to its source document.</p><div className="card p-6"><KindLegend /></div></section>
    </>
  );
}
