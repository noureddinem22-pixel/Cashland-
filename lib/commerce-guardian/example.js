// DAHKA Commerce Guardian — catalogue d'exemple et rapport public partageable.
// Données fictives de démonstration : aucun catalogue client, aucune collecte.

import { parseCatalogueCsv } from "./csv.js";
import { analyzeCatalogue } from "./engine.js";

export const PILOT_HREF = "/services?offer=commerce-guardian#devis";
export const EXAMPLE_REPORT_HREF = "/commerce-guardian#exemple-rapport";

export const SAMPLE_CSV = [
  "Handle,Title,Body (HTML),Type,Status,Image Src,SEO Title,SEO Description,Variant SKU,Variant Price,Variant Compare At Price,Variant Inventory Qty,Variant Barcode,Variant Grams,Option1 Value",
  'chaise-bois,Chaise en bois massif,"Chaise en hêtre massif, assise confortable et finition naturelle pour la salle à manger.",Mobilier,active,https://example.com/chaise.jpg,Chaise bois,Chaise en hêtre massif,CHA-001,89.90,119.90,14,3701234567890,4200,Naturel',
  "lampe-bureau,Lampe,,Mobilier,active,,,,,0,,0,,0,Noir",
  'table-basse,Table basse ronde,"Table basse ronde en chêne, plateau de 80 cm, pieds démontables.",Mobilier,active,https://example.com/table.jpg,,,CHA-001,149.00,129.00,-2,3701234567890,0,Chêne',
].join("\n");

export function buildExampleReport(locale = "fr") {
  const parsed = parseCatalogueCsv(SAMPLE_CSV);
  if (!parsed.ok) {
    throw new Error(`Sample catalogue must parse: ${parsed.code || "unknown"}`);
  }
  return analyzeCatalogue(parsed.products, { locale });
}
