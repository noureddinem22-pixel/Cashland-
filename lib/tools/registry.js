import { getMarginCopy } from "../margin/copy.js";
import { getVatCopy } from "../vat/copy.js";
import { getRoasCopy } from "../roas/copy.js";
import { getNexusCopy } from "../nexus/copy.js";
import { getRepairCopy } from "../repair/copy.js";

export const TOOL_DEFINITIONS = Object.freeze([
  {
    slug: "marge",
    path: "/marge",
    name: "MARGE NETTE",
    category: "commerce",
    module: "margin",
    api: "margin",
    docs: "MARGE-NETTE",
    copy: getMarginCopy,
  },
  {
    slug: "tva",
    path: "/tva",
    name: "TVA CLAIRE",
    category: "facturation",
    module: "vat",
    api: "tva",
    docs: "TVA",
    copy: getVatCopy,
  },
  {
    slug: "roas",
    path: "/roas",
    name: "ROAS CLAIRE",
    category: "marketing",
    module: "roas",
    api: "roas",
    docs: "ROAS",
    copy: getRoasCopy,
  },
  {
    slug: "nexus-business-ai",
    path: "/nexus-business-ai",
    name: "NEXUS BUSINESS AI",
    category: "vente",
    module: "nexus",
    api: "nexus-business-ai",
    docs: "NEXUS-BUSINESS",
    copy: getNexusCopy,
  },
  {
    slug: "nexus-repair-ai",
    path: "/nexus-repair-ai",
    name: "NEXUS REPAIR AI",
    category: "support",
    module: "repair",
    api: "nexus-repair-ai",
    docs: "NEXUS-REPAIR",
    copy: getRepairCopy,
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
      module: tool.module,
      api: tool.api,
      docs: tool.docs,
      title: copy.title,
      description: copy.metaDescription,
      lead: copy.lead,
    };
  });
}

export function getTool(slug, locale = "fr") {
  return listTools(locale).find((tool) => tool.slug === slug) || null;
}
