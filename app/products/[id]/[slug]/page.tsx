import { notFound, permanentRedirect } from "next/navigation";
import { publicCatalog, origin } from "../../../data";
import { productPath, productSEO, safeJSON, storeName } from "../../../../seo";
import Store from "../../../store";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string; slug: string }> };
async function load({ params }: Props) {
  const { id, slug } = await params;
  const db = await publicCatalog();
  const item = db.products.find((p) => p.id === id && p.active);
  if (!item) notFound();
  if (decodeURIComponent(productPath(item)) !== "/products/" + id + "/" + slug)
    permanentRedirect(productPath(item));
  return { db, item, ...productSEO(db, item, origin) };
}
export async function generateMetadata(props: Props) {
  const { db, title, description, url, image, item } = await load(props);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: storeName(db),
      images: [{ url: image, alt: item.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
export default async function Page(props: Props) {
  const { db, item, schema } = await load(props);
  return (
    <>
      <script
        id="kinboi-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJSON(schema) }}
      />
      <Store initial={db} initialRoute={"product/" + item.id} />
    </>
  );
}
