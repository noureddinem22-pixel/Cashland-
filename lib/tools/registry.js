import { getMarginCopy } from "../margin/copy.js";
import { getVatCopy } from "../vat/copy.js";
import { getRoasCopy } from "../roas/copy.js";
import { getNexusCopy } from "../nexus/copy.js";
import { getRepairCopy } from "../repair/copy.js";
import { getCalcCopy } from "../calc/copy.js";

// The /lib/calc calculators share one engine, one page and one client. Adding a
// calculator is one entry in /lib/calc/specs.js, one block in the copy catalogue
// and one line here; `npm run tools:audit` then enforces the files that must exist.
const CALC_TOOLS = [
  {
    slug: "prix-de-vente",
    path: "/prix-de-vente",
    category: "commerce",
    module: "prix-de-vente",
    api: "prix-de-vente",
    docs: "PRIX-DE-VENTE",
  },
  {
    slug: "cod",
    path: "/cod",
    category: "commerce",
    module: "cod",
    api: "cod",
    docs: "COD",
  },
  {
    slug: "commission-affiliation",
    path: "/commission-affiliation",
    category: "commerce",
    module: "commission-affiliation",
    api: "commission-affiliation",
    docs: "COMMISSION-AFFILIATION",
  },
  {
    slug: "objectif-ca",
    path: "/objectif-ca",
    category: "marketing",
    module: "objectif-ca",
    api: "objectif-ca",
    docs: "OBJECTIF-CA",
  },
  {
    slug: "cac-ltv",
    path: "/cac-ltv",
    category: "marketing",
    module: "cac-ltv",
    api: "cac-ltv",
    docs: "CAC-LTV",
  },
].map((tool) => ({
  ...tool,
  name: getCalcCopy(tool.slug, "fr").name,
  copy: (locale) => getCalcCopy(tool.slug, locale),
}));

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
  ...CALC_TOOLS,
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
