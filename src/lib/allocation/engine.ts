/**
 * RELIEFROUTER deterministic allocation engine.
 *
 * Authoritative quantities come only from this module. Gemini may explain the
 * result but never computes or changes it. Same input => same output.
 */

export type Urgency = "critical" | "high" | "watch";

export interface CommunityInput {
  id: string;
  name: string;
  population: number;
  waterRunwayDays: number;
  medicalKitsRequested: number;
  urgency: Urgency;
}

export interface WarehouseInput {
  id: string;
  name: string;
  waterUnits: number;
  medicalKits: number;
  status: "operational" | "limited" | "offline";
}

export interface AllocationInput {
  communities: CommunityInput[];
  warehouses: WarehouseInput[];
}

/** Transparent planning rules, shown in the UI and README. */
export const RULES = {
  targetCoverDays: 5, // plan water to cover each community to 5 days
  lifelineCoverDays: 2, // pass 1: everyone reaches 2 days of water before anyone is topped up
  peoplePerWaterUnitDay: 5, // 1 water unit serves 5 people for 1 day
  urgencyWeight: { critical: 300, high: 200, watch: 100 } as Record<Urgency, number>,
  runwayHorizonDays: 7, // runway beyond this adds no extra priority
} as const;

export interface PriorityBreakdown {
  urgencyPoints: number;
  runwayPoints: number;
  populationPoints: number;
  total: number;
}

export interface Shipment {
  warehouseId: string;
  warehouseName: string;
  communityId: string;
  communityName: string;
  waterUnits: number;
  medicalKits: number;
}

export interface CommunityAllocation {
  communityId: string;
  communityName: string;
  rank: number;
  priority: PriorityBreakdown;
  waterDemand: number;
  waterAllocated: number;
  waterUnmet: number;
  medicalDemand: number;
  medicalAllocated: number;
  medicalUnmet: number;
  explanation: string;
}

export interface WarehouseRemaining {
  warehouseId: string;
  warehouseName: string;
  status: WarehouseInput["status"];
  waterStart: number;
  waterRemaining: number;
  medicalStart: number;
  medicalRemaining: number;
}

export interface VerificationCheck {
  id: string;
  label: string;
  passed: boolean;
}

export interface AllocationResult {
  communities: CommunityAllocation[];
  warehouses: WarehouseRemaining[];
  shipments: Shipment[];
  totals: {
    waterDemand: number;
    waterAvailable: number;
    waterAllocated: number;
    waterUnmet: number;
    medicalDemand: number;
    medicalAvailable: number;
    medicalAllocated: number;
    medicalUnmet: number;
  };
  verification: VerificationCheck[];
}

const int = (n: number) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

export function waterDemand(c: CommunityInput): number {
  const gapDays = Math.max(0, RULES.targetCoverDays - Math.max(0, c.waterRunwayDays));
  return Math.ceil((int(c.population) * gapDays) / RULES.peoplePerWaterUnitDay);
}

export function lifelineDemand(c: CommunityInput): number {
  const gapDays = Math.max(0, RULES.lifelineCoverDays - Math.max(0, c.waterRunwayDays));
  return Math.min(waterDemand(c), Math.ceil((int(c.population) * gapDays) / RULES.peoplePerWaterUnitDay));
}

export function priorityScore(c: CommunityInput): PriorityBreakdown {
  const urgencyPoints = RULES.urgencyWeight[c.urgency];
  const runway = Math.min(Math.max(0, c.waterRunwayDays), RULES.runwayHorizonDays);
  const runwayPoints = Math.round(100 * (1 - runway / RULES.runwayHorizonDays));
  const populationPoints = Math.round(int(c.population) / 100);
  return { urgencyPoints, runwayPoints, populationPoints, total: urgencyPoints + runwayPoints + populationPoints };
}

export function validateInput(input: AllocationInput): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const c of input.communities) {
    if (ids.has(c.id)) errors.push(`Duplicate community id ${c.id}`);
    ids.add(c.id);
    if (!Number.isInteger(c.population) || c.population < 0) errors.push(`${c.id}: population must be a non-negative integer`);
    if (!Number.isInteger(c.medicalKitsRequested) || c.medicalKitsRequested < 0) errors.push(`${c.id}: medical kits requested must be a non-negative integer`);
    if (!Number.isFinite(c.waterRunwayDays) || c.waterRunwayDays < 0) errors.push(`${c.id}: water runway must be non-negative`);
  }
  for (const w of input.warehouses) {
    if (!Number.isInteger(w.waterUnits) || w.waterUnits < 0) errors.push(`${w.id}: water units must be a non-negative integer`);
    if (!Number.isInteger(w.medicalKits) || w.medicalKits < 0) errors.push(`${w.id}: medical kits must be a non-negative integer`);
  }
  return errors;
}

/**
 * Two-pass priority allocation:
 * 1. Rank communities by priority score (ties: lower runway, then id).
 * 2. Lifeline pass: in rank order, give each community water up to 2 days of cover.
 * 3. Fill pass: in rank order, fill remaining water demand (to 5 days) and medical requests.
 * 4. Draw from operational warehouses first, then limited ones; offline stock is never used.
 */
export function allocate(input: AllocationInput): AllocationResult {
  const errors = validateInput(input);
  if (errors.length) throw new Error(`Invalid allocation input: ${errors.join("; ")}`);

  const stock = input.warehouses
    .filter((w) => w.status !== "offline")
    .sort((a, b) => (a.status === b.status ? a.id.localeCompare(b.id) : a.status === "operational" ? -1 : 1))
    .map((w) => ({ ...w, water: w.waterUnits, kits: w.medicalKits }));

  const ranked = [...input.communities]
    .map((c) => ({ c, p: priorityScore(c) }))
    .sort((a, b) => b.p.total - a.p.total || a.c.waterRunwayDays - b.c.waterRunwayDays || a.c.id.localeCompare(b.c.id));

  const shipments: Shipment[] = [];
  const ship = (c: CommunityInput, wantW: number, wantM: number) => {
    let w = wantW, m = wantM;
    for (const s of stock) {
      if (w === 0 && m === 0) break;
      const dw = Math.min(w, s.water), dm = Math.min(m, s.kits);
      if (dw === 0 && dm === 0) continue;
      s.water -= dw; s.kits -= dm; w -= dw; m -= dm;
      const existing = shipments.find((x) => x.warehouseId === s.id && x.communityId === c.id);
      if (existing) { existing.waterUnits += dw; existing.medicalKits += dm; }
      else shipments.push({ warehouseId: s.id, warehouseName: s.name, communityId: c.id, communityName: c.name, waterUnits: dw, medicalKits: dm });
    }
    return { w: wantW - w, m: wantM - m };
  };

  // Pass 1 (lifeline): in priority order, bring every community up to the lifeline water cover.
  const got = new Map<string, { w: number; m: number; lifeline: number }>();
  for (const { c } of ranked) {
    const r = ship(c, lifelineDemand(c), 0);
    got.set(c.id, { w: r.w, m: 0, lifeline: r.w });
  }
  // Pass 2 (priority fill): in priority order, fill remaining water demand and all medical demand.
  for (const { c } of ranked) {
    const g = got.get(c.id)!;
    const r = ship(c, waterDemand(c) - g.w, int(c.medicalKitsRequested));
    g.w += r.w; g.m += r.m;
  }

  const communities: CommunityAllocation[] = ranked.map(({ c, p }, i) => {
    const wDemand = waterDemand(c);
    const mDemand = int(c.medicalKitsRequested);
    const g = got.get(c.id)!;
    const wNeed = wDemand - g.w, mNeed = mDemand - g.m;
    const wGot = g.w, mGot = g.m;
    const explanation =
      `Rank ${i + 1} with score ${p.total} (${c.urgency} urgency ${p.urgencyPoints}, ${c.waterRunwayDays.toFixed(1)}-day water runway ${p.runwayPoints}, population ${p.populationPoints}). ` +
      `Needs ${wDemand} water units to reach ${RULES.targetCoverDays} days of cover (lifeline share ${g.lifeline}) and ${mDemand} medical kits. ` +
      (wNeed === 0 && mNeed === 0
        ? "Demand fully met."
        : `Unmet: ${wNeed} water, ${mNeed} kits, because higher-priority needs used the remaining stock.`);
    return {
      communityId: c.id, communityName: c.name, rank: i + 1, priority: p,
      waterDemand: wDemand, waterAllocated: wGot, waterUnmet: wNeed,
      medicalDemand: mDemand, medicalAllocated: mGot, medicalUnmet: mNeed, explanation,
    };
  });

  const remaining = new Map(stock.map((s) => [s.id, s]));
  const warehouses: WarehouseRemaining[] = input.warehouses.map((w) => ({
    warehouseId: w.id, warehouseName: w.name, status: w.status,
    waterStart: w.waterUnits, waterRemaining: remaining.get(w.id)?.water ?? w.waterUnits,
    medicalStart: w.medicalKits, medicalRemaining: remaining.get(w.id)?.kits ?? w.medicalKits,
  }));

  const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((t, x) => t + f(x), 0);
  const usable = input.warehouses.filter((w) => w.status !== "offline");
  const totals = {
    waterDemand: sum(communities, (c) => c.waterDemand),
    waterAvailable: sum(usable, (w) => w.waterUnits),
    waterAllocated: sum(communities, (c) => c.waterAllocated),
    waterUnmet: sum(communities, (c) => c.waterUnmet),
    medicalDemand: sum(communities, (c) => c.medicalDemand),
    medicalAvailable: sum(usable, (w) => w.medicalKits),
    medicalAllocated: sum(communities, (c) => c.medicalAllocated),
    medicalUnmet: sum(communities, (c) => c.medicalUnmet),
  };

  const result: AllocationResult = { communities, warehouses, shipments, totals, verification: [] };
  result.verification = verify(input, result);
  return result;
}

/** Independent invariant checks re-derived from the shipments, not from the running counters. */
export function verify(input: AllocationInput, r: AllocationResult): VerificationCheck[] {
  const byWh = new Map<string, { w: number; m: number }>();
  const byCo = new Map<string, { w: number; m: number }>();
  for (const s of r.shipments) {
    const a = byWh.get(s.warehouseId) ?? { w: 0, m: 0 };
    a.w += s.waterUnits; a.m += s.medicalKits; byWh.set(s.warehouseId, a);
    const b = byCo.get(s.communityId) ?? { w: 0, m: 0 };
    b.w += s.waterUnits; b.m += s.medicalKits; byCo.set(s.communityId, b);
  }
  const whOk = input.warehouses.every((w) => {
    const used = byWh.get(w.id) ?? { w: 0, m: 0 };
    return used.w <= w.waterUnits && used.m <= w.medicalKits;
  });
  const offlineOk = input.warehouses.filter((w) => w.status === "offline").every((w) => !byWh.has(w.id));
  const nonNeg = r.shipments.every((s) => s.waterUnits >= 0 && s.medicalKits >= 0 && Number.isInteger(s.waterUnits) && Number.isInteger(s.medicalKits));
  const demandOk = r.communities.every((c) => {
    const got = byCo.get(c.communityId) ?? { w: 0, m: 0 };
    return got.w <= c.waterDemand && got.m <= c.medicalDemand && got.w === c.waterAllocated && got.m === c.medicalAllocated;
  });
  const balance =
    r.totals.waterAllocated + r.totals.waterUnmet === r.totals.waterDemand &&
    r.totals.medicalAllocated + r.totals.medicalUnmet === r.totals.medicalDemand;
  const noIdle =
    r.totals.waterUnmet === 0 || r.warehouses.filter((w) => w.status !== "offline").every((w) => w.waterRemaining === 0);
  return [
    { id: "inventory", label: "No warehouse ships more than its inventory", passed: whOk },
    { id: "offline", label: "Offline warehouses ship nothing", passed: offlineOk },
    { id: "non-negative", label: "All quantities are non-negative whole units", passed: nonNeg },
    { id: "demand", label: "No community receives more than its remaining demand", passed: demandOk },
    { id: "balance", label: "Allocated + unmet equals demand", passed: balance },
    { id: "no-idle-stock", label: "No usable water is left idle while demand is unmet", passed: noIdle },
  ];
}

// ---------------------------------------------------------------- Red Team

export interface RedTeamChange {
  warehouseOffline?: string;
  waterReductionPct?: number; // 0-100, applied to every warehouse
  medicalReductionPct?: number; // 0-100
  newCriticalCommunity?: boolean;
}

export const NEW_COMMUNITY: CommunityInput = {
  id: "tembo",
  name: "Tembo Ridge (new report)",
  population: 540,
  waterRunwayDays: 0.5,
  medicalKitsRequested: 20,
  urgency: "critical",
};

export function applyRedTeam(input: AllocationInput, change: RedTeamChange): AllocationInput {
  const clampPct = (p?: number) => Math.min(100, Math.max(0, Math.round(p ?? 0)));
  const wp = clampPct(change.waterReductionPct);
  const mp = clampPct(change.medicalReductionPct);
  return {
    communities: [...input.communities, ...(change.newCriticalCommunity ? [NEW_COMMUNITY] : [])],
    warehouses: input.warehouses.map((w) => ({
      ...w,
      status: change.warehouseOffline === w.id ? "offline" : w.status,
      waterUnits: Math.floor((w.waterUnits * (100 - wp)) / 100),
      medicalKits: Math.floor((w.medicalKits * (100 - mp)) / 100),
    })),
  };
}

export interface AllocationDiff {
  communityId: string;
  communityName: string;
  waterBefore: number;
  waterAfter: number;
  medicalBefore: number;
  medicalAfter: number;
}

export function diffAllocations(before: AllocationResult, after: AllocationResult): AllocationDiff[] {
  const ids = [...new Set([...before.communities, ...after.communities].map((c) => c.communityId))];
  return ids.map((id) => {
    const b = before.communities.find((c) => c.communityId === id);
    const a = after.communities.find((c) => c.communityId === id);
    return {
      communityId: id,
      communityName: (a ?? b)!.communityName,
      waterBefore: b?.waterAllocated ?? 0,
      waterAfter: a?.waterAllocated ?? 0,
      medicalBefore: b?.medicalAllocated ?? 0,
      medicalAfter: a?.medicalAllocated ?? 0,
    };
  });
}

// ---------------------------------------------------------------- Dispatch

export interface DispatchOrder {
  id: string;
  from: string;
  to: string;
  waterUnits: number;
  medicalKits: number;
  priority: "P1" | "P2" | "P3";
  simulatedRoute: string;
  status: "awaiting_approval";
}

/** Converts shipments into a simulated dispatch plan. Nothing is sent anywhere. */
export function dispatchPlan(r: AllocationResult): DispatchOrder[] {
  const rank = new Map(r.communities.map((c) => [c.communityId, c.rank]));
  return r.shipments
    .filter((s) => s.waterUnits > 0 || s.medicalKits > 0)
    .map((s, i) => {
      const k = rank.get(s.communityId) ?? 9;
      return {
        id: `SIM-${String(i + 1).padStart(3, "0")}`,
        from: s.warehouseName,
        to: s.communityName,
        waterUnits: s.waterUnits,
        medicalKits: s.medicalKits,
        priority: k === 1 ? "P1" : k === 2 ? "P2" : "P3",
        simulatedRoute: `${s.warehouseName} → ${s.communityName} (simulated, route not verified)`,
        status: "awaiting_approval",
      };
    });
}
