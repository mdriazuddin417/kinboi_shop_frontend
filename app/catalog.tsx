import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
  SearchX,
} from "lucide-react";
import type { Product } from "../shared";
import { googleItem, trackGoogleEvent } from "./google-analytics";
const blank = {
  sort: "Newest",
  min: "",
  max: "",
  category: "",
  stock: false,
  sale: false,
};
const formatCategoryLabel = (name: string) =>
  /^[a-z]/.test(name) ? name[0].toUpperCase() + name.slice(1) : name;
export function Catalog({
  title,
  items,
  grid,
  bn,
  sales,
  initialSort,
  categories = [],
  showCategoryFilter = true,
  analyticsListId,
}: {
  title: string;
  items: Product[];
  grid: (list: Product[]) => ReactNode;
  bn: boolean;
  sales: Record<string, number>;
  initialSort: string;
  categories?: string[];
  showCategoryFilter?: boolean;
  analyticsListId: string;
}) {
  const initial = { ...blank, sort: initialSort };
  const [draft, write] = useState(initial),
    [filter, save] = useState(initial),
    [open, toggle] = useState(false),
    [num, page] = useState(1);
  const tr = (a: string, b: string) => (bn ? b : a);
  const categoryName = (i: Product) => (i.category || "").trim() || "Uncategorized";
  const draftMatching = items.filter(
    (i) =>
      (!draft.min || i.price >= Number(draft.min)) &&
      (!draft.max || i.price <= Number(draft.max)) &&
      (!draft.stock || i.stock > 0) &&
      (!draft.sale || i.original > i.price),
  );
  const countByCategory = new Map<string, number>();
  for (const item of draftMatching) {
    const key = categoryName(item);
    countByCategory.set(key, (countByCategory.get(key) || 0) + 1);
  }
  const categoryOptions = Array.from(
    new Set([
      ...categories.map((c) => c.trim()).filter(Boolean),
      ...items.map((i) => (i.category || "").trim()).filter(Boolean),
    ]),
  )
    .map((name) => ({
      name,
      count: countByCategory.get(name) || 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const hasUncategorized = items.some((i) => !(i.category || "").trim());
  const list = items.filter(
    (i) =>
      (!filter.min || i.price >= Number(filter.min)) &&
      (!filter.max || i.price <= Number(filter.max)) &&
      (!filter.category || categoryName(i) === filter.category) &&
      (!filter.stock || i.stock > 0) &&
      (!filter.sale || i.original > i.price),
  );
  if (filter.sort === "Lowest price") list.sort((a, b) => a.price - b.price);
  if (filter.sort === "Highest price") list.sort((a, b) => b.price - a.price);
  if (filter.sort === "Best sellers")
    list.sort((a, b) => (sales[b.id] || 0) - (sales[a.id] || 0));
  if (filter.sort === "Biggest discount")
    list.sort(
      (a, b) =>
        Math.max(0, 1 - b.price / (b.original || 1)) -
        Math.max(0, 1 - a.price / (a.original || 1)),
    );
  const pages = Math.ceil(list.length / 24),
    current = Math.min(num, pages || 1),
    start = (current - 1) * 24;
  const visible = list.slice(start, start + 24);
  const impression = visible.map((item) => item.id).join(",");
  const lastImpression = useRef("");
  useEffect(() => {
    if (!impression || impression === lastImpression.current) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      lastImpression.current = impression;
      trackGoogleEvent("view_item_list", {
        item_list_id: analyticsListId,
        items: visible.map((item, index) => ({ ...googleItem(item), index: start + index })),
      });
    });
    return () => { active = false; };
  }, [analyticsListId, impression, start]);
  function goto(i: number) {
    page(i);
    window.scrollTo(0, 0);
  }
  function reset() {
    write(initial);
    save(initial);
    goto(1);
    toggle(false);
  }
  const invalid = draft.max !== "" && Number(draft.min) > Number(draft.max);
  return (
    <section className="listing">
      <div className="crumb">
        <a href="#home">{tr("Home", "হোম")}</a>
        <ChevronRight size={14} />
        {title}
      </div>
      <div className="listTitle row">
        <h1>{title}</h1>
        <span>
          {list.length} {tr(list.length === 1 ? "product" : "products", "পণ্য")}
        </span>
      </div>
      <button
        className="showFilters secondary"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        {open ? <X size={16} /> : <SlidersHorizontal size={16} />}
        {tr("Filter & sort", "ফিল্টার ও সাজান")}
      </button>
      <div className="listLayout">
        <form
          className={"facet " + (open ? "expanded" : "")}
          onSubmit={(e) => {
            e.preventDefault();
            if (!invalid) {
              save(draft);
              toggle(false);
              goto(1);
            }
          }}
        >
          <label>
            {tr("Sort by", "সাজান")}
            <select
              value={draft.sort}
              onChange={(e) => write({ ...draft, sort: e.target.value })}
            >
              {[
                "Newest",
                "Best sellers",
                "Lowest price",
                "Highest price",
                "Biggest discount",
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>{tr("Price range (৳)", "মূল্যসীমা (৳)")}</legend>
            <div className="flex gap-2">
              {(["min", "max"] as const).map((k) => (
                <input
                  key={k}
                  type="number"
                  min={0}
                  placeholder={k === "min" ? "Min" : "Max"}
                  aria-label={k + " price"}
                  value={draft[k]}
                  onChange={(e) => write({ ...draft, [k]: e.target.value })}
                />
              ))}
            </div>
            {invalid && <p role="alert">Max must be at least Min.</p>}
          </fieldset>
          {showCategoryFilter && (
            <label>
              {tr("Category", "ক্যাটাগরি")}
              <select
                value={draft.category}
                onChange={(e) => write({ ...draft, category: e.target.value })}
              >
                <option value="">
                  {tr("All categories", "সব ক্যাটাগরি")} ({draftMatching.length})
                </option>
                {categoryOptions.map(({ name, count }) => (
                  <option key={name} value={name}>
                    {formatCategoryLabel(name)} ({count})
                  </option>
                ))}
                {hasUncategorized && (
                  <option value="Uncategorized">
                    {tr("Uncategorized", "অন্যান্য")} (
                    {countByCategory.get("Uncategorized") || 0})
                  </option>
                )}
              </select>
            </label>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={draft.stock}
              onChange={(e) => write({ ...draft, stock: e.target.checked })}
            />
            {tr("In stock only", "স্টকে আছে")}
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={draft.sale}
              onChange={(e) => write({ ...draft, sale: e.target.checked })}
            />
            {tr("On offer", "অফার চলছে")}
          </label>
          <div className="flex gap-2">
            <button className="primary grow">{tr("Apply", "প্রয়োগ")}</button>
            <button type="button" className="secondary" onClick={reset}>
              {tr("Reset", "রিসেট")}
            </button>
          </div>
        </form>
        <div className="min-w-0">
          {list.length ? (
            grid(visible)
          ) : (
            <div className="panel text-center space-y-4">
              <SearchX className="mx-auto" />
              <h2>No matching products</h2>
              <button className="secondary" onClick={reset}>
                Reset filters
              </button>{" "}
              <a href="#all" className="link">
                All products
              </a>
            </div>
          )}
          {pages > 1 && (
            <div className="pageLinks row">
              <span>
                {start + 1}–{Math.min(start + 24, list.length)} / {list.length}
              </span>
              <div className="flex gap-1">
                <button
                  aria-label="Previous page"
                  disabled={current === 1}
                  onClick={() => goto(current - 1)}
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: pages }, (_, i) => (
                  <button
                    className={current === i + 1 ? "active" : ""}
                    key={i}
                    onClick={() => goto(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  aria-label="Next page"
                  disabled={current === pages}
                  onClick={() => goto(current + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
