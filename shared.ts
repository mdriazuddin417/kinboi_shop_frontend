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
  createdAt?: number;
  hotDeal?: boolean;
  newArrival?: boolean;
  bestSeller?: boolean;
  featured: boolean;
  active: boolean;
};

export type PlacementKey = "hotDeal" | "featured" | "newArrival" | "bestSeller";
export type HomeSectionKey =
  | "hotDeals"
  | "featured"
  | "newArrivals"
  | "bestSellers";

export type HomeProduct = {
  id: string;
  name: string;
  category: string;
  brand: string;
  image: string;
  price: number;
  original: number;
  discountPercent: number;
  saveAmount: number;
  stock: number;
  inStock: boolean;
  hasOptions: boolean;
  soldCount: number;
  rating: number;
  reviewCount: number;
  createdAt?: number;
  placements: Record<PlacementKey, boolean>;
};

export type HomeSection = {
  key: HomeSectionKey;
  route: string;
  titleEn: string;
  titleBn: string;
  total: number;
  manualCount: number;
  items: HomeProduct[];
};

export type HomeBanner = {
  id: string;
  image: string;
  title: string;
  caption: string;
  productId: string;
  productAvailable: boolean;
  price?: number;
  discountPercent: number;
};

export type HomeCategory = {
  id: string;
  name: string;
  image: string;
  productCount: number;
  inStockCount: number;
};

export type HomePayload = {
  version: number;
  limit: number;
  deduplicated: boolean;
  autoFilled: boolean;
  banners: HomeBanner[];
  quickLinks: { key: string; count: number }[];
  categories: HomeCategory[];
  sections: Record<HomeSectionKey, HomeSection>;
  counts: {
    totalProducts: number;
    inStockProducts: number;
    offers: number;
    featured: number;
    newArrivals: number;
    bestSellers: number;
  };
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
