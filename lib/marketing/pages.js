export const MARKETING_PAGES = Object.freeze([
  { key: "assistantDarija", slug: "assistant-darija" },
  { key: "chatbotFrancais", slug: "chatbot-francais" },
  { key: "chatbotEntreprise", slug: "chatbot-entreprise" },
  { key: "alternativeChatgpt", slug: "alternative-chatgpt" },
]);

export const MARKETING_SLUGS = Object.freeze(
  MARKETING_PAGES.map((page) => page.slug),
);

export function getMarketingPage(messages, key) {
  const page = messages?.marketing?.pages?.[key];
  if (!page) return null;
  const meta = MARKETING_PAGES.find((entry) => entry.key === key);
  if (!meta) return null;
  return { ...page, key, slug: meta.slug };
}
