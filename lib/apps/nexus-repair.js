import { asEnum, asNumber, asString, normalizeText } from "./validation.js";

// NEXUS REPAIR AI — deterministic fault triage, consumer + B2B intake.
// Safety rules always win. The B2B fields (triageCode, queuePriority,
// dataRisk, intakeChecklist, technicianSummary) are additive: the original
// contract is unchanged and French remains the default locale. Queue
// priority is a triage order only — never an SLA, a price or a deadline.
// Translations ES/PT/AR are not reviewed by a native speaker yet.

const DEVICES = ["phone", "laptop", "tablet", "console", "other"];
const REPAIRS = ["none", "once", "twice"];
const URGENCIES = ["low", "normal", "high"];
export const REPAIR_LOCALES = ["fr", "en", "ar", "es", "pt"];

const L = (fr, en, ar, es, pt) => ({ fr, en, ar, es, pt });

const RULES = [
  {
    id: "SAFETY_FIRE",
    keywords: [
      "fumee", "brule", "etincelle", "gonflee", "gonfle", "smoke", "burning",
      "spark", "swollen", "humo", "quemado", "chispas", "hinchada", "fumaça",
      "fumaca", "queimado", "faíscas", "faiscas", "inchada",
      "دخان", "احتراق", "شرر", "منتفخة", "منتفخ",
    ],
    cause: L(
      "Risque sécurité : batterie ou circuit endommagé",
      "Safety risk: damaged battery or circuit",
      "خطر على السلامة: بطارية أو دائرة تالفة",
      "Riesgo de seguridad: batería o circuito dañado",
      "Risco de segurança: bateria ou circuito danificado",
    ),
    severity: "high",
    safety: true,
    dataRisk: "possible",
    steps: L(
      [
        "Éteindre l'appareil et le débrancher immédiatement",
        "Ne pas charger ni tenter de rallumer l'appareil",
        "Éloigner l'appareil des matières inflammables et contacter un atelier ou le constructeur",
      ],
      [
        "Switch the device off and unplug it immediately",
        "Do not charge it or try to switch it back on",
        "Keep it away from flammable materials and contact a workshop or the manufacturer",
      ],
      [
        "أطفئ الجهاز وافصله فورًا",
        "لا تشحنه ولا تحاول إعادة تشغيله",
        "أبعده عن المواد القابلة للاشتعال واتصل بورشة أو بالمصنّع",
      ],
      [
        "Apague el aparato y desenchúfelo de inmediato",
        "No lo cargue ni intente volver a encenderlo",
        "Aléjelo de materiales inflamables y contacte un taller o el fabricante",
      ],
      [
        "Desligue o aparelho e retire-o da tomada imediatamente",
        "Não o carregue nem tente ligá-lo novamente",
        "Afaste-o de materiais inflamáveis e contacte uma oficina ou o fabricante",
      ],
    ),
  },
  {
    id: "SAFETY_WATER",
    keywords: [
      "eau", "liquide", "water", "tombe dans", "renverse", "mojado", "agua",
      "derramado", "molhado", "água", "derramou", "ماء", "سائل", "بلل",
    ],
    cause: L(
      "Dégât des eaux possible",
      "Possible water damage",
      "ضرر محتمل بالماء",
      "Posible daño por agua",
      "Possível dano por água",
    ),
    severity: "high",
    safety: true,
    dataRisk: "high",
    steps: L(
      [
        "Éteindre l'appareil et ne pas le brancher pour le tester",
        "Retirer la batterie si elle est amovible et sécher l'extérieur",
        "Faire inspecter l'appareil avant toute remise sous tension",
      ],
      [
        "Switch the device off and do not plug it in to test it",
        "Remove the battery if removable and dry the outside",
        "Have the device inspected before powering it on again",
      ],
      [
        "أطفئ الجهاز ولا توصله بالكهرباء لاختباره",
        "أزل البطارية إن كانت قابلة للإزالة وجفّف الخارج",
        "افحص الجهاز قبل إعادة تشغيله",
      ],
      [
        "Apague el aparato y no lo enchufe para probarlo",
        "Retire la batería si es extraíble y seque el exterior",
        "Haga inspeccionar el aparato antes de volver a encenderlo",
      ],
      [
        "Desligue o aparelho e não o ligue à tomada para testar",
        "Retire a bateria se for removível e seque o exterior",
        "Mande inspecionar o aparelho antes de o voltar a ligar",
      ],
    ),
  },
  {
    id: "NO_POWER",
    keywords: [
      "ne s'allume", "ne demarre", "no power", "eteint", "dead", "ne repond",
      "no enciende", "no arranca", "não liga", "nao liga", "não arranca",
      "لا يعمل", "لا يشتغل",
    ],
    cause: L(
      "Alimentation ou batterie défaillante",
      "Faulty power supply or battery",
      "عطل في التغذية أو البطارية",
      "Fuente de alimentación o batería defectuosa",
      "Fonte de alimentação ou bateria defeituosa",
    ),
    severity: "high",
    dataRisk: "possible",
    steps: L(
      [
        "Tester le chargeur et le câble sur une autre prise",
        "Vérifier la tension de la batterie",
        "Tenter un démarrage sur secteur sans batterie",
      ],
      [
        "Test the charger and cable on another socket",
        "Check the battery voltage",
        "Try starting on mains power without the battery",
      ],
      [
        "اختبر الشاحن والكابل على مقبس آخر",
        "تحقق من جهد البطارية",
        "جرّب التشغيل على الكهرباء دون بطارية",
      ],
      [
        "Pruebe el cargador y el cable en otro enchufe",
        "Compruebe el voltaje de la batería",
        "Intente arrancar con corriente sin batería",
      ],
      [
        "Teste o carregador e o cabo noutra tomada",
        "Verifique a tensão da bateria",
        "Tente arrancar ligado à corrente sem bateria",
      ],
    ),
  },
  {
    id: "STORAGE_DATA",
    keywords: [
      "cliquetis", "clacs", "disque non reconnu", "ssd non reconnu",
      "donnees perdues", "fichiers disparus", "clicking", "drive not recognized",
      "data lost", "disco no reconocido", "datos perdidos", "clics",
      "disco não reconhecido", "disco nao reconhecido", "dados perdidos",
      "قرص", "بيانات مفقودة",
    ],
    cause: L(
      "Stockage défaillant : risque de perte de données",
      "Failing storage: risk of data loss",
      "تخزين معطّل: خطر فقدان البيانات",
      "Almacenamiento defectuoso: riesgo de pérdida de datos",
      "Armazenamento defeituoso: risco de perda de dados",
    ),
    severity: "high",
    dataRisk: "high",
    steps: L(
      [
        "Cesser d'utiliser l'appareil pour ne pas aggraver la perte de données",
        "Ne lancer ni réparation de disque ni réinstallation avant sauvegarde",
        "Faire évaluer la récupération des données par un atelier",
      ],
      [
        "Stop using the device so data loss does not get worse",
        "Run no disk repair or reinstall before a backup exists",
        "Have data recovery assessed by a workshop",
      ],
      [
        "توقف عن استعمال الجهاز حتى لا يتفاقم فقدان البيانات",
        "لا تشغّل إصلاح قرص ولا إعادة تثبيت قبل وجود نسخة احتياطية",
        "اطلب تقييم استرجاع البيانات من ورشة",
      ],
      [
        "Deje de usar el aparato para no agravar la pérdida de datos",
        "No ejecute reparación de disco ni reinstalación sin copia de seguridad",
        "Haga evaluar la recuperación de datos por un taller",
      ],
      [
        "Pare de usar o aparelho para não agravar a perda de dados",
        "Não execute reparação de disco nem reinstalação sem cópia de segurança",
        "Mande avaliar a recuperação de dados por uma oficina",
      ],
    ),
  },
  {
    id: "OVERHEAT",
    keywords: [
      "chauffe", "overheat", "ventilateur", "bruit", "noise", "surchauffe",
      "calienta", "ventilador", "ruido", "sobrecalienta", "aquece",
      "ventoinha", "barulho", "sobreaquece", "سخونة", "مروحة", "ضجيج",
    ],
    cause: L(
      "Ventilation obstruée ou pâte thermique usée",
      "Blocked ventilation or worn thermal paste",
      "تهوية مسدودة أو معجون حراري مستهلك",
      "Ventilación obstruida o pasta térmica desgastada",
      "Ventilação obstruída ou pasta térmica gasta",
    ),
    severity: "high",
    dataRisk: "possible",
    steps: L(
      [
        "Nettoyer les grilles et le ventilateur",
        "Remplacer la pâte thermique",
        "Surveiller les températures après remontage",
      ],
      [
        "Clean the vents and the fan",
        "Replace the thermal paste",
        "Monitor temperatures after reassembly",
      ],
      [
        "نظّف الفتحات والمروحة",
        "استبدل المعجون الحراري",
        "راقب درجات الحرارة بعد إعادة التركيب",
      ],
      [
        "Limpie las rejillas y el ventilador",
        "Sustituya la pasta térmica",
        "Vigile las temperaturas tras el remontaje",
      ],
      [
        "Limpe as grelhas e a ventoinha",
        "Substitua a pasta térmica",
        "Vigie as temperaturas após a remontagem",
      ],
    ),
  },
  {
    id: "SYSTEM_UPDATE",
    keywords: [
      "mise a jour", "boucle de demarrage", "ecran bleu", "update loop",
      "blue screen", "actualización", "actualizacion", "pantalla azul",
      "atualização", "atualizacao", "ecrã azul", "تحديث", "شاشة زرقاء",
    ],
    cause: L(
      "Système ou mise à jour bloquée",
      "Blocked system or update",
      "نظام أو تحديث عالق",
      "Sistema o actualización bloqueada",
      "Sistema ou atualização bloqueada",
    ),
    severity: "medium",
    dataRisk: "possible",
    steps: L(
      [
        "Noter le code d'erreur exact avant tout redémarrage forcé",
        "Sauvegarder les données si l'appareil démarre encore",
        "Tenter le mode sans échec avant toute réinstallation",
      ],
      [
        "Note the exact error code before any forced restart",
        "Back up data if the device still starts",
        "Try safe mode before any reinstall",
      ],
      [
        "دوّن رمز الخطأ بالضبط قبل أي إعادة تشغيل قسرية",
        "انسخ البيانات احتياطيًا إن كان الجهاز يشتغل",
        "جرّب الوضع الآمن قبل أي إعادة تثبيت",
      ],
      [
        "Anote el código de error exacto antes de reiniciar a la fuerza",
        "Haga copia de seguridad si el aparato aún arranca",
        "Pruebe el modo seguro antes de reinstalar",
      ],
      [
        "Anote o código de erro exato antes de reiniciar à força",
        "Faça cópia de segurança se o aparelho ainda arrancar",
        "Experimente o modo de segurança antes de reinstalar",
      ],
    ),
  },
  {
    id: "PORTS",
    keywords: [
      "port usb", "connecteur", "charge intermittente", "hdmi", "prise casque",
      "puerto usb", "conector", "carga intermitente", "porta usb", "conetor",
      "carregamento intermitente", "منفذ", "موصل",
    ],
    cause: L(
      "Port ou connecteur défaillant",
      "Faulty port or connector",
      "منفذ أو موصل معطّل",
      "Puerto o conector defectuoso",
      "Porta ou conetor defeituoso",
    ),
    severity: "medium",
    dataRisk: "none",
    steps: L(
      [
        "Tester avec un autre câble et un autre accessoire",
        "Inspecter le port : poussière, broche tordue, jeu",
        "Ne pas forcer le connecteur, faire remplacer le port si besoin",
      ],
      [
        "Test with another cable and another accessory",
        "Inspect the port: dust, bent pin, looseness",
        "Do not force the connector; have the port replaced if needed",
      ],
      [
        "اختبر بكابل وملحق آخرين",
        "افحص المنفذ: غبار، سنّ معوج، ارتخاء",
        "لا تُجبر الموصل، واستبدل المنفذ عند الحاجة",
      ],
      [
        "Pruebe con otro cable y otro accesorio",
        "Inspeccione el puerto: polvo, pin doblado, holgura",
        "No fuerce el conector; haga sustituir el puerto si hace falta",
      ],
      [
        "Teste com outro cabo e outro acessório",
        "Inspecione a porta: pó, pino torto, folga",
        "Não force o conetor; mande substituir a porta se necessário",
      ],
    ),
  },
  {
    id: "NETWORK",
    keywords: [
      "wifi", "wi-fi", "reseau", "internet", "connexion", "red", "conexión",
      "conexion", "rede", "ligação", "ligacao", "شبكة", "اتصال", "واي فاي",
    ],
    cause: L(
      "Connexion réseau instable ou absente",
      "Unstable or missing network connection",
      "اتصال شبكة غير مستقر أو منقطع",
      "Conexión de red inestable o ausente",
      "Ligação de rede instável ou ausente",
    ),
    severity: "low",
    dataRisk: "none",
    steps: L(
      [
        "Tester sur un autre réseau pour isoler l'appareil ou la box",
        "Oublier le réseau puis se reconnecter, vérifier le pilote",
        "Tester en filaire si possible avant de remplacer la carte",
      ],
      [
        "Test on another network to isolate device or router",
        "Forget the network, reconnect, and check the driver",
        "Test wired if possible before replacing the card",
      ],
      [
        "اختبر على شبكة أخرى لعزل الجهاز أو الموجّه",
        "انسَ الشبكة ثم أعد الاتصال وتحقق من التعريف",
        "اختبر بالكابل إن أمكن قبل استبدال البطاقة",
      ],
      [
        "Pruebe en otra red para aislar aparato o router",
        "Olvide la red, reconecte y compruebe el controlador",
        "Pruebe por cable si es posible antes de sustituir la tarjeta",
      ],
      [
        "Teste noutra rede para isolar aparelho ou router",
        "Esqueça a rede, volte a ligar e verifique o controlador",
        "Teste por cabo se possível antes de substituir a placa",
      ],
    ),
  },
  {
    id: "DISPLAY",
    keywords: [
      "ecran", "screen", "affichage", "display", "noir", "fissure",
      "pantalla", "negra", "grieta", "ecrã", "ecra", "preto", "rachado",
      "شاشة", "سوداء", "كسر",
    ],
    cause: L(
      "Écran ou nappe d'affichage",
      "Screen or display cable",
      "الشاشة أو كابل العرض",
      "Pantalla o cable de pantalla",
      "Ecrã ou cabo de ecrã",
    ),
    severity: "medium",
    dataRisk: "none",
    steps: L(
      [
        "Vérifier l'affichage sur un écran externe",
        "Inspecter la nappe et les connecteurs",
        "Comparer le coût de réparation au prix de l'appareil",
      ],
      [
        "Check the picture on an external display",
        "Inspect the display cable and connectors",
        "Compare the repair cost with the device price",
      ],
      [
        "تحقق من الصورة على شاشة خارجية",
        "افحص كابل الشاشة والموصلات",
        "قارن كلفة الإصلاح بسعر الجهاز",
      ],
      [
        "Compruebe la imagen en una pantalla externa",
        "Inspeccione el cable de pantalla y los conectores",
        "Compare el coste de reparación con el precio del aparato",
      ],
      [
        "Verifique a imagem num ecrã externo",
        "Inspecione o cabo de ecrã e os conectores",
        "Compare o custo da reparação com o preço do aparelho",
      ],
    ),
  },
  {
    id: "SLOW",
    keywords: [
      "lent", "slow", "rame", "freeze", "bloque", "lento", "se congela",
      "trava", "بطيء", "يتجمد",
    ],
    cause: L(
      "Stockage saturé ou mémoire insuffisante",
      "Full storage or insufficient memory",
      "تخزين ممتلئ أو ذاكرة غير كافية",
      "Almacenamiento lleno o memoria insuficiente",
      "Armazenamento cheio ou memória insuficiente",
    ),
    severity: "low",
    dataRisk: "possible",
    steps: L(
      [
        "Libérer de l'espace disque",
        "Vérifier la santé du disque",
        "Tester la mémoire et les processus de démarrage",
      ],
      [
        "Free up disk space",
        "Check disk health",
        "Test memory and startup processes",
      ],
      [
        "حرّر مساحة على القرص",
        "تحقق من صحة القرص",
        "اختبر الذاكرة وعمليات بدء التشغيل",
      ],
      [
        "Libere espacio en disco",
        "Compruebe la salud del disco",
        "Pruebe la memoria y los procesos de arranque",
      ],
      [
        "Liberte espaço em disco",
        "Verifique a saúde do disco",
        "Teste a memória e os processos de arranque",
      ],
    ),
  },
  {
    id: "KEYBOARD_INPUT",
    keywords: [
      "clavier", "touche", "trackpad", "keyboard", "teclado", "tecla",
      "لوحة مفاتيح", "مفتاح",
    ],
    cause: L(
      "Clavier ou pavé tactile défaillant",
      "Faulty keyboard or trackpad",
      "لوحة مفاتيح أو لوحة لمس معطّلة",
      "Teclado o panel táctil defectuoso",
      "Teclado ou trackpad defeituoso",
    ),
    severity: "low",
    dataRisk: "none",
    steps: L(
      [
        "Tester avec un clavier externe pour isoler la panne",
        "Vérifier le pilote et les réglages de saisie",
        "Inspecter un éventuel dégât liquide sous les touches",
      ],
      [
        "Test with an external keyboard to isolate the fault",
        "Check the driver and input settings",
        "Inspect for liquid damage under the keys",
      ],
      [
        "اختبر بلوحة مفاتيح خارجية لعزل العطل",
        "تحقق من التعريف وإعدادات الإدخال",
        "افحص أي ضرر سائل تحت المفاتيح",
      ],
      [
        "Pruebe con un teclado externo para aislar la avería",
        "Compruebe el controlador y los ajustes de entrada",
        "Inspeccione posible daño líquido bajo las teclas",
      ],
      [
        "Teste com um teclado externo para isolar a avaria",
        "Verifique o controlador e as definições de entrada",
        "Inspecione possível dano líquido sob as teclas",
      ],
    ),
  },
  {
    id: "BATTERY_WORN",
    keywords: [
      "batterie", "battery", "autonomie", "charge", "batería", "bateria",
      "autonomía", "autonomia", "بطارية", "شحن",
    ],
    cause: L(
      "Batterie usée",
      "Worn battery",
      "بطارية مستهلكة",
      "Batería desgastada",
      "Bateria gasta",
    ),
    severity: "medium",
    dataRisk: "none",
    steps: L(
      [
        "Mesurer la capacité réelle de la batterie",
        "Vérifier le cycle de charge",
        "Remplacer la batterie si la capacité est sous 70 %",
      ],
      [
        "Measure the battery's real capacity",
        "Check the charging cycle",
        "Replace the battery if capacity is below 70%",
      ],
      [
        "قِس السعة الحقيقية للبطارية",
        "تحقق من دورة الشحن",
        "استبدل البطارية إن كانت السعة تحت 70٪",
      ],
      [
        "Mida la capacidad real de la batería",
        "Compruebe el ciclo de carga",
        "Sustituya la batería si la capacidad es inferior al 70 %",
      ],
      [
        "Meça a capacidade real da bateria",
        "Verifique o ciclo de carregamento",
        "Substitua a bateria se a capacidade estiver abaixo de 70 %",
      ],
    ),
  },
];

const UNMATCHED = {
  id: "UNMATCHED",
  cause: L(
    "Diagnostic matériel nécessaire",
    "Hardware diagnosis needed",
    "يلزم تشخيص مادي",
    "Se necesita diagnóstico de hardware",
    "É necessário diagnóstico de hardware",
  ),
  severity: "medium",
  dataRisk: "possible",
  steps: L(
    [
      "Reproduire la panne et noter les conditions",
      "Lancer un diagnostic constructeur",
      "Orienter vers un atelier si le défaut persiste",
    ],
    [
      "Reproduce the fault and note the conditions",
      "Run the manufacturer's diagnostics",
      "Refer to a workshop if the fault persists",
    ],
    [
      "أعد إنتاج العطل ودوّن الظروف",
      "شغّل تشخيص المصنّع",
      "وجّه إلى ورشة إن استمر العطل",
    ],
    [
      "Reproduzca la avería y anote las condiciones",
      "Ejecute el diagnóstico del fabricante",
      "Derive a un taller si el fallo persiste",
    ],
    [
      "Reproduza a avaria e anote as condições",
      "Execute o diagnóstico do fabricante",
      "Encaminhe para uma oficina se o defeito persistir",
    ],
  ),
};

const REASONS = {
  age: L(
    "Appareil de plus de cinq ans",
    "Device older than five years",
    "جهاز عمره أكثر من خمس سنوات",
    "Aparato de más de cinco años",
    "Aparelho com mais de cinco anos",
  ),
  repairs: L(
    "Deux réparations ou plus",
    "Two or more previous repairs",
    "إصلاحان أو أكثر",
    "Dos o más reparaciones previas",
    "Duas ou mais reparações anteriores",
  ),
  urgency: L(
    "Urgence client élevée",
    "High customer urgency",
    "استعجال عالٍ لدى العميل",
    "Urgencia alta del cliente",
    "Urgência alta do cliente",
  ),
};

const INTAKE = {
  backup: L(
    "Demander l'état de la sauvegarde (jamais de mot de passe en ligne)",
    "Ask about backup status (never a password online)",
    "اسأل عن حالة النسخة الاحتياطية (لا كلمة سر عبر الإنترنت أبدًا)",
    "Preguntar por la copia de seguridad (nunca una contraseña en línea)",
    "Perguntar pela cópia de segurança (nunca uma palavra-passe online)",
  ),
  charger: L(
    "Apporter chargeur et câble d'origine",
    "Bring the original charger and cable",
    "إحضار الشاحن والكابل الأصليين",
    "Traer cargador y cable originales",
    "Trazer carregador e cabo originais",
  ),
  conditions: L(
    "Noter quand la panne apparaît (à froid, en charge, après mise à jour…)",
    "Note when the fault appears (cold, charging, after an update…)",
    "تدوين متى يظهر العطل (بارد، أثناء الشحن، بعد تحديث…)",
    "Anotar cuándo aparece la avería (en frío, cargando, tras actualizar…)",
    "Anotar quando a avaria aparece (a frio, a carregar, após atualizar…)",
  ),
  session: L(
    "Mot de passe de session à demander en atelier uniquement",
    "Session password to be asked in the workshop only",
    "كلمة سر الجلسة تُطلب في الورشة فقط",
    "Contraseña de sesión a pedir solo en el taller",
    "Palavra-passe de sessão a pedir apenas na oficina",
  ),
  isolate: L(
    "Isoler l'appareil : ne pas charger, ne pas rallumer avant inspection",
    "Isolate the device: do not charge or switch on before inspection",
    "عزل الجهاز: لا شحن ولا تشغيل قبل الفحص",
    "Aislar el aparato: no cargar ni encender antes de inspeccionar",
    "Isolar o aparelho: não carregar nem ligar antes da inspeção",
  ),
  dataFirst: L(
    "Priorité données : aucune réinstallation avant évaluation de récupération",
    "Data first: no reinstall before recovery is assessed",
    "الأولوية للبيانات: لا إعادة تثبيت قبل تقييم الاسترجاع",
    "Prioridad datos: sin reinstalación antes de evaluar la recuperación",
    "Prioridade dados: sem reinstalação antes de avaliar a recuperação",
  ),
};

const SUMMARY_LABELS = {
  title: L("Fiche technicien", "Technician sheet", "بطاقة الفني", "Ficha de técnico", "Ficha de técnico"),
  code: L("Code de triage", "Triage code", "رمز الفرز", "Código de triaje", "Código de triagem"),
  device: L("Appareil", "Device", "الجهاز", "Aparato", "Aparelho"),
  symptom: L("Symptôme déclaré", "Declared symptom", "العطل المصرّح به", "Síntoma declarado", "Sintoma declarado"),
  cause: L("Cause probable", "Probable cause", "السبب المحتمل", "Causa probable", "Causa provável"),
  severity: L("Gravité", "Severity", "الخطورة", "Gravedad", "Gravidade"),
  priority: L("Priorité de file", "Queue priority", "أولوية الانتظار", "Prioridad de cola", "Prioridade de fila"),
  dataRisk: L("Risque données", "Data risk", "خطر البيانات", "Riesgo de datos", "Risco de dados"),
  escalate: L("Escalade atelier", "Workshop escalation", "التوجيه إلى ورشة", "Derivación a taller", "Encaminhamento para oficina"),
  yes: L("oui", "yes", "نعم", "sí", "sim"),
  no: L("non", "no", "لا", "no", "não"),
  minutes: L("Durée estimée (min)", "Estimated time (min)", "المدة التقديرية (دقيقة)", "Tiempo estimado (min)", "Tempo estimado (min)"),
  secondary: L("Causes secondaires", "Secondary causes", "أسباب ثانوية", "Causas secundarias", "Causas secundárias"),
  reasons: L("Facteurs aggravants", "Aggravating factors", "عوامل مشدّدة", "Factores agravantes", "Fatores agravantes"),
};

function canonical(value) {
  return normalizeText(value).replace(/[’‘]/g, "'");
}

function tokenMatches(token, keyword) {
  if (token === keyword) return true;
  if (keyword.length >= 5) return token.startsWith(keyword);
  return token === `${keyword}e` || token === `${keyword}s` || token === `${keyword}es`;
}

const RULE_MATCHERS = RULES.map((rule) => {
  const keywords = rule.keywords.map(canonical);
  return {
    rule,
    single: keywords.filter((keyword) => !/[\s']/.test(keyword)),
    phrases: keywords.filter((keyword) => /[\s']/.test(keyword)),
  };
});

export function diagnose(input = {}) {
  const device = asEnum(input.device, DEVICES, { name: "device" });
  const symptom = asString(input.symptom, { name: "symptom", max: 1000 });
  const ageMonths = asNumber(input.ageMonths, {
    name: "ageMonths",
    min: 0,
    max: 240,
    required: false,
    fallback: 0,
    integer: true,
  });
  const priorRepair = asEnum(input.priorRepair, REPAIRS, {
    name: "priorRepair",
    fallback: "none",
  });
  const urgency = asEnum(input.urgency, URGENCIES, {
    name: "urgency",
    fallback: "normal",
  });
  const localeInput = input.locale === "dz" ? "ar" : input.locale;
  const locale = asEnum(localeInput, REPAIR_LOCALES, {
    name: "locale",
    fallback: "fr",
  });

  const text = canonical(symptom);
  const tokens = text.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);
  // Whole-token match (long keywords accept inflections) so "deadline" does not
  // trigger "dead" and "paramètre" does not trigger "rame".
  const matchedRules = RULE_MATCHERS.filter(
    (matcher) =>
      matcher.single.some((keyword) =>
        tokens.some((token) => tokenMatches(token, keyword)),
      ) || matcher.phrases.some((phrase) => text.includes(phrase)),
  ).map((matcher) => matcher.rule);
  const severityOrder = { low: 1, medium: 2, high: 3 };
  const matched = [...matchedRules].sort(
    (a, b) => severityOrder[b.severity] - severityOrder[a.severity],
  )[0];
  const rule = matched || UNMATCHED;

  const severityRank = { low: 1, medium: 2, high: 3 };
  let severity = rule.severity;
  const reasons = [];
  if (ageMonths > 60) {
    reasons.push(REASONS.age[locale]);
    if (severity === "low") severity = "medium";
  }
  if (priorRepair === "twice") {
    reasons.push(REASONS.repairs[locale]);
    if (severity !== "high") severity = "high";
  }
  if (urgency === "high" && severityRank[severity] < 3) {
    severity = "high";
    reasons.push(REASONS.urgency[locale]);
  }

  const estimatedMinutes = severity === "high" ? 90 : severity === "medium" ? 45 : 20;
  const escalate =
    severity === "high" || ageMonths > 72 || priorRepair === "twice" || Boolean(rule.safety);
  const queuePriority = rule.safety || severity === "high" ? "P1" : severity === "medium" ? "P2" : "P3";
  const dataRisk = rule.dataRisk;
  const secondaryCauses = matchedRules
    .filter((candidate) => candidate !== rule)
    .map((candidate) => candidate.cause[locale]);

  const intakeChecklist = [
    INTAKE.backup[locale],
    INTAKE.charger[locale],
    INTAKE.conditions[locale],
    INTAKE.session[locale],
  ];
  if (rule.safety) intakeChecklist.unshift(INTAKE.isolate[locale]);
  if (dataRisk === "high") intakeChecklist.unshift(INTAKE.dataFirst[locale]);

  const label = (key) => SUMMARY_LABELS[key][locale];
  const summaryLines = [
    `${label("title")} — NEXUS REPAIR AI`,
    `${label("code")}: ${rule.id}`,
    `${label("device")}: ${device}`,
    `${label("symptom")}: ${symptom}`,
    `${label("cause")}: ${rule.cause[locale]}`,
    `${label("severity")}: ${severity}`,
    `${label("priority")}: ${queuePriority}`,
    `${label("dataRisk")}: ${dataRisk}`,
    `${label("escalate")}: ${escalate ? label("yes") : label("no")}`,
    `${label("minutes")}: ${estimatedMinutes}`,
  ];
  if (secondaryCauses.length > 0) {
    summaryLines.push(`${label("secondary")}: ${secondaryCauses.join(" ; ")}`);
  }
  if (reasons.length > 0) {
    summaryLines.push(`${label("reasons")}: ${reasons.join(" ; ")}`);
  }

  return {
    device,
    probableCause: rule.cause[locale],
    severity,
    steps: [...rule.steps[locale]],
    secondaryCauses,
    safety: Boolean(rule.safety),
    estimatedMinutes,
    escalate,
    warrantyRisk: ageMonths > 24,
    reasons,
    matched: Boolean(matched),
    locale,
    triageCode: rule.id,
    queuePriority,
    dataRisk,
    intakeChecklist,
    technicianSummary: summaryLines.join("\n"),
  };
}
