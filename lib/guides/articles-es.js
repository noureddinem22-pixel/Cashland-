// Guías SEO en español para DAHKA Commerce Guardian.
// Contenido honesto: sin estadísticas inventadas, ejemplos típicos,
// precios limitados a la oferta probada (diagnóstico gratuito, piloto 149 €).
// La herramienta detecta y aconseja; nunca modifica la tienda y el análisis
// CSV se hace en el navegador del comerciante. Cada artículo se empareja
// con su original francés mediante `frSlug` para hreflang recíproco.

export const GUIDES_INDEX_ES = Object.freeze({
  title: "Guías de calidad de catálogo e-commerce",
  metaTitle: "Guías de calidad de catálogo e-commerce | DAHKA Commerce Guardian",
  metaDescription:
    "Errores de catálogo, SKU duplicados, fichas de producto incompletas: guías prácticas para controlar la calidad de tu catálogo Shopify o PYME, con una prueba gratuita sin acceso a la tienda.",
  lead: "Guías prácticas sobre los errores silenciosos escondidos en los catálogos e-commerce, y cómo controlarlos gratis, sin dar acceso a tu tienda.",
});

export const GUIDE_ARTICLES_ES = Object.freeze([
  Object.freeze({
    slug: "errores-catalogo-ecommerce",
    frSlug: "erreurs-catalogue-e-commerce",
    eyebrow: "Guía Commerce Guardian",
    title: "Errores de catálogo e-commerce: los 7 que nadie nota (y cómo controlarlos)",
    metaTitle: "Errores de catálogo e-commerce: los 7 que nadie nota",
    metaDescription:
      "SKU duplicados, productos agotados aún visibles, fichas sin foto… Los errores de catálogo más comunes en Shopify y tiendas PYME, y una prueba gratuita para verificar el tuyo en unos minutos, sin acceso a la tienda.",
    keywords: [
      "errores catálogo ecommerce",
      "calidad catálogo Shopify",
      "auditoría catálogo",
      "fichas producto incompletas",
    ],
    lead: "Un catálogo e-commerce no se rompe de golpe. Acumula pequeños errores, importación tras importación, temporada tras temporada: un producto duplicado en una actualización, una ficha creada con prisa sin foto, un stock que llegó a cero pero sigue en venta. Ninguno de estos errores activa una alerta en Shopify o PrestaShop. Aparecen en pedidos cancelados, preguntas de soporte y carritos abandonados, sin decir nunca su nombre.",
    ctaLabel: "Probar mi catálogo gratis",
    sections: [
      {
        heading: "Los 7 errores que nadie nota",
        list: [
          {
            title: "El SKU duplicado.",
            body: "Dos productos comparten la misma referencia: la preparación de pedidos duda, el stock se desvía, el inventario deja de ser correcto.",
          },
          {
            title: "El SKU ausente.",
            body: "Sin referencia, el producto no se puede seguir en exportaciones, feeds de marketplaces ni contabilidad.",
          },
          {
            title: "Agotado pero aún visible.",
            body: "Stock cero, producto aún comprable: el cliente pide, tú cancelas, y no siempre vuelve.",
          },
          {
            title: "La ficha sin foto.",
            body: "Un producto sin imagen en una cuadrícula de resultados es un producto invisible.",
          },
          {
            title: "La descripción vacía o copiada.",
            body: "Nada que leer, nada que indexar, ninguna razón para elegir tu ficha frente a otra.",
          },
          {
            title: "El precio incoherente.",
            body: "Precio tachado por debajo del precio de venta, precio a cero, diferencia anormal entre variantes: el cliente duda, o aprovecha el error.",
          },
          {
            title: "El título duplicado o demasiado corto.",
            body: "Dos fichas con el mismo título compiten dentro de tu propia tienda y en los buscadores.",
          },
        ],
      },
      {
        heading: "Por qué nadie los ve",
        paragraphs: [
          "Porque un catálogo de unos cientos de referencias no se puede releer a mano, y los informes nativos de las plataformas hablan de ventas, no de calidad de datos. El control de calidad del catálogo es un trabajo en sí mismo, exactamente el que automatizamos.",
        ],
      },
      {
        heading: "Controla tu catálogo gratis",
        paragraphs: [
          "DAHKA Commerce Guardian aplica 14 controles sobre una exportación CSV de tu catálogo: SKU, precios, stock, imágenes, descripciones, títulos. El análisis se hace en tu navegador: sin acceso a tu tienda, sin enviar el archivo a un servidor. Obtienes una puntuación de salud y las 3 correcciones prioritarias, en lenguaje sencillo.",
        ],
      },
      {
        heading: "Conclusión",
        paragraphs: [
          "No necesitas reconstruir tu catálogo. Necesitas saber qué errores corregir primero. El diagnóstico es gratuito; el piloto acompañado de 149 € añade el análisis completo, un plan de corrección priorizado y una revisión de seguimiento. Sin promesa de ventas: errores probados, corregidos en el orden correcto.",
        ],
      },
    ],
  }),
  Object.freeze({
    slug: "sku-ausente-o-duplicado-shopify",
    frSlug: "sku-manquant-ou-en-double-shopify",
    eyebrow: "Guía Commerce Guardian",
    title: "SKU ausente o duplicado en Shopify: por qué rompe tus pedidos (y cómo detectarlo)",
    metaTitle: "SKU ausente o duplicado en Shopify: cómo detectarlo",
    metaDescription:
      "Un SKU duplicado o ausente basta para distorsionar el stock, la preparación de pedidos y los feeds de marketplaces. Cómo detectar las referencias problemáticas de tu catálogo, gratis y sin acceso a la tienda.",
    keywords: [
      "SKU duplicado Shopify",
      "referencia producto ausente",
      "gestión SKU ecommerce",
      "duplicados catálogo",
    ],
    lead: "El SKU, la referencia única de cada producto y variante, es la columna vertebral silenciosa de una tienda. Mientras se mantiene limpio, todo funciona sin que nadie piense en ello. En cuanto se degrada, los problemas aparecen en todas partes menos donde miras.",
    ctaLabel: "Controlar mis SKU gratis",
    sections: [
      {
        heading: "Lo que un SKU duplicado causa en realidad",
        list: [
          {
            title: "Preparación de pedidos ambigua:",
            body: "dos productos, una referencia. Quien prepara elige, a veces el equivocado.",
          },
          {
            title: "Stock incorrecto:",
            body: "las ventas de un producto descuentan el stock del otro; el inventario ya no coincide con la estantería.",
          },
          {
            title: "Feeds de marketplaces rechazados o fusionados:",
            body: "los marketplaces identifican tus productos por referencia; un duplicado puede fusionar dos fichas o hacer que rechacen una.",
          },
          {
            title: "Exportaciones y contabilidad incoherentes:",
            body: "los informes por referencia se vuelven inutilizables.",
          },
        ],
      },
      {
        heading: "¿Y el SKU ausente?",
        paragraphs: [
          "Sin referencia, el producto existe en la tienda pero en ningún otro sitio: sin seguimiento fiable, sin correspondencia con el proveedor, sin historial limpio. A menudo es la señal de una ficha creada de urgencia y nunca terminada, y rara vez es el único error de esa ficha.",
        ],
      },
      {
        heading: "Cómo controlarlo sin dedicarle el día",
        paragraphs: [
          "Exportar el catálogo en CSV, ordenar por SKU y cazar duplicados a ojo funciona para 50 productos. Para 500, necesitas una herramienta. Commerce Guardian detecta los SKU ausentes y duplicados entre sus 14 controles, con el producto afectado y la acción correctiva en lenguaje sencillo para cada problema. El análisis es local: tu archivo se queda en tu navegador.",
        ],
      },
      {
        heading: "Buenos hábitos para que no vuelva a pasar",
        paragraphs: [
          "Una convención de nombres sencilla y escrita (categoría + modelo + variante), no reutilizar nunca un SKU eliminado y un control tras cada importación masiva, que es donde nacen la mayoría de los duplicados.",
        ],
      },
      {
        heading: "Conclusión",
        paragraphs: [
          "Un catálogo limpio empieza con referencias limpias. Controla el tuyo gratis; si el informe revela más que SKU, el piloto de 149 € prioriza cada corrección contigo.",
        ],
      },
    ],
  }),
  Object.freeze({
    slug: "fichas-producto-incompletas",
    frSlug: "fiches-produits-incompletes",
    eyebrow: "Guía Commerce Guardian",
    title: "Fichas de producto incompletas: foto, descripción, título, el control de calidad antes de vender",
    metaTitle: "Fichas de producto incompletas: el control de calidad antes de vender",
    metaDescription:
      "Fichas sin foto, descripciones vacías, títulos duplicados: los defectos que hacen un producto invendible antes de que importe el precio. Lista de control y prueba gratuita de tu catálogo Shopify o PYME.",
    keywords: [
      "ficha producto incompleta",
      "optimizar ficha producto Shopify",
      "descripción producto vacía",
      "calidad ficha producto",
    ],
    lead: "Antes que el precio, antes que la entrega, antes que la marca: el cliente juzga la ficha. Una foto ausente, una descripción vacía o un título genérico bastan para pasar al producto siguiente, el tuyo o el de un competidor. Estos defectos rara vez son deliberados; nacen de importaciones de proveedores y fichas creadas con prisa.",
    ctaLabel: "Controlar mis fichas gratis",
    sections: [
      {
        heading: "Los 5 defectos de ficha más comunes",
        list: [
          {
            title: "Sin foto",
            body: "(o una sola borrosa o genérica): el producto desaparece visualmente de la cuadrícula.",
          },
          {
            title: "Descripción vacía:",
            body: "nada que convenza, nada para los buscadores.",
          },
          {
            title: "Descripción del proveedor copiada tal cual:",
            body: "idéntica a la de cualquier otra tienda que vende el mismo producto.",
          },
          {
            title: "Título duplicado:",
            body: "dos fichas indistinguibles para el cliente y para Google.",
          },
          {
            title: "Título demasiado corto o codificado:",
            body: "«Artículo 1234» no dice nada a nadie y nunca se busca.",
          },
        ],
      },
      {
        heading: "La lista de control de calidad de ficha en 30 segundos",
        paragraphs: [
          "¿Foto nítida y propia del producto? ¿Una descripción que responda «para quién es, para qué sirve, por qué este»? ¿Un título único y legible con la palabra que escribe el cliente? ¿Precio y variantes coherentes? ¿Stock al día? Si alguna respuesta es no, la ficha trabaja en tu contra.",
        ],
      },
      {
        heading: "Controlar 500 fichas de una vez",
        paragraphs: [
          "La lista manual no escala. Commerce Guardian aplica este control a todo tu catálogo desde una exportación CSV: fichas sin imagen, descripciones vacías o demasiado cortas y títulos duplicados forman parte de los 14 controles, con una puntuación de salud global y correcciones prioritarias. Gratuito, sin acceso a la tienda, análisis en tu navegador.",
        ],
      },
      {
        heading: "Conclusión",
        paragraphs: [
          "Mejorar tus fichas no empieza reescribiendo 500 descripciones. Empieza sabiendo cuáles están rotas. El diagnóstico es gratuito; el piloto de 149 € convierte la lista en un plan de corrección priorizado, con un segundo paso para medir el progreso.",
        ],
      },
    ],
  }),
]);

export const GUIDE_SLUGS_ES = Object.freeze(
  GUIDE_ARTICLES_ES.map((article) => article.slug),
);

export function getGuideArticleEs(slug) {
  return GUIDE_ARTICLES_ES.find((article) => article.slug === slug) || null;
}

export function getGuideEsSlugForFr(frSlug) {
  const article = GUIDE_ARTICLES_ES.find((entry) => entry.frSlug === frSlug);
  return article ? article.slug : null;
}
