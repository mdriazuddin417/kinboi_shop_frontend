import { pageTitle, storeName } from "../../seo";
import { origin, publicCatalog } from "../data";
import Store from "../store";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const db = await publicCatalog();
  const title = pageTitle("return-policy", db);
  const description =
    "Read the return, exchange, and refund policy for " +
    storeName(db) +
    ". Request a return within 7 days of delivery for eligible items.";
  const url = origin + "/return-policy";
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: storeName(db),
    },
  };
}

export default async function Page() {
  return (
    <Store initial={await publicCatalog()} initialRoute="return-policy" />
  );
}
