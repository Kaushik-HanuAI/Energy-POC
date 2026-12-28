"use client";
import dynamic from "next/dynamic";
import { useLibrary, useUrls, type RawBlock } from "@/lib/api";
import { DataTable } from "./ui";

const Mermaid = dynamic(() => import("./Mermaid"), { ssr: false });
const SIZE = ["", "text-2xl font-semibold mt-10", "text-xl font-semibold mt-10", "text-lg font-semibold mt-8", "font-semibold mt-6", "font-semibold mt-5", "font-semibold mt-4"];

export function Figure({ name, caption }: { name: string; caption?: string }) {
  const { data } = useLibrary();
  const urls = useUrls();
  const d = data?.documents.find((x) => x.filename === name);
  if (!d) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <figure className="my-4"><a href={urls.file(d)} target="_blank" rel="noreferrer"><img loading="lazy" src={urls.file(d)} alt={caption || name} className="max-h-[30rem] rounded-lg border border-line bg-white" /></a>{caption && <figcaption className="mt-1.5 text-sm text-soft">{caption}</figcaption>}</figure>;
}

/** Shows extracted document content. `from` is the index of the first block, so that links to a passage work. */
export default function DocBlocks({ blocks, from = 0, hit, pageBreaks }: { blocks: RawBlock[]; from?: number; hit?: [number, number]; pageBreaks?: boolean }) {
  return (
    <>
      {blocks.map((b, i) => {
        const n = from + i, on = hit && n >= hit[0] && n <= hit[1];
        const prev = blocks[i - 1];
        return (
          <div key={n} id={`b${n}`} className={on ? "hit scroll-mt-28" : "scroll-mt-28"}>
            {pageBreaks && b.page && b.page !== prev?.page && <p className="mt-6 border-t border-dashed border-line pt-1 text-right font-mono text-[11px] text-faint">page {b.page}</p>}
            {b.k === "h" && <p role="heading" aria-level={Math.min((b.lvl || 1) + 1, 6)} className={`mb-2 ${SIZE[b.lvl || 1] || SIZE[4]}`}>{b.t}</p>}
            {b.k === "p" && <p className="my-3 max-w-[72ch] leading-relaxed">{b.t}</p>}
            {b.k === "li" && <p className="my-1.5 flex max-w-[72ch] gap-2 leading-relaxed" style={{ marginLeft: (b.lvl || 0) * 18 }}>{!/^\d+[.)]/.test(b.t || "") && <span aria-hidden className="text-faint">•</span>}<span className="min-w-0 break-words">{b.t}</span></p>}
            {b.k === "table" && b.rows && <div className="my-4"><DataTable columns={b.rows[0]} rows={b.rows.slice(1)} /></div>}
            {b.k === "code" && <pre className="my-4 overflow-x-auto rounded-lg bg-page p-4 font-mono text-xs leading-relaxed">{b.t}</pre>}
            {b.k === "mermaid" && <div className="my-4"><Mermaid code={b.t || ""} /></div>}
            {b.k === "img" && (b.src ? <Figure name={b.src} caption={b.t} /> : <p className="my-3 text-sm italic text-soft">[{b.t}. See the original document.]</p>)}
          </div>
        );
      })}
    </>
  );
}
