export type OptionRow = {
  attributes?:{name:string;value:string}[];
  kind: string;
  color: string;
  size: string;
  image: string;
  stock: number;
};
export type ProductMedia = { type: "image" | "video"; url: string };
export type Product = {
  id: string;
  name: string;
  category: string;
  brand?: string;
  source_item?: string;
  source_sku?: string;
  source_cost?: number | null;
  source_suggested?: number | null;
  source_available?: boolean | null;
  source_synced_at?: number;
  image: string;
  media?: ProductMedia[];
  price: number;
  original: number;
  stock: number;
  description: string;
  details?: string;
  seoTitle?: string;
  seoDescription?: string;
  faqs?: { question: string; answer: string }[];
  competitorPrices?: {
    competitor: string;
    price: number;
    url?: string;
    notes?: string;
    checkedAt: number;
  }[];
  options?: OptionRow[];
  variants?: string;
  featured: boolean;
  active: boolean;
};
export const transitions: Record<string, string[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered", "Returned"],
  Delivered: ["Return requested", "Returned"],
  "Return requested": ["Returned", "Delivered"],
  Returned: [],
  Cancelled: [],
};
