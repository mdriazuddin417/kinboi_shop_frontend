import { cache } from "react";
import type { Product } from "../shared";

export const origin = new URL(process.env.SITE_URL || "http://127.0.0.1:3000")
  .origin;
export const indexable =
  process.env.ENABLE_INDEXING === "true" && origin.startsWith("https://");

const emptyCatalog = {
  settings: {
    name: "Kinboi Shop",
    headline: "Welcome to Kinboi Shop",
    subtitle: "Catalog temporarily unavailable",
    announcement: "",
    contact: "",
  },
  products: [] as Product[],
  categories: [],
  coupons: [],
  users: [],
  orders: [],
  reviews: [],
  tickets: [],
  uploads: [],
  version: 0,
};

export const publicCatalog = cache(async () => {
  const configured = process.env.API_URL;
  const candidates = [
    configured,
    "http://127.0.0.1:5000",
    "http://127.0.0.1:4100",
    "https://api.kinboi.shop",
  ].filter((url, index, all): url is string =>
    Boolean(url) && all.indexOf(url) === index,
  );

  for (const baseUrl of candidates) {
    try {
      const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api`, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) continue;

      const data = await response.json();
      if (data && Array.isArray(data.products)) return data as {
        settings: any;
        products: Product[];
        version: number;
        review?: unknown;
      };
    } catch {
      // Try the next API endpoint instead of crashing the storefront.
    }
  }

  return emptyCatalog;
});
