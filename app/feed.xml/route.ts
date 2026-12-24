import { publicCatalog } from "../data";
import {
  buildFeedItems,
  renderRssXml,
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
  const storeTitle = brand.toLowerCase().endsWith(".shop")
    ? brand
    : `${brand}.shop`;

  const items = buildFeedItems(db.products || [], siteOrigin, {
    inStockOnly,
    brandFallback: brand,
  });
  const xml = renderRssXml(items, storeTitle, siteOrigin);

  return new Response(xml, {
    status: 200,
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
}
