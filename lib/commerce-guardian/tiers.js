// DAHKA Commerce Guardian — paliers de surveillance mensuels (EUR).
//
// Source unique des paliers 9/19/29 € : page tarifs, page produit et
// produits Stripe doivent décrire exactement la même offre. Les seuils
// sont cohérents avec le pilote accompagné (jusqu'à 5 000 références) :
// aucun palier ne promet plus que le pilote. Offre présentée comme à
// valider par l'usage après le pilote, jamais comme un résultat : aucun
// abonnement n'est encore vendu, aucune promesse de ventes, activation
// uniquement après le pilote et conditions de facturation finalisées.

export const GUARDIAN_TIERS = Object.freeze([
  Object.freeze({
    id: "essentiel",
    priceEur: 9,
    maxReferences: 500,
    checksPerMonth: 1,
  }),
  Object.freeze({
    id: "croissance",
    priceEur: 19,
    maxReferences: 2000,
    checksPerMonth: 2,
  }),
  Object.freeze({
    id: "pro",
    priceEur: 29,
    maxReferences: 5000,
    checksPerMonth: 4,
  }),
]);

const TIER_COPY = Object.freeze({
  fr: Object.freeze({
    essentiel: Object.freeze({
      name: "Surveillance Essentiel — 9 €/mois",
      body: "Jusqu'à 500 références, 1 contrôle complet par mois (14 contrôles qualité) sur l'export CSV que vous fournissez, rapport priorisé et suivi de l'évolution du score de santé.",
    }),
    croissance: Object.freeze({
      name: "Surveillance Croissance — 19 €/mois",
      body: "Jusqu'à 2 000 références, 2 contrôles complets par mois (14 contrôles qualité), comparaison avec le contrôle précédent pour voir ce qui s'améliore ou se dégrade, rapport priorisé et suivi du score.",
    }),
    pro: Object.freeze({
      name: "Surveillance Pro — 29 €/mois",
      body: "Jusqu'à 5 000 références, 1 contrôle complet par semaine (14 contrôles qualité), comparaison avec le contrôle précédent, rapport priorisé, suivi du score et revue écrite mensuelle des corrections à faire en premier.",
    }),
    note: "Paliers proposés après le pilote accompagné, au niveau adapté à la taille de votre catalogue, et à valider par l'usage : aucun abonnement n'est encore vendu et ces seuils pourront être ajustés avant le premier abonnement, sans effet rétroactif. La surveillance travaille sur l'export CSV que vous fournissez à chaque contrôle : aucune connexion automatique à votre boutique, aucune modification de votre catalogue, aucune promesse d'augmentation des ventes. Au-delà de 5 000 références, un devis spécifique est nécessaire. Aucun paiement n'est prélevé depuis cette page ; l'activation se fait après le pilote, une fois les conditions de facturation et de résiliation publiées.",
  }),
  en: Object.freeze({
    essentiel: Object.freeze({
      name: "Essential monitoring — €9/month",
      body: "Up to 500 references, 1 full check per month (14 quality checks) on the CSV export you provide, a prioritised report and health-score tracking over time.",
    }),
    croissance: Object.freeze({
      name: "Growth monitoring — €19/month",
      body: "Up to 2,000 references, 2 full checks per month (14 quality checks), comparison with the previous check to see what improves or worsens, a prioritised report and score tracking.",
    }),
    pro: Object.freeze({
      name: "Pro monitoring — €29/month",
      body: "Up to 5,000 references, 1 full check per week (14 quality checks), comparison with the previous check, a prioritised report, score tracking and a monthly written review of the fixes to do first.",
    }),
    note: "Tiers offered after the guided pilot, matched to your catalogue size, and to be validated through real use: no subscription has been sold yet and these thresholds may be adjusted before the first subscription, with no retroactive effect. Monitoring works on the CSV export you provide for each check: no automatic connection to your store, no modification of your catalogue, no promise of increased sales. Beyond 5,000 references, a specific quote is required. No payment is taken from this page; activation happens after the pilot, once billing and cancellation terms are published.",
  }),
  ar: Object.freeze({
    essentiel: Object.freeze({
      name: "مراقبة أساسية — 9 €/شهر",
      body: "حتى 500 مرجع، فحص كامل واحد شهريًا (14 فحص جودة) على ملف CSV الذي تقدّمه، تقرير مرتّب بالأولوية وتتبّع تطوّر درجة الصحة.",
    }),
    croissance: Object.freeze({
      name: "مراقبة النمو — 19 €/شهر",
      body: "حتى 2000 مرجع، فحصان كاملان شهريًا (14 فحص جودة)، مقارنة مع الفحص السابق لمعرفة ما يتحسّن أو يتدهور، تقرير مرتّب بالأولوية وتتبّع الدرجة.",
    }),
    pro: Object.freeze({
      name: "مراقبة احترافية — 29 €/شهر",
      body: "حتى 5000 مرجع، فحص كامل واحد أسبوعيًا (14 فحص جودة)، مقارنة مع الفحص السابق، تقرير مرتّب بالأولوية، تتبّع الدرجة ومراجعة مكتوبة شهرية للتصحيحات ذات الأولوية.",
    }),
    note: "مستويات مقترحة بعد العرض التجريبي المرافق، بما يناسب حجم كتالوجك، ويجب التحقق منها بالاستخدام الفعلي: لم يُبع أي اشتراك بعد، وقد تُعدّل هذه الحدود قبل أول اشتراك دون أثر رجعي. تعمل المراقبة على ملف CSV الذي تقدّمه في كل فحص: لا اتصال تلقائي بمتجرك، لا تعديل لكتالوجك، ولا أي وعد بزيادة المبيعات. فوق 5000 مرجع، يلزم عرض سعر خاص. لا يُقتطع أي دفع من هذه الصفحة؛ التفعيل يتم بعد العرض التجريبي، بعد نشر شروط الفوترة والإلغاء.",
  }),
  es: Object.freeze({
    essentiel: Object.freeze({
      name: "Supervisión Esencial — 9 €/mes",
      body: "Hasta 500 referencias, 1 control completo al mes (14 controles de calidad) sobre la exportación CSV que nos facilites, informe priorizado y seguimiento de la evolución de la puntuación de salud.",
    }),
    croissance: Object.freeze({
      name: "Supervisión Crecimiento — 19 €/mes",
      body: "Hasta 2 000 referencias, 2 controles completos al mes (14 controles de calidad), comparación con el control anterior para ver qué mejora o empeora, informe priorizado y seguimiento de la puntuación.",
    }),
    pro: Object.freeze({
      name: "Supervisión Pro — 29 €/mes",
      body: "Hasta 5 000 referencias, 1 control completo por semana (14 controles de calidad), comparación con el control anterior, informe priorizado, seguimiento de la puntuación y revisión escrita mensual de las correcciones prioritarias.",
    }),
    note: "Niveles propuestos tras el piloto acompañado, al nivel adaptado al tamaño de tu catálogo, y por validar con el uso real: aún no se ha vendido ninguna suscripción y estos umbrales podrán ajustarse antes de la primera suscripción, sin efecto retroactivo. La supervisión trabaja sobre la exportación CSV que nos facilites en cada control: sin conexión automática a tu tienda, sin modificación de tu catálogo, sin promesa de aumento de ventas. Más allá de 5 000 referencias se necesita un presupuesto específico. No se cobra ningún pago desde esta página; la activación se hace tras el piloto, una vez publicadas las condiciones de facturación y cancelación.",
  }),
  pt: Object.freeze({
    essentiel: Object.freeze({
      name: "Supervisão Essencial — 9 €/mês",
      body: "Até 500 referências, 1 controlo completo por mês (14 controlos de qualidade) sobre a exportação CSV que nos fornecer, relatório priorizado e acompanhamento da evolução da pontuação de saúde.",
    }),
    croissance: Object.freeze({
      name: "Supervisão Crescimento — 19 €/mês",
      body: "Até 2 000 referências, 2 controlos completos por mês (14 controlos de qualidade), comparação com o controlo anterior para ver o que melhora ou piora, relatório priorizado e acompanhamento da pontuação.",
    }),
    pro: Object.freeze({
      name: "Supervisão Pro — 29 €/mês",
      body: "Até 5 000 referências, 1 controlo completo por semana (14 controlos de qualidade), comparação com o controlo anterior, relatório priorizado, acompanhamento da pontuação e revisão escrita mensal das correções prioritárias.",
    }),
    note: "Níveis propostos após o piloto acompanhado, no nível adaptado ao tamanho do seu catálogo, e a validar com o uso real: ainda não foi vendida nenhuma subscrição e estes limiares poderão ser ajustados antes da primeira subscrição, sem efeito retroativo. A supervisão trabalha sobre a exportação CSV que nos fornecer em cada controlo: sem ligação automática à sua loja, sem modificação do seu catálogo, sem promessa de aumento de vendas. Além de 5 000 referências é necessário um orçamento específico. Nenhum pagamento é cobrado a partir desta página; a ativação faz-se após o piloto, depois de publicadas as condições de faturação e cancelamento.",
  }),
});

export function getGuardianTiers(locale) {
  const lang = ["en", "es", "pt"].includes(locale) ? locale : locale === "ar" || locale === "dz" ? "ar" : "fr";
  const copy = TIER_COPY[lang];
  return {
    tiers: GUARDIAN_TIERS.map((tier) => ({ ...tier, ...copy[tier.id] })),
    note: copy.note,
  };
}
