import { CatalogError, fetchCatalog } from "../../../lib/catalog/feed.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET() {
  try {
    const { configured, products, skipped } = await fetchCatalog();
    return Response.json(
      { configured, products, skipped },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const code = error instanceof CatalogError ? error.code : "CATALOG_UNAVAILABLE";
    return Response.json(
      { configured: true, products: [], skipped: 0, code },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
