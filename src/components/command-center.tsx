"use client";

import {
  Activity,
  ArrowUpRight,
  Bot,
  Check,
  ChevronRight,
  Clock3,
  Droplets,
  HeartPulse,
  MapPin,
  PackageCheck,
  Radio,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  Waves,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  InvestigationResponseSchema,
  type InvestigationResponse,
  type Scenario,
} from "@/lib/emergency/schema";
import { OperationsPanels } from "@/components/operations-panels";

type CommandCenterProps = { scenario: Scenario };

const NAV = [
  { id: "overview", label: "Command centre", icon: <Activity size={16} /> },
  { id: "situation", label: "Situation", icon: <MapPin size={16} /> },
  { id: "supplies", label: "Supply picture", icon: <PackageCheck size={16} /> },
  { id: "map", label: "Operations map", icon: <Waves size={16} /> },
  { id: "workflow", label: "Agent workflow", icon: <Bot size={16} /> },
  { id: "allocation", label: "Allocation", icon: <Droplets size={16} /> },
  { id: "redteam", label: "Red Team", icon: <TriangleAlert size={16} /> },
  { id: "dispatch", label: "Dispatch", icon: <Radio size={16} /> },
];
const numberFormat = new Intl.NumberFormat("en-US");

function readErrorMessage(value: unknown): string | null {
  if (typeof value !== "object" || value === null || !("error" in value)) return null;
  const error = value.error;
  if (typeof error === "object" && error !== null && "message" in error) {
    return typeof error.message === "string" ? error.message : null;
  }
  return null;
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

function priorityLabel(priority: string): string {
  return priority === "critical" ? "Critical" : priority === "high" ? "High" : "Watch";
}

export function CommandCenter({ scenario }: CommandCenterProps) {
  const [investigation, setInvestigation] = useState<InvestigationResponse | null>(null);
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeId, setActiveId] = useState("overview");
  const clickLock = useRef(0);
  const selectSection = (id: string, at: number) => { clickLock.current = at; setActiveId(id); };

  // Scroll-spy: highlight the section nearest the top of the viewport.
  useEffect(() => {
    const onScroll = () => {
      if (clickLock.current && performance.now() - clickLock.current < 1200) return; // a nav click wins over smooth-scroll updates
      let current = "overview";
      for (const item of NAV) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 140) current = item.id;
      }
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = NAV[NAV.length - 1].id;
      setActiveId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const affectedPopulation = scenario.communities.reduce((total, item) => total + item.population, 0);
  const waterUnits = scenario.warehouses.reduce((total, item) => total + item.waterUnits, 0);
  const medicalKits = scenario.warehouses.reduce((total, item) => total + item.medicalKits, 0);
  const criticalCount = scenario.communities.filter((item) => item.urgency === "critical").length;

  async function launchInvestigation(): Promise<boolean> {
    setIsInvestigating(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioId: scenario.id }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(readErrorMessage(payload) ?? "The investigation could not be completed.");
      }
      const parsed = InvestigationResponseSchema.safeParse(payload);
      if (!parsed.success) throw new Error("The returned assessment did not pass validation. Please retry.");
      setInvestigation(parsed.data);
      return true;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The investigation could not be completed. Please retry.");
      return false;
    } finally {
      setIsInvestigating(false);
    }
  }

  return (
    <div className="app-shell" id="overview">
      <aside className="sidebar" aria-label="Primary navigation">
        <a className="brand" href="#overview" aria-label="RELIEFROUTER command centre">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-lockup"><strong>RELIEFROUTER</strong><small>Response intelligence</small></span>
        </a>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav">
          {NAV.map((item) => <a key={item.id} className={`side-nav-link ${activeId === item.id ? "active" : ""}`} href={`#${item.id}`} aria-current={activeId === item.id ? "location" : undefined} onClick={(e) => selectSection(item.id, e.timeStamp)}>{item.icon}<span>{item.label}</span>{activeId === item.id ? <i className="nav-indicator" /> : null}</a>)}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-scenario"><span className="sidebar-scenario-icon"><Waves size={15} /></span><div><small>ACTIVE SCENARIO</small><strong>Lower Koba flood</strong></div><span className="pulse-dot" aria-label="Scenario active" /></div>
        <div className="sidebar-footer"><span className="simulation-mini"><i /> SIMULATION MODE</span><span className="version-label">PHASE 02 · OPERATIONS</span></div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar-path"><span className="topbar-home-mark">R</span><strong className="topbar-product">RELIEFROUTER</strong><ChevronRight size={13} /><span>Operations</span><ChevronRight size={13} /><strong>Lower Koba</strong></div>
          <div className="topbar-right"><span className="topbar-environment"><i /> Fictional demo</span><span className="topbar-divider" /><span className="operator-avatar" aria-label="Operations desk">OD</span></div>
        </header>
        <nav className="mobile-nav" aria-label="Dashboard sections">
          {NAV.map((item) => <a key={item.id} href={`#${item.id}`} className={activeId === item.id ? "active" : ""} aria-current={activeId === item.id ? "location" : undefined} onClick={(e) => selectSection(item.id, e.timeStamp)}>{item.label}</a>)}
        </nav>

        <main className="main-content">
          <div className="page-heading">
            <div><div className="eyebrow"><i /> EMERGENCY OPERATIONS</div><h1>Command centre<span>.</span></h1><p className="page-subtitle">From disaster signals to coordinated action.</p></div>
            <div className="snapshot-block"><span className="snapshot-label"><Clock3 size={13} /> SCENARIO SNAPSHOT</span><strong>{scenario.snapshot}</strong><span>Fictional demonstration data</span></div>
          </div>

          <section className="incident-banner" aria-label="Active emergency scenario">
            <div className="incident-status"><i /> ACTIVE SCENARIO</div>
            <div className="incident-copy"><span className="incident-kicker">LOWER KOBA DISTRICT <i>·</i> FLOOD RESPONSE</span><h2>{scenario.title}</h2><p>{scenario.overview}</p></div>
            <div className="incident-meta"><span>OPERATION</span><strong>LR–026–014</strong><small>Initial assessment</small></div>
            <div className="incident-watermark" aria-hidden="true"><Waves size={98} strokeWidth={0.7} /></div>
          </section>

          <section className="metrics-grid" aria-label="Emergency overview indicators">
            <MetricCard label="PEOPLE AFFECTED" value={numberFormat.format(affectedPopulation)} unit="people" icon={<Activity size={15} />} foot="Across 3 reporting communities" tone="neutral" />
            <MetricCard label="COMMUNITY PRIORITY" value={String(criticalCount)} unit="critical" icon={<TriangleAlert size={15} />} foot="2 additional communities monitored" tone="amber" />
            <MetricCard label="WATER RUNWAY" value="1.2" unit="days" icon={<Droplets size={15} />} foot="Lowest reported community supply" tone="red" />
            <MetricCard label="WAREHOUSE NETWORK" value="2" unit="locations" icon={<PackageCheck size={15} />} foot="1 operational · 1 limited" tone="green" />
          </section>

          <div className="dashboard-grid">
            <div className="primary-column">
              <section className="panel situation-panel" id="situation">
                <PanelHeading number="01" kicker="FIELD PICTURE" title="Situation overview"><span className="source-tag"><i /> SIMULATED INPUT</span></PanelHeading>
                <div className="situation-content">
                  <div className="schematic-map">
                    <div className="map-topline"><span><MapPin size={13} /> LOWER KOBA BASIN</span><span>SCHEMATIC · NOT TO SCALE</span></div>
                    <div className="map-plot" role="img" aria-label="Schematic of three affected fictional communities connected by the Koba River">
                      <svg viewBox="0 0 620 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                        <path className="map-river-shadow" d="M340 -20 C285 25 390 68 316 104 C257 132 298 166 218 194 C184 207 196 230 142 270" />
                        <path className="map-river" d="M340 -20 C285 25 390 68 316 104 C257 132 298 166 218 194 C184 207 196 230 142 270" />
                        <path className="map-route" d="M72 55 C166 57 232 92 310 112 C387 131 456 86 550 70" />
                        <path className="map-route map-route-secondary" d="M94 196 C180 173 232 157 310 112 C368 77 439 161 535 185" />
                        <path className="map-contour" d="M35 110 C123 76 160 117 231 78 S372 46 433 62 S535 31 612 51" />
                        <path className="map-contour" d="M8 160 C79 131 154 166 216 139 S356 95 408 117 S522 99 611 128" />
                        <circle className="map-incident-ring" cx="315" cy="112" r="22" /><circle className="map-incident-core" cx="315" cy="112" r="5" />
                        <circle className="map-node node-critical" cx="132" cy="76" r="6" /><circle className="map-node node-high" cx="471" cy="158" r="6" /><circle className="map-node node-watch" cx="520" cy="70" r="6" />
                        <text className="map-river-label" x="349" y="147" transform="rotate(-31 349 147)">KOBA RIVER</text>
                      </svg>
                      <span className="map-place place-mavuno"><i /> Mavuno Crossing</span><span className="map-place place-reka"><i /> Reka Flats</span><span className="map-place place-nyota"><i /> Nyota Bend</span><span className="map-event-label">REPORTED OVERFLOW</span>
                    </div>
                    <div className="map-legend"><span><i className="legend-critical" /> Critical</span><span><i className="legend-high" /> High</span><span><i className="legend-watch" /> Watch</span><span className="map-legend-right">Location geometry is illustrative</span></div>
                  </div>
                  <div className="situation-facts">
                    <FactBlock label="EVENT TYPE" value={scenario.event} note="Signal provided in the fictional scenario" />
                    <FactBlock label="FIELD COVERAGE" value="3 of 3 communities" note="Initial reports received · verification pending" />
                    <FactBlock label="ACCESS CONSTRAINT" value="South road reported flooded" note="From Mavuno field note; route status unconfirmed" alert />
                  </div>
                </div>
              </section>

              <section className="panel community-panel">
                <PanelHeading number="02" kicker="AFFECTED COMMUNITIES" title="Needs at a glance"><span className="table-count">03 LOCATIONS</span></PanelHeading>
                <div className="table-scroll"><table className="community-table"><thead><tr><th scope="col">COMMUNITY</th><th scope="col">PEOPLE</th><th scope="col">WATER RUNWAY</th><th scope="col">MEDICAL KITS</th><th scope="col">REPORTED URGENCY</th></tr></thead><tbody>
                  {scenario.communities.map((community) => <tr key={community.id}>
                    <td><span className="community-name">{community.name}</span><span className="community-note">{community.fieldNote}</span></td>
                    <td className="numeric-cell">{numberFormat.format(community.population)}</td>
                    <td><span className={`runway-value ${community.urgency === "critical" ? "runway-critical" : ""}`}>{community.waterRunwayDays.toFixed(1)} <small>days</small></span></td>
                    <td className="numeric-cell">{community.medicalKitsRequested.toString().padStart(2, "0")} <small>requested</small></td>
                    <td><span className={`urgency-pill urgency-${community.urgency}`}><i />{community.urgency}</span></td>
                  </tr>)}
                </tbody></table></div>
                <div className="table-footnote"><TriangleAlert size={13} /> Needs and access reports are simulated and not independently verified.</div>
              </section>

              <AssessmentPanel investigation={investigation} scenario={scenario} />
            </div>

            <aside className="secondary-column" aria-label="Investigation and resource summary">
              <section className="investigation-card" aria-labelledby="investigation-title">
                <div className="investigation-orbit" aria-hidden="true"><i /><i /><i /></div>
                <div className="investigation-heading"><span className="agent-icon"><Bot size={18} /></span><span className="agent-label">GEMINI INVESTIGATION</span></div>
                <h2 id="investigation-title">Move from signals to clarity.</h2>
                <p>Review the fictional situation snapshot and surface priorities, risk signals and critical information gaps.</p>
                <button className="investigate-button" type="button" onClick={() => { void launchInvestigation(); }} disabled={isInvestigating}>
                  {isInvestigating ? <><RefreshCw className="spin-icon" size={16} /> Investigating scenario…</> : investigation ? <>Run investigation again <ArrowUpRight size={16} /></> : <>Start emergency assessment <ArrowUpRight size={16} /></>}
                </button>
                <div className="investigation-assurance"><Check size={12} /> No live sources · no dispatch actions</div>
                {errorMessage ? <p className="request-error" role="alert">{errorMessage}</p> : null}
              </section>

              <section className="panel resource-panel" id="supplies">
                <PanelHeading number="03" kicker="AVAILABLE RESOURCES" title="Supply picture"><span className="resource-mark"><PackageCheck size={16} /></span></PanelHeading>
                <div className="stock-summary"><StockStat icon={<Droplets size={15} />} value={numberFormat.format(waterUnits)} label="water units" /><span className="stock-separator" /><StockStat icon={<HeartPulse size={15} />} value={numberFormat.format(medicalKits)} label="medical kits" /></div>
                <div className="warehouse-list">{scenario.warehouses.map((warehouse) => <div className="warehouse-row" key={warehouse.id}>
                  <div className="warehouse-title"><i className={`warehouse-status status-${warehouse.status}`} /><strong>{warehouse.name}</strong><span className={`warehouse-state state-${warehouse.status}`}>{warehouse.status}</span></div>
                  <div className="warehouse-stockline"><span><Droplets size={12} /> {numberFormat.format(warehouse.waterUnits)} water</span><span><HeartPulse size={12} /> {warehouse.medicalKits} medical</span></div>
                </div>)}</div>
                <div className="resource-note">Reported stock only · counts not verified · see the deterministic allocation below.</div>
              </section>

              <section className="panel signal-panel">
                <PanelHeading number="04" kicker="CRITICAL SIGNALS" title="Needs attention"><span className="signal-count">02</span></PanelHeading>
                <div className="signal-list">
                  <SignalRow tone="red" icon={<Droplets size={14} />} title="Short water runway" note="Mavuno report: 1.2 days remaining" />
                  <SignalRow tone="amber" icon={<MapPin size={14} />} title="Access status unclear" note="South road reported flooded" />
                </div>
                <div className="signal-footnote">Signals summarize scenario inputs; verify before operational use.</div>
              </section>

              <ActivityPanel investigation={investigation} isInvestigating={isInvestigating} />
            </aside>
          </div>
          <OperationsPanels onInvestigate={launchInvestigation} />
          <footer className="page-footer"><span><b>R</b> RELIEFROUTER <i /> From disaster signals to coordinated action.</span><span>HUMANITARIAN RESPONSE INTELLIGENCE <b>·</b> PHASE 02</span></footer>
        </main>
      </div>
    </div>
  );
}

function MetricCard({ label, value, unit, icon, foot, tone }: { label: string; value: string; unit: string; icon: React.ReactNode; foot: string; tone: "neutral" | "amber" | "red" | "green" }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon ${tone}-icon`}>{icon}</span></div><div className="metric-value">{value}<span className="metric-unit"> {unit}</span></div><div className="metric-foot"><i className={`foot-dot ${tone}-dot`} />{foot}</div></article>;
}

function PanelHeading({ number, kicker, title, children }: { number: string; kicker: string; title: string; children?: React.ReactNode }) {
  return <div className="panel-heading"><div><div className="section-kicker">{number} / {kicker}</div><h2>{title}</h2></div>{children}</div>;
}

function FactBlock({ label, value, note, alert = false }: { label: string; value: string; note: string; alert?: boolean }) {
  return <div className={`fact-block ${alert ? "fact-alert" : ""}`}><span className="fact-label">{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

function StockStat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return <div className="stock-stat">{icon}<strong>{value}</strong><span>{label}</span></div>;
}

function SignalRow({ tone, icon, title, note }: { tone: "red" | "amber"; icon: React.ReactNode; title: string; note: string }) {
  return <div className="signal-row"><span className={`signal-icon signal-icon-${tone}`}>{icon}</span><span><strong>{title}</strong><small>{note}</small></span><ChevronRight size={14} /></div>;
}

function AssessmentPanel({ investigation, scenario }: { investigation: InvestigationResponse | null; scenario: Scenario }) {
  if (!investigation) return <section className="panel assessment-empty" aria-labelledby="assessment-title"><span className="assessment-empty-icon"><Sparkles size={17} /></span><div><div className="section-kicker">05 / AI-GENERATED DECISION SUPPORT</div><h2 id="assessment-title">Assessment will appear here</h2><p>Launch an investigation to receive a structured analysis of the supplied scenario.</p></div><span className="empty-source-badge">NO RUN YET</span></section>;
  const { assessment, provenance } = investigation;
  const communityNames = new Map(scenario.communities.map((community) => [community.id, community.name]));
  return <section className="panel assessment-panel" aria-labelledby="assessment-title" aria-live="polite">
    <PanelHeading number="05" kicker="AI-GENERATED DECISION SUPPORT" title="Investigation assessment"><span className="assessment-confidence">{assessment.confidence} confidence</span></PanelHeading>
    <p className="assessment-summary">{assessment.summary}</p>
    <div className="assessment-columns">
      <div><h3>Community priority review</h3><ol className="priority-list">{assessment.communityPriorities.map((item, index) => <li key={item.communityId}><span className="priority-index">0{index + 1}</span><span className={`priority-level priority-${item.priority}`}>{priorityLabel(item.priority)}</span><span className="priority-detail"><strong>{communityNames.get(item.communityId) ?? "Unknown community"}</strong>{item.rationale}</span></li>)}</ol></div>
      <div><h3>Risk signals</h3><ul className="assessment-risk-list">{assessment.riskSignals.map((item) => <li key={`${item.title}-${item.detail}`}><i className={`risk-marker risk-${item.severity}`} /><span><strong>{item.title}</strong><small>{item.detail}</small></span></li>)}</ul></div>
    </div>
    <div className="assessment-columns assessment-lower-columns">
      <div><h3>Recommended checks</h3><ul className="check-list">{assessment.recommendedChecks.map((item) => <li key={item}>{item}</li>)}</ul></div>
      <div><h3>Information gaps</h3><ul className="gap-list">{assessment.informationGaps.map((item) => <li key={item}>{item}</li>)}</ul></div>
    </div>
    <div className="assessment-provenance"><span><i /> {provenance.note}</span><span>{provenance.model} <i /> {formatTime(provenance.generatedAt)}</span></div>
  </section>;
}

function ActivityPanel({ investigation, isInvestigating }: { investigation: InvestigationResponse | null; isInvestigating: boolean }) {
  return <section className="panel activity-panel" id="activity"><PanelHeading number="06" kicker="RECENT AGENT ACTIVITY" title="Investigation log">{investigation ? <i className="activity-live-dot" aria-label="Activity recorded" /> : null}</PanelHeading>
    {isInvestigating ? <div className="activity-entry activity-pending"><span className="activity-marker"><RefreshCw className="spin-icon" size={13} /></span><span><strong>Scenario investigation running</strong><small>Gemini is analyzing the provided snapshot</small></span><span className="activity-time">NOW</span></div> : investigation ? <div className="activity-entry"><span className="activity-marker"><Check size={13} /></span><span><strong>Scenario assessment completed</strong><small>Structured output validated · no external sources</small></span><span className="activity-time">{formatTime(investigation.provenance.generatedAt)}</span></div> : <div className="activity-empty"><i /><div><strong>No investigations yet</strong><span>Completed agent runs will be recorded here.</span></div></div>}
    <div className="activity-disclaimer"><Bot size={13} /> Activity appears only after a real investigation request.</div>
  </section>;
}
