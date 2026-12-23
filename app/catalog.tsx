import { useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
  SearchX,
} from "lucide-react";
import type { Product } from "../shared";
const blank = {
  sort: "Newest",
  min: "",
  max: "",
  brand: "",
  stock: false,
  sale: false,
};
export function Catalog({
  title,
  items,
  grid,
  bn,
  sales,
  initialSort,
}: {
  title: string;
  items: Product[];
  grid: (list: Product[]) => ReactNode;
  bn: boolean;
  sales: Record<string, number>;
  initialSort: string;
}) {
  const initial = { ...blank, sort: initialSort };
  const [draft, write] = useState(initial),
    [filter, save] = useState(initial),
    [open, toggle] = useState(false),
    [num, page] = useState(1);
  const tr = (a: string, b: string) => (bn ? b : a);
  const brandName = (i: Product) => (i.brand || "").trim() || "Unbranded";
  const brands = Array.from(
    new Set(
      items
        .map((i) => (i.brand || "").trim())
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b));
  const hasUnbranded = items.some((i) => !(i.brand || "").trim());
  const list = items.filter(
    (i) =>
      (!filter.min || i.price >= Number(filter.min)) &&
      (!filter.max || i.price <= Number(filter.max)) &&
      (!filter.brand || brandName(i) === filter.brand) &&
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
          <label>
            {tr("Brand", "ব্র্যান্ড")}
            <select
              value={draft.brand}
              onChange={(e) => write({ ...draft, brand: e.target.value })}
            >
              <option value="">{tr("All brands", "সব ব্র্যান্ড")}</option>
              {brands.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
              {hasUnbranded && (
                <option value="Unbranded">
                  {tr("Unbranded", "ব্র্যান্ডবিহীন")}
                </option>
              )}
            </select>
          </label>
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
            grid(list.slice(start, start + 24))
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
