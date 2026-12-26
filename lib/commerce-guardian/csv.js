// DAHKA Commerce Guardian — import CSV catalogue (MVP v1).
//
// Parsing local et déterministe : séparateurs , ; ou tabulation, guillemets,
// BOM, décimales FR/EN, en-têtes Shopify FR/EN. Aucune donnée ne quitte
// l'appareil : ce module ne fait aucun appel réseau.

export const MAX_CSV_BYTES = 20 * 1024 * 1024;
export const MAX_CSV_ROWS = 50000;

const HEADER_ALIASES = Object.freeze({
  handle: ["handle", "url handle", "poignee", "identifiant url"],
  title: ["title", "titre", "name", "nom", "product title", "titre du produit"],
  description: [
    "body html",
    "body (html)",
    "description",
    "description html",
    "product description",
  ],
  type: ["type", "product type", "type de produit"],
  category: ["category", "categorie", "product category", "categorie du produit", "tags"],
  status: ["status", "statut", "published", "publie"],
  image: ["image src", "image", "image url", "url image", "photo"],
  seoTitle: ["seo title", "titre seo", "meta title"],
  seoDescription: ["seo description", "description seo", "meta description"],
  sku: ["variant sku", "sku", "reference", "ref", "variant reference"],
  price: ["variant price", "price", "prix", "prix de vente"],
  compareAtPrice: [
    "variant compare at price",
    "compare at price",
    "prix barre",
    "prix compare",
    "prix avant promotion",
  ],
  inventory: [
    "variant inventory qty",
    "inventory quantity",
    "inventory",
    "stock",
    "quantite",
    "quantite en stock",
  ],
  inventoryTracked: [
    "variant inventory tracker",
    "inventory tracker",
    "suivi de stock",
    "track inventory",
  ],
  barcode: ["variant barcode", "barcode", "code-barres", "code barres", "ean", "gtin"],
  weight: ["variant grams", "weight", "poids", "poids (g)", "weight (g)", "variant weight"],
  requiresShipping: ["variant requires shipping", "requires shipping", "expedition requise"],
  option1: ["option1 value", "option 1", "option1"],
  option2: ["option2 value", "option 2", "option2"],
  option3: ["option3 value", "option 3", "option3"],
});

function normalizeHeader(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function mapHeaders(headers) {
  const mapping = {};
  const normalized = headers.map(normalizeHeader);
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const index = normalized.findIndex((header) => aliases.includes(header));
    if (index >= 0) mapping[field] = index;
  }
  return mapping;
}

export function detectDelimiter(firstLine) {
  const counts = { ",": 0, ";": 0, "\t": 0 };
  let inQuotes = false;
  for (const char of String(firstLine || "")) {
    if (char === '"') inQuotes = !inQuotes;
    else if (!inQuotes && char in counts) counts[char] += 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

export function parseCsvRows(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  const source = String(text || "").replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else inQuotes = false;
      } else cell += char;
    } else if (char === '"') inQuotes = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      row.push(cell);
      cell = "";
      if (row.some((value) => value.trim() !== "")) rows.push(row);
      row = [];
    } else cell += char;
  }
  row.push(cell);
  if (row.some((value) => value.trim() !== "")) rows.push(row);
  return rows;
}

export function parseNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const cleaned = String(value ?? "")
    .replace(/[\s\u00A0€$£]/g, "")
    .trim();
  if (!cleaned) return null;
  let normalized = cleaned;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    // 1.234,56 (FR) ou 1,234.56 (EN) : le dernier séparateur est décimal.
    normalized =
      cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")
        ? cleaned.replace(/\./g, "").replace(",", ".")
        : cleaned.replace(/,/g, "");
  } else if (cleaned.includes(",")) {
    normalized = cleaned.replace(",", ".");
  }
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function parseBoolean(value, fallback = true) {
  const normalized = normalizeKeyLoose(value);
  if (!normalized) return fallback;
  if (["true", "oui", "yes", "1", "shopify"].includes(normalized)) return true;
  if (["false", "non", "no", "0"].includes(normalized)) return false;
  return fallback;
}

function normalizeKeyLoose(value) {
  return String(value ?? "").trim().toLowerCase();
}

function normalizeStatus(value) {
  const normalized = normalizeKeyLoose(value);
  if (!normalized) return "active";
  if (["draft", "brouillon", "false", "non"].includes(normalized)) return "draft";
  if (["archived", "archive", "archivé"].includes(normalized)) return "archived";
  return "active";
}

/**
 * Transforme un CSV catalogue en produits normalisés pour le moteur.
 * Les lignes Shopify d'un même produit (même handle, ou même titre) sont
 * regroupées : variantes et images fusionnées.
 * @returns {{ok:true, products, rowsRead, rowsRejected, mapping, delimiter}
 *   | {ok:false, code, message}}
 */
export function parseCatalogueCsv(text, { maxBytes = MAX_CSV_BYTES, maxRows = MAX_CSV_ROWS } = {}) {
  const source = String(text ?? "");
  if (new Blob([source]).size > maxBytes)
    return { ok: false, code: "CSV_TOO_LARGE", message: "Fichier trop volumineux (20 Mo maximum)." };
  if (!source.trim())
    return { ok: false, code: "CSV_EMPTY", message: "Le fichier est vide." };

  const firstLine = source.split(/\r?\n/, 1)[0];
  const delimiter = detectDelimiter(firstLine);
  const rows = parseCsvRows(source, delimiter);
  if (rows.length < 2)
    return { ok: false, code: "CSV_NO_ROWS", message: "Aucune ligne de produit trouvée." };
  if (rows.length - 1 > maxRows)
    return { ok: false, code: "CSV_TOO_MANY_ROWS", message: "Trop de lignes (50 000 maximum)." };

  const headers = rows[0];
  const mapping = mapHeaders(headers);
  if (mapping.title === undefined && mapping.sku === undefined)
    return {
      ok: false,
      code: "CSV_MISSING_COLUMNS",
      message:
        "Colonnes essentielles absentes : il faut au minimum un titre ou un SKU. Vérifiez l'export ou utilisez le modèle CSV.",
    };

  const cell = (row, field) =>
    mapping[field] === undefined ? "" : String(row[mapping[field]] ?? "").trim();

  const byKey = new Map();
  let rowsRejected = 0;
  for (const row of rows.slice(1)) {
    const title = cell(row, "title");
    const sku = cell(row, "sku");
    const handleKey = normalizeKeyLoose(cell(row, "handle"));
    // Lignes image Shopify : ni titre ni SKU, mais un handle connu.
    if (!title && !sku && !(handleKey && byKey.has(handleKey))) {
      rowsRejected += 1;
      continue;
    }
    const key = handleKey || normalizeKeyLoose(title) || sku;
    if (!byKey.has(key)) {
      byKey.set(key, {
        title,
        description: cell(row, "description"),
        status: normalizeStatus(cell(row, "status")),
        type: cell(row, "type"),
        category: cell(row, "category"),
        handle: cell(row, "handle"),
        seoTitle: cell(row, "seoTitle"),
        seoDescription: cell(row, "seoDescription"),
        images: [],
        variants: [],
      });
    }
    const product = byKey.get(key);
    if (!product.title && title) product.title = title;
    if (!product.description) product.description = cell(row, "description");
    const image = cell(row, "image");
    if (image && !product.images.includes(image)) product.images.push(image);

    const hasVariantData =
      sku || cell(row, "price") || cell(row, "inventory") || cell(row, "barcode");
    if (hasVariantData) {
      const gramsHeader = normalizeHeader(headers[mapping.weight] || "");
      let weight = parseNumber(cell(row, "weight"));
      if (weight !== null && gramsHeader.includes("gram")) weight = weight / 1000;
      product.variants.push({
        sku,
        price: parseNumber(cell(row, "price")),
        compareAtPrice: parseNumber(cell(row, "compareAtPrice")),
        inventory: parseNumber(cell(row, "inventory")),
        inventoryTracked: parseBoolean(cell(row, "inventoryTracked"), true),
        barcode: cell(row, "barcode"),
        weight,
        requiresShipping: parseBoolean(cell(row, "requiresShipping"), true),
        options: [cell(row, "option1"), cell(row, "option2"), cell(row, "option3")].filter(Boolean),
      });
    }
  }

  const products = [...byKey.values()];
  if (products.length === 0)
    return { ok: false, code: "CSV_NO_PRODUCTS", message: "Aucun produit exploitable dans le fichier." };

  return {
    ok: true,
    products,
    rowsRead: rows.length - 1,
    rowsRejected,
    mapping,
    delimiter,
  };
}

export const CSV_TEMPLATE = [
  "Handle,Title,Body (HTML),Type,Status,Image Src,SEO Title,SEO Description,Variant SKU,Variant Price,Variant Compare At Price,Variant Inventory Qty,Variant Barcode,Variant Grams,Option1 Value",
  'exemple-produit,Exemple de produit,"Description complète du produit, son usage et ses bénéfices pour le client.",Accessoires,active,https://example.com/photo.jpg,Titre SEO exemple,Description SEO exemple,SKU-001,29.90,39.90,25,3701234567890,250,Unique',
].join("\n");
