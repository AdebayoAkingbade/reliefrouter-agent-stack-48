import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allocate,
  applyRedTeam,
  diffAllocations,
  dispatchPlan,
  waterDemand,
  type AllocationInput,
} from "./engine";

const base: AllocationInput = {
  communities: [
    { id: "mavuno", name: "Mavuno Crossing", population: 1240, waterRunwayDays: 1.2, medicalKitsRequested: 48, urgency: "critical" },
    { id: "reka", name: "Reka Flats", population: 860, waterRunwayDays: 2.8, medicalKitsRequested: 24, urgency: "high" },
    { id: "nyota", name: "Nyota Bend", population: 610, waterRunwayDays: 4.5, medicalKitsRequested: 16, urgency: "watch" },
  ],
  warehouses: [
    { id: "kalo-north", name: "Kalo North Depot", waterUnits: 680, medicalKits: 32, status: "operational" },
    { id: "solla-east", name: "Solla East Store", waterUnits: 460, medicalKits: 54, status: "limited" },
  ],
};

const allPass = (r: ReturnType<typeof allocate>) =>
  r.verification.forEach((v) => assert.ok(v.passed, `check failed: ${v.label}`));

test("water demand follows the published rule", () => {
  assert.equal(waterDemand(base.communities[0]), Math.ceil((1240 * 3.8) / 5)); // 943
  assert.equal(waterDemand({ ...base.communities[2], waterRunwayDays: 9 }), 0);
});

test("baseline: critical community ranked first and constraints hold", () => {
  const r = allocate(base);
  assert.equal(r.communities[0].communityId, "mavuno");
  assert.equal(r.communities[0].waterUnmet, 0);
  assert.ok(r.totals.waterAllocated <= r.totals.waterAvailable);
  assert.ok(r.totals.medicalAllocated <= r.totals.medicalAvailable);
  allPass(r);
});

test("never ships more than warehouse inventory", () => {
  const r = allocate(base);
  for (const w of base.warehouses) {
    const shipped = r.shipments.filter((s) => s.warehouseId === w.id).reduce((t, s) => t + s.waterUnits, 0);
    assert.ok(shipped <= w.waterUnits);
  }
  assert.ok(r.warehouses.every((w) => w.waterRemaining >= 0 && w.medicalRemaining >= 0));
});

test("never exceeds a community's demand and reports unmet demand", () => {
  const r = allocate(base);
  for (const c of r.communities) {
    assert.ok(c.waterAllocated <= c.waterDemand);
    assert.equal(c.waterAllocated + c.waterUnmet, c.waterDemand);
  }
  assert.ok(r.totals.waterUnmet > 0, "scenario has a real shortage");
});

test("lifeline pass: a lower-ranked critical community keeps its 2-day share", () => {
  const r = allocate(applyRedTeam(base, { warehouseOffline: "kalo-north", newCriticalCommunity: true }));
  const mavuno = r.communities.find((c) => c.communityId === "mavuno")!;
  assert.ok(mavuno.waterAllocated >= Math.ceil((1240 * 0.8) / 5), "Mavuno still gets lifeline water");
  allPass(r);
});

test("deterministic: same input gives identical output", () => {
  assert.deepEqual(allocate(base), allocate(structuredClone(base)));
});

test("red team: offline warehouse ships nothing", () => {
  const r = allocate(applyRedTeam(base, { warehouseOffline: "kalo-north" }));
  assert.equal(r.shipments.filter((s) => s.warehouseId === "kalo-north").length, 0);
  assert.equal(r.totals.waterAvailable, 460);
  allPass(r);
});

test("red team: new critical community reshuffles priority within limits", () => {
  const before = allocate(base);
  const after = allocate(applyRedTeam(base, { newCriticalCommunity: true }));
  assert.equal(after.communities[0].communityId, "tembo");
  const diff = diffAllocations(before, after);
  assert.ok(diff.some((d) => d.waterAfter < d.waterBefore), "someone receives less");
  assert.ok(after.totals.waterAllocated <= after.totals.waterAvailable);
  allPass(after);
});

test("red team: supply cuts are clamped and keep invariants", () => {
  const r = allocate(applyRedTeam(base, { waterReductionPct: 150, medicalReductionPct: -10 }));
  assert.equal(r.totals.waterAvailable, 0);
  assert.equal(r.totals.waterAllocated, 0);
  allPass(r);
});

test("rejects invalid quantities", () => {
  const bad = structuredClone(base);
  bad.warehouses[0].waterUnits = -5;
  assert.throws(() => allocate(bad), /non-negative/);
});

test("dispatch plan mirrors shipments and awaits approval", () => {
  const r = allocate(base);
  const plan = dispatchPlan(r);
  assert.equal(plan.reduce((t, o) => t + o.waterUnits, 0), r.totals.waterAllocated);
  assert.ok(plan.every((o) => o.status === "awaiting_approval" && o.simulatedRoute.includes("simulated")));
});
