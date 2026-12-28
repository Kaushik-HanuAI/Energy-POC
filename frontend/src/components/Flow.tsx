"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Handle, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import { ArrowDown } from "lucide-react";
import { Icon, TONE } from "./ui";

type FlowNode = { id: string; col: number; row: number; label: string; sub?: string; icon?: string; how?: string; watch?: string; effect?: string };
export type FlowSpec = { nodes: FlowNode[]; edges: string[][]; groups?: { label: string; col: number; row: number; cols: number; rows: number }[]; height?: number };
const GY = 44;

function Step({ data }: NodeProps<Node<{ n: FlowNode; on: boolean; hex: string; W: number; H: number }>>) {
  const { n, on, hex, W, H } = data;
  return (
    <div style={{ width: W, height: H, borderColor: on ? hex : "#c9d4da", boxShadow: on ? `0 0 0 3px ${hex}22` : "none" }} className="rounded-xl border-[1.5px] bg-white p-2 transition-shadow">
      {(["l", "r", "t", "b"] as const).map((s) => {
        const pos = { l: Position.Left, r: Position.Right, t: Position.Top, b: Position.Bottom }[s];
        return <span key={s}><Handle id={`${s}s`} type="source" position={pos} style={{ opacity: 0 }} isConnectable={false} /><Handle id={`${s}t`} type="target" position={pos} style={{ opacity: 0 }} isConnectable={false} /></span>;
      })}
      <span style={{ color: hex }}><Icon name={n.icon} className="size-5" /></span>
      <p className="mt-1.5 text-[13px] font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{n.label}</p>
      {n.sub && <p className="mt-0.5 text-[12px] leading-snug text-soft">{n.sub}</p>}
    </div>
  );
}
function Zone({ data }: NodeProps<Node<{ label: string; w: number; h: number }>>) {
  return <div style={{ width: data.w, height: data.h }} className="rounded-2xl border border-dashed border-[#b9c5cc] bg-[#eef3f5]"><p className="px-2 pt-2 whitespace-nowrap text-[11px] font-semibold text-soft">{data.label}</p></div>;
}
const nodeTypes = { step: Step, zone: Zone };

function Detail({ n, hex }: { n: FlowNode; hex: string }) {
  return (
    <div className="reveal rounded-xl bg-page p-4" key={n.id} aria-live="polite">
      <p className="flex items-center gap-2 font-semibold"><span style={{ color: hex }}><Icon name={n.icon} /></span>{n.label}{n.sub && <span className="text-sm font-normal text-soft">{n.sub}</span>}</p>
      <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
        {n.how && <div><dt className="font-medium">How it works</dt><dd className="text-soft">{n.how}</dd></div>}
        {n.watch && <div><dt className="font-medium">What to measure</dt><dd className="text-soft">{n.watch}</dd></div>}
        {n.effect && <div><dt className="font-medium">What a problem does</dt><dd className="text-soft">{n.effect}</dd></div>}
      </dl>
    </div>
  );
}

export default function Flow({ spec, tone }: { spec: FlowSpec; tone: string }) {
  const [sel, setSel] = useState(spec.nodes[0].id);
  const hex = TONE[tone].hex;
  const at = useMemo(() => Object.fromEntries(spec.nodes.map((n) => [n.id, n])), [spec]);
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setRoom(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  // The boxes take the width that is available, so the text always keeps its normal size.
  const cols = Math.max(...spec.nodes.map((n) => n.col)) + 1, rows = Math.max(...spec.nodes.map((n) => n.row)) + 1;
  const labels = cols < 6 && spec.edges.some((e) => e[2] && e[2] !== "data");
  const GX = labels ? 64 : spec.groups ? 34 : cols > 5 ? 22 : 48, side = spec.groups ? 14 : 4;
  const fit = (room - 2 * side - GX * (cols - 1)) / cols, W = Math.min(200, fit), H = W < 130 ? 136 : 112;
  const list = room > 0 && fit < 90; // too narrow for a diagram: show the steps as a list
  const width = cols * W + (cols - 1) * GX + 2 * side;
  const pad = spec.groups ? 34 : 4;
  const x = (c: number) => side + c * (W + GX), y = (r: number) => pad + r * (H + GY);
  // Sizes are given, not measured: a box without a known size stays hidden after a resize.
  const size = (width: number, height: number) => ({ width, height, measured: { width, height } });
  const nodes: Node[] = [
    ...(spec.groups || []).map((g, i): Node => ({ id: `g${i}`, type: "zone", selectable: false, draggable: false, focusable: false, zIndex: 0, ...size(g.cols * (W + GX) - GX + 24, g.rows * (H + GY) - GY + 44), position: { x: x(g.col) - 12, y: y(g.row) - 32 }, data: { label: g.label, w: g.cols * (W + GX) - GX + 24, h: g.rows * (H + GY) - GY + 44 } })),
    ...spec.nodes.map((n): Node => ({ id: n.id, type: "step", draggable: false, zIndex: 2, ...size(W, H), position: { x: x(n.col), y: y(n.row) }, data: { n, on: n.id === sel, hex, W, H }, ariaLabel: `${n.label}. ${n.sub || ""}` })),
  ];
  const edges: Edge[] = spec.edges.map(([a, b, label], i) => {
    const A = at[a], B = at[b], down = A.row !== B.row && A.col === B.col, soft = label === "data";
    const back = B.col < A.col;
    const [s, t] = down ? (B.row > A.row ? ["bs", "tt"] : ["ts", "bt"]) : back ? ["ls", "rt"] : ["rs", "lt"];
    return { id: `e${i}`, source: a, target: b, sourceHandle: s, targetHandle: t, type: "smoothstep", pathOptions: { offset: Math.min(20, GX / 2) }, animated: true, zIndex: 1, label: soft || !labels ? undefined : label,
      labelStyle: { fontSize: 11, fill: "#51626f" }, labelBgStyle: { fill: "#fff" }, style: { stroke: soft ? "#9fb0ba" : hex, strokeWidth: 1.75 } };
  });
  const height = pad + rows * (H + GY) - GY + (spec.groups ? 16 : 6);
  return (
    <div>
      <div ref={box} className="no-print hidden overflow-x-auto md:block">{room > 0 && !list && <div style={{ height, width: width }}>
        <ReactFlow key={Math.round(W)} nodes={nodes} edges={edges} nodeTypes={nodeTypes} defaultViewport={{ x: 0, y: 0, zoom: 1 }} minZoom={1} maxZoom={1} nodesConnectable={false} edgesFocusable={false}
          zoomOnScroll={false} preventScrolling={false} zoomOnDoubleClick={false} panOnDrag={false} onNodeClick={(_, n) => n.type === "step" && setSel(n.id)}
          onSelectionChange={({ nodes: s }) => s[0]?.type === "step" && setSel(s[0].id)} proOptions={{ hideAttribution: true }}>
        </ReactFlow>
      </div>}</div>
      <ol className={`${list ? "" : "md:hidden"} print:grid print:grid-cols-3 print:gap-2`}>
        {[...spec.nodes].sort((a, b) => a.col - b.col || a.row - b.row).map((n, i, all) => (
          <li key={n.id}>
            <button onClick={() => setSel(n.id)} aria-expanded={sel === n.id} className="flex w-full items-center gap-3 rounded-xl border-[1.5px] bg-white p-3 text-left" style={{ borderColor: sel === n.id ? hex : "#c9d4da" }}>
              <span style={{ color: hex }}><Icon name={n.icon} /></span><span><span className="block text-sm font-semibold">{n.label}</span><span className="block text-xs text-soft">{n.sub}</span></span>
            </button>
            {sel === n.id && <div className="mt-2 print:hidden"><Detail n={n} hex={hex} /></div>}
            {i < all.length - 1 && <ArrowDown className="mx-auto my-1.5 size-4 text-faint print:hidden" aria-hidden />}
          </li>
        ))}
      </ol>
      <div className={list ? "hidden" : "mt-3 hidden md:block"}><Detail n={at[sel]} hex={hex} /></div>
    </div>
  );
}
