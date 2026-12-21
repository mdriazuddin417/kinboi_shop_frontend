import {navigate} from "./navigation";
import { useState, useRef, useId, useEffect } from "react";
import { Search, ArrowRight } from "lucide-react";
import type { Product } from "../shared";
import { productPath } from "../seo";
import { money } from "./ui";
const normalize = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 2534))
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
export function searchProducts(products: Product[], q: string) {
  const query = normalize(q);
  if (!query) return [];
  const tokens = query.split(" ");
  return products
    .filter((p) => p.active)
    .flatMap((p) => {
      const name = normalize(p.name);
      const primary = normalize([p.name, p.category, p.brand].join(" "));
      const text = normalize(
        [
          primary,
          p.description,
          p.details,
          p.variants
            ?.split("\n")
            .map((x) => x.split("|")[0])
            .join(" "),
          p.options
            ?.map(
              (o) =>
                o.attributes?.map((a) => a.value).join(" ") ||
                [o.kind, o.color, o.size].join(" "),
            )
            .join(" "),
        ].join(" "),
      );
      const compact = (s: string) => s.replaceAll(" ", "");
      if (!tokens.every((t) => text.includes(t) || compact(text).includes(t)))
        return [];
      return [
        {
          p,
          rank:
            name === query
              ? 0
              : name.startsWith(query)
                ? 1
                : compact(name).includes(compact(query))
                  ? 2
                  : tokens.every((t) => name.includes(t))
                    ? 3
                    : tokens.every((t) => primary.includes(t))
                      ? 4
                      : 5,
        },
      ];
    })
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.p);
}
export default function QuickSearch({
  products,
  q,
  search,
  go,
  tr,
}: {
  products: Product[];
  q: string;
  search: (v: string) => void;
  go: (v: string) => void;
  tr: (en: string, bn: string) => string;
}) {
  const [open, show] = useState(false),
    [index, select] = useState(-1);
  const form = useRef<HTMLFormElement>(null),
    id = useId();
  const visible = open && !!q.trim();
  const matches = visible ? searchProducts(products, q) : [];
  const results = matches.slice(0, 5);
  const close = () => {
    show(false);
    select(-1);
  };
  useEffect(() => {
    if (!visible) return;
    const outside = (e: PointerEvent) => {
      if (!form.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("hashchange", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("hashchange", close);
    };
  }, [visible]);
  useEffect(() => {
    if (visible && index >= 0)
      document.getElementById(id + index)?.scrollIntoView({ block: "nearest" });
  }, [visible, index, id]);
  const path = q.trim() ? "search/" + encodeURIComponent(q.trim()) : "all";
  return (
    <form
      ref={form}
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
      onSubmit={(e) => {
        e.preventDefault();
        close();
        go(path);
      }}
    >
      <input
        type="search"
        role="combobox"
        aria-label={tr("Search products", "পণ্য খুঁজুন")}
        autoComplete="off"
        aria-expanded={visible}
        aria-autocomplete="list"
        aria-controls={visible ? id : undefined}
        aria-activedescendant={
          visible && results[index] ? id + index : undefined
        }
        value={q}
        placeholder={tr("Search products…", "পণ্য খুঁজুন…")}
        onFocus={() => show(true)}
        onClick={() => show(true)}
        onChange={(e) => {
          search(e.target.value);
          show(true);
          select(-1);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape" && visible) {
            e.preventDefault();
            close();
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            show(true);
            const n = results.length;
            if (n)
              select(
                e.key === "ArrowDown"
                  ? (index + 1) % n
                  : index <= 0
                    ? n - 1
                    : index - 1,
              );
          }
          if (e.key === "Enter" && visible && results[index]) {
            e.preventDefault();
            close();
            navigate(productPath(results[index]));
          }
        }}
      />
      <button aria-label={tr("Search", "খুঁজুন")}>
        <Search size={19} />
      </button>
      {visible && (
        <div className="matchPanel" onMouseDown={(e) => e.preventDefault()}>
          <div
            role="listbox"
            id={id}
            aria-label={tr("Matching products", "মিলে যাওয়া পণ্য")}
          >
            {results.map((p, i) => (
              <a
                role="option"
                tabIndex={-1}
                key={p.id}
                id={id + i}
                aria-selected={index === i}
                href={productPath(p)}
                onClick={close}
              >
                <img src={p.image} alt="" />
                <span>
                  {p.name}
                  <small>
                    {p.category}
                    {!p.stock && tr(" · Out of stock", " · স্টক শেষ")}
                  </small>
                </span>
                <b>{money(p.price)}</b>
              </a>
            ))}
          </div>
          {matches.length ? (
            <a className="showMatches" href={"#" + path} onClick={close}>
              {tr("View all results", "সব ফলাফল দেখুন")} ({matches.length})
              <ArrowRight size={16} />
            </a>
          ) : (
            <p role="status">
              {tr(
                "No products found. Try a different name or category.",
                "কোনো পণ্য পাওয়া যায়নি। অন্য নাম বা ক্যাটাগরি লিখুন।",
              )}
            </p>
          )}
        </div>
      )}
    </form>
  );
}
