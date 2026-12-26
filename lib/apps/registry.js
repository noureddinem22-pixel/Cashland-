export const APP_CATEGORIES = Object.freeze([
  "commerce",
  "business",
  "support",
  "language",
  "automation",
  "operations",
  "search",
  "finance",
  "innovation",
  "proof",
  "project",
]);

const sampleProducts = [
  {
    title: "Sac week-end Clic Dino",
    price: 39.9,
    currency: "EUR",
    brand: "Clic Dino",
    category: "bagagerie",
    image: "https://example.com/sac.jpg",
    stock: 12,
  },
  {
    title: "Ceinture cuir",
    price: 24.9,
    currency: "EUR",
    brand: "Clic Dino",
    category: "accessoire",
    image: "",
    stock: 0,
  },
];

const sampleSteps = [
  { type: "log", message: "Nouvelle commande reçue" },
  { type: "condition", field: "total", equals: ">=100" },
  { type: "email", to: "equipe@example.com" },
];

const sampleDocuments = [
  {
    title: "Assistant darija pour équipes support",
    tags: ["darija", "support", "assistant"],
    body: "DAHKA IA répond en français et en darija algérienne pour les équipes support.",
  },
  {
    title: "Tarifs Pro et Business",
    tags: ["tarifs", "pro", "business"],
    body: "Le plan Pro couvre 100 messages par jour. Le plan Business monte à 500 messages.",
  },
];

const sampleInvoices = [
  { amountCents: 990, currency: "EUR", status: "paid", interval: "monthly" },
  { amountCents: 9900, currency: "EUR", status: "paid", interval: "yearly" },
  { amountCents: 4900, currency: "EUR", status: "open", interval: "monthly" },
];

const sampleIdeas = [
  {
    title: "Assistant darija pour le support",
    impact: 4,
    effort: 2,
    risk: 2,
    confidence: 4,
    strategicFit: 5,
  },
  {
    title: "Refonte complète du catalogue",
    impact: 3,
    effort: 5,
    risk: 4,
    confidence: 2,
    strategicFit: 3,
  },
];

const sampleTasks = [
  { id: "brief", title: "Cadrer le besoin", status: "done", estimate: 2, dependsOn: [], owner: "DAHKA" },
  { id: "build", title: "Construire la solution", status: "todo", estimate: 8, dependsOn: ["brief"], owner: "DAHKA" },
  { id: "proof", title: "Rassembler les preuves", status: "todo", estimate: 3, dependsOn: ["build"], owner: "DAHKA" },
];

export const APPS = Object.freeze([
  {
    slug: "clic-dino",
    key: "clicDino",
    category: "commerce",
    action: "catalog",
    fields: [{ name: "products", type: "json", defaultValue: sampleProducts }],
  },
  {
    slug: "nexus-business-ai",
    key: "nexusBusiness",
    category: "business",
    action: "qualify",
    fields: [
      { name: "company", type: "text", defaultValue: "Atlas Logistique" },
      { name: "employees", type: "number", min: 1, max: 100000, defaultValue: 40 },
      { name: "budgetEur", type: "number", min: 0, max: 1000000, defaultValue: 1200 },
      {
        name: "timeline",
        type: "select",
        options: ["immediate", "quarter", "year"],
        defaultValue: "quarter",
      },
      {
        name: "need",
        type: "textarea",
        defaultValue: "Nous voulons automatiser les réponses au support en français et en darija.",
      },
      { name: "existingTool", type: "text", defaultValue: "aucun" },
    ],
  },
  {
    slug: "nexus-repair-ai",
    key: "nexusRepair",
    category: "support",
    action: "diagnose",
    fields: [
      {
        name: "device",
        type: "select",
        options: ["phone", "laptop", "tablet", "console", "other"],
        defaultValue: "laptop",
      },
      {
        name: "symptom",
        type: "textarea",
        defaultValue: "Le portable chauffe et le ventilateur fait un bruit fort.",
      },
      { name: "ageMonths", type: "number", min: 0, max: 240, defaultValue: 30 },
      {
        name: "priorRepair",
        type: "select",
        options: ["none", "once", "twice"],
        defaultValue: "none",
      },
      {
        name: "urgency",
        type: "select",
        options: ["low", "normal", "high"],
        defaultValue: "normal",
      },
    ],
  },
  {
    slug: "boalem-ai",
    key: "boalem",
    category: "language",
    action: "brief",
    fields: [
      {
        name: "text",
        type: "textarea",
        defaultValue: "واش راك؟ كيفاش نقدر نعاونك اليوم؟",
      },
      {
        name: "channel",
        type: "select",
        options: ["web", "phone", "whatsapp"],
        defaultValue: "web",
      },
      {
        name: "audience",
        type: "select",
        options: ["consumer", "business"],
        defaultValue: "business",
      },
    ],
  },
  {
    slug: "dzirigpt-infinity",
    key: "dzirigpt",
    category: "language",
    action: "prepare",
    fields: [
      {
        name: "message",
        type: "textarea",
        defaultValue: "Explique-moi comment suivre ma commande, wach kayen chi problème?",
      },
      { name: "history", type: "json", defaultValue: [] },
    ],
  },
  {
    slug: "aura-automation-hub",
    key: "aura",
    category: "automation",
    action: "plan",
    fields: [
      { name: "name", type: "text", defaultValue: "Relance commande" },
      {
        name: "trigger",
        type: "select",
        options: ["form_submit", "order_paid", "lead_created", "schedule"],
        defaultValue: "order_paid",
      },
      { name: "steps", type: "json", defaultValue: sampleSteps },
    ],
  },
  {
    slug: "dahka-os",
    key: "dahkaOs",
    category: "operations",
    action: "controlTower",
    fields: [
      {
        name: "apps",
        type: "json",
        defaultValue: [
          { name: "Chatbot", status: "up", uptime: 99.9, incidents: 0 },
          { name: "Paiement", status: "degraded", uptime: 98.2, incidents: 1 },
          { name: "Catalogue", status: "down", uptime: 90, incidents: 2 },
        ],
      },
    ],
  },
  {
    slug: "dreaming",
    key: "dreaming",
    category: "search",
    action: "search",
    fields: [
      { name: "query", type: "text", defaultValue: "darija support" },
      { name: "documents", type: "json", defaultValue: sampleDocuments },
    ],
  },
  {
    slug: "dahka-fin-log",
    key: "finLog",
    category: "finance",
    action: "ledger",
    fields: [
      { name: "invoices", type: "json", defaultValue: sampleInvoices },
      { name: "monthlyCostsEur", type: "number", min: 0, max: 1000000, defaultValue: 150 },
      { name: "cashEur", type: "number", min: 0, max: 100000000, defaultValue: 3000 },
    ],
  },
  {
    slug: "innovatepro",
    key: "innovatepro",
    category: "innovation",
    action: "score",
    fields: [
      {
        name: "mode",
        type: "select",
        options: ["single", "portfolio"],
        defaultValue: "single",
      },
      { name: "title", type: "text", defaultValue: "Assistant darija pour le support" },
      { name: "impact", type: "number", min: 1, max: 5, defaultValue: 4 },
      { name: "effort", type: "number", min: 1, max: 5, defaultValue: 2 },
      { name: "risk", type: "number", min: 1, max: 5, defaultValue: 2 },
      { name: "confidence", type: "number", min: 1, max: 5, defaultValue: 4 },
      { name: "strategicFit", type: "number", min: 1, max: 5, defaultValue: 5 },
      { name: "ideas", type: "json", defaultValue: sampleIdeas },
    ],
  },
  {
    slug: "proofflow",
    key: "proofflow",
    category: "proof",
    action: "review",
    fields: [
      {
        name: "deliverable",
        type: "select",
        options: ["service", "invoice", "product", "partnership"],
        defaultValue: "service",
      },
      {
        name: "proofs",
        type: "json",
        defaultValue: ["quote", "contract", "invoice"],
      },
    ],
  },
  {
    slug: "projectflow",
    key: "projectflow",
    category: "project",
    action: "planProject",
    fields: [{ name: "tasks", type: "json", defaultValue: sampleTasks }],
  },
]);

export const APP_SLUGS = Object.freeze(APPS.map((app) => app.slug));

export function getApp(slug) {
  return APPS.find((app) => app.slug === slug) || null;
}

export function listApps() {
  return [...APPS];
}
