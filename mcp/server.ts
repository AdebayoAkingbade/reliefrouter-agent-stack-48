/**
 * RELIEFROUTER MCP server (stdio). Exposes the deterministic engine as agent tools.
 * Run: npm run mcp   (all data is fictional; nothing is dispatched)
 */
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { runAllocation } from "../src/lib/allocation/service";

const server = new McpServer({ name: "reliefrouter", version: "1.0.0" });
const text = (o: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(o, null, 2) }] });

server.registerTool(
  "calculate_resource_allocation",
  {
    title: "Calculate resource allocation",
    description: "Deterministic, constraint-checked allocation of water and medical kits for the fictional Lower Koba flood scenario.",
    inputSchema: z.object({}),
  },
  async () => {
    const r = runAllocation({ scenarioId: "lower-koba-flood" });
    return text({ allocation: r.baseline, rules: r.rules, provenance: r.provenance });
  },
);

server.registerTool(
  "simulate_warehouse_failure",
  {
    title: "Red Team: simulate disruption",
    description: "Recalculate the allocation after a warehouse goes offline, supplies drop, or a new critical community appears. Returns before/after diff.",
    inputSchema: z.object({
      warehouseOffline: z.enum(["kalo-north", "solla-east"]).optional(),
      waterReductionPct: z.number().int().min(0).max(100).optional(),
      medicalReductionPct: z.number().int().min(0).max(100).optional(),
      newCriticalCommunity: z.boolean().optional(),
    }),
  },
  async (args) => {
    const r = runAllocation({ scenarioId: "lower-koba-flood", redTeam: args });
    return text({ revised: r.revised, diff: r.diff, verification: (r.revised ?? r.baseline).verification });
  },
);

server.registerTool(
  "generate_dispatch_plan",
  {
    title: "Generate simulated dispatch plan",
    description: "Turn the current allocation into a SIMULATED dispatch plan awaiting human approval. Nothing is sent.",
    inputSchema: z.object({ warehouseOffline: z.enum(["kalo-north", "solla-east"]).optional() }),
  },
  async (args) => text({ dispatch: runAllocation({ scenarioId: "lower-koba-flood", redTeam: args }).dispatch, approvalRequired: true }),
);

void server.connect(new StdioServerTransport());
