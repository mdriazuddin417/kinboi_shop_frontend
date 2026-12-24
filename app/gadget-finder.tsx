"use client";

import {
  ArrowRight,
  BatteryCharging,
  Briefcase,
  ChevronRight,
  Compass,
  Gamepad2,
  Headphones,
  Home,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import type { Product } from "../shared";

type Translate = (en: string, bn: string) => string;

export type UseCaseKey =
  | "all"
  | "gaming"
  | "office"
  | "travel"
  | "home"
  | "audio"
  | "grooming"
  | "power";

type UseCaseDef = {
  key: UseCaseKey;
  labelEn: string;
  labelBn: string;
  icon: React.ComponentType<{ size?: number }>;
  keywords: RegExp;
};

export const USE_CASES: UseCaseDef[] = [
  {
    key: "all",
    labelEn: "Any use",
    labelBn: "সব ধরনের",
    icon: Sparkles,
    keywords: /.*/,
  },
  {
    key: "gaming",
    labelEn: "Gaming",
    labelBn: "গেমিং",
    icon: Gamepad2,
    keywords:
      /gaming|game|rgb|led|cooling|cooler|headset|headphone|earbud|tws|low.?latency|mouse|keyboard|controller|mic|speaker|soundbar|fan|গেমিং|হেডফোন|ইয়ারবাড/i,
  },
  {
    key: "office",
    labelEn: "Office & Study",
    labelBn: "অফিস ও পড়াশোনা",
    icon: Briefcase,
    keywords:
      /office|study|desk|table\s*lamp|reading|printer|thermal|label|laptop|stand|hub|type.?c|usb|cable|mouse|keyboard|calculator|smart\s*watch|watch|অফিস|ল্যাম্প|প্রিন্টার|পড়াশোনা/i,
  },
  {
    key: "travel",
    labelEn: "Travel & Outdoor",
    labelBn: "ভ্রমণ ও আউটডোর",
    icon: Compass,
    keywords:
      /travel|outdoor|camping|portable|mini|power\s*bank|solar|lantern|torch|flashlight|emergency|neckband|earbud|tws|wireless|car|vacuum|fan|ভ্রমণ|ক্যাম্পিং|টর্চ|পোর্টেবল|পাওয়ার\s*ব্যাংক/i,
  },
  {
    key: "home",
    labelEn: "Home & Room",
    labelBn: "বাসা ও রুম",
    icon: Home,
    keywords:
      /home|room|bedroom|bedside|night\s*light|projector|star|galaxy|lamp|vacuum|cleaner|humidifier|fan|kitchen|blender|kettle|clock|sensor|led|রুম|বেডরুম|ভ্যাকুয়াম|পরিষ্কার/i,
  },
  {
    key: "audio",
    labelEn: "Audio & Music",
    labelBn: "অডিও ও মিউজিক",
    icon: Headphones,
    keywords:
      /earbud|earphone|headphone|speaker|bluetooth|anc|enc|bass|sound|audio|mic|microphone|tws|neckband|ইয়ারবাড|হেডফোন|স্পিকার|ব্লুটুথ/i,
  },
  {
    key: "grooming",
    labelEn: "Grooming",
    labelBn: "গ্রুমিং",
    icon: Scissors,
    keywords:
      /trimmer|shaver|clipper|hair|beard|dryer|straightener|groom|massager|razor|ট্রিমার|শেভার|হেয়ার/i,
  },
  {
    key: "power",
    labelEn: "Charging & Power",
    labelBn: "চার্জিং ও পাওয়ার",
    icon: BatteryCharging,
    keywords:
      /power\s*bank|charger|charging|adapter|cable|type.?c|usb|fast\s*charg|mah|watt|pd|solar|battery|চার্জার|পাওয়ার\s*ব্যাংক|ব্যাটারি/i,
  },
];

export const BUDGET_PRESETS = [
  { key: "any", max: 0, labelEn: "Any budget", labelBn: "যেকোনো বাজেট" },
  { key: "500", max: 500, labelEn: "Under ৳500", labelBn: "৳৫০০ এর নিচে" },
  { key: "1000", max: 1000, labelEn: "Under ৳1,000", labelBn: "৳১,০০০ এর নিচে" },
  { key: "1500", max: 1500, labelEn: "Under ৳1,500", labelBn: "৳১,৫০০ এর নিচে" },
  { key: "2500", max: 2500, labelEn: "Under ৳2,500", labelBn: "৳২,৫০০ এর নিচে" },
  { key: "5000", max: 5000, labelEn: "Under ৳5,000", labelBn: "৳৫,০০০ এর নিচে" },
] as const;

function scoreProduct(p: Product, useCase: UseCaseDef): number {
  if (useCase.key === "all") return 1;
  const titleText = `${p.name} ${p.category} ${p.brand || ""}`;
  const bodyText = `${p.description || ""} ${p.details || ""}`;
  let score = 0;
  if (useCase.keywords.test(titleText)) score += 4;
  if (useCase.keywords.test(bodyText)) score += 2;
  return score;
}

export function FinderStrip({
  onSelect,
  tr,
}: {
  onSelect: (opts: { use?: UseCaseKey; max?: number }) => void;
  tr: Translate;
}) {
  return (
    <section
      className="finderStrip"
      aria-label={tr("Budget and use-case gadget finder", "বাজেট ও ব্যবহার অনুযায়ী গ্যাজেট খুঁজুন")}
    >
      <div className="finderStripHead">
        <div>
          <span className="finderEyebrow">
            <Sparkles size={13} />
            {tr("Smart Finder", "স্মার্ট ফাইন্ডার")}
          </span>
          <h2>{tr("Not sure what to pick?", "কোন গ্যাজেটটি নেবেন বুঝতে পারছেন না?")}</h2>
          <p>
            {tr(
              "Jump straight to gadgets matched by how you'll use them and your budget.",
              "আপনার ব্যবহার ও বাজেট অনুযায়ী সেরা গ্যাজেটগুলো এক ক্লিকেই খুঁজে নিন।",
            )}
          </p>
        </div>
        <button
          type="button"
          className="primary"
          onClick={() => onSelect({})}
        >
          <SlidersHorizontal size={15} />
          {tr("Open Finder", "ফাইন্ডার খুলুন")}
        </button>
      </div>
      <div className="finderQuickChips">
        <button type="button" onClick={() => onSelect({ use: "gaming" })}>
          <Gamepad2 size={15} />
          {tr("Gaming", "গেমিং")}
        </button>
        <button type="button" onClick={() => onSelect({ use: "office" })}>
          <Briefcase size={15} />
          {tr("Office & Study", "অফিস")}
        </button>
        <button type="button" onClick={() => onSelect({ use: "travel" })}>
          <Compass size={15} />
          {tr("Travel", "ভ্রমণ")}
        </button>
        <button type="button" onClick={() => onSelect({ use: "audio" })}>
          <Headphones size={15} />
          {tr("Audio", "অডিও")}
        </button>
        <button type="button" onClick={() => onSelect({ use: "grooming" })}>
          <Scissors size={15} />
          {tr("Grooming", "গ্রুমিং")}
        </button>
        <button
          type="button"
          className="budgetChip"
          onClick={() => onSelect({ max: 1000 })}
        >
          <Wallet size={15} />
          {tr("Under ৳1,000", "৳১,০০০ এর নিচে")}
        </button>
        <button
          type="button"
          className="budgetChip"
          onClick={() => onSelect({ max: 1500 })}
        >
          <Wallet size={15} />
          {tr("Under ৳1,500", "৳১,৫০০ এর নিচে")}
        </button>
      </div>
    </section>
  );
}

export function GadgetFinder({
  products,
  sales,
  initialUse = "all",
  initialMax = 0,
  grid,
  tr,
}: {
  products: Product[];
  sales: Record<string, number>;
  initialUse?: UseCaseKey;
  initialMax?: number;
  grid: (list: Product[]) => ReactNode;
  tr: Translate;
}) {
  const [useKey, setUseKey] = useState<UseCaseKey>(initialUse);
  const [maxBudget, setMaxBudget] = useState<number>(initialMax);
  const [inStockOnly, setInStockOnly] = useState(true);
  const [dealsOnly, setDealsOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"match" | "low" | "discount" | "best">(
    "match",
  );

  const activeUse =
    USE_CASES.find((u) => u.key === useKey) || USE_CASES[0];

  const maxCatalogPrice = useMemo(() => {
    const prices = products.map((p) => p.price).filter((n) => n > 0);
    if (!prices.length) return 10000;
    return Math.ceil(Math.max(...prices) / 500) * 500;
  }, [products]);

  const results = useMemo(() => {
    const scored = products
      .map((p) => ({ product: p, score: scoreProduct(p, activeUse) }))
      .filter(({ product, score }) => {
        if (useKey !== "all" && score === 0) return false;
        if (maxBudget > 0 && product.price > maxBudget) return false;
        if (inStockOnly && product.stock <= 0) return false;
        if (dealsOnly && !(product.original > product.price)) return false;
        return true;
      });

    scored.sort((a, b) => {
      if (sortBy === "low") return a.product.price - b.product.price;
      if (sortBy === "discount") {
        const dA =
          a.product.original > a.product.price
            ? 1 - a.product.price / a.product.original
            : 0;
        const dB =
          b.product.original > b.product.price
            ? 1 - b.product.price / b.product.original
            : 0;
        return dB - dA;
      }
      if (sortBy === "best") {
        return (sales[b.product.id] || 0) - (sales[a.product.id] || 0);
      }
      return (
        b.score - a.score ||
        Number(b.product.stock > 0) - Number(a.product.stock > 0) ||
        (sales[b.product.id] || 0) - (sales[a.product.id] || 0) ||
        a.product.price - b.product.price
      );
    });

    return scored.map((entry) => entry.product);
  }, [products, activeUse, useKey, maxBudget, inStockOnly, dealsOnly, sortBy, sales]);

  function resetAll() {
    setUseKey("all");
    setMaxBudget(0);
    setInStockOnly(true);
    setDealsOnly(false);
    setSortBy("match");
  }

  return (
    <section className="finderPage">
      <div className="crumb">
        <a href="#home">{tr("Home", "হোম")}</a>
        <ChevronRight size={14} />
        <span>{tr("Gadget Finder", "গ্যাজেট ফাইন্ডার")}</span>
      </div>

      <div className="panel finderControls">
        <div className="finderTitleRow">
          <div>
            <span className="finderEyebrow">
              <Sparkles size={13} />
              {tr("Budget & Use-Case Helper", "বাজেট ও ব্যবহার ভিত্তিক ফাইন্ডার")}
            </span>
            <h1>{tr("Find the right gadget", "আপনার জন্য সেরা গ্যাজেট খুঁজুন")}</h1>
            <p>
              {tr(
                "Pick what you need it for and set a budget—we'll instantly narrow down the best matches.",
                "আপনার কাজের ধরন ও বাজেট নির্বাচন করুন, সাথে সাথে সেরা গ্যাজেটগুলো দেখুন।",
              )}
            </p>
          </div>
          <button type="button" className="secondary" onClick={resetAll}>
            <RotateCcw size={15} />
            {tr("Reset", "রিসেট")}
          </button>
        </div>

        <div className="finderStep">
          <b>1. {tr("What will you use it for?", "কোন কাজের জন্য দরকার?")}</b>
          <div className="finderChipGrid">
            {USE_CASES.map(({ key, labelEn, labelBn, icon: Icon }) => (
              <button
                key={key}
                type="button"
                className={"finderChip " + (useKey === key ? "active" : "")}
                aria-pressed={useKey === key}
                onClick={() => setUseKey(key)}
              >
                <Icon size={16} />
                {tr(labelEn, labelBn)}
              </button>
            ))}
          </div>
        </div>

        <div className="finderStep">
          <b>2. {tr("Choose your budget", "আপনার বাজেট কত?")}</b>
          <div className="finderChipGrid">
            {BUDGET_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                className={
                  "finderChip budget " + (maxBudget === preset.max ? "active" : "")
                }
                aria-pressed={maxBudget === preset.max}
                onClick={() => setMaxBudget(preset.max)}
              >
                <Wallet size={15} />
                {tr(preset.labelEn, preset.labelBn)}
              </button>
            ))}
          </div>
          <div className="finderSliderRow">
            <label htmlFor="finder-max-range">
              {tr("Custom max price:", "সর্বোচ্চ বাজেট:")}{" "}
              <strong>
                {maxBudget > 0
                  ? `৳${maxBudget.toLocaleString("en-US")}`
                  : tr("No limit", "সীমা নেই")}
              </strong>
            </label>
            <input
              id="finder-max-range"
              type="range"
              min={0}
              max={maxCatalogPrice}
              step={100}
              value={Math.min(maxBudget, maxCatalogPrice)}
              onChange={(e) => setMaxBudget(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="finderBottomRow">
          <div className="flex flex-wrap items-center gap-4">
            <label className="check">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
              {tr("In stock only", "শুধু স্টকে থাকা")}
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={dealsOnly}
                onChange={(e) => setDealsOnly(e.target.checked)}
              />
              {tr("On offer only", "শুধু অফারের পণ্য")}
            </label>
          </div>
          <label className="finderSort">
            {tr("Sort:", "সাজান:")}
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "match" | "low" | "discount" | "best")
              }
            >
              <option value="match">{tr("Best match", "সেরা মিল")}</option>
              <option value="low">{tr("Lowest price", "কম দাম")}</option>
              <option value="discount">{tr("Biggest discount", "সর্বোচ্চ ছাড়")}</option>
              <option value="best">{tr("Best sellers", "জনপ্রিয়")}</option>
            </select>
          </label>
        </div>
      </div>

      <div className="finderResultHead">
        <h2>
          {results.length}{" "}
          {tr(
            results.length === 1 ? "matching gadget" : "matching gadgets",
            "টি মিলেছে",
          )}
        </h2>
        <div className="finderActiveTags">
          {useKey !== "all" && (
            <span>{tr(activeUse.labelEn, activeUse.labelBn)}</span>
          )}
          {maxBudget > 0 && (
            <span>
              {tr("Up to", "সর্বোচ্চ")} ৳{maxBudget.toLocaleString("en-US")}
            </span>
          )}
          {dealsOnly && <span>{tr("On offer", "অফার")}</span>}
        </div>
      </div>

      {results.length ? (
        grid(results.slice(0, 30))
      ) : (
        <div className="panel text-center space-y-3 py-10">
          <h3>{tr("No gadgets match those exact filters", "এই ফিল্টারে কোনো গ্যাজেট পাওয়া যায়নি")}</h3>
          <p className="text-sm text-[var(--muted)]">
            {tr(
              "Try raising your budget or selecting another use case.",
              "বাজেট একটু বাড়ান বা অন্য ব্যবহার নির্বাচন করুন।",
            )}
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            {maxBudget > 0 && (
              <button
                type="button"
                className="primary"
                onClick={() => setMaxBudget(0)}
              >
                {tr("Remove budget limit", "বাজেট সীমা তুলুন")}
              </button>
            )}
            <button type="button" className="secondary" onClick={resetAll}>
              {tr("Reset filters", "ফিল্টার রিসেট")}
            </button>
            <a className="secondary" href="#all">
              {tr("Browse all", "সব পণ্য")} <ArrowRight size={15} />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
