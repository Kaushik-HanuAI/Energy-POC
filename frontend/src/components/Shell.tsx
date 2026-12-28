"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, Search, Settings, Sun, X } from "lucide-react";
import { useData, useLive } from "@/lib/api";
import { Icon } from "./ui";

export type Site = { name: string; tagline: string; nav: { href: string; label: string; icon: string; tone: string }[]; questions: string[]; categories: Record<string, string> };
/** The seven main sections. Names and order can be changed in content/site.json. */
const NAV: Site["nav"] = [
  { href: "/", label: "Overview", icon: "home", tone: "brand" }, { href: "/documents/", label: "Document Explorer", icon: "folder", tone: "docs" },
  { href: "/processes/", label: "Technical Processes", icon: "workflow", tone: "docs" }, { href: "/solution/", label: "Power Plant Solution", icon: "sun", tone: "solution" },
  { href: "/degradation/", label: "Degradation Analysis", icon: "trend", tone: "degradation" }, { href: "/ai/", label: "AI/ML Opportunities", icon: "brain", tone: "ai" },
  { href: "/search/", label: "Document Search", icon: "search", tone: "search" }];

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), router = useRouter(), live = useLive();
  const [open, setOpen] = useState(false), [q, setQ] = useState("");
  const { data: site } = useData<Site>("/content/site", 600000);
  const nav = site?.nav || NAV;
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  const on = (h: string) => (h === "/" ? path === "/" : path.startsWith(h.replace(/\/$/, "")));
  const item = (h: string, label: string, icon: ReactNode) => (
    <Link href={h} aria-current={on(h) ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors ${on(h) ? "bg-white/14 font-medium text-white" : "text-white/78 hover:bg-white/8 hover:text-white"}`}>{icon}{label}</Link>
  );
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <aside className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-deep text-white transition-transform lg:visible lg:translate-x-0 ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}>
        <div className="flex items-center gap-3 px-5 pb-4 pt-5"><span className="grid size-9 place-items-center rounded-lg bg-white/10 text-[#f7c04a]"><Sun className="size-5" aria-hidden /></span><span className="leading-tight"><span className="block font-semibold">{site?.name || "Power Plant Knowledge"}</span><span className="block text-xs text-white/65">{site?.tagline}</span></span></div>
        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">{nav.map((n) => <div key={n.href}>{item(n.href, n.label, <Icon name={n.icon} />)}</div>)}</nav>
        <div className="border-t border-white/12 p-3">{item("/admin/", "Manage documents", <Settings className="size-5" strokeWidth={1.75} aria-hidden />)}</div>
      </aside>
      {open && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="lg:pl-64">
        <div className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-page/95 px-4 backdrop-blur sm:px-8">
          <button className="btn !px-2 lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X className="size-5" /> : <Menu className="size-5" />}</button>
          {!path.startsWith("/search") && <form className="relative w-full max-w-xl" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/search/?q=${encodeURIComponent(q.trim())}`); }}>
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-faint" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} className="field pl-9" placeholder="Ask a question about the documents" aria-label="Ask a question about the documents" /></form>}
        </div>
        {live === false && <p className="no-print border-b border-[#ecd9a4] bg-[#fdf6e3] px-4 py-2 text-sm sm:px-8">You are viewing a saved copy. Search and document upload need the knowledge service, which is not reachable now.</p>}
        <main id="main" className="mx-auto max-w-[84rem] px-4 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
    </>
  );
}
