"use client";

import {
  ArrowLeftRight,
  Check,
  ChevronRight,
  Copy,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { productPath } from "../seo";
import type { Product } from "../shared";
import { optionName } from "./options";
import { money } from "./ui";

export const MAX_COMPARE = 4;

type Translate = (en: string, bn: string) => string;

type ReviewSummary = { rating: number; count: number };

const SPEC_NOISE_KEY =
  /^(price|offer|offer\s*price|regular\s*price|discount|order|call|hotline|contact|phone|whatsapp|facebook|delivery|note|notice|মূল্য|অফার\s*মূল্য|দাম|অর্ডার|কল|যোগাযোগ|হটলাইন|ডেলিভারি|বিশেষ\s*দ্রষ্টব্য|প্রধান\s*বৈশিষ্ট্য|বৈশিষ্ট্য|features?|highlights?|description|details?|summary|warning|tip)$/i;

const SPEC_ALIASES: [RegExp, string][] = [
  [/^(brand|ব্র্যান্ড)$/i, "Brand"],
  [/^(model|model\s*no\.?|model\s*number|মডেল)$/i, "Model"],
  [/^(battery|battery\s*capacity|ব্যাটারি|ব্যাটারি\s*ক্ষমতা)$/i, "Battery"],
  [/^(charging|charging\s*port|charging\s*type|charger|চার্জিং|চার্জার)$/i, "Charging"],
  [/^(charging\s*time|চার্জ\s*টাইম|চার্জিং\s*সময়|চার্জিং\s*সময়)$/i, "Charging Time"],
  [/^(backup|battery\s*life|playtime|runtime|working\s*time|ব্যাটারি\s*ব্যাকআপ|ব্যাকআপ)$/i, "Battery Life"],
  [/^(power|output|output\s*power|wattage|rated\s*power|পাওয়ার|পাওয়ার|আউটপুট)$/i, "Power / Output"],
  [/^(input|input\s*voltage|voltage|ইনপুট|ভোল্টেজ)$/i, "Input / Voltage"],
  [/^(capacity|ক্ষমতা|ধারণক্ষমতা)$/i, "Capacity"],
  [/^(connectivity|connection|bluetooth|bt|wireless|কানেক্টিভিটি|ব্লুটুথ)$/i, "Connectivity"],
  [/^(range|transmission\s*range|distance|রেঞ্জ)$/i, "Range"],
  [/^(material|materials|build|body\s*material|ম্যাটেরিয়াল|ম্যাটেরিয়াল|উপাদান)$/i, "Material"],
  [/^(weight|net\s*weight|ওজন)$/i, "Weight"],
  [/^(dimensions?|size|সাইজ|আকার|মাপ)$/i, "Dimensions / Size"],
  [/^(colou?r|colou?rs|রং|রঙ)$/i, "Color"],
  [/^(waterproof|water\s*resistance|ip\s*rating|ওয়াটারপ্রুফ|ওয়াটারপ্রুফ)$/i, "Water Resistance"],
  [/^(warranty|ওয়ারেন্টি|ওয়ারেন্টি)$/i, "Warranty"],
  [/^(compatibility|compatible\s*with|support)$/i, "Compatibility"],
  [/^(display|screen|ডিসপ্লে|স্ক্রিন)$/i, "Display"],
  [/^(driver|speaker|sound|audio)$/i, "Audio / Driver"],
  [/^(noise\s*cancellation|anc|enc)$/i, "Noise Cancellation"],
  [/^(frequency|response)$/i, "Frequency"],
  [/^(print\s*type|printing\s*method|resolution|dpi)$/i, "Printing"],
  [/^(light|lighting\s*mode|modes?|brightness|lumens?)$/i, "Lighting Modes"],
];

function stripDecor(line: string): string {
  return line
    .replace(/^[\s•·▪▫◦‣⁃*–—\-→➤►✓✔☑✅🔥🌟✨💡⚡🔋🎧🔊⏱📦💎🎯👍🎉📢💰]+/gu, "")
    .replace(/[\s•·*🔥🌟✨💡]+$/gu, "")
    .trim();
}

function normalizeSpecKey(raw: string): string {
  const cleaned = raw
    .replace(/\s+/g, " ")
    .replace(/^[(\[]+|[)\]]+$/g, "")
    .trim();
  for (const [pattern, label] of SPEC_ALIASES) {
    if (pattern.test(cleaned)) return label;
  }
  return cleaned.length <= 30
    ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
    : cleaned;
}

function extractSpecs(p: Product): {
  pairs: Record<string, string>;
  highlights: string[];
} {
  const pairs: Record<string, string> = {};
  const highlights: string[] = [];
  const rawLines = [p.description || "", p.details || ""]
    .join("\n")
    .split(/\r?\n|[•·]+/);

  for (const rawLine of rawLines) {
    const line = stripDecor(rawLine);
    if (!line || line.length < 4) continue;
    if (/https?:\/\/|www\.|01[3-9]\d{8}/i.test(line)) continue;
    if (line === p.name.trim()) continue;

    const match = line.match(/^([^:：]{2,34})\s*[:：]\s*(.{1,90})$/);
    if (match) {
      const rawKey = stripDecor(match[1]);
      const value = match[2].trim();
      if (
        rawKey &&
        value &&
        !SPEC_NOISE_KEY.test(rawKey) &&
        !/[।.!?]{2,}/.test(rawKey) &&
        value.length <= 90
      ) {
        const key = normalizeSpecKey(rawKey);
        if (!pairs[key]) pairs[key] = value;
        continue;
      }
    }

    if (
      highlights.length < 4 &&
      line.length >= 12 &&
      line.length <= 120 &&
      !/^অফার মূল্য|^offer price|^regular price|^order now/i.test(line)
    ) {
      highlights.push(line);
    }
  }

  return { pairs, highlights };
}

function formatOptions(p: Product): string {
  if (p.options?.length) {
    const names = p.options.map((r) => optionName(r)).filter(Boolean);
    if (names.length) {
      const shown = names.slice(0, 4).join(", ");
      return names.length > 4 ? `${shown} (+${names.length - 4})` : shown;
    }
  }
  if (p.variants?.trim()) {
    const names = p.variants
      .split("\n")
      .map((line) => line.trim().split("|")[0]?.trim())
      .filter(Boolean);
    if (names.length) {
      const shown = names.slice(0, 4).join(", ");
      return names.length > 4 ? `${shown} (+${names.length - 4})` : shown;
    }
  }
  return "Standard";
}

function discountPct(p: Product): number {
  return p.original > p.price
    ? Math.round(100 - (100 * p.price) / p.original)
    : 0;
}

function allEqual(values: string[]): boolean {
  if (values.length <= 1) return true;
  const first = values[0].trim().toLowerCase();
  return values.every((v) => v.trim().toLowerCase() === first);
}

export function CompareBar({
  items,
  onRemove,
  onClear,
  onCompare,
  tr,
}: {
  items: Product[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onCompare: () => void;
  tr: Translate;
}) {
  if (!items.length) return null;
  const emptySlots = Math.max(0, MAX_COMPARE - items.length);

  return (
    <aside
      className="cmpBar print:hidden"
      aria-label={tr("Product comparison bar", "পণ্য তুলনা বার")}
    >
      <div className="cmpBarInner wrap">
        <div className="cmpBarMeta">
          <ArrowLeftRight size={18} aria-hidden="true" />
          <div>
            <strong>
              {tr("Compare", "তুলনা")} ({items.length}/{MAX_COMPARE})
            </strong>
            <small>
              {items.length < 2
                ? tr("Add 1 more gadget", "আরও ১টি গ্যাজেট যোগ করুন")
                : tr("Ready side-by-side", "পাশাপাশি তুলনার জন্য প্রস্তুত")}
            </small>
          </div>
        </div>

        <div className="cmpBarItems">
          {items.map((item) => (
            <div className="cmpBarThumb" key={item.id} title={item.name}>
              <img src={item.image} alt={item.name} />
              <button
                type="button"
                aria-label={tr("Remove ", "বাদ দিন ") + item.name}
                onClick={() => onRemove(item.id)}
              >
                <X size={12} />
              </button>
            </div>
          ))}
          {Array.from({ length: emptySlots }, (_, idx) => (
            <span className="cmpBarSlot" key={idx} aria-hidden="true">
              <Plus size={14} />
            </span>
          ))}
        </div>

        <div className="cmpBarActions">
          <button type="button" className="cmpClearBtn" onClick={onClear}>
            {tr("Clear", "মুছুন")}
          </button>
          <button
            type="button"
            className="primary cmpGoBtn"
            onClick={onCompare}
          >
            <ArrowLeftRight size={15} />
            {tr("Compare now", "তুলনা করুন")}
          </button>
        </div>
      </div>
    </aside>
  );
}

export function CompareView({
  products,
  selected,
  sales,
  reviewStats,
  onAdd,
  onRemove,
  onClear,
  onAddToCart,
  onNavigate,
  onNotify,
  tr,
}: {
  products: Product[];
  selected: Product[];
  sales: Record<string, number>;
  reviewStats: Record<string, ReviewSummary>;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onAddToCart: (p: Product) => void;
  onNavigate: (href: string) => void;
  onNotify: (msg: string) => void;
  tr: Translate;
}) {
  const [highlightDiff, setHighlightDiff] = useState(true);
  const [diffOnly, setDiffOnly] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pickerOpen]);

  const selectedIds = useMemo(
    () => new Set(selected.map((p) => p.id)),
    [selected],
  );
  const selectedCats = useMemo(
    () => new Set(selected.map((p) => p.category)),
    [selected],
  );

  const parsedMap = useMemo(() => {
    const out: Record<string, ReturnType<typeof extractSpecs>> = {};
    for (const p of selected) out[p.id] = extractSpecs(p);
    return out;
  }, [selected]);

  const pickerResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => !selectedIds.has(p.id))
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.brand || "").toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const catA = Number(selectedCats.has(a.category));
        const catB = Number(selectedCats.has(b.category));
        if (catA !== catB) return catB - catA;
        const stockA = Number(a.stock > 0);
        const stockB = Number(b.stock > 0);
        if (stockA !== stockB) return stockB - stockA;
        return (sales[b.id] || 0) - (sales[a.id] || 0);
      })
      .slice(0, 18);
  }, [products, selectedIds, selectedCats, query, sales]);

  const lowestPrice =
    selected.length >= 2 ? Math.min(...selected.map((p) => p.price)) : null;
  const highestPrice =
    selected.length >= 2 ? Math.max(...selected.map((p) => p.price)) : null;
  const maxDiscount =
    selected.length >= 2
      ? Math.max(...selected.map((p) => discountPct(p)))
      : 0;
  const minDiscount =
    selected.length >= 2
      ? Math.min(...selected.map((p) => discountPct(p)))
      : 0;
  const maxSold =
    selected.length >= 2
      ? Math.max(...selected.map((p) => sales[p.id] || 0))
      : 0;
  const minSold =
    selected.length >= 2
      ? Math.min(...selected.map((p) => sales[p.id] || 0))
      : 0;
  const ratings = selected.map((p) => reviewStats[p.id]?.rating || 0);
  const maxRating = selected.length >= 2 ? Math.max(...ratings) : 0;
  const minRating = selected.length >= 2 ? Math.min(...ratings) : 0;

  // Build ordered union of extracted spec keys across selected products
  const extractedKeys = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of selected) {
      for (const key of Object.keys(parsedMap[p.id]?.pairs || {})) {
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([key]) => key);
  }, [selected, parsedMap]);

  const hasAnySku = selected.some((p) => Boolean(p.source_sku?.trim()));
  const hasAnyHighlights = selected.some(
    (p) => (parsedMap[p.id]?.highlights.length || 0) > 0,
  );

  type SpecRow = {
    key: string;
    label: string;
    group: "overview" | "specs";
    rawValues: string[];
    render: (p: Product) => React.ReactNode;
  };

  const rows: SpecRow[] = [
    {
      key: "price",
      label: tr("Price", "মূল্য"),
      group: "overview",
      rawValues: selected.map((p) => String(p.price)),
      render: (p) => {
        const isBest =
          lowestPrice !== null &&
          highestPrice !== null &&
          lowestPrice !== highestPrice &&
          p.price === lowestPrice;
        return (
          <div className="cmpPriceCell">
            <strong>{money(p.price)}</strong>
            {p.original > p.price && <del>{money(p.original)}</del>}
            {isBest && (
              <span className="cmpBadgeBest">
                <Sparkles size={11} />
                {tr("Lowest price", "সেরা দাম")}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "discount",
      label: tr("Discount & Savings", "ছাড় ও সাশ্রয়"),
      group: "overview",
      rawValues: selected.map((p) => String(discountPct(p))),
      render: (p) => {
        const pct = discountPct(p);
        const save = pct > 0 ? p.original - p.price : 0;
        const isBest = maxDiscount > 0 && maxDiscount !== minDiscount && pct === maxDiscount;
        if (!pct) return <span className="cmpMuted">—</span>;
        return (
          <div className="cmpStack">
            <span className="cmpDiscount">
              −{pct}% ({tr("Save ", "সাশ্রয় ")} {money(save)})
            </span>
            {isBest && (
              <span className="cmpBadgeDeal">{tr("Best deal", "সর্বোচ্চ ছাড়")}</span>
            )}
          </div>
        );
      },
    },
    {
      key: "brand",
      label: tr("Brand", "ব্র্যান্ড"),
      group: "overview",
      rawValues: selected.map((p) => (p.brand || "").trim() || "—"),
      render: (p) =>
        (p.brand || "").trim() ? (
          <span>{p.brand!.trim()}</span>
        ) : (
          <span className="cmpMuted">—</span>
        ),
    },
    {
      key: "category",
      label: tr("Category", "ক্যাটাগরি"),
      group: "overview",
      rawValues: selected.map((p) => p.category || "—"),
      render: (p) => (
        <a
          className="cmpCatLink"
          href={"#category/" + encodeURIComponent(p.category)}
        >
          {p.category}
        </a>
      ),
    },
    {
      key: "availability",
      label: tr("Availability", "স্টক অবস্থা"),
      group: "overview",
      rawValues: selected.map((p) => (p.stock > 0 ? "in" : "out")),
      render: (p) =>
        p.stock > 0 ? (
          <span className="cmpInStock">
            <Check size={14} />
            {p.stock < 5
              ? tr(`Only ${p.stock} left`, `মাত্র ${p.stock}টি বাকি`)
              : tr(`In stock (${p.stock})`, `স্টকে আছে (${p.stock})`)}
          </span>
        ) : (
          <span className="cmpOutStock">{tr("Out of stock", "স্টক শেষ")}</span>
        ),
    },
    ...(maxRating > 0
      ? [
          {
            key: "rating",
            label: tr("Rating", "রেটিং"),
            group: "overview" as const,
            rawValues: selected.map((p) =>
              reviewStats[p.id]?.count
                ? reviewStats[p.id].rating.toFixed(1)
                : "0",
            ),
            render: (p: Product) => {
              const st = reviewStats[p.id];
              if (!st?.count) return <span className="cmpMuted">{tr("No reviews", "রিভিউ নেই")}</span>;
              const isBest = maxRating !== minRating && st.rating === maxRating;
              return (
                <div className="cmpStack">
                  <span>
                    ★ {st.rating.toFixed(1)}{" "}
                    <small className="cmpInlineMuted">({st.count})</small>
                  </span>
                  {isBest && (
                    <span className="cmpBadgeBest">{tr("Top rated", "সেরা রেটিং")}</span>
                  )}
                </div>
              );
            },
          },
        ]
      : []),
    ...(maxSold > 0
      ? [
          {
            key: "sold",
            label: tr("Popularity", "জনপ্রিয়তা"),
            group: "overview" as const,
            rawValues: selected.map((p) => String(sales[p.id] || 0)),
            render: (p: Product) => {
              const sold = sales[p.id] || 0;
              if (!sold) return <span className="cmpMuted">—</span>;
              const isBest = maxSold !== minSold && sold === maxSold;
              return (
                <div className="cmpStack">
                  <span>
                    {sold} {tr("sold", "বিক্রি")}
                  </span>
                  {isBest && (
                    <span className="cmpBadgeDeal">{tr("Most popular", "সর্বাধিক বিক্রিত")}</span>
                  )}
                </div>
              );
            },
          },
        ]
      : []),
    {
      key: "options",
      label: tr("Options / Variants", "ভ্যারিয়েন্ট / অপশন"),
      group: "overview",
      rawValues: selected.map((p) => formatOptions(p)),
      render: (p) => <span>{formatOptions(p)}</span>,
    },
    ...(hasAnySku
      ? [
          {
            key: "sku",
            label: tr("SKU / Model Code", "মডেল কোড"),
            group: "overview" as const,
            rawValues: selected.map((p) => p.source_sku?.trim() || "—"),
            render: (p: Product) =>
              p.source_sku?.trim() ? (
                <span className="cmpMono">{p.source_sku.trim()}</span>
              ) : (
                <span className="cmpMuted">—</span>
              ),
          },
        ]
      : []),
    ...extractedKeys.map((specKey) => ({
      key: `spec:${specKey}`,
      label: specKey,
      group: "specs" as const,
      rawValues: selected.map((p) => parsedMap[p.id]?.pairs[specKey] || "—"),
      render: (p: Product) => {
        const val = parsedMap[p.id]?.pairs[specKey];
        return val ? <span>{val}</span> : <span className="cmpMuted">—</span>;
      },
    })),
    ...(hasAnyHighlights
      ? [
          {
            key: "highlights",
            label: tr("Key Features", "মূল বৈশিষ্ট্য"),
            group: "specs" as const,
            rawValues: selected.map(
              (p) => (parsedMap[p.id]?.highlights || []).join(" | ") || "—",
            ),
            render: (p: Product) => {
              const items = parsedMap[p.id]?.highlights || [];
              if (!items.length) return <span className="cmpMuted">—</span>;
              return (
                <ul className="cmpFeatures">
                  {items.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              );
            },
          },
        ]
      : []),
  ];

  const visibleRows = rows.filter((row) => {
    if (!diffOnly || selected.length < 2) return true;
    return !allEqual(row.rawValues);
  });

  const overviewRows = visibleRows.filter((r) => r.group === "overview");
  const specRows = visibleRows.filter((r) => r.group === "specs");
  const emptySlot = selected.length < MAX_COMPARE;

  async function shareLink() {
    const shareUrl = `${window.location.origin}/#compare/${selected.map((p) => encodeURIComponent(p.id)).join(",")}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onNotify(tr("Comparison link copied", "তুলনার লিংক কপি হয়েছে"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(tr("Could not copy link", "লিংক কপি করা যায়নি"));
    }
  }

  return (
    <section className="cmpPage">
      <div className="crumb">
        <a href="#home">{tr("Home", "হোম")}</a>
        <ChevronRight size={14} />
        <a href="#all">{tr("All products", "সব পণ্য")}</a>
        <ChevronRight size={14} />
        <span>{tr("Compare gadgets", "গ্যাজেট তুলনা")}</span>
      </div>

      <div className="cmpHead">
        <div>
          <h1>
            <ArrowLeftRight size={24} aria-hidden="true" />
            {tr("Compare Gadgets", "গ্যাজেট তুলনা করুন")}
          </h1>
          <p>
            {tr(
              `Select up to ${MAX_COMPARE} gadgets to compare prices, stock, and specifications side-by-side.`,
              `সর্বোচ্চ ${MAX_COMPARE}টি গ্যাজেটের দাম, স্টক ও বৈশিষ্ট্য পাশাপাশি তুলনা করুন।`,
            )}
          </p>
        </div>

        <div className="cmpControls print:hidden">
          {selected.length < MAX_COMPARE && (
            <button
              type="button"
              className="primary"
              onClick={() => setPickerOpen(true)}
            >
              <Plus size={16} />
              {tr("Add gadget", "গ্যাজেট যোগ করুন")} ({selected.length}/{MAX_COMPARE})
            </button>
          )}
          {selected.length >= 2 && (
            <button type="button" className="secondary" onClick={shareLink}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? tr("Copied", "কপি হয়েছে") : tr("Share link", "লিংক শেয়ার")}
            </button>
          )}
          {selected.length > 0 && (
            <button type="button" className="secondary" onClick={onClear}>
              <Trash2 size={16} />
              {tr("Clear all", "সব মুছুন")}
            </button>
          )}
        </div>
      </div>

      {selected.length >= 2 && (
        <div className="cmpToolbar print:hidden">
          <label className="check">
            <input
              type="checkbox"
              checked={highlightDiff}
              onChange={(e) => setHighlightDiff(e.target.checked)}
            />
            {tr("Highlight differences", "পার্থক্যগুলো হাইলাইট করুন")}
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={diffOnly}
              onChange={(e) => setDiffOnly(e.target.checked)}
            />
            {tr("Show differences only", "শুধু পার্থক্য দেখান")}
          </label>
          <span className="cmpSummaryCount">
            {visibleRows.length} {tr("rows shown", "টি সারি দেখানো হচ্ছে")}
          </span>
        </div>
      )}

      {!selected.length ? (
        <div className="panel cmpEmpty">
          <div className="cmpEmptyIcon">
            <ArrowLeftRight size={30} />
          </div>
          <h2>{tr("No gadgets selected yet", "এখনও কোনো গ্যাজেট বাছাই করা হয়নি")}</h2>
          <p>
            {tr(
              "Tap the compare button on any product card, or pick gadgets below to start comparing side-by-side.",
              "যেকোনো পণ্যের কার্ডে তুলনা বোতামে ক্লিক করুন অথবা নিচ থেকে গ্যাজেট বেছে নিন।",
            )}
          </p>
          <div className="cmpEmptyActions">
            <button
              type="button"
              className="primary"
              onClick={() => setPickerOpen(true)}
            >
              <Plus size={16} />
              {tr("Pick gadgets to compare", "গ্যাজেট বেছে নিন")}
            </button>
            <a className="secondary" href="#all">
              {tr("Browse all products", "সব পণ্য দেখুন")}
            </a>
          </div>

          {products.length > 0 && (
            <div className="cmpQuickGrid">
              {products.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="cmpQuickCard"
                  onClick={() => onAdd(item.id)}
                >
                  <img src={item.image} alt={item.name} />
                  <span>{item.name}</span>
                  <strong>{money(item.price)}</strong>
                  <small>
                    <Plus size={12} /> {tr("Add to compare", "তুলনায় যোগ করুন")}
                  </small>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="panel cmpTableCard">
          <div className="cmpScroll">
            <table
              className="cmpTable"
              style={{
                minWidth: `${170 + (selected.length + (emptySlot ? 1 : 0)) * 210}px`,
              }}
            >
              <thead>
                <tr>
                  <th className="cmpStickyCol cmpCorner">
                    <span>{tr("Specification", "বৈশিষ্ট্য")}</span>
                    <small>
                      {selected.length} {tr(selected.length === 1 ? "gadget" : "gadgets", "টি গ্যাজেট")}
                    </small>
                  </th>
                  {selected.map((item) => {
                    const href = productPath(item);
                    const hasOptions = Boolean(
                      item.variants || item.options?.length,
                    );
                    return (
                      <th key={item.id} className="cmpProdHead">
                        <button
                          type="button"
                          className="cmpRemove print:hidden"
                          aria-label={tr("Remove ", "বাদ দিন ") + item.name}
                          onClick={() => onRemove(item.id)}
                        >
                          <X size={15} />
                        </button>
                        <a href={href} className="cmpThumbLink">
                          <img src={item.image} alt={item.name} />
                        </a>
                        <a href={href} className="cmpProdTitle" title={item.name}>
                          {item.name}
                        </a>
                        <div className="cmpHeadAction print:hidden">
                          {item.stock > 0 ? (
                            <button
                              type="button"
                              className="primary"
                              onClick={() => {
                                if (hasOptions) onNavigate(href);
                                else onAddToCart(item);
                              }}
                            >
                              <ShoppingCart size={14} />
                              {hasOptions
                                ? tr("Choose option", "অপশন বাছুন")
                                : tr("Add to cart", "কার্টে নিন")}
                            </button>
                          ) : (
                            <a className="secondary" href={href}>
                              {tr("View details", "বিস্তারিত")}
                            </a>
                          )}
                        </div>
                      </th>
                    );
                  })}
                  {emptySlot && (
                    <th className="cmpAddSlot print:hidden">
                      <button
                        type="button"
                        onClick={() => setPickerOpen(true)}
                      >
                        <Plus size={22} />
                        <span>{tr("Add gadget", "গ্যাজেট যোগ করুন")}</span>
                        <small>
                          {MAX_COMPARE - selected.length}{" "}
                          {tr("slot(s) left", "টি বাকি")}
                        </small>
                      </button>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {overviewRows.length > 0 && (
                  <tr className="cmpSectionRow">
                    <td
                      colSpan={selected.length + 1 + (emptySlot ? 1 : 0)}
                    >
                      {tr("Overview", "সংক্ষিপ্ত তথ্য")}
                    </td>
                  </tr>
                )}
                {overviewRows.map((row) => {
                  const different =
                    selected.length >= 2 && !allEqual(row.rawValues);
                  const cls =
                    highlightDiff && selected.length >= 2
                      ? different
                        ? "cmpDiff"
                        : "cmpSame"
                      : "";
                  return (
                    <tr key={row.key} className={cls}>
                      <th scope="row" className="cmpStickyCol cmpRowLabel">
                        {row.label}
                      </th>
                      {selected.map((p) => (
                        <td key={p.id}>{row.render(p)}</td>
                      ))}
                      {emptySlot && <td className="cmpEmptyCell" />}
                    </tr>
                  );
                })}

                {specRows.length > 0 && (
                  <tr className="cmpSectionRow">
                    <td
                      colSpan={selected.length + 1 + (emptySlot ? 1 : 0)}
                    >
                      {tr("Specifications & Features", "স্পেসিফিকেশন ও বৈশিষ্ট্য")}
                    </td>
                  </tr>
                )}
                {specRows.map((row) => {
                  const different =
                    selected.length >= 2 && !allEqual(row.rawValues);
                  const cls =
                    highlightDiff && selected.length >= 2
                      ? different
                        ? "cmpDiff"
                        : "cmpSame"
                      : "";
                  return (
                    <tr key={row.key} className={cls}>
                      <th scope="row" className="cmpStickyCol cmpRowLabel">
                        {row.label}
                      </th>
                      {selected.map((p) => (
                        <td key={p.id}>{row.render(p)}</td>
                      ))}
                      {emptySlot && <td className="cmpEmptyCell" />}
                    </tr>
                  );
                })}

                {!visibleRows.length && (
                  <tr>
                    <td
                      colSpan={selected.length + 1 + (emptySlot ? 1 : 0)}
                      className="cmpNoDiff"
                    >
                      {tr(
                        "All displayed rows match across the selected gadgets.",
                        "বাছাই করা গ্যাজেটগুলোর সব তথ্য একই।",
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pickerOpen && (
        <div
          className="cmpModalBackdrop print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={tr("Add a gadget to compare", "তুলনায় গ্যাজেট যোগ করুন")}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerOpen(false);
          }}
        >
          <div className="cmpModal">
            <div className="cmpModalHead">
              <div>
                <h2>{tr("Add a gadget", "গ্যাজেট যোগ করুন")}</h2>
                <small>
                  {selected.length}/{MAX_COMPARE}{" "}
                  {tr("selected", "টি বাছাই করা")}
                </small>
              </div>
              <button
                type="button"
                aria-label={tr("Close", "বন্ধ করুন")}
                onClick={() => setPickerOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="cmpModalSearch">
              <Search size={16} />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr(
                  "Search by name, brand, or category…",
                  "নাম, ব্র্যান্ড বা ক্যাটাগরি লিখুন…",
                )}
              />
            </div>
            <div className="cmpModalList">
              {pickerResults.length ? (
                pickerResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="cmpPickRow"
                    onClick={() => {
                      onAdd(item.id);
                      if (selected.length + 1 >= MAX_COMPARE) {
                        setPickerOpen(false);
                      }
                    }}
                  >
                    <img src={item.image} alt={item.name} />
                    <div>
                      <strong>{item.name}</strong>
                      <small>
                        {item.category}
                        {item.brand ? ` · ${item.brand}` : ""} ·{" "}
                        {money(item.price)}
                      </small>
                    </div>
                    <span className="cmpPickAdd">
                      <Plus size={15} />
                      {tr("Add", "যোগ")}
                    </span>
                  </button>
                ))
              ) : (
                <p className="cmpNoDiff">
                  {tr("No matching gadgets found.", "কোনো গ্যাজেট পাওয়া যায়নি।")}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
