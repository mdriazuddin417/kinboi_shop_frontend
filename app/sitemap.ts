import { publicCatalog, origin } from "./data";
import { productPath } from "../seo";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const db = await publicCatalog();
  return [
    { url: origin + "/" },
    { url: origin + "/return-policy" },
    { url: origin + "/privacy-policy" },
    { url: origin + "/terms-of-service" },
    ...db.products
      .filter((p) => p.active)
      .map((p) => ({ url: origin + productPath(p) })),
  ];
}
