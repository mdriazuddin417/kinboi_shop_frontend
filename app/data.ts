import { cache } from "react";
import type { HomePayload, Product } from "../shared";

export const origin = new URL(process.env.SITE_URL || "http://127.0.0.1:3000")
  .origin;
export const indexable =
  process.env.ENABLE_INDEXING === "true" && origin.startsWith("https://");

const emptyCatalog = {
  settings: {
    name: "Kinboi Shop",
    brand: "Kinboi",
    headline: "Welcome to Kinboi Shop",
    subtitle: "Catalog temporarily unavailable",
    announcement: "",
    contact: "",
    inside: 80,
    outside: 130,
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

export function apiCandidates() {
  const configured = process.env.API_URL;
  return [
    configured,
    "http://127.0.0.1:5000",
    "http://127.0.0.1:4100",
    "https://api.kinboi.shop",
  ].filter((url, index, all): url is string =>
    Boolean(url) && all.indexOf(url) === index,
  );
}

export const publicCatalog = cache(async () => {
  for (const baseUrl of apiCandidates()) {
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

export const publicHome = cache(async (limit = 5): Promise<HomePayload | null> => {
  for (const baseUrl of apiCandidates()) {
    try {
      const response = await fetch(
        `${baseUrl.replace(/\/$/, "")}/api/home?limit=${encodeURIComponent(limit)}`,
        {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!response.ok) continue;

      const data = await response.json();
      if (data && data.sections && Array.isArray(data.banners)) {
        return data as HomePayload;
      }
    } catch {
      // Try the next API endpoint instead of crashing the storefront.
    }
  }

  return null;
});
