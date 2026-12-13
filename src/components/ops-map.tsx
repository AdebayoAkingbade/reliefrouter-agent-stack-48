"use client";

import { useEffect, useState } from "react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AllocationResponse } from "@/lib/allocation/service";
import { FIELD_FEED, MAP_NODES, RIVER_GAUGE } from "@/lib/emergency/telemetry";

const NAMES: Record<string, string> = { mavuno: "Mavuno Crossing", reka: "Reka Flats", nyota: "Nyota Bend", tembo: "Tembo Ridge", "kalo-north": "Kalo North Depot", "solla-east": "Solla East Store" };

function UtcClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { const tick = () => setNow(new Date()); const first = setTimeout(tick, 0); const id = setInterval(tick, 1000); return () => { clearTimeout(first); clearInterval(id); }; }, []);
  return <span className="ops-clock">{now ? now.toISOString().slice(11, 19) : "--:--:--"} <small>UTC</small></span>;
}

export function OpsMap({ data }: { data: AllocationResponse | null }) {
  const [hover, setHover] = useState<string | null>(null);
  const alloc = data ? (data.revised ?? data.baseline) : null;
  const offline = new Set(alloc?.warehouses.filter((w) => w.status === "offline").map((w) => w.warehouseId));
  const present = new Set(["mavuno", "reka", "nyota", "kalo-north", "solla-east", ...(alloc?.communities.map((c) => c.communityId) ?? [])]);
  const byCommunity = new Map(alloc?.communities.map((c) => [c.communityId, c]));
  const routes = (alloc?.shipments ?? []).filter((s) => s.waterUnits + s.medicalKits > 0);
  const last = RIVER_GAUGE.readings[RIVER_GAUGE.readings.length - 1];

  return (
    <section className="panel ops-map-panel" id="map">
      <div className="panel-heading"><div><div className="section-kicker">06 / LIVE OPERATIONS PICTURE</div><h2>Lower Koba operations map</h2></div>
        <div className="ops-map-head"><span className="source-tag"><i /> SIMULATED TELEMETRY</span><UtcClock /></div></div>
      <div className="ops-map-grid">
        <div className="ops-map" role="img" aria-label="Schematic operations map with warehouses, communities and planned routes">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs><radialGradient id="glow"><stop offset="0%" stopColor="#d4ad70" stopOpacity=".35" /><stop offset="100%" stopColor="#d4ad70" stopOpacity="0" /></radialGradient></defs>
            {Array.from({ length: 9 }).map((_, i) => <line key={`h${i}`} x1="0" x2="100" y1={i * 12.5} y2={i * 12.5} className="grid-line" />)}
            {Array.from({ length: 9 }).map((_, i) => <line key={`v${i}`} y1="0" y2="100" x1={i * 12.5} x2={i * 12.5} className="grid-line" />)}
            <path className="ops-river" d="M58 -2 C48 18 66 30 52 44 C40 56 48 66 34 78 C28 84 30 92 22 104" />
            <circle cx="47" cy="50" r="12" fill="url(#glow)" />
            {routes.map((s, i) => { const a = MAP_NODES[s.warehouseId], b = MAP_NODES[s.communityId]; if (!a || !b) return null;
              const mx = (a.x + b.x) / 2 + (i % 2 ? 6 : -6), my = (a.y + b.y) / 2 - 6;
              return <path key={`${s.warehouseId}-${s.communityId}`} className="ops-route" d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`} />; })}
          </svg>
          {Object.entries(MAP_NODES).filter(([id]) => present.has(id)).map(([id, n]) => {
            const c = byCommunity.get(id); const off = offline.has(id);
            const state = n.kind === "warehouse" ? (off ? "off" : "wh") : !c ? "idle" : c.waterUnmet === 0 && c.medicalUnmet === 0 ? "met" : c.waterAllocated > 0 ? "partial" : "unmet";
            return <button key={id} type="button" className={`ops-node node-${state} ${hover === id ? "is-hover" : ""}`} style={{ left: `${n.x}%`, top: `${n.y}%` }} onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(id)} onBlur={() => setHover(null)} aria-label={NAMES[id]}>
              <i /><span className="ops-node-label">{NAMES[id]}{off ? " · OFFLINE" : ""}</span>
              {hover === id ? <span className="ops-tip"><b>{NAMES[id]}</b><small>{n.coord}</small>
                {c ? <small>Water {c.waterAllocated}/{c.waterDemand} · Kits {c.medicalAllocated}/{c.medicalDemand} · Rank #{c.rank}</small> : null}
                {n.kind === "warehouse" ? <small>{off ? "Offline: ships nothing" : `Remaining: ${alloc?.warehouses.find((w) => w.warehouseId === id)?.waterRemaining ?? "–"} water`}</small> : null}</span> : null}
            </button>; })}
          <div className="ops-map-legend"><span><i className="l-met" /> Need met</span><span><i className="l-partial" /> Partly met</span><span><i className="l-unmet" /> Unmet</span><span><i className="l-wh" /> Warehouse</span><span>{routes.length ? `${routes.length} planned routes (simulated)` : "Run the workflow to plot routes"}</span></div>
        </div>
        <div className="ops-side">
          <div className="gauge-card">
            <div className="gauge-top"><span>RIVER GAUGE · KOBA-03</span><strong className={last.m > RIVER_GAUGE.floodStageM ? "hot" : ""}>{last.m.toFixed(2)} m</strong></div>
            <div className="gauge-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={RIVER_GAUGE.readings} margin={{ top: 6, right: 4, left: -28, bottom: 0 }}>
              <defs><linearGradient id="gaugeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#db7669" stopOpacity={0.45} /><stop offset="100%" stopColor="#db7669" stopOpacity={0} /></linearGradient></defs>
              <XAxis dataKey="t" tick={{ fill: "#616159", fontSize: 9 }} axisLine={false} tickLine={false} interval={2} />
              <YAxis domain={[2.5, 5.5]} tick={{ fill: "#616159", fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#171715", border: "1px solid #2b2b27", fontSize: 11 }} labelStyle={{ color: "#b7b5aa" }} formatter={(v) => [`${v} m`, "Level"]} />
              <ReferenceLine y={RIVER_GAUGE.floodStageM} stroke="#d4ad70" strokeDasharray="3 3" label={{ value: "flood stage", fill: "#d4ad70", fontSize: 9, position: "insideTopLeft" }} />
              <Area type="monotone" dataKey="m" stroke="#db7669" strokeWidth={1.6} fill="url(#gaugeFill)" />
            </AreaChart></ResponsiveContainer></div>
            <small className="gauge-foot">{RIVER_GAUGE.station} · {(last.m - RIVER_GAUGE.floodStageM).toFixed(2)} m above flood stage</small>
          </div>
          <div className="feed-card"><div className="gauge-top"><span>FIELD REPORT FEED</span><span className="feed-live"><i /> SIMULATED</span></div>
            <ul className="feed-list">{FIELD_FEED.map((f) => <li key={f.t + f.src} className={`feed-${f.tone}`}><span>{f.t}</span><div><b>{f.src}</b><small>{f.msg}</small></div></li>)}</ul></div>
        </div>
      </div>
    </section>
  );
}
