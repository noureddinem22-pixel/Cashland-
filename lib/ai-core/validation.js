export const MAX_MESSAGES = 12;
export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_FORWARD_CHARS = 1100;
export const MAX_PAYLOAD_BYTES = 16000;

export function validMessages(messages) {
  return (
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= MAX_MESSAGES &&
    messages.every(
      (item) =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string" &&
        item.content.trim().length > 0 &&
        item.content.length <= MAX_MESSAGE_LENGTH,
    )
  );
}

export function validTaskType(value) {
  return typeof value === "string" && /^[a-z0-9._:-]{2,80}$/i.test(value);
}

export function validPayload(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Buffer.byteLength(JSON.stringify(value), "utf8") <= MAX_PAYLOAD_BYTES;
}

export function validIdempotencyKey(value) {
  return (
    value === null ||
    (typeof value === "string" && value.length >= 1 && value.length <= 128)
  );
}
