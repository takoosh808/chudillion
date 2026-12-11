// Checks every state-changing request passes before we parse it. Returns a Response to send back, or null if fine.
const MAX_BODY = 2_048; // real bodies are well under 500 bytes

export function rejectUnsafe(request: Request): Response | null {
  const origin = request.headers.get("origin");
  // Browsers always send Origin on cross-site POSTs; a mismatch is another site driving the player's browser.
  if (origin && new URL(origin).host !== request.headers.get("host")) return Response.json({ error: "forbidden" }, { status: 403 });
  if (!request.headers.get("content-type")?.includes("application/json")) return Response.json({ error: "json_only" }, { status: 415 });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return Response.json({ error: "too_large" }, { status: 413 });
  return null;
}
