"use client";
import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { useData } from "@/lib/api";
import BlockView, { type Block } from "./Blocks";
import { Loading, PageHead, Problem, TONE } from "./ui";

export type Page = { id: string; title: string; tone: string; lead: string; sections: { id: string; title: string; intro?: string; blocks: Block[] }[] };

export default function ContentPage({ name, title, tone }: { name: string; title: string; tone: string }) {
  const { data, error, reload } = useData<Page>(`/content/${name}`);
  const [active, setActive] = useState("");
  useEffect(() => {
    if (!data) return;
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "instant" }), 80);
    const io = new IntersectionObserver((es) => { const e = es.filter((x) => x.isIntersecting)[0]; if (e) setActive(e.target.id); }, { rootMargin: "-15% 0px -70% 0px" });
    data.sections.forEach((s) => { const el = document.getElementById(s.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [data]);
  if (error) return <><PageHead title={title} tone={tone} /><Problem text={error} retry={reload} /></>;
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_13rem] xl:gap-10">
      <div className="min-w-0">
        <PageHead title={title} tone={tone} lead={data?.lead}>{name === "solution" && <button className="btn no-print mt-5" onClick={() => window.print()}><Printer className="size-4" aria-hidden />Print or save as PDF</button>}</PageHead>
        {data && <nav aria-label="Sections" className="no-print -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2 xl:hidden">{data.sections.map((s) => <a key={s.id} href={`#${s.id}`} className="chip shrink-0">{s.title}</a>)}</nav>}
        {!data ? <Loading lines={6} /> : data.sections.map((s) => (
          <section key={s.id} id={s.id} className="mb-14 scroll-mt-24" aria-labelledby={`${s.id}-h`}>
            <h2 id={`${s.id}-h`} className="text-2xl font-semibold tracking-tight">{s.title}</h2>
            {s.intro && <p className="mt-2 max-w-[65ch] leading-relaxed text-soft">{s.intro}</p>}
            <div className="mt-5 space-y-5">{s.blocks.map((b, i) => <BlockView key={i} b={b} tone={tone} />)}</div>
          </section>
        ))}
      </div>
      <nav aria-label="On this page" className="no-print hidden xl:block"><div className="sticky top-24"><p className="mb-2 text-sm font-semibold">On this page</p><ul className="border-l border-line">{data?.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className={`-ml-px block border-l-2 py-1.5 pl-3 text-sm ${active === s.id ? `${TONE[tone].border} font-medium text-ink` : "border-transparent text-soft hover:text-ink"}`}>{s.title}</a></li>)}</ul></div></nav>
    </div>
  );
}
