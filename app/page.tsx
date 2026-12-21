import Store from "./store";
import { origin, publicCatalog } from "./data";
import { pageTitle } from "../seo";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const db = await publicCatalog();
  return {
    title: pageTitle("home", db),
    alternates: { canonical: origin + "/" },
  };
}
export default async function Page({searchParams}:{searchParams:Promise<{sort?:string}>}) {
  const db = await publicCatalog();
  return <Store initial={db} initialRoute={(await searchParams).sort?"all":"home"} />;
}
