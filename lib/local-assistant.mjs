const INTENTS = [
  {
    id: "greeting",
    pattern: /(bonjour|salut|hello|salam|مرحبا|أهلا)/i,
    reply: "Bonjour. Le moteur IA est momentanément indisponible, mais je peux vous renseigner sur les services DAHKA ONE : diagnostic, réparation d'applications, automatisation et maintenance."
  },
  {
    id: "pricing",
    pattern: /(prix|tarif|coût|cout|combien|devis|budget)/i,
    reply: "Les prix ne sont pas publiés sans audit. NEXUS Repair AI propose un diagnostic, un Repair Sprint et une maintenance. Le tarif est fixé après vérification du périmètre, des coûts réels et des taxes. Aucun prix final n'est inventé."
  },
  {
    id: "security",
    pattern: /(sécurité|securite|secret|token|clé|cle|mot de passe|password)/i,
    reply: "Ne transmettez jamais de clé API, token ou mot de passe dans une conversation ou un dépôt. Utilisez les variables d'environnement du fournisseur. Les secrets ne doivent pas être affichés dans les logs ni dans le frontend."
  },
  {
    id: "repair",
    pattern: /(réparation|reparation|réparer|reparer|bug|erreur|build|application|site|api|déploiement|deploiement)/i,
    reply: "NEXUS Repair AI intervient sur les builds en échec, APIs instables, dépendances cassées et applications sans tests. La méthode est : reproduire, corriger, tester, construire et documenter. Une intervention en production nécessite une autorisation explicite."
  },
  {
    id: "commerce",
    pattern: /(clic dino|shopify|tiktok|e-commerce|ecommerce|boutique)/i,
    reply: "CLIC DINO est en phase de vérification. Les coûts fournisseurs, les droits de revente TikTok, la conformité DPL et la fiscalité ne sont pas encore confirmés. Aucun stock, prix ou revenu n'est annoncé sans preuve."
  },
  {
    id: "nexus",
    pattern: /(nexus|control tower|tableau de bord|dashboard)/i,
    reply: "NEXUS Control Tower centralise les projets, les offres, les tâches, les agents et les preuves. Le staging affiche les états réels et les prix non vérifiés. Aucune donnée secrète n'y est publiée."
  },
  {
    id: "contact",
    pattern: /(contact|support|rendez-vous|appel|email|e-mail)/i,
    reply: "Le canal de contact commercial n'est pas encore configuré. Préparez un résumé du problème, la stack, le dépôt concerné et les critères de réussite. Aucun rendez-vous ne peut être confirmé sans validation humaine."
  }
];

export function localReply(message) {
  const text = typeof message === "string" ? message.trim() : "";
  if (!text) {
    return { reply: "Le moteur IA est indisponible. Posez une question sur les services DAHKA ONE.", intent: "empty" };
  }
  const intent = INTENTS.find((item) => item.pattern.test(text));
  if (intent) return { reply: intent.reply, intent: intent.id };
  return {
    reply: "Le moteur IA est momentanément indisponible. Je peux répondre sur NEXUS Repair AI, les tarifs, CLIC DINO, la sécurité ou le support. Aucune information non vérifiée ne sera inventée.",
    intent: "fallback"
  };
}
