import { publicCatalog, origin } from "./data";
import { productPath } from "../seo";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const db = await publicCatalog();
  return [
    { url: origin + "/" },
    ...db.products
      .filter((p) => p.active)
      .map((p) => ({ url: origin + productPath(p) })),
  ];
}
