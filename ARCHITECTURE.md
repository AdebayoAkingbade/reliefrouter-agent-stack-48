# RELIEFROUTER architecture

```
Browser (Next.js client)                 Server (Next.js route handlers)              Core (pure TypeScript)
┌────────────────────────┐   POST    ┌──────────────────────────┐            ┌───────────────────────────┐
│ CommandCenter          │──────────►│ /api/investigate         │──Gemini──► │ (external model, advisory)│
│  · Gemini assessment   │           │  Zod in/out, timeouts    │            └───────────────────────────┘
│ OperationsPanels       │   POST    ├──────────────────────────┤            ┌───────────────────────────┐
│  · workflow stepper    │──────────►│ /api/allocate            │──────────► │ allocation/engine.ts      │
│  · allocation tables   │           │  Zod request validation  │            │  allocate · verify        │
│  · Red Team controls   │           │  allocation/service.ts   │            │  applyRedTeam · diff      │
│  · dispatch + approval │           └──────────────────────────┘            │  dispatchPlan             │
└────────────────────────┘                                                   └───────────────────────────┘
                                      MCP client ──stdio──► mcp/server.ts ──────────────┘ (same service)
```

## Components
- **`src/lib/emergency/`**: the fictional scenario and its Zod schemas.
- **`src/lib/gemini/investigation.ts`**: server-only Gemini call. It sends a structured JSON schema, validates the reply with Zod, and attaches provenance (simulated scenario, no external sources). The prompt forbids the model from calculating quantities.
- **`src/lib/allocation/engine.ts`**: deterministic, dependency-free engine. It covers demand rules, priority scoring, two-pass allocation, warehouse sourcing, invariant verification, Red Team transforms, before/after diffs and simulated dispatch orders.
- **`src/lib/allocation/service.ts`**: maps the scenario to engine input, validates Red Team requests with Zod, and returns a single response. The HTTP route and the MCP server share it.
- **`src/app/api/allocate/route.ts`**: HTTP tool API with size limits, JSON and Zod validation, and safe error codes.
- **`src/components/operations-panels.tsx`**: workflow stepper, allocation, Red Team and dispatch UI. Every state change comes from a real request or check.
- **`mcp/server.ts`**: MCP server on stdio with three tools backed by the same service.

## Data flow (one workflow run)
1. **Reason:** `POST /api/investigate` returns a Gemini assessment, or the step is marked failed with the real error code.
2. **Plan:** the scenario is mapped to validated engine input.
3. **Allocate:** `POST /api/allocate` runs the engine.
4. **Verify:** six invariants are recomputed from the shipments. A failure marks the step red.
5. **Present:** tables, explanations and a simulated dispatch plan are shown. The operator must tick the review box before approving, and approval changes only the simulated status.

## Separation of concerns
AI reasoning (Gemini) and the authoritative numbers (the engine) never mix. Gemini output is never fed into the allocation. The engine has no network or model dependency, so it is reproducible and unit-tested.
