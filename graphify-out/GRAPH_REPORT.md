# Graph Report - reliefrouter  (2026-12-12)

## Corpus Check
- Corpus is ~7,768 words - fits in a single context window. You may not need a graph.

## Summary
- 141 nodes · 202 edges · 9 communities (8 shown, 1 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Tooling and Package Manifest
- Investigation API and Schemas
- Command Center UI
- TypeScript Configuration
- Runtime Dependencies
- Project Docs and Agent Rules
- Next.js App Shell
- UI Icons
- Brand Logos

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `CommandCenter()` - 11 edges
3. `investigateDemoScenario()` - 6 edges
4. `Project README` - 6 edges
5. `scripts` - 5 edges
6. `POST()` - 5 edges
7. `AssessmentPanel()` - 5 edges
8. `next` - 4 edges
9. `zod` - 4 edges
10. `PanelHeading()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `Home()` --calls--> `CommandCenter()`  [EXTRACTED]
  src/app/page.tsx → src/components/command-center.tsx
- `Next.js Breaking Changes Warning` --conceptually_related_to--> `Next.js`  [INFERRED]
  AGENTS.md → README.md
- `experimental.agentUpgrade Workflow` --conceptually_related_to--> `Development Server (localhost:3000)`  [INFERRED]
  AGENTS.md → README.md
- `File Document Icon (file.svg)` --conceptually_related_to--> `Globe Icon (globe.svg)`  [INFERRED]
  public/file.svg → public/globe.svg
- `File Document Icon (file.svg)` --conceptually_related_to--> `Browser Window Icon (window.svg)`  [INFERRED]
  public/file.svg → public/window.svg

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Next.js Agent Guidance Rules** — agents_nextjs_breaking_changes, agents_bundled_nextjs_docs, agents_generate_agent_files, agents_agent_upgrade_workflow [INFERRED 0.85]
- **Gray 16x16 UI Icon Set** — public_file_file_icon, public_globe_globe_icon, public_window_window_icon [INFERRED 0.85]

## Communities (9 total, 1 thin omitted)

### Community 0 - "Tooling and Package Manifest"
Cohesion: 0.08
Nodes (30): eslintConfig, devDependencies, eslint@^10, eslint-config-next@16.5.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, tsx@^4.23.15, @types/leaflet@^1.9.23 (+22 more)

### Community 1 - "Investigation API and Schemas"
Cohesion: 0.12
Nodes (22): zod@^4.6.7, zod, isMissingConfiguration(), jsonError(), logFailure(), POST(), runtime, AssessmentOutputShapeSchema (+14 more)

### Community 2 - "Command Center UI"
Cohesion: 0.18
Nodes (17): Home(), ActivityPanel(), AssessmentPanel(), CommandCenter(), launchInvestigation(), CommandCenterProps, FactBlock(), formatTime() (+9 more)

### Community 3 - "TypeScript Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 4 - "Runtime Dependencies"
Cohesion: 0.12
Nodes (17): dependencies, @google/genai@^3.9.0, leaflet@^1.9.4, lucide-react@^1.91.0, @modelcontextprotocol/server@^2.5.0, react@19.3.1, react-dom@19.3.1, react-leaflet@^5.0.0 (+9 more)

### Community 5 - "Project Docs and Agent Rules"
Cohesion: 0.18
Nodes (12): Agent Instructions (AGENTS.md), experimental.agentUpgrade Workflow, Bundled Next.js Docs (node_modules/next/dist/docs/), generate-agent-files.js (next dev agent rules generator), app/page.tsx Entry Page, create-next-app, Development Server (localhost:3000), Geist Font Family (+4 more)

### Community 6 - "Next.js App Shell"
Cohesion: 0.25
Nodes (4): nextConfig, next@16.5.1, next, metadata

### Community 7 - "UI Icons"
Cohesion: 1.00
Nodes (3): File Document Icon (file.svg), Globe Icon (globe.svg), Browser Window Icon (window.svg)

## Knowledge Gaps
- **7 isolated node(s):** `Bundled Next.js Docs (node_modules/next/dist/docs/)`, `generate-agent-files.js (next dev agent rules generator)`, `create-next-app`, `app/page.tsx Entry Page`, `Geist Font Family` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 46 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `zod` connect `Investigation API and Schemas` to `Tooling and Package Manifest`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **What connects `Bundled Next.js Docs (node_modules/next/dist/docs/)`, `generate-agent-files.js (next dev agent rules generator)`, `create-next-app` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Tooling and Package Manifest` be split into smaller, more focused modules?**
  _Cohesion score 0.0846774193548387 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Next.js App Shell` to `Tooling and Package Manifest`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `Investigation API and Schemas` be split into smaller, more focused modules?**
  _Cohesion score 0.11965811965811966 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Runtime Dependencies` to `Tooling and Package Manifest`, `Command Center UI`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `TypeScript Configuration` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._