export const DEFAULT_JSON_BODY_LIMIT = 16 * 1024;

export class HttpError extends Error {
  constructor(message, code, status) {
    super(message);
    this.name = "HttpError";
    this.code = code;
    this.status = status;
  }
}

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

export async function readJsonBody(
  request,
  { maxBytes = DEFAULT_JSON_BODY_LIMIT } = {}
) {
  const declaredLength = request.headers.get("content-length");
  if (
    declaredLength &&
    /^\d+$/.test(declaredLength) &&
    Number(declaredLength) > maxBytes
  ) {
    throw new HttpError("REQUEST_TOO_LARGE", "REQUEST_TOO_LARGE", 413);
  }

  if (!request.body) {
    throw new HttpError("INVALID_JSON", "INVALID_JSON", 400);
  }

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new HttpError("REQUEST_TOO_LARGE", "REQUEST_TOO_LARGE", 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new HttpError("INVALID_JSON", "INVALID_JSON", 400);
  }
}
