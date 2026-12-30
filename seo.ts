import type { Product } from "./shared";
export function productPath(p: Product) {
  const slug =
    Array.from(
      p.name
        .normalize("NFC")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-"),
    )
      .slice(0, 85)
      .join("")
      .replace(/^-+|-+$/g, "") || "item";
  return (
    "/products/" + encodeURIComponent(p.id) + "/" + encodeURIComponent(slug)
  );
}
export function storeName(db: any) {
  return db.settings.brand + ".shop";
}
export function pageTitle(route: string, db: any, bn = false) {
  const [key, ...tail] = route.split("/"),
    param = tail.join("/");
  const labels: Record<string, [string, string]> = {
    all: ["All products", "সব পণ্য"],
    home: ["Gadgets in Bangladesh", "বাংলাদেশে গ্যাজেট"],
    categories: ["Categories", "ক্যাটাগরি"],
    cart: ["Shopping cart", "শপিং কার্ট"],
    checkout: ["Checkout", "চেকআউট"],
    offers: ["Offers", "অফার"],
    new: ["New arrivals", "নতুন পণ্য"],
    best: ["Best sellers", "জনপ্রিয় পণ্য"],
    featured: ["Featured products", "বিশেষ পণ্য"],
    wish: ["Wishlist", "পছন্দের তালিকা"],
    compare: ["Compare gadgets", "গ্যাজেট তুলনা"],
    finder: ["Gadget finder", "গ্যাজেট ফাইন্ডার"],
    support: ["Help & policies", "সহায়তা"],
    "return-policy": ["Return & Refund Policy", "রিটার্ন ও রিফান্ড নীতি"],
    "privacy-policy": ["Privacy Policy", "গোপনীয়তা নীতি"],
    "terms-of-service": ["Terms of Service", "সেবার শর্তাবলি"],
    track: ["Track order", "অর্ডার ট্র্যাক"],
    account: db.user ? ["My account", "আমার অ্যাকাউন্ট"] : ["Sign in", "লগইন"],
    register: ["Create account", "নিবন্ধন"],
    admin: ["Admin dashboard", "অ্যাডমিন ড্যাশবোর্ড"],
  };
  let name = labels[key]?.[bn ? 1 : 0] || "Shop";
  if (key === "product")
    name =
      db.products.find((p: Product) => p.active && p.id === param)?.name ||
      "Product unavailable";
  if (key === "category") name = param;
  if (key === "search") name = (bn ? "খুঁজুন · " : "Search · ") + param;
  return name + " | " + storeName(db);
}
export function productSEO(db: any, p: Product, origin: string) {
  const url = origin + productPath(p),
    image = new URL(p.image, origin).href;
  const title = p.seoTitle || pageTitle("product/" + p.id, db);
  const stock = p.stock > 0 ? "InStock" : "OutOfStock";
  const summary = (p.details||p.description).replace(/\s+/g, " ").trim();
  const generatedDescription = (
    p.name +
    " in Bangladesh · ৳" +
    p.price.toLocaleString("en-US") +
    " · " +
    (p.stock ? "In stock" : "Out of stock") +
    ". " +
    summary
  ).slice(0, 165);
  const description = p.seoDescription || generatedDescription;
  const productSchema = {
      "@type": "Product",
      name: p.name,
      sku: p.id,
      image: [image],
      description: summary,
      category: p.category,
      url,
      ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
      offers: {
        "@type": "Offer",
        url,
        priceCurrency: "BDT",
        price: p.price,
        availability: "https://schema.org/" + stock,
        seller: { "@type": "Organization", name: storeName(db) },
      },
    };
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      productSchema,
      ...(p.faqs?.length
        ? [{
            "@type": "FAQPage",
            mainEntity: p.faqs.map(({ question, answer }) => ({
              "@type": "Question",
              name: question,
              acceptedAnswer: { "@type": "Answer", text: answer },
            })),
          }]
        : []),
    ],
  };
  return { title, url, image, description, schema };
}
export const safeJSON = (o: unknown) =>
  JSON.stringify(o).replace(/</g, "\\u003c");
