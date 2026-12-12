export function jsonError(message, status, requestId, code, extra = {}) {
  return Response.json(
    { error: message, code, requestId, ...extra },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export function jsonOk(data, headers = {}) {
  return Response.json(data, {
    headers: { "Cache-Control": "no-store", ...headers },
  });
}
