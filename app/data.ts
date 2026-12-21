import { cache } from "react";
import type { Product } from "../shared";
export const origin = new URL(process.env.SITE_URL || "http://127.0.0.1:3000")
  .origin;
export const indexable =
  process.env.ENABLE_INDEXING === "true" && origin.startsWith("https://");
export const publicCatalog = cache(async () => {
  const r = await fetch((process.env.API_URL || "http://127.0.0.1:4100") + "/api", { cache: "no-store" });
  if (!r.ok) throw Error("Catalog unavailable");
  return (await r.json()) as {
    settings: any;
    products: Product[];
    version: number;
    review?: unknown;
  };
});
