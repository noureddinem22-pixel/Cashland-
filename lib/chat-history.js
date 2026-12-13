export const CHAT_HISTORY_MESSAGES = 8;
export const CHAT_MESSAGE_MAX_CHARS = 4000;
// Keep headroom under the route's 32 KB body cap for JSON overhead.
export const CHAT_HISTORY_MAX_BYTES = 30 * 1024;

const ALLOWED_ROLES = new Set(["user", "assistant"]);
const encoder = new TextEncoder();

function trimContent(content) {
  if (content.length <= CHAT_MESSAGE_MAX_CHARS) return content;
  let end = CHAT_MESSAGE_MAX_CHARS;
  const unit = content.charCodeAt(end - 1);
  if (unit >= 0xd800 && unit <= 0xdbff) end -= 1;
  return content.slice(0, end);
}

export function buildChatHistory(messages, pending) {
  const candidates = [...messages, pending]
    .filter(
      (message) =>
        message &&
        ALLOWED_ROLES.has(message.role) &&
        typeof message.content === "string" &&
        message.content.trim().length > 0
    )
    .slice(-CHAT_HISTORY_MESSAGES)
    .map((message) => ({
      role: message.role,
      content: trimContent(message.content),
    }));

  while (
    candidates.length > 1 &&
    encoder.encode(JSON.stringify({ messages: candidates })).length >
      CHAT_HISTORY_MAX_BYTES
  ) {
    candidates.shift();
  }
  return candidates;
}
