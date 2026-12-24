"use client";

import { BellRing, Check, Plus, ShoppingCart } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { productPath } from "../seo";
import type { Product } from "../shared";
import { money } from "./ui";

type Translate = (en: string, bn: string) => string;

export function BundleBox({
  current,
  products,
  onAddBundle,
  tr,
}: {
  current: Product;
  products: Product[];
  onAddBundle: (items: Product[]) => void;
  tr: Translate;
}) {
  const companions = useMemo(() => {
    const candidates = products.filter(
      (p) =>
        p.active &&
        p.id !== current.id &&
        p.stock > 0 &&
        !p.variants &&
        !(p.options && p.options.length > 0),
    );
    // Prefer complementary items from other categories or matching gadget essentials
    const cross = candidates.filter((p) => p.category !== current.category);
    const pool = cross.length >= 2 ? cross : candidates;
    return pool.slice(0, 2);
  }, [current, products]);

  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    setPicked([current.id, ...companions.map((c) => c.id)]);
  }, [current.id, companions.length]);

  if (current.stock <= 0 || companions.length < 1) return null;

  const allItems = [current, ...companions];
  const selectedItems = allItems.filter((item) => picked.includes(item.id));
  const totalPrice = selectedItems.reduce((sum, item) => sum + item.price, 0);
  const totalOriginal = selectedItems.reduce(
    (sum, item) => sum + (item.original > item.price ? item.original : item.price),
    0,
  );
  const totalSave = Math.max(0, totalOriginal - totalPrice);

  function toggle(id: string) {
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <section className="panel bundleBox print:hidden">
      <div className="row flex-wrap gap-2 mb-3">
        <h2>{tr("Frequently bought together", "একসাথে অনেকেই কিনছেন")}</h2>
        {totalSave > 0 && (
          <span className="cmpBadgeBest">
            {tr("Total save ", "মোট সাশ্রয় ")} {money(totalSave)}
          </span>
        )}
      </div>

      <div className="bundleRow">
        <div className="bundleItems">
          {allItems.map((item, idx) => {
            const on = picked.includes(item.id);
            return (
              <div key={item.id} className="bundleSlot">
                {idx > 0 && <Plus size={16} className="bundlePlus" />}
                <label className={"bundleCard " + (on ? "on" : "")}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggle(item.id)}
                  />
                  <img src={item.image} alt={item.name} />
                  <a href={productPath(item)} className="bundleName">
                    {item.id === current.id
                      ? tr("This item: ", "এই পণ্য: ")
                      : ""}
                    {item.name}
                  </a>
                  <strong>{money(item.price)}</strong>
                </label>
              </div>
            );
          })}
        </div>

        <div className="bundleSummary">
          <small>
            {tr(
              `Selected ${selectedItems.length} item(s)`,
              `${selectedItems.length}টি পণ্য বাছাই করা`,
            )}
          </small>
          <strong>{money(totalPrice)}</strong>
          {totalOriginal > totalPrice && <del>{money(totalOriginal)}</del>}
          <button
            type="button"
            className="primary w-full"
            disabled={!selectedItems.length}
            onClick={() => onAddBundle(selectedItems)}
          >
            <ShoppingCart size={15} />
            {tr("Add selected to cart", "সবগুলো কার্টে নিন")}
          </button>
        </div>
      </div>
    </section>
  );
}

export function BackInStockAlert({
  product,
  onSubmitPhone,
  tr,
}: {
  product: Product;
  onSubmitPhone: (phone: string) => void;
  tr: Translate;
}) {
  const [phone, setPhone] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const list = JSON.parse(
        localStorage.getItem("kinboiRestockAlerts") || "{}",
      ) as Record<string, string>;
      setSaved(Boolean(list[product.id]));
      setPhone(list[product.id] || "");
    } catch {
      setSaved(false);
    }
  }, [product.id]);

  if (product.stock > 0) return null;

  return (
    <div className="restockBox print:hidden">
      <div className="flex items-center gap-2 font-semibold text-sm">
        <BellRing size={16} className="text-[var(--blue)]" />
        {tr("Notify me when back in stock", "স্টকে এলে আমাকে জানান")}
      </div>
      {saved ? (
        <p className="restockDone">
          <Check size={15} />
          {tr(
            `Alert saved for ${phone}. We'll notify you once restocked.`,
            `${phone} নম্বরে অ্যালার্ট সেভ হয়েছে। স্টকে এলেই জানানো হবে।`,
          )}
        </p>
      ) : (
        <form
          className="restockForm"
          onSubmit={(e) => {
            e.preventDefault();
            const clean = phone.replace(/[\s-]/g, "").trim();
            if (!/^01[3-9]\d{8}$/.test(clean.replace(/^\+?88/, ""))) {
              return;
            }
            try {
              const list = JSON.parse(
                localStorage.getItem("kinboiRestockAlerts") || "{}",
              ) as Record<string, string>;
              list[product.id] = clean;
              localStorage.setItem("kinboiRestockAlerts", JSON.stringify(list));
            } catch {}
            setSaved(true);
            onSubmitPhone(clean);
          }}
        >
          <input
            type="tel"
            required
            placeholder="01XXXXXXXXX"
            pattern="^(\+?88)?01[3-9]\d{8}$"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-label={tr("Mobile number", "মোবাইল নম্বর")}
          />
          <button type="submit" className="secondary">
            {tr("Notify me", "অ্যালার্ট চালু")}
          </button>
        </form>
      )}
    </div>
  );
}
