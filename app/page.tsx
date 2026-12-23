import Store from "./store";
import { origin, publicCatalog, publicHome } from "./data";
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
  const [db, home] = await Promise.all([publicCatalog(), publicHome(5)]);
  return (
    <Store
      initial={db}
      initialHome={home}
      initialRoute={(await searchParams).sort ? "all" : "home"}
    />
  );
}
