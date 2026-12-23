import { useRef, useId, useState } from "react";
import { Eye, X, SlidersHorizontal } from "lucide-react";
import type { Product } from "../shared";
import { MediaPreview } from "./media-editor";
import { money } from "./ui";
import { optionName } from "./options";
export const allFilters = {
  category: "",
  brand: "",
  stock: "",
  visibility: "",
  featured: "",
};
type Filters = typeof allFilters;
export function matches(p: Product, f: Filters) {
  return (
    (!f.category || p.category === f.category) &&
    (!f.brand || p.brand === f.brand) &&
    (!f.visibility || p.active === (f.visibility === "Active")) &&
    (!f.featured ||
      (f.featured === "Hot deal"
        ? Boolean(p.hotDeal)
        : f.featured === "Featured"
          ? Boolean(p.featured)
          : f.featured === "New arrival"
            ? Boolean(p.newArrival)
            : f.featured === "Best seller"
              ? Boolean(p.bestSeller)
              : f.featured === "Not featured"
                ? !p.featured
                : !p.hotDeal && !p.featured && !p.newArrival && !p.bestSeller)) &&
    (!f.stock ||
      (f.stock === "In stock"
        ? p.stock > 0
        : f.stock === "Out of stock"
          ? p.stock === 0
          : p.stock > 0 && p.stock <= 5))
  );
}
export function ProductFilters({
  products,
  value,
  onChange,
  count,
  reset,
}: {
  products: Product[];
  value: Filters;
  onChange: (next: Filters) => void;
  count: number;
  reset: () => void;
}) {
  const values = (key: "category" | "brand") =>
    Array.from(
      new Set(products.map((p) => p[key] || "").filter(Boolean)),
    ).sort();
  const fields: [keyof Filters, string, string[]][] = [
    ["category", "All categories", values("category")],
    ["brand", "All brands", values("brand")],
    [
      "stock",
      "All stock levels",
      ["In stock", "Low stock (1–5)", "Out of stock"],
    ],
    ["visibility", "All statuses", ["Active", "Hidden"]],
    [
      "featured",
      "All placements",
      ["Hot deal", "Featured", "New arrival", "Best seller", "No placement"],
    ],
  ];
  return (
    <section className="panel productFilters">
      <div className="pair">
        <b className="flex items-center gap-2">
          <SlidersHorizontal size={16} />
          Filters
        </b>
        <span aria-live="polite">
          {count} of {products.length}
        </span>
        <button type="button" className="catalogLink" onClick={reset}>
          Clear all
        </button>
      </div>
      <div className="filterChoices">
        {fields.map(([key, label, options]) => (
          <select
            key={key}
            aria-label={"Filter by " + key}
            value={value[key]}
            onChange={(e) => onChange({ ...value, [key]: e.target.value })}
          >
            <option value="">{label}</option>
            {options.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ))}
      </div>
    </section>
  );
}
export function ProductDetails({
  item: p,
  edit,
}: {
  item: Product;
  edit: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const close = () => ref.current?.close();
  const source = p.source_item;
  return (
    <>
      <button
        type="button"
        className="secondary"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        <Eye size={16} />
        View details
      </button>
      <dialog
        ref={ref}
        className="kbDialog itemDialog"
        aria-labelledby={id}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="kbContent">
          <div className="kbTop">
            <b>Product details</b>
            <button
              type="button"
              onClick={close}
              aria-label="Close product details"
            >
              <X size={18} />
            </button>
          </div>
          <div className="itemHero">
            <img src={p.image} alt="" loading="lazy" />
            <div>
              <small>
                {p.id} · {p.active ? "Active" : "Hidden"}
                {p.hotDeal ? " · Hot deal" : ""}
                {p.featured ? " · Featured" : ""}
                {p.newArrival ? " · New arrival" : ""}
                {p.bestSeller ? " · Best seller" : ""}
              </small>
              <h2 id={id}>{p.name}</h2>
              <b>{money(p.price)}</b>{" "}
              {p.original > 0 && <del>{money(p.original)}</del>}
            </div>
          </div>
          {open && !!p.media?.length && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {p.media.map((item, index) => (
                <div className="mediaPreview" key={item.url + index}>
                  <MediaPreview item={item} label={p.name + " " + (index + 1)} />
                </div>
              ))}
            </div>
          )}
          <dl>
            {[
              ["Category", p.category],
              ["Brand", p.brand || "—"],
              ["Stock", p.stock + " units"],
              [
                "Source item",
                source && /^https?:\/\//i.test(source) ? (
                  <a
                    key="link"
                    className="catalogLink underline"
                    href={source}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {source}
                  </a>
                ) : (
                  source || "—"
                ),
              ],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <b>Description</b>
          <p>{p.description}</p>
          {p.details && <p>{p.details}</p>}
          {!!p.options?.length && (
            <>
              <b>Stock by combination</b>
              <dl>
                {p.options.map((row) => (
                  <div key={optionName(row)}>
                    <dt>
                      {row.attributes
                        ?.map((a) => a.name + " · " + a.value)
                        .join(" / ") || optionName(row)}
                    </dt>
                    <dd>{row.stock}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {p.variants && (
            <p>
              Options ·{" "}
              {p.variants
                .split("\n")
                .map((v) => v.split("|")[0])
                .join(", ")}
            </p>
          )}
          <div className="kbActions">
            <button className="secondary" onClick={close}>
              Close
            </button>
            <button
              className="primary"
              onClick={() => {
                close();
                edit();
              }}
            >
              Edit product
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
