import { limitText } from "./guardrails.js";

export function createMemory({ system, maxMessages = 20, maxChars = 24000 } = {}) {
  const messages = [];

  if (system) messages.push({ role: "system", content: system });

  function totalChars() {
    return messages.reduce((sum, message) => sum + message.content.length, 0);
  }

  function trim() {
    while (messages.length > maxMessages) {
      const index = messages.findIndex((message) => message.role !== "system");
      if (index === -1) break;
      messages.splice(index, 1);
    }

    while (totalChars() > maxChars && messages.length > 1) {
      const index = messages.findIndex((message) => message.role !== "system");
      if (index === -1) break;
      messages.splice(index, 1);
    }

    if (messages.length === 1 && totalChars() > maxChars) {
      messages[0] = {
        ...messages[0],
        content: limitText(messages[0].content, maxChars),
      };
    }
  }

  function add(message) {
    if (!message || typeof message.content !== "string") {
      throw new TypeError("message.content must be a string");
    }
    messages.push({ role: message.role ?? "user", content: message.content });
    trim();
  }

  return {
    add,
    snapshot: () => messages.map((message) => ({ ...message })),
    clear: () => {
      messages.length = 0;
      if (system) messages.push({ role: "system", content: system });
    },
    size: () => messages.length,
    chars: totalChars,
  };
}
