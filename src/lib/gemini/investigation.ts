import "server-only";

import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { DEMO_SCENARIO } from "@/lib/emergency/demo-scenario";
import {
  AssessmentOutputShapeSchema,
  AssessmentSchema,
  InvestigationResponseSchema,
  type InvestigationResponse,
} from "@/lib/emergency/schema";

const MODEL_TIMEOUT_MS = 25_000;

export class InvestigationServiceError extends Error {
  readonly kind: "timeout" | "upstream" | "malformed";

  constructor(kind: "timeout" | "upstream" | "malformed") {
    super(`Gemini investigation ${kind}`);
    this.name = "InvestigationServiceError";
    this.kind = kind;
  }
}

function buildResponseSchema(): Record<string, unknown> {
  const responseSchema = z.toJSONSchema(AssessmentOutputShapeSchema);
  delete responseSchema.$schema;
  return responseSchema;
}

function isTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /timeout|timed out|continuationinterrupted/i.test(
    `${error.name} ${error.message}`,
  );
}

function logSdkFailure(error: unknown): void {
  const errorName = error instanceof Error ? error.name : "UnknownError";
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? error.status
      : undefined;
  const safeStatus = typeof status === "number" ? `, HTTP ${status}` : "";
  console.error(`RELIEFROUTER Gemini SDK request failed (${errorName}${safeStatus})`);
}

export async function investigateDemoScenario(): Promise<{
  response: InvestigationResponse;
  model: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (!apiKey || !model) {
    throw new Error("Gemini server configuration is incomplete.");
  }

  const client = new GoogleGenAI({ apiKey });
  const responseSchema = buildResponseSchema();
  const prompt = [
    "Assess this fictional emergency scenario for an operations team.",
    "Use only the facts contained in the supplied scenario. Do not add outside facts, infer that a report was verified, or claim to have used live data, external sources, tools, or contacted anyone.",
    "Prioritize all three supplied community IDs exactly once. Tie every priority and risk to a supplied fact; say when the information is uncertain.",
    "Provide practical verification and coordination checks. Do not assign quantities, select a warehouse, dispatch supplies, calculate an allocation, or present this assessment as an operational order.",
    "Keep the summary concise. Return only the requested structured assessment.",
    "Scenario data:",
    JSON.stringify(DEMO_SCENARIO),
  ].join("\n\n");

  try {
    const interaction = await client.interactions.create(
      {
        model,
        input: prompt,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: responseSchema,
        },
        generation_config: {
          max_output_tokens: 1200,
        },
      },
      { timeout_ms: MODEL_TIMEOUT_MS },
    );

    if (interaction.status !== "completed" || !interaction.output_text) {
      throw new InvestigationServiceError("malformed");
    }

    let parsedOutput: unknown;
    try {
      parsedOutput = JSON.parse(interaction.output_text);
    } catch {
      throw new InvestigationServiceError("malformed");
    }

    const assessment = AssessmentSchema.safeParse(parsedOutput);
    if (!assessment.success) {
      throw new InvestigationServiceError("malformed");
    }

    const result = InvestigationResponseSchema.parse({
      assessment: assessment.data,
      provenance: {
        simulatedScenario: true,
        externalSourcesConsulted: false,
        note: "AI analysis of fictional demonstration data only. No external sources were consulted.",
        model,
        generatedAt: new Date().toISOString(),
      },
    });

    return { response: result, model };
  } catch (error) {
    if (error instanceof InvestigationServiceError) throw error;
    logSdkFailure(error);
    if (isTimeoutError(error)) {
      throw new InvestigationServiceError("timeout");
    }
    throw new InvestigationServiceError("upstream");
  }
}
