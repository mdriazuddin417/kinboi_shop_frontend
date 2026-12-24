import { productPath } from "../seo";
import type { Product } from "../shared";

export type FeedItem = {
  id: string;
  title: string;
  description: string;
  availability: "in_stock" | "out_of_stock";
  condition: "new";
  price: string;
  salePrice: string;
  link: string;
  imageLink: string;
  additionalImages: string[];
  brand: string;
  productType: string;
  mpn: string;
  inventory: number;
};

export function resolveSiteOrigin(req: Request): string {
  const envUrl = process.env.SITE_URL?.trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fall back to request headers below.
    }
  }
  const forwardedHost = (req.headers.get("x-forwarded-host") || "")
    .split(",")[0]
    .trim();
  const host = forwardedHost || (req.headers.get("host") || "").trim();
  const proto =
    (req.headers.get("x-forwarded-proto") || "").split(",")[0].trim() ||
    "https";
  if (host && /^[A-Za-z0-9.-]+(?::\d{1,5})?$/.test(host)) {
    const safeProto = proto === "http" ? "http" : "https";
    return `${safeProto}://${host}`;
  }
  return "http://127.0.0.1:3000";
}

function cleanText(raw: string, maxLen: number): string {
  return String(raw || "")
    // Strip invalid XML 1.0 control characters.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function escapeXml(value: string): string {
  return String(value || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? "").replace(/\r?\n/g, " ");
  // Neutralize spreadsheet formula injection for untrusted catalog text.
  const safe = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function absUrl(maybeUrl: string | undefined, siteOrigin: string): string {
  if (!maybeUrl) return "";
  try {
    const parsed = new URL(maybeUrl, siteOrigin);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return "";
  } catch {
    return "";
  }
}

export function buildFeedItems(
  products: Product[],
  siteOrigin: string,
  options?: { inStockOnly?: boolean; brandFallback?: string },
): FeedItem[] {
  const fallbackBrand = (options?.brandFallback || "Kinboi").trim() || "Kinboi";
  return products
    .filter((p) => p && p.active)
    .filter((p) => (options?.inStockOnly ? p.stock > 0 : true))
    .map((p) => {
      const hasSale = Number(p.original) > Number(p.price) && Number(p.price) > 0;
      const regularAmount = hasSale ? Number(p.original) : Number(p.price);
      const imageLink = absUrl(p.image, siteOrigin);
      const additionalImages = (p.media || [])
        .filter((m) => m.type === "image")
        .map((m) => absUrl(m.url, siteOrigin))
        .filter((u) => u && u !== imageLink)
        .slice(0, 5);
      const desc = cleanText(
        p.seoDescription || p.details || p.description || p.name,
        900,
      );
      return {
        id: cleanText(p.id, 100),
        title: cleanText(p.name, 150),
        description: desc || cleanText(p.name, 150),
        availability: p.stock > 0 ? "in_stock" : "out_of_stock",
        condition: "new" as const,
        price: `${regularAmount.toFixed(2)} BDT`,
        salePrice: hasSale ? `${Number(p.price).toFixed(2)} BDT` : "",
        link: `${siteOrigin}${productPath(p)}`,
        imageLink,
        additionalImages,
        brand: cleanText(p.brand || fallbackBrand, 70),
        productType: cleanText(p.category || "Gadgets", 120),
        mpn: cleanText(p.source_sku || "", 70),
        inventory: Math.max(0, Math.floor(Number(p.stock) || 0)),
      };
    });
}

export function renderRssXml(
  items: FeedItem[],
  storeTitle: string,
  siteOrigin: string,
): string {
  const xmlItems = items
    .map((item) => {
      const extras = [
        item.salePrice
          ? `<g:sale_price>${escapeXml(item.salePrice)}</g:sale_price>`
          : "",
        ...item.additionalImages.map(
          (url) =>
            `<g:additional_image_link>${escapeXml(url)}</g:additional_image_link>`,
        ),
        item.mpn ? `<g:mpn>${escapeXml(item.mpn)}</g:mpn>` : "",
        `<g:inventory>${item.inventory}</g:inventory>`,
      ]
        .filter(Boolean)
        .join("\n      ");

      return `    <item>
      <g:id>${escapeXml(item.id)}</g:id>
      <g:title>${escapeXml(item.title)}</g:title>
      <g:description>${escapeXml(item.description)}</g:description>
      <g:link>${escapeXml(item.link)}</g:link>
      <g:image_link>${escapeXml(item.imageLink)}</g:image_link>
      <g:availability>${item.availability}</g:availability>
      <g:condition>${item.condition}</g:condition>
      <g:price>${escapeXml(item.price)}</g:price>
      <g:brand>${escapeXml(item.brand)}</g:brand>
      <g:product_type>${escapeXml(item.productType)}</g:product_type>
      ${extras}
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(storeTitle)}</title>
    <link>${escapeXml(siteOrigin)}</link>
    <description>${escapeXml(storeTitle + " product catalog feed for Meta Commerce and Google Merchant Center")}</description>
${xmlItems}
  </channel>
</rss>`;
}

export function renderCatalogCsv(items: FeedItem[]): string {
  const header = [
    "id",
    "title",
    "description",
    "availability",
    "condition",
    "price",
    "sale_price",
    "link",
    "image_link",
    "additional_image_link",
    "brand",
    "product_type",
    "mpn",
    "inventory",
  ];
  const rows = items.map((item) => [
    item.id,
    item.title,
    item.description,
    item.availability,
    item.condition,
    item.price,
    item.salePrice,
    item.link,
    item.imageLink,
    item.additionalImages.join(","),
    item.brand,
    item.productType,
    item.mpn,
    item.inventory,
  ]);
  return [header, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n");
}
