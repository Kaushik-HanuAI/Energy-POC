"use client";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { num } from "@/lib/api";
import { DataTable } from "./ui";

const Chart = dynamic(() => import("./Chart"), { ssr: false, loading: () => <div className="skeleton h-72 rounded-lg" /> });
/* eslint-disable @typescript-eslint/no-explicit-any */

function Slider({ label, value, set, min, max, step, unit }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step: number; unit: string }) {
  return (
    <label className="block text-sm">
      <span className="flex justify-between gap-3"><span className="text-soft">{label}</span><span className="font-semibold tabular-nums">{num(value, step < 0.1 ? 2 : step < 1 ? 1 : 0)} {unit}</span></span>
      <input type="range" className="mt-2 w-full accent-deep" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} />
    </label>
  );
}
function Big({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: ReactNode }) {
  return <div><p className="text-sm text-soft">{label}</p><p className="mt-1 text-3xl font-semibold tracking-tight">{value}<span className="ml-1 text-base font-normal text-soft">{unit}</span></p>{note && <p className="mt-1 text-sm text-soft">{note}</p>}</div>;
}

function Triangle({ data }: { data: any }) {
  const [v, setV] = useState(data.volts), [a, setA] = useState(data.amps), [pf, setPf] = useState(data.pf);
  const s = v * a, p = s * pf, q = s * Math.sqrt(1 - pf * pf), scale = 300 / s, px = p * scale, qy = q * scale * 0.75;
  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      <div className="space-y-5"><Slider label="Voltage" value={v} set={setV} min={100} max={400} step={5} unit="V" /><Slider label="Current" value={a} set={setA} min={1} max={50} step={1} unit="A" /><Slider label="Power factor (cos φ)" value={pf} set={setPf} min={0.5} max={1} step={0.01} unit="" />
        <p className="text-sm text-soft">For the same useful power, a perfect power factor would need {num(p / v, 1)} A. This setting needs {num(a, 1)} A.</p></div>
      <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
        <svg viewBox="0 0 420 260" className="w-full max-w-md" role="img" aria-label={`Power triangle: active ${num(p)} W, reactive ${num(q)} VAR, apparent ${num(s)} VA`}>
          <polygon points={`40,225 ${40 + px},225 ${40 + px},${225 - qy}`} fill="#e8f0fb" />
          <line x1="40" y1="225" x2={40 + px} y2="225" stroke="#257de0" strokeWidth="5" /><line x1={40 + px} y1="225" x2={40 + px} y2={225 - qy} stroke="#f47230" strokeWidth="5" /><line x1="40" y1="225" x2={40 + px} y2={225 - qy} stroke="#14222e" strokeWidth="3" />
          <text x={40 + px / 2} y="250" textAnchor="middle" fontSize="15" fill="#14222e">P active</text><text x={48 + px} y={230 - qy / 2} fontSize="15" fill="#14222e">Q reactive</text><text x={20 + px / 2} y={205 - qy / 2} textAnchor="end" fontSize="15" fill="#14222e">S apparent</text>
        </svg>
        <div className="space-y-4"><Big label="Useful power (P)" value={num(p)} unit="W" /><Big label="Circulating power (Q)" value={num(q)} unit="VAR" /><Big label="Total load (S)" value={num(s)} unit="VA" /></div>
      </div>
    </div>
  );
}

function PR({ data }: { data: any }) {
  const [e, setE] = useState(data.mwh), [c, setC] = useState(data.mwp), [p, setP] = useState(data.poa);
  const pr = (100 * e) / (c * p);
  return (
    <div className="grid items-center gap-8 sm:grid-cols-2">
      <div className="space-y-5"><Slider label="Energy at the meter" value={e} set={setE} min={2000} max={6000} step={10} unit="MWh" /><Slider label="Plant capacity" value={c} set={setC} min={10} max={60} step={1} unit="MWp" /><Slider label="Sunlight on the panels" value={p} set={setP} min={80} max={220} step={1} unit="kWh/m²" /></div>
      <Big label="Performance ratio (PR)" value={pr > 100 ? "Over 100" : num(pr, 1)} unit="%" note={pr > 100 ? "Not possible in practice. Check the sunlight sensor or the meter." : `Of the energy the sunlight allows, ${num(pr, 1)}% reached the meter. The remaining ${num(100 - pr, 1)}% was lost on the way.`} />
    </div>
  );
}

function Aging({ data }: { data: any }) {
  const [rate, setRate] = useState(0.5), [first, setFirst] = useState(0);
  const years = Array.from({ length: data.years + 1 }, (_, i) => i);
  const run = (r: number, step = 0) => years.map((y) => +(100 * (y ? 1 - step / 100 : 1) * (1 - r / 100) ** y).toFixed(2));
  const mine = run(rate, first);
  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <div className="space-y-5"><Slider label="Yearly ageing" value={rate} set={setRate} min={0.2} max={1.5} step={0.1} unit="%" /><Slider label="First-year step (LID)" value={first} set={setFirst} min={0} max={3} step={0.5} unit="%" />
        <Big label={`Power left after ${data.years} years`} value={num(mine[data.years], 1)} unit="%" note={rate > data.alarm ? "Faster than normal. Check for faults and compare with the warranty curve." : rate >= data.low && rate <= data.high ? "Inside the normal range of the document." : rate < data.low ? "Better than the normal range." : "Above the normal range. Watch the trend."} /></div>
      <Chart spec={{ type: "bars", line: true, title: "Panel power over 25 years", unit: "% of new", labels: years.map(String), xName: "Year", min: 65, series: [{ name: "Your setting", data: mine }, { name: `Fast normal ageing (${data.high}%/yr)`, data: run(data.high) }, { name: `Slow normal ageing (${data.low}%/yr)`, data: run(data.low) }] }} />
    </div>
  );
}

function Temperature({ data }: { data: any }) {
  const [t, setT] = useState(55);
  const temps = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75], loss = (c: number, x: number) => +(c * (x - data.ref)).toFixed(2);
  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <div className="space-y-5"><Slider label="Panel temperature" value={t} set={setT} min={25} max={75} step={1} unit="°C" />
        <Big label="Power lost to heat" value={`${num(loss(data.low, t), 1)}–${num(loss(data.high, t), 1)}`} unit="%" note={`A 600 W panel would give about ${num(600 * (1 - loss(data.high, t) / 100))}–${num(600 * (1 - loss(data.low, t) / 100))} W in full sun.`} /></div>
      <Chart spec={{ type: "bars", line: true, title: "Power left at each panel temperature", unit: "%", labels: temps.map(String), xName: "Panel temperature in °C", min: 70, series: [{ name: `Low coefficient (${data.low}%/°C)`, data: temps.map((x) => 100 - loss(data.low, x)) }, { name: `High coefficient (${data.high}%/°C)`, data: temps.map((x) => 100 - loss(data.high, x)) }] }} />
    </div>
  );
}

function Stack({ data }: { data: any }) {
  const [drift, setDrift] = useState(true);
  const pct = data.rows.map((r: any) => +((r.drift / r.base - 1) * 100).toFixed(1));
  return (
    <div>
      <div className="mb-5 flex gap-2"><button className="chip" aria-pressed={!drift} onClick={() => setDrift(false)}>Healthy stack</button><button className="chip" aria-pressed={drift} onClick={() => setDrift(true)}>Efficiency drift</button></div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
        {data.rows.map((r: any, i: number) => (
          <div key={r.label}><dt className="text-sm text-soft">{r.label}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{num(drift ? r.drift : r.base, r.base % 1 ? (r.base < 5 ? 2 : r.base > 59 ? 1 : 2) : 0)}<span className="ml-1 text-sm font-normal text-soft">{r.unit}</span></dd>
            <dd className={`text-sm ${drift ? "font-medium text-degradation" : "text-soft"}`}>{drift ? `${pct[i] > 0 ? "+" : "−"}${num(Math.abs(pct[i]), 1)}% (worse)` : "Reference"}</dd></div>
        ))}
      </dl>
      <div className="mt-8"><Chart spec={{ type: "bars", horizontal: true, title: "Change from healthy to drift", unit: "%", labels: data.rows.slice(0, 7).map((r: any) => r.label), series: [{ name: "Change", data: pct.slice(0, 7) }] }} /></div>
      <p className="mt-2 text-sm text-soft">The voltage spread changes much more, by {num(pct[7])}%, so it is left out of the chart.</p>
    </div>
  );
}

function Trend({ data }: { data: any }) {
  const [clean, setClean] = useState(false);
  const months = Array.from({ length: data.months }, (_, i) => i);
  const age = months.map((m) => data.start * (1 - data.rate / 100) ** (m / 12));
  const raw = months.map((m) => +(age[m] * (1 - ((m % 6) / 5) * (data.soiling / 100)) * (1 + 0.012 * Math.cos((m / 12) * 2 * Math.PI))).toFixed(2));
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2"><button className="chip" aria-pressed={!clean} onClick={() => setClean(false)}>Raw monthly values</button><button className="chip" aria-pressed={clean} onClick={() => setClean(true)}>With hidden ageing trend</button></div>
      <Chart spec={{ type: "bars", line: true, title: "Performance ratio over four years (simulated)", unit: "%", labels: months.map((m) => `Y${Math.floor(m / 12) + 1} M${(m % 12) + 1}`), min: 74, series: [{ name: "Monthly PR with dust and season", data: raw }, ...(clean ? [{ name: `Ageing only (${data.rate}% per year)`, data: age.map((v) => +v.toFixed(2)) }] : [])] }} />
      <p className="mt-2 max-w-[70ch] text-sm text-soft">Dust builds up and is washed off twice a year, so the values jump. The real ageing is the slow line behind them. This is why a single month never proves degradation.</p>
    </div>
  );
}

function Dashboard({ data }: { data: any }) {
  const [site, setSite] = useState(0), [tab, setTab] = useState("Overview");
  const s = data.sites[site], gap = (s.actual / s.forecast - 1) * 100, pr = (100 * s.actual) / (s.mwp * s.poa), low = gap < 0;
  const tabs = ["Overview", "Inverters", "Strings", "Weather", "Work orders"];
  const sign = (v: number) => (v > 0 ? "+" : "−") + num(Math.abs(v), 1) + "%";
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-deep px-4 py-3 text-white"><p className="font-semibold">Solar operations</p><p className="text-sm text-white/75">Example month · 3 sites · 74 MWp</p></div>
      <div className="grid gap-px bg-line sm:grid-cols-3">
        {data.sites.map((x: any, i: number) => { const g = (x.actual / x.forecast - 1) * 100; return (
          <button key={x.name} onClick={() => setSite(i)} aria-pressed={i === site} className={`p-4 text-left transition-colors ${i === site ? "bg-[#e3f3ec]" : "bg-white hover:bg-page"}`}>
            <span className="block font-semibold">{x.name}</span><span className="block text-sm text-soft">{x.place} · {x.mwp} MWp</span>
            <span className="mt-1 block text-sm font-medium">{g < 0 ? "▼" : "▲"} {sign(g)} against forecast</span></button>); })}
      </div>
      <div className="bg-white p-4 sm:p-5">
        <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Dashboard views">{tabs.map((t) => <button key={t} className="chip" aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}</div>
        {tab === "Overview" && <><div className="mb-6 grid grid-cols-2 gap-5 lg:grid-cols-4"><Big label="Energy this month" value={num(s.actual)} unit="MWh" note={`${num(s.forecast)} forecast`} /><Big label="Performance ratio" value={num(pr, 1)} unit="%" /><Big label="Availability" value={num(s.availability, 1)} unit="%" /><Big label={low ? "Value of missing energy" : "Value above forecast"} value={"€" + num(Math.abs(s.forecast - s.actual) * s.price)} note={`at €${s.price}/MWh`} /></div>
          <Chart spec={{ type: "bars", title: "Actual and forecast energy", unit: "MWh", labels: data.sites.map((x: any) => x.name), series: [{ name: "Actual", data: data.sites.map((x: any) => x.actual) }, { name: "Forecast", data: data.sites.map((x: any) => x.forecast) }] }} /></>}
        {tab === "Inverters" && <><p className="mb-4 text-sm text-soft">Serra Azul example. The output ratio compares a unit with what its matched neighbours show under the same sun.</p>
          <div className="grid gap-3 sm:grid-cols-3">{data.inverters.map(([id, r, note]: any) => <div key={id} className="rounded-lg border border-line p-3"><p className="flex justify-between font-semibold">{id}<span className="text-sm">{r < 0.8 ? "⚠ Check" : r < 0.95 ? "Watch" : "✓ Good"}</span></p><p className="mt-1 text-2xl font-semibold">{r.toFixed(3)}</p><div className="mt-2 h-2 rounded-full bg-page"><div className="h-2 rounded-full bg-[#257de0]" style={{ width: `${r * 100}%` }} /></div><p className="mt-2 text-sm text-soft">{note}</p></div>)}</div>
          <div className="mt-6"><Chart spec={{ type: "bars", line: true, title: "Unit and matched peer on a sample day", unit: "kW", labels: data.hours, series: [{ name: "Unit sample", data: data.unit }, { name: "Matched peer", data: data.peer }] }} /></div></>}
        {tab === "Strings" && <Chart spec={{ type: "bars", title: "String current against matching strings", unit: "A", labels: data.strings.map((x: any) => x[0]), series: [{ name: "Measured", data: data.strings.map((x: any) => x[1]) }, { name: "Matching strings", data: data.strings.map((x: any) => x[2]) }] }} />}
        {tab === "Weather" && <Chart spec={{ type: "bars", line: true, title: "Sunlight on the panels, sample day", unit: "W/m²", labels: data.hours, series: [{ name: "POA", data: data.poaDay }] }} />}
        {tab === "Work orders" && <DataTable columns={["Order", "Equipment", "Work", "Status", "Priority"]} rows={data.orders} />}
      </div>
    </div>
  );
}

const ALL: Record<string, (p: { data: any }) => ReactNode> = { triangle: Triangle, pr: PR, aging: Aging, temperature: Temperature, stack: Stack, trend: Trend, dashboard: Dashboard };
export default function Widget({ name, data }: { name: string; data: any }) {
  const W = ALL[name];
  return W ? <W data={data} /> : null;
}
