import { publicCatalog } from "../data";
import { policyMetadata } from "../policy-metadata";
import Store from "../store";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return policyMetadata("return-policy");
}

export default async function Page() {
  return <Store initial={await publicCatalog()} initialRoute="return-policy" />;
}
