import { AllocateRequestSchema, runAllocation } from "@/lib/allocation/service";

function jsonError(status: number, code: string, message: string, issues?: unknown) {
  return Response.json({ error: { code, message, ...(issues ? { issues } : {}) } }, { status });
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 8_192) {
    return jsonError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }
  const parsed = AllocateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "INVALID_REQUEST", "Invalid allocation request.",
      parsed.error.issues.map((i) => ({ path: i.path, message: i.message })));
  }
  try {
    return Response.json(runAllocation(parsed.data), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return jsonError(422, "ALLOCATION_FAILED", "The allocation input failed validation.");
  }
}
