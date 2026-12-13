# RELIEFROUTER

**From disaster signals to coordinated action.**

RELIEFROUTER is a humanitarian emergency intelligence and resource allocation platform. Phase 1 establishes the Next.js command centre and a server-side Gemini investigation for a clearly fictional flood scenario.

## Run locally

Node.js 22 or later is required by the installed `@google/genai` SDK.

Create or update `.env.local` in the repository root:

```dotenv
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-3.8-flash
```

Then run:

```bash
npm run dev
```

Open <http://localhost:3000>.

## Investigation endpoint

`POST /api/investigate` accepts:

```json
{ "scenarioId": "lower-koba-flood" }
```

The route validates the request and Gemini response with Zod. It returns a structured assessment plus provenance that marks the data as simulated and confirms that no external sources were consulted. Provider credentials remain server-side. The assessment is decision support; it does not verify field reports, choose an allocation, or dispatch supplies.

Invalid JSON or unsupported scenario IDs return `400`. Missing server configuration returns `503`; upstream, malformed model output, and timeout failures return safe `502`/`504` errors.

## Phase 1 checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```

The dashboard contains one invented scenario with three communities, two warehouses, water supplies, medical kits, and differing urgency levels. Resource allocation and MCP integrations are outside Phase 1.
