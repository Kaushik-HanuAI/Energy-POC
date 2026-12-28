"use client";
import { useCallback, useEffect, useState } from "react";

export type Ref = { file: string; section: string };
export type Doc = {
  id: string; filename: string; category: string; ext: string; size: number; version: number; status: string; error: string | null;
  duplicate_of: string | null; added_at: number; updated_at: number; indexed_at: number | null; title: string | null; path: string; chunks: number;
  meta: Record<string, string | number>; stats: { words: number; tables: number; diagrams: number; figures: number; sections: number };
  summary: string[]; note: { about: string; example: string; explained: string } | null; has_preview: boolean;
};
export type RawBlock = { k: string; t?: string; lvl?: number; rows?: string[][]; page?: number; line?: number; src?: string };
export type DocDetail = Doc & {
  blocks: RawBlock[]; key_figures: { label: string; value: string; section: string; block: number }[];
  charts: { title: string; section: string; block: number; unit: string; labels: string[]; values: number[] }[];
  related: { id: string; filename: string; category: string; ext: string; score: number }[];
  cited_by: { page: string; page_title: string; section: string; title: string }[];
  passages: { id: number; section: string; page: number | null; b0: number; b1: number }[];
};
export type Library = { categories: { name: string; count: number }[]; documents: Doc[] };
export type Hit = {
  rank: number; score: number; weak: boolean; chunk_id: number; section: string; page: number | null; location: string; block: number;
  document: { id: string; filename: string; category: string; ext: string; title: string }; reason: string; shared_terms: string[]; text: string;
  sentences: { text: string; match: boolean; score: number }[]; also_in: { document_id: string; filename: string; location: string; chunk_id: number }[];
};
export type SearchResult = { query: string; weak: boolean; results: Hit[]; passages_searched: number; model: string };

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

let base: Promise<string> | null = null;
/** The API address: public/config.json first (can be changed after the build), then the build variable, then the same address. */
export function apiBase(): Promise<string> {
  base ??= fetch("/config.json").then((r) => r.json()).then((c) => c.apiUrl || "").catch(() => "")
    .then((u: string) => (u || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, ""));
  return base;
}

/** null = not known yet, true = live service, false = saved copy */
let live: boolean | null = null;
const listeners = new Set<() => void>();
function setLive(v: boolean) { if (live !== v) { live = v; listeners.forEach((f) => f()); } }
export function useLive() {
  const [v, set] = useState<boolean | null>(null);
  useEffect(() => { const f = () => set(live); f(); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  return v;
}

async function parse(r: Response) {
  if (!(r.headers.get("content-type") || "").includes("json")) throw new TypeError("not the API");
  const j = await r.json();
  if (!r.ok) throw new ApiError(typeof j.detail === "string" ? j.detail : "The request was not accepted", r.status);
  return j;
}

export async function call(path: string, init?: RequestInit) {
  return parse(await fetch((await apiBase()) + "/api" + path, init));
}

const snapName = (path: string) => "/snapshot/" + path.replace(/^\//, "").replace(/\//g, "-") + ".json";

/** Live data if the service answers, otherwise the saved copy that was exported with the site. */
export async function load<T>(path: string): Promise<T> {
  if (live !== false) {
    try {
      const j = await call(path, { signal: AbortSignal.timeout(8000) });
      setLive(true);
      return j;
    } catch (e) {
      if (e instanceof ApiError) throw e;
    }
  }
  const r = await fetch(snapName(path));
  if (!r.ok || !(r.headers.get("content-type") || "").includes("json")) throw new Error("The knowledge service is not reachable.");
  setLive(false);
  return r.json();
}

const cache = new Map<string, { at: number; p: Promise<unknown> }>();
export function useData<T>(path: string | null, maxAge = 30000): { data: T | null; error: string | null; reload: () => void } {
  const [state, set] = useState<{ data: T | null; error: string | null }>({ data: null, error: null });
  const [n, bump] = useState(0);
  useEffect(() => {
    if (!path) return;
    let on = true;
    let hit = cache.get(path);
    if (!hit || Date.now() - hit.at > maxAge) {
      hit = { at: Date.now(), p: load<T>(path) };
      cache.set(path, hit);
      hit.p.catch(() => cache.delete(path));
    }
    hit.p.then((d) => on && set({ data: d as T, error: null }), (e) => on && set({ data: null, error: e.message }));
    return () => { on = false; };
  }, [path, n, maxAge]);
  const reload = useCallback(() => { if (path) cache.delete(path); bump((x) => x + 1); }, [path]);
  return { ...state, reload };
}

export function useUrls() {
  const on = useLive();
  const [b, setB] = useState("");
  useEffect(() => { apiBase().then(setB); }, []);
  return {
    file: (d: { id: string; ext: string }) => (on === false ? `/snapshot/files/${d.id}${d.ext}` : `${b}/api/documents/${d.id}/file`),
    download: (d: { id: string; ext: string }) => (on === false ? `/snapshot/files/${d.id}${d.ext}` : `${b}/api/documents/${d.id}/file?download=true`),
    preview: (d: { id: string; ext: string }, page?: number | null) =>
      (on === false ? `/snapshot/files/${d.id}${d.ext === ".pdf" ? "" : ".preview"}.pdf` : `${b}/api/documents/${d.id}/preview`) + (page ? `#page=${page}` : ""),
    media: (n: string) => (on === false ? `/snapshot/media/${n}` : `${b}/api/media/${n}`),
  };
}

export const useLibrary = () => useData<Library>("/documents", 10000);

/** Compare headings without punctuation, so small format differences do not break a link. */
export const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** Blocks under the first heading that contains `title`, up to the next heading of the same level. */
export function section(blocks: RawBlock[], title: string): { start: number; blocks: RawBlock[] } | null {
  const i = blocks.findIndex((b) => b.k === "h" && key(b.t || "").includes(key(title)));
  if (i < 0) return null;
  const lvl = blocks[i].lvl || 1;
  let j = i + 1;
  while (j < blocks.length && !(blocks[j].k === "h" && (blocks[j].lvl || 1) <= lvl)) j++;
  return { start: i, blocks: blocks.slice(i + 1, j) };
}

export function useDocByName(name: string | undefined) {
  const { data } = useLibrary();
  const doc = data?.documents.find((d) => d.filename === name && d.status === "indexed");
  const detail = useData<DocDetail>(doc ? `/documents/${doc.id}` : null, 60000);
  return { doc, missing: !!data && !doc, detail: detail.data };
}

export const num = (n: number, d = 0) => n.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
export const when = (t: number | null) => (t ? new Date(t * 1000).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
export const bytes = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
