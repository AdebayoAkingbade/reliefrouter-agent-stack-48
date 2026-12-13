# RELIEFROUTER

**From disaster signals to coordinated action.** Agent Stack 48 · Specialized AI Agents track.

## Problem
During floods and earthquakes, response teams have to decide which communities get limited supplies, in what quantities, and from which warehouse. These decisions are made under time pressure with unverified information. Poor allocation and slow coordination cost lives.

## Product
RELIEFROUTER is an AI-assisted emergency intelligence and resource allocation agent. It is a **decision-support system**: human operators keep final authority, and nothing is dispatched in the real world.

- **Gemini investigation:** a structured, schema-validated assessment of community priorities, risks, checks and information gaps.
- **Deterministic allocation engine:** the authoritative quantities, built on transparent rules, hard constraints and reproducible output.
- **Agent workflow:** Reason → Plan → Allocate → Verify → Present. Each step shows its real execution state.
- **Red Team:** take a warehouse offline, cut supplies, or add a new critical community. The engine recalculates and shows a before/after comparison.
- **Simulated dispatch:** orders from warehouse to community with priority, plus an operator review-and-approve step that changes only a simulated status.
- **Live operations picture:**
  - A schematic map whose glowing nodes and animated routes are drawn from the engine output. Colours show whether need is met, and offline warehouses are marked.
  - A UTC clock, a river gauge chart and a timestamped field-report feed.
  - All telemetry is fictional and labelled **SIMULATED** on screen.
- **Navigation:** the sidebar and mobile nav highlight the section you are viewing, using scroll-spy.
- **MCP server:** the engine is exposed as real agent tools over stdio.

> All data is a **fictional** flood scenario (Lower Koba District). There are no live feeds, satellite imagery or external databases, and the UI never claims otherwise.

## Quick start
Requires Node.js 22+.
```bash
npm ci
cp .env.example .env.local   # add GEMINI_API_KEY and GEMINI_MODEL
npm run dev                   # http://localhost:3000
```
Without a Gemini key, the Reason step reports `GEMINI_NOT_CONFIGURED` and the workflow continues with the deterministic engine only.

| Command | What it does |
|---|---|
| `npm test` | Allocation engine tests (node:test, 11 cases) |
| `npm run typecheck` | `tsc --noEmit` (run `npm run build` once first so Next generates its types) |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
| `npm run mcp` | Start the MCP server on stdio |

## Environment variables
| Name | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | for Reason step | Server-side only; never sent to the client |
| `GEMINI_MODEL` | for Reason step | e.g. `gemini-3.8-flash` |

## Allocation methodology (`src/lib/allocation/engine.ts`)
- **Water need** = ⌈population × max(0, 5 − runway days) ÷ 5⌉. One water unit serves 5 people for a day; the target is 5 days of cover.
- **Medical need** is the number of kits requested in the field report.
- **Priority score** = urgency (critical 300 / high 200 / watch 100) + runway pressure (0–100, with less runway scoring higher, capped at 7 days) + population ÷ 100. Ties go to the lower runway, then the id.
- **Two passes:**
  1. *Lifeline:* in priority order, every community is brought up to 2 days of water.
  2. *Fill:* in priority order, the remaining water need and the medical requests are filled.
- **Sourcing:** operational warehouses ship before limited ones. Offline warehouses ship nothing.
- **Verification**, re-derived from the shipments themselves:
  - no warehouse ships more than its inventory;
  - offline warehouses ship nothing;
  - all quantities are non-negative integers;
  - no community gets more than its need;
  - allocated + unmet = need;
  - no usable water sits idle while need is unmet.
- **Unmet demand is always shown.** In the baseline scenario, need is 1,383 water units against 1,140 available, so 243 units are unmet. Medical kits are 88 needed against 86 available.

Gemini **never** calculates or changes quantities. It assesses and explains.

## API
### `POST /api/investigate`
Request `{"scenarioId":"lower-koba-flood"}` → `{ assessment, provenance }`. The response is validated against a Zod schema, and `provenance.externalSourcesConsulted` is `false`. Errors: `400 INVALID_REQUEST`, `502 INVALID_MODEL_RESPONSE | GEMINI_UNAVAILABLE`, `503 GEMINI_NOT_CONFIGURED`, `504 INVESTIGATION_TIMEOUT`.

### `POST /api/allocate`
```json
{ "scenarioId": "lower-koba-flood",
  "redTeam": { "warehouseOffline": "kalo-north", "waterReductionPct": 30, "medicalReductionPct": 0, "newCriticalCommunity": true } }
```
`redTeam` is optional, and every field in it is optional. Percentages are integers from 0 to 100.

The response contains `{ rules, baseline, revised | null, diff[], dispatch[], provenance }`:
- `baseline` and `revised` each hold `communities[]` (rank, priority breakdown, need, allocated, unmet, explanation), `warehouses[]` (start and remaining stock), `shipments[]`, `totals` and `verification[]`.
- `dispatch[]` orders all have the status `awaiting_approval`.

Errors: `400 INVALID_JSON | INVALID_REQUEST` (with Zod issues), `413`, `422 ALLOCATION_FAILED`.

## MCP tools (`mcp/server.ts`, `@modelcontextprotocol/server` v2, stdio)
| Tool | Input |
|---|---|
| `calculate_resource_allocation` | none |
| `simulate_warehouse_failure` | `warehouseOffline?`, `waterReductionPct?`, `medicalReductionPct?`, `newCriticalCommunity?` |
| `generate_dispatch_plan` | `warehouseOffline?` |

The server was tested with a raw JSON-RPC session: `initialize`, `tools/list`, and a `tools/call`. `investigate_emergency` is **not** exposed over MCP because the Gemini module is server-only inside Next.js; use `POST /api/investigate` for it.

Example client config:
```json
{ "mcpServers": { "reliefrouter": { "command": "npx", "args": ["tsx", "mcp/server.ts"], "cwd": "/path/to/repo" } } }
```

## Testing
- `npm test`: 11 engine tests covering the demand rule, ranking, the inventory cap, the demand cap, unmet reporting, determinism, offline warehouses, the new critical community, the lifeline share, clamped cuts, rejection of invalid input, and dispatch matching the shipments.
- The API was smoke-tested for the baseline, Red Team, negative-percentage rejection, malformed JSON and a missing Gemini key.
- The UI was clicked through in headless Chromium (workflow, Red Team, approval) with zero console errors.

## Limitations and responsible use
- The scenario, routes and stock are fictional and unverified. Route feasibility (for example, the flooded south road) is **not** modelled in the allocation.
- The rules are a transparent heuristic, not a validated humanitarian standard such as Sphere. Planners should review the weights and targets.
- A strict priority fill means lower-ranked communities can receive nothing beyond the lifeline pass. The UI shows unmet demand explicitly.
- Dispatch is simulated. Approval changes only a client-side status and triggers no external action.
- The Gemini output is advisory and checked against a schema, but it is not fact-checked against any external source.

See [ARCHITECTURE.md](ARCHITECTURE.md) and [DEMO_SCRIPT.md](DEMO_SCRIPT.md).
