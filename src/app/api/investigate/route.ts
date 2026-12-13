import { InvestigationRequestSchema } from "@/lib/emergency/schema";
import {
  investigateDemoScenario,
  InvestigationServiceError,
} from "@/lib/gemini/investigation";

function jsonError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

function isMissingConfiguration(error: unknown): boolean {
  return error instanceof Error && error.message.includes("configuration is incomplete");
}

function logFailure(requestId: string, error: unknown) {
  const errorName = error instanceof Error ? error.name : "UnknownError";
  const kind = error instanceof InvestigationServiceError ? error.kind : "unknown";
  console.error(`RELIEFROUTER investigation failed (request ${requestId}, ${errorName}, ${kind})`);
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 8_192) {
    return jsonError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }

  const parsedRequest = InvestigationRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return Response.json(
      {
        error: {
          code: "INVALID_REQUEST",
          message: "Request must include the supported scenarioId.",
          issues: parsedRequest.error.issues.map((issue) => ({
            path: issue.path,
            message: issue.message,
          })),
        },
      },
      { status: 400 },
    );
  }

  try {
    const result = await investigateDemoScenario();
    return Response.json(result.response, {
      headers: {
        "Cache-Control": "no-store",
        "X-Request-Id": requestId,
      },
    });
  } catch (error) {
    if (isMissingConfiguration(error)) {
      return jsonError(
        503,
        "GEMINI_NOT_CONFIGURED",
        "Gemini is not configured on the server. Set GEMINI_API_KEY and GEMINI_MODEL.",
      );
    }

    logFailure(requestId, error);

    if (error instanceof InvestigationServiceError && error.kind === "timeout") {
      return jsonError(
        504,
        "INVESTIGATION_TIMEOUT",
        "The assessment took too long. Please try again.",
      );
    }

    if (error instanceof InvestigationServiceError && error.kind === "malformed") {
      return jsonError(
        502,
        "INVALID_MODEL_RESPONSE",
        "The AI service returned an assessment that could not be validated. Please retry.",
      );
    }

    return jsonError(
      502,
      "GEMINI_UNAVAILABLE",
      "The AI assessment service is unavailable. Please retry.",
    );
  }
}
