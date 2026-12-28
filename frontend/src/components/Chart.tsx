"use client";
import { useEffect, useRef, useState } from "react";
import * as echarts from "echarts/core";
import { BarChart, CustomChart, LineChart } from "echarts/charts";
import { GridComponent, LegendComponent, MarkLineComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { DataTable } from "./ui";

echarts.use([BarChart, LineChart, CustomChart, GridComponent, LegendComponent, TooltipComponent, MarkLineComponent, SVGRenderer]);

export const SERIES = ["#257de0", "#f47230", "#00b894"];
const INK = "#14222e", SOFT = "#51626f", GRID = "#e6ecef", FONT = "IBM Plex Sans, system-ui, sans-serif";
const fmt = (v: number) => v.toLocaleString("en-GB", { maximumFractionDigits: 2 });

export type ChartSpec = {
  type: "bars" | "waterfall" | "range"; title?: string; unit?: string; labels?: string[]; series?: { name: string; data: number[]; dashed?: boolean }[];
  horizontal?: boolean; line?: boolean; values?: number[]; start?: number; endLabel?: string; items?: { label: string; low: number; high: number }[];
  min?: number; xName?: string; mark?: { value: number; label: string };
};

function build(c: ChartSpec, narrow: boolean): { option: echarts.EChartsCoreOption; height: number; table: { columns: string[]; rows: string[][] } } {
  const unit = c.unit || "";
  const text = { fontFamily: FONT, color: SOFT, fontSize: 12 };
  const tip = { backgroundColor: "#fff", borderColor: "#dbe3e7", textStyle: { ...text, color: INK, fontSize: 13 }, confine: true, extraCssText: "box-shadow:0 4px 14px rgba(20,34,46,.12);border-radius:8px" };
  const cat = (data: string[], w?: number) => ({ type: "category", data, axisTick: { show: false }, axisLine: { lineStyle: { color: "#b9c5cc" } }, axisLabel: { ...text, ...(w ? { width: w, overflow: "break" } : { hideOverlap: true, interval: "auto" }) } });
  const val = { type: "value", splitLine: { lineStyle: { color: GRID } }, axisLabel: { ...text, formatter: (v: number) => fmt(v) }, min: c.min };
  const anim = { animationDuration: 500, textStyle: text };

  if (c.type === "waterfall") {
    const labels = ["Start", ...(c.labels || []), c.endLabel || "End"], base: number[] = [0], part: number[] = [c.start || 100];
    let run = c.start || 100;
    for (const v of c.values || []) { run += v; base.push(run); part.push(-v); }
    base.push(0); part.push(run);
    const colour = (i: number) => (i === 0 || i === labels.length - 1 ? SERIES[0] : SERIES[1]);
    const data = part.map((v, i) => ({ value: v, itemStyle: { color: colour(i), borderRadius: narrow ? [0, 4, 4, 0] : [4, 4, 0, 0] } }));
    const lab = { show: true, position: narrow ? "right" : "top", color: INK, fontFamily: FONT, fontSize: 12, formatter: (p: { dataIndex: number; value: number }) => (p.dataIndex === 0 || p.dataIndex === labels.length - 1 ? `${p.value}%` : `−${p.value}%`) };
    const axis = cat(labels, narrow ? 110 : 82);
    return {
      height: narrow ? 420 : 360, table: { columns: ["Step", unit], rows: labels.map((l, i) => [l, i === 0 || i === labels.length - 1 ? `${part[i]}` : `−${part[i]}`]) },
      option: { ...anim, grid: { left: 8, right: narrow ? 40 : 8, top: 24, bottom: 8, containLabel: true }, tooltip: { ...tip, trigger: "item", formatter: (p: { name: string; dataIndex: number; value: number }) => `${p.name}<br><b>${p.dataIndex === 0 || p.dataIndex === labels.length - 1 ? "" : "−"}${p.value}%</b>` },
        xAxis: narrow ? val : { ...axis, axisLabel: { ...axis.axisLabel, interval: 0 } }, yAxis: narrow ? { ...axis, inverse: true } : val,
        series: [{ type: "bar", stack: "a", data: base, itemStyle: { color: "transparent" }, silent: true, tooltip: { show: false } }, { type: "bar", stack: "a", data, label: lab, barMaxWidth: 44 }] },
    };
  }
  if (c.type === "range") {
    const items = c.items || [];
    return {
      height: items.length * 38 + 50, table: { columns: ["", `Low (${unit})`, `High (${unit})`], rows: items.map((i) => [i.label, `${i.low}`, `${i.high}`]) },
      option: { ...anim, grid: { left: 8, right: 64, top: 8, bottom: 8, containLabel: true }, tooltip: { ...tip, trigger: "item", formatter: (p: { dataIndex: number }) => `${items[p.dataIndex].label}<br><b>${items[p.dataIndex].low}–${items[p.dataIndex].high}${unit}</b>` },
        xAxis: val, yAxis: { ...cat(items.map((i) => i.label), narrow ? 130 : 250), inverse: true },
        series: [{ type: "bar", stack: "a", data: items.map((i) => i.low), itemStyle: { color: "transparent" }, silent: true },
          { type: "bar", stack: "a", data: items.map((i) => i.high - i.low), itemStyle: { color: SERIES[1], borderRadius: 4 }, barWidth: 12, label: { show: true, position: "right", color: INK, fontFamily: FONT, formatter: (p: { dataIndex: number }) => `${items[p.dataIndex].low}–${items[p.dataIndex].high}${unit}` } }] },
    };
  }
  const labels = c.labels || [], series = c.series || [], flat = !!c.horizontal && !c.line, many = series.length > 1;
  const showVal = !c.line && !(narrow && many && !flat) && labels.length * series.length <= 12;
  return {
    height: flat ? Math.max(150, labels.length * (many ? 58 : 40) + 60) : 300,
    table: { columns: ["", ...series.map((s) => `${s.name}${unit ? ` (${unit})` : ""}`)], rows: labels.map((l, i) => [l, ...series.map((s) => fmt(s.data[i]))]) },
    option: {
      ...anim, color: SERIES, grid: { left: 8, right: flat ? 60 : 14, top: many ? 40 : 18, bottom: c.xName ? 26 : 8, containLabel: true },
      legend: many ? { top: 0, left: 0, icon: "roundRect", itemWidth: 14, itemHeight: c.line ? 3 : 10, textStyle: { ...text, color: INK } } : undefined,
      tooltip: { ...tip, trigger: "axis", axisPointer: { type: c.line ? "line" : "shadow", lineStyle: { color: "#9fb0ba" }, shadowStyle: { color: "rgba(20,34,46,.05)" } }, valueFormatter: (v: number) => `${fmt(v)} ${unit}` },
      xAxis: flat ? val : { ...cat(labels, c.line ? undefined : narrow ? 80 : 150), boundaryGap: !c.line, name: c.xName, nameLocation: "middle", nameGap: 26, nameTextStyle: text },
      yAxis: flat ? { ...cat(labels, narrow ? 120 : 220), inverse: true } : val,
      series: series.map((s, i) => c.line
        ? { name: s.name, type: "line", data: s.data, smooth: false, symbol: "circle", symbolSize: 8, showSymbol: labels.length < 14, lineStyle: { width: 2, type: s.dashed ? "dashed" : "solid" }, emphasis: { focus: "series" },
            markLine: i === 0 && c.mark ? { silent: true, symbol: "none", lineStyle: { color: SOFT, type: "dashed" }, label: { formatter: c.mark.label, position: "insideEndTop", color: SOFT, fontFamily: FONT }, data: [{ yAxis: c.mark.value }] } : undefined }
        : { name: s.name, type: "bar", data: s.data, barMaxWidth: flat ? 16 : 34, barGap: "12%", itemStyle: { borderRadius: flat ? [0, 4, 4, 0] : [4, 4, 0, 0] },
            label: showVal ? { show: true, position: flat ? "right" : "top", color: INK, fontFamily: FONT, formatter: (p: { value: number }) => fmt(p.value) } : undefined }),
    },
  };
}

export default function Chart({ spec }: { spec: ChartSpec }) {
  const el = useRef<HTMLDivElement>(null);
  const [asTable, setTable] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const { option, height, table } = build(spec, narrow);
  const id = JSON.stringify(spec);
  useEffect(() => {
    if (asTable || !el.current) return;
    const chart = echarts.init(el.current, undefined, { renderer: "svg" });
    chart.setOption(option);
    const ro = new ResizeObserver(([e]) => { setNarrow(e.contentRect.width < 560); chart.resize(); });
    ro.observe(el.current);
    return () => { ro.disconnect(); chart.dispose(); };
    // The spec text stands for all inputs of the chart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, narrow, asTable]);
  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span><span className="font-semibold">{spec.title}</span>{spec.unit && <span className="ml-2 text-sm text-soft">{spec.unit}</span>}</span>
        <button className="no-print text-xs font-medium text-soft underline underline-offset-2 hover:text-ink" onClick={() => setTable(!asTable)}>{asTable ? "Show chart" : "Show as table"}</button>
      </figcaption>
      {asTable ? <DataTable columns={table.columns} rows={table.rows} dense /> : <div ref={el} style={{ height }} role="img" aria-label={`Chart: ${spec.title || ""}. Use “Show as table” for the values.`} />}
    </figure>
  );
}
