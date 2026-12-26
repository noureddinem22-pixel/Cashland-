import { checklistMarkdown } from "../../../lib/growth/techniques.js";

export const dynamic = "force-static";

// Lead magnet sans collecte : le fichier est généré à la volée, aucune
// donnée du visiteur n'est demandée, lue ou conservée.
export function GET() {
  return new Response(checklistMarkdown("fr"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="checklist-catalogue-14-controles.md"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
