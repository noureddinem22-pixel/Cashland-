import { getMarginCopy } from "../margin/copy.js";
import { getVatCopy } from "../vat/copy.js";

export const TOOL_DEFINITIONS = Object.freeze([
  {
    slug: "marge",
    path: "/marge",
    name: "MARGE NETTE",
    category: "commerce",
    copy: getMarginCopy,
  },
  {
    slug: "tva",
    path: "/tva",
    name: "TVA CLAIRE",
    category: "facturation",
    copy: getVatCopy,
  },
]);

export function listTools(locale = "fr") {
  return TOOL_DEFINITIONS.map((tool) => {
    const copy = tool.copy(locale);
    return {
      slug: tool.slug,
      path: tool.path,
      name: tool.name,
      category: tool.category,
      title: copy.title,
      description: copy.metaDescription,
      lead: copy.lead,
    };
  });
}

export function getTool(slug, locale = "fr") {
  return listTools(locale).find((tool) => tool.slug === slug) || null;
}
