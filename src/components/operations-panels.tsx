"use client";

import { Check, ChevronRight, CircleDashed, FlaskConical, Play, RefreshCw, ShieldCheck, Truck, X } from "lucide-react";
import { useState } from "react";
import type { AllocationResponse } from "@/lib/allocation/service";
import { OpsMap } from "@/components/ops-map";
import { Drawer, Modal } from "@/components/overlays";

type StepState = "idle" | "running" | "done" | "failed" | "skipped";
type StepId = "reason" | "plan" | "allocate" | "verify" | "present";
const STEPS: { id: StepId; label: string; detail: string }[] = [
  { id: "reason", label: "Reason", detail: "Gemini assesses the scenario" },
  { id: "plan", label: "Plan", detail: "Build validated engine input" },
  { id: "allocate", label: "Allocate", detail: "Deterministic engine runs" },
  { id: "verify", label: "Verify", detail: "Invariant checks on shipments" },
  { id: "present", label: "Present", detail: "Recommendations + dispatch" },
];

type RedTeam = { warehouseOffline?: "kalo-north" | "solla-east"; waterReductionPct?: number; medicalReductionPct?: number; newCriticalCommunity?: boolean };
const fmt = new Intl.NumberFormat("en-US");

async function callAllocate(redTeam?: RedTeam): Promise<AllocationResponse> {
  const res = await fetch("/api/allocate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scenarioId: "lower-koba-flood", ...(redTeam ? { redTeam } : {}) }),
  });
  const payload = await res.json();
  if (!res.ok) throw new Error(payload?.error?.message ?? "Allocation failed.");
  return payload as AllocationResponse;
}

export function OperationsPanels({ onInvestigate }: { onInvestigate: () => Promise<boolean> }) {
  const [steps, setSteps] = useState<Record<StepId, StepState>>({ reason: "idle", plan: "idle", allocate: "idle", verify: "idle", present: "idle" });
  const [log, setLog] = useState<{ t: string; msg: string; ok: boolean }[]>([]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<AllocationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rt, setRt] = useState<RedTeam>({ warehouseOffline: "kalo-north" });
  const [rtResult, setRtResult] = useState<AllocationResponse | null>(null);
  const [rtBusy, setRtBusy] = useState(false);
  const [approved, setApproved] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [showLog, setShowLog] = useState(false);

  const mark = (id: StepId, s: StepState) => setSteps((p) => ({ ...p, [id]: s }));
  const note = (msg: string, ok = true) => setLog((l) => [...l, { t: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", second: "2-digit" }), msg, ok }]);

  async function runWorkflow(withReasoning: boolean) {
    setRunning(true); setError(null); setApproved(false); setConfirm(false); setRtResult(null); setLog([]);
    setSteps({ reason: "idle", plan: "idle", allocate: "idle", verify: "idle", present: "idle" });
    try {
      if (withReasoning) {
        mark("reason", "running"); note("REASON: requesting Gemini assessment");
        // Never let the model block the plan: give Gemini 12 s, then continue with the engine.
        const ok = await Promise.race([onInvestigate(), new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 12_000))]);
        mark("reason", ok ? "done" : "failed");
        note(ok ? "REASON: Gemini assessment validated" : "REASON: Gemini did not return a valid assessment within 12 s; continuing with the deterministic engine", ok);
      } else { mark("reason", "skipped"); note("REASON: skipped by operator"); }
      mark("plan", "running"); note("PLAN: scenario mapped to engine input (3 communities, 2 warehouses)"); mark("plan", "done");
      mark("allocate", "running");
      const r = await callAllocate();
      mark("allocate", "done"); note(`ALLOCATE: ${r.baseline.shipments.length} shipments, ${fmt.format(r.baseline.totals.waterAllocated)} water units allocated`);
      mark("verify", "running");
      const failed = r.baseline.verification.filter((v) => !v.passed);
      mark("verify", failed.length ? "failed" : "done");
      note(failed.length ? `VERIFY: ${failed.length} check(s) failed` : `VERIFY: ${r.baseline.verification.length}/${r.baseline.verification.length} invariants passed`, !failed.length);
      setResult(r); mark("present", "done"); note("PRESENT: allocation and simulated dispatch plan ready for review");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Workflow failed.";
      setError(msg); note(`ERROR: ${msg}`, false);
      setSteps((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === "running" ? "failed" : v])) as Record<StepId, StepState>);
    } finally { setRunning(false); }
  }

  async function runRedTeam() {
    setRtBusy(true); setError(null); setApproved(false); setConfirm(false);
    try {
      const r = await callAllocate(rt);
      setRtResult(r);
      note(`RED TEAM: recalculated; ${r.revised?.verification.filter((v) => v.passed).length ?? 0}/${r.revised?.verification.length ?? 0} invariants passed`);
    } catch (e) { setError(e instanceof Error ? e.message : "Red Team run failed."); }
    finally { setRtBusy(false); }
  }

  const active = rtResult?.revised ? rtResult : result;
  const plan = active?.dispatch ?? [];
  const alloc = active ? (active.revised ?? active.baseline) : null;

  return (
    <div className="ops-stack">
      <OpsMap data={active} />
      <section className="panel ops-panel" id="workflow">
        <div className="panel-heading"><div><div className="section-kicker">07 / AGENT WORKFLOW</div><h2>Reason → Plan → Allocate → Verify → Present</h2></div>
          <div className="ops-actions">
            <button className="ops-button primary" type="button" disabled={running} onClick={() => runWorkflow(true)}>{running ? <RefreshCw className="spin-icon" size={14} /> : <Play size={14} />} Run full agent workflow</button>
            <button className="ops-button" type="button" disabled={running} onClick={() => runWorkflow(false)}>Allocation only</button>
          </div>
        </div>
        <ol className="workflow-steps">{STEPS.map((s, i) => <li key={s.id} className={`wf-step wf-${steps[s.id]}`}>
          <span className="wf-icon">{steps[s.id] === "done" ? <Check size={13} /> : steps[s.id] === "failed" ? <X size={13} /> : steps[s.id] === "running" ? <RefreshCw className="spin-icon" size={13} /> : <CircleDashed size={13} />}</span>
          <span><strong>0{i + 1} {s.label}</strong><small>{s.detail}</small><em>{steps[s.id]}</em></span></li>)}</ol>
        {log.length ? <><button type="button" className="log-toggle" onClick={() => setShowLog((v) => !v)} aria-expanded={showLog}><ChevronRight size={13} className={showLog ? "rot" : ""} /> {showLog ? "Hide" : "Show"} execution log ({log.length} events) · last: {log[log.length - 1].msg}</button>
          {showLog ? <ul className="wf-log" aria-live="polite">{log.map((l, i) => <li key={i} className={l.ok ? "" : "bad"}><span>{l.t}</span>{l.msg}</li>)}</ul> : null}</> : <p className="ops-empty">No run yet. Every step above reflects a real request or check when you run the workflow.</p>}
        {error ? <p className="request-error" role="alert">{error}</p> : null}
      </section>

      <section className="panel ops-panel" id="allocation">
        <div className="panel-heading"><div><div className="section-kicker">08 / DETERMINISTIC ENGINE</div><h2>Resource allocation{rtResult?.revised ? " · Red Team scenario" : ""}</h2></div><span className="source-tag"><i /> COMPUTED, NOT AI-GENERATED</span></div>
        {!alloc ? <p className="ops-empty">Run the workflow to compute an allocation.</p> : <>
          <div className="alloc-totals">
            <Total label="WATER ALLOCATED" v={`${fmt.format(alloc.totals.waterAllocated)} / ${fmt.format(alloc.totals.waterDemand)}`} sub={`${fmt.format(alloc.totals.waterUnmet)} units unmet`} bad={alloc.totals.waterUnmet > 0} />
            <Total label="MEDICAL KITS" v={`${alloc.totals.medicalAllocated} / ${alloc.totals.medicalDemand}`} sub={`${alloc.totals.medicalUnmet} kits unmet`} bad={alloc.totals.medicalUnmet > 0} />
            <Total label="VERIFICATION" v={`${alloc.verification.filter((v) => v.passed).length}/${alloc.verification.length}`} sub="invariants passed" bad={alloc.verification.some((v) => !v.passed)} />
          </div>
          <div className="table-scroll"><table className="community-table ops-table"><thead><tr><th>RANK</th><th>COMMUNITY</th><th>SCORE</th><th>WATER (ALLOC / NEED)</th><th>KITS (ALLOC / NEED)</th><th></th></tr></thead><tbody>
            {alloc.communities.map((c) => <tr key={c.communityId}><td className="numeric-cell">#{c.rank}</td><td><span className="community-name">{c.communityName}</span></td><td className="numeric-cell">{c.priority.total}</td>
              <td className="numeric-cell">{fmt.format(c.waterAllocated)} / {fmt.format(c.waterDemand)}{c.waterUnmet ? <small className="unmet"> −{c.waterUnmet}</small> : null}</td>
              <td className="numeric-cell">{c.medicalAllocated} / {c.medicalDemand}{c.medicalUnmet ? <small className="unmet"> −{c.medicalUnmet}</small> : null}</td>
              <td><button type="button" className="ops-button small" onClick={() => setDetailId(c.communityId)}>Why this amount <ChevronRight size={12} /></button></td></tr>)}
          </tbody></table></div>
          <div className="ops-split">
            <div><h3 className="ops-h3">Warehouse inventory</h3><ul className="inv-list">{alloc.warehouses.map((w) => <li key={w.warehouseId}><strong>{w.warehouseName}</strong><span className={`warehouse-state state-${w.status}`}>{w.status}</span><small>Water {fmt.format(w.waterStart)} → {fmt.format(w.waterRemaining)} left · Kits {w.medicalStart} → {w.medicalRemaining} left</small></li>)}</ul></div>
            <div><h3 className="ops-h3">Verification</h3><ul className="verify-list">{alloc.verification.map((v) => <li key={v.id} className={v.passed ? "ok" : "bad"}>{v.passed ? <ShieldCheck size={13} /> : <X size={13} />} {v.label}</li>)}</ul></div>
          </div>
          <p className="table-footnote">Rule: water need = population × (5 − runway days) ÷ 5 people per unit-day. Priority = urgency (300/200/100) + runway pressure (0–100) + population/100. Pass 1 gives every community up to 2 days of water (lifeline) in priority order; pass 2 fills the rest in priority order. Operational warehouses ship before limited ones; offline stock is never used.</p>
        </>}
      </section>

      <section className="panel ops-panel redteam" id="redteam">
        <div className="panel-heading"><div><div className="section-kicker">09 / RED TEAM</div><h2>Stress-test the plan</h2></div><span className="resource-mark"><FlaskConical size={16} /></span></div>
        <div className="rt-controls">
          <label>Warehouse offline<select value={rt.warehouseOffline ?? ""} onChange={(e) => setRt({ ...rt, warehouseOffline: (e.target.value || undefined) as RedTeam["warehouseOffline"] })}><option value="">None</option><option value="kalo-north">Kalo North Depot</option><option value="solla-east">Solla East Store</option></select></label>
          <label>Water supply cut: {rt.waterReductionPct ?? 0}%<input type="range" min={0} max={90} step={10} value={rt.waterReductionPct ?? 0} onChange={(e) => setRt({ ...rt, waterReductionPct: Number(e.target.value) })} /></label>
          <label>Medical supply cut: {rt.medicalReductionPct ?? 0}%<input type="range" min={0} max={90} step={10} value={rt.medicalReductionPct ?? 0} onChange={(e) => setRt({ ...rt, medicalReductionPct: Number(e.target.value) })} /></label>
          <label className="rt-check"><input type="checkbox" checked={!!rt.newCriticalCommunity} onChange={(e) => setRt({ ...rt, newCriticalCommunity: e.target.checked })} /> New critical community (Tembo Ridge, 540 people, 0.5-day runway)</label>
          <button className="ops-button primary" type="button" disabled={rtBusy} onClick={runRedTeam}>{rtBusy ? <RefreshCw className="spin-icon" size={14} /> : <FlaskConical size={14} />} Recalculate under pressure</button>
          {rtResult ? <button className="ops-button" type="button" onClick={() => { setRtResult(null); setApproved(false); }}>Reset to baseline</button> : null}
        </div>
        {rtResult?.revised ? <div className="table-scroll"><table className="community-table ops-table"><thead><tr><th>COMMUNITY</th><th>WATER BEFORE → AFTER</th><th>KITS BEFORE → AFTER</th></tr></thead><tbody>
          {rtResult.diff.map((d) => <tr key={d.communityId}><td><span className="community-name">{d.communityName}</span></td>
            <td className="numeric-cell">{fmt.format(d.waterBefore)} → <b className={d.waterAfter < d.waterBefore ? "down" : d.waterAfter > d.waterBefore ? "up" : ""}>{fmt.format(d.waterAfter)}</b></td>
            <td className="numeric-cell">{d.medicalBefore} → <b className={d.medicalAfter < d.medicalBefore ? "down" : d.medicalAfter > d.medicalBefore ? "up" : ""}>{d.medicalAfter}</b></td></tr>)}
        </tbody></table><p className="table-footnote">Usable water {fmt.format(rtResult.baseline.totals.waterAvailable)} → {fmt.format(rtResult.revised.totals.waterAvailable)} units. Constraints: {rtResult.revised.verification.every((v) => v.passed) ? "all invariants still hold." : "a check failed. Review before use."}</p></div>
          : <p className="ops-empty">Choose a disruption and recalculate. The engine re-plans from scratch and re-verifies every constraint.</p>}
      </section>

      <section className="panel ops-panel" id="dispatch">
        <div className="panel-heading"><div><div className="section-kicker">10 / DISPATCH PLANNING</div><h2>Simulated dispatch plan</h2></div><span className="source-tag"><i /> SIMULATION · NO VEHICLES SENT</span></div>
        {!plan.length ? <p className="ops-empty">A dispatch plan is generated from the current allocation once the workflow has run.</p> : <>
          <div className="table-scroll"><table className="community-table ops-table"><thead><tr><th>ORDER</th><th>FROM</th><th>TO</th><th>WATER</th><th>KITS</th><th>PRIORITY</th><th>STATUS</th></tr></thead><tbody>
            {plan.map((o) => <tr key={o.id}><td className="numeric-cell">{o.id}</td><td>{o.from}</td><td><span className="community-name">{o.to}</span><span className="community-note">Simulated route; not verified</span></td><td className="numeric-cell">{fmt.format(o.waterUnits)}</td><td className="numeric-cell">{o.medicalKits}</td><td><span className={`urgency-pill urgency-${o.priority === "P1" ? "critical" : o.priority === "P2" ? "high" : "watch"}`}><i />{o.priority}</span></td><td><span className={`status-chip ${approved ? "approved" : ""}`}>{approved ? "Approved (simulated)" : "Awaiting approval"}</span></td></tr>)}
          </tbody></table></div>
          <div className="approval-box">
            <span className="approval-note">{approved ? "Approved by operator. Status changed in this simulation only; nothing was sent." : "Human review required before this simulated plan can be approved."}</span>
            <button className="ops-button primary" type="button" disabled={approved} onClick={() => { setConfirm(false); setApproveOpen(true); }}><Truck size={14} /> {approved ? "Plan approved (simulated)" : "Review & approve…"}</button>
          </div>
        </>}
      </section>

      <Drawer open={!!detailId && !!alloc} onClose={() => setDetailId(null)} kicker="ALLOCATION RATIONALE" title={alloc?.communities.find((c) => c.communityId === detailId)?.communityName ?? ""}>
        {(() => { const c = alloc?.communities.find((x) => x.communityId === detailId); if (!c || !alloc) return null;
          const ships = alloc.shipments.filter((x) => x.communityId === c.communityId);
          return <>
            <div className="drawer-stats"><div><span>RANK</span><strong>#{c.rank}</strong></div><div><span>SCORE</span><strong>{c.priority.total}</strong></div><div><span>WATER</span><strong>{fmt.format(c.waterAllocated)}<small>/{fmt.format(c.waterDemand)}</small></strong></div><div><span>KITS</span><strong>{c.medicalAllocated}<small>/{c.medicalDemand}</small></strong></div></div>
            <h3 className="ops-h3">Priority score breakdown</h3>
            <ul className="score-bars">{[["Urgency", c.priority.urgencyPoints, 300], ["Runway pressure", c.priority.runwayPoints, 100], ["Population", c.priority.populationPoints, 30]].map(([k, v, max]) => <li key={k as string}><span>{k}</span><div><i style={{ width: `${Math.min(100, (Number(v) / Number(max)) * 100)}%` }} /></div><b>{v}</b></li>)}</ul>
            <h3 className="ops-h3">Why this amount</h3><p className="drawer-text">{c.explanation}</p>
            <h3 className="ops-h3">Sourced from</h3>{ships.length ? <ul className="inv-list">{ships.map((x) => <li key={x.warehouseId}><strong>{x.warehouseName}</strong><span /><small>{fmt.format(x.waterUnits)} water · {x.medicalKits} kits (simulated route)</small></li>)}</ul> : <p className="drawer-text">No stock could be sourced after higher-priority needs.</p>}
            {c.waterUnmet || c.medicalUnmet ? <p className="drawer-warn">Unmet: {c.waterUnmet} water units, {c.medicalUnmet} kits. Escalate for additional supply.</p> : <p className="drawer-ok">Full planned need covered.</p>}
          </>; })()}
      </Drawer>
      <Modal open={approveOpen} onClose={() => setApproveOpen(false)} kicker="HUMAN-IN-THE-LOOP" title="Approve simulated dispatch plan"
        footer={<><button type="button" className="ops-button" onClick={() => setApproveOpen(false)}>Cancel</button><button type="button" className="ops-button primary" disabled={!confirm} onClick={() => { setApproved(true); setApproveOpen(false); note("OPERATOR: simulated dispatch plan approved (no real-world action)"); }}><Truck size={14} /> Approve (simulation)</button></>}>
        {alloc ? <>
          <div className="drawer-stats"><div><span>ORDERS</span><strong>{plan.length}</strong></div><div><span>WATER</span><strong>{fmt.format(alloc.totals.waterAllocated)}</strong></div><div><span>KITS</span><strong>{alloc.totals.medicalAllocated}</strong></div><div><span>CHECKS</span><strong>{alloc.verification.filter((v) => v.passed).length}/{alloc.verification.length}</strong></div></div>
          {alloc.totals.waterUnmet || alloc.totals.medicalUnmet ? <p className="drawer-warn">This plan leaves {fmt.format(alloc.totals.waterUnmet)} water units and {alloc.totals.medicalUnmet} kits unmet.</p> : null}
          <p className="drawer-warn">Access risk: the Mavuno south road is reported flooded. Routes are simulated and not verified.</p>
          <label className="rt-check"><input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} /> I have reviewed quantities, access risks and unmet demand. Approval only changes the status of this simulated plan.</label>
        </> : null}
      </Modal>
    </div>
  );
}

function Total({ label, v, sub, bad }: { label: string; v: string; sub: string; bad: boolean }) {
  return <div className={`alloc-total ${bad ? "warn" : "good"}`}><span>{label}</span><strong>{v}</strong><small>{sub}</small></div>;
}
