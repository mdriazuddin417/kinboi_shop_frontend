import { publicCatalog } from "../data";
import {
  buildFeedItems,
  renderCatalogCsv,
  resolveSiteOrigin,
} from "../feed-builder";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const inStockOnly =
    url.searchParams.get("in_stock") === "1" ||
    url.searchParams.get("in_stock") === "true";
  const db = await publicCatalog();
  const siteOrigin = resolveSiteOrigin(req);
  const brand = (db.settings?.brand || db.settings?.name || "Kinboi").trim();

  const items = buildFeedItems(db.products || [], siteOrigin, {
    inStockOnly,
    brandFallback: brand,
  });
  const csv = "\ufeff" + renderCatalogCsv(items);

  return new Response(csv, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="kinboi-catalog.csv"',
      "cache-control": "public, max-age=300",
    },
  });
}
