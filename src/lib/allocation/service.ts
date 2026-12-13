import { z } from "zod";
import { DEMO_SCENARIO } from "@/lib/emergency/demo-scenario";
import {
  allocate,
  applyRedTeam,
  diffAllocations,
  dispatchPlan,
  RULES,
  type AllocationInput,
} from "@/lib/allocation/engine";

export const RedTeamSchema = z
  .object({
    warehouseOffline: z.enum(["kalo-north", "solla-east"]).optional(),
    waterReductionPct: z.number().int().min(0).max(100).optional(),
    medicalReductionPct: z.number().int().min(0).max(100).optional(),
    newCriticalCommunity: z.boolean().optional(),
  })
  .strict();

export const AllocateRequestSchema = z
  .object({
    scenarioId: z.literal("lower-koba-flood"),
    redTeam: RedTeamSchema.optional(),
  })
  .strict();

export type AllocateRequest = z.infer<typeof AllocateRequestSchema>;

export function scenarioInput(): AllocationInput {
  return {
    communities: DEMO_SCENARIO.communities.map(({ id, name, population, waterRunwayDays, medicalKitsRequested, urgency }) => ({
      id, name, population, waterRunwayDays, medicalKitsRequested, urgency,
    })),
    warehouses: DEMO_SCENARIO.warehouses.map(({ id, name, waterUnits, medicalKits, status }) => ({
      id, name, waterUnits, medicalKits, status,
    })),
  };
}

/** Pure function used by both the HTTP route and the MCP server. */
export function runAllocation(req: AllocateRequest) {
  const input = scenarioInput();
  const baseline = allocate(input);
  const hasChange = req.redTeam && Object.values(req.redTeam).some((v) => v !== undefined && v !== false && v !== 0);
  const revised = hasChange ? allocate(applyRedTeam(input, req.redTeam!)) : null;
  const active = revised ?? baseline;
  return {
    rules: RULES,
    baseline,
    revised,
    diff: revised ? diffAllocations(baseline, revised) : [],
    dispatch: dispatchPlan(active),
    provenance: {
      simulatedScenario: true,
      deterministic: true,
      note: "Quantities computed by the deterministic engine from fictional scenario data. Dispatch is simulated; nothing is sent.",
    },
  };
}

export type AllocationResponse = ReturnType<typeof runAllocation>;
