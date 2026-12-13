# Demo script (about 3 minutes)

1. **Open the dashboard** (`npm run dev`). "This is the Lower Koba flood, a fictional scenario with three communities and two warehouses. Everything here is labelled as simulated."
2. **Show the situation and community panels.** Mavuno is critical, with a 1.2-day water runway.
3. **Scroll to 07 Agent workflow and click "Run full agent workflow".** Watch Reason → Plan → Allocate → Verify → Present light up. The log shows real request results. "If Gemini isn't configured, Reason honestly fails and the engine still runs."
4. **Show the Gemini assessment** (panel 05): priorities, risks, checks and information gaps, with a provenance note saying no external sources were used.
5. **Show 08 Resource allocation.**
   - 1,140 of 1,383 water units are allocated, with 243 unmet; 6 of 6 invariants pass.
   - "Gemini didn't compute any of these numbers. A tested deterministic engine did."
6. **Explain the differences.** Read the "Why" column:
   - Mavuno ranks first (score 395) and gets its full 943 units.
   - Reka gets 197 of 379.
   - Nyota, on watch, gets no water because it already has 4.5 days of runway.
7. **Red Team (09).**
   - Set Kalo North Depot to offline and tick "New critical community".
   - Click **Recalculate under pressure**.
8. **Show the comparison.** Usable water drops from 1,140 to 460. Tembo Ridge gets 261, and Mavuno keeps its 199-unit lifeline instead of dropping to zero. All invariants still hold.
9. **Dispatch (10).** The plan comes from the current allocation: orders, quantities, priorities, and routes marked "simulated, not verified".
10. **Human approval.** The Approve button is disabled until the operator ticks the review box. Approving changes only the simulated status: "No vehicles are sent."
11. **Optional, for agent tooling:** run `npm run mcp` and call `simulate_warehouse_failure` from any MCP client.
