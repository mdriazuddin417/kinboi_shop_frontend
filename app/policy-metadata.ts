import { pageTitle, storeName } from "../seo";
import { origin, publicCatalog } from "./data";

const descriptions = {
  "privacy-policy":
    "How we use your information for orders, deliveries and support, who receives it, and how to request access, corrections or deletion.",
  "terms-of-service":
    "Read the terms for ordering, cash on delivery, parcel inspection, cancellations, returns and warranties in Bangladesh.",
  "return-policy":
    "Request a return within 7 days of delivery for eligible items. Report damage, defects or incorrect items immediately.",
};

export async function policyMetadata(route: keyof typeof descriptions) {
  const db = await publicCatalog();
  const title = pageTitle(route, db);
  const description = descriptions[route];
  const url = origin + "/" + route;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: storeName(db) },
  };
}
