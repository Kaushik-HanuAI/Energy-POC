"use client";
import { useEffect, useId, useState } from "react";

/** Diagram text from a Markdown document, drawn as a diagram. */
export default function Mermaid({ code }: { code: string }) {
  const id = "m" + useId().replace(/\W/g, "");
  const [svg, setSvg] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let on = true;
    (async () => {
      try {
        const m = (await import("mermaid")).default;
        m.initialize({ startOnLoad: false, securityLevel: "strict", theme: "base", fontFamily: "IBM Plex Sans, system-ui, sans-serif",
          themeVariables: { primaryColor: "#e8f0fb", primaryBorderColor: "#7fa6d8", primaryTextColor: "#14222e", lineColor: "#6d7c87", clusterBkg: "#f4f7f8", clusterBorder: "#c9d4da", fontSize: "14px" } });
        const { svg: s } = await m.render(id, code.replace(/\\n/g, "<br/>"));
        if (on) setSvg(s);
      } catch { if (on) setFailed(true); }
    })();
    return () => { on = false; };
  }, [code, id]);
  if (failed) return <pre className="overflow-x-auto rounded-lg bg-page p-4 font-mono text-xs">{code}</pre>;
  // Mermaid cleans the SVG itself (securityLevel "strict").
  return svg ? <div className="mermaid-box overflow-x-auto rounded-lg border border-line p-4" role="img" aria-label="Diagram from the document" dangerouslySetInnerHTML={{ __html: svg }} /> : <div className="skeleton h-40 rounded-lg" />;
}
