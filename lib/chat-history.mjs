export const MAX_MESSAGES = 20;
export const MAX_MESSAGE_LENGTH = 1500;
export const MAX_CONTEXT_MESSAGES = 8;

export function isValidHistory(messages) {
  return (
    Array.isArray(messages) &&
    messages.length >= 1 &&
    messages.length <= MAX_MESSAGES &&
    messages.every(
      (message) =>
        message &&
        ["user", "assistant"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.length > 0 &&
        message.content.length <= MAX_MESSAGE_LENGTH
    )
  );
}

export function toApiMessages(messages) {
  return messages.filter(
    (message) => message && (message.role === "user" || message.role === "assistant")
  );
}

function toLine(message) {
  return `${message.role === "user" ? "Utilisateur" : "DAHKA"}: ${message.content}`;
}

export function buildUpstreamMessage(messages, maxLength = MAX_MESSAGE_LENGTH) {
  const recent = messages.slice(-MAX_CONTEXT_MESSAGES);
  if (recent.length === 0) return "";

  let out = toLine(recent[recent.length - 1]);
  if (out.length > maxLength) {
    return out.slice(0, Math.max(0, maxLength - 3)) + "...";
  }

  for (let index = recent.length - 2; index >= 0; index -= 1) {
    const line = toLine(recent[index]);
    if (out.length + 1 + line.length > maxLength) break;
    out = `${line}\n${out}`;
  }
  return out;
}
