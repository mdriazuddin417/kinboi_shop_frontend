import Store from "../store"
import {publicCatalog} from "../data"
import {pageTitle} from "../../seo"
export const dynamic="force-dynamic"
export async function generateMetadata(){return {title:pageTitle("cart",await publicCatalog()),robots:{index:false,follow:false}}}
export default async function Page(){return <Store initial={await publicCatalog()} initialRoute="cart"/>}
