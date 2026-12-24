"use client";

import { Clock, MapPin, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { productPath } from "../seo";
import type { Product } from "../shared";
import { money } from "./ui";

type Translate = (en: string, bn: string) => string;

function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

function formatDay(date: Date, bn: boolean): string {
  return date.toLocaleDateString(bn ? "bn-BD" : "en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function DeliveryEstimate({
  insideFee,
  outsideFee,
  bn,
  tr,
}: {
  insideFee: number;
  outsideFee: number;
  bn: boolean;
  tr: Translate;
}) {
  const [zone, setZone] = useState<"inside" | "outside">("inside");
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    setToday(new Date());
  }, []);

  const minDays = zone === "inside" ? 1 : 3;
  const maxDays = zone === "inside" ? 2 : 5;
  const start = today ? addDays(today, minDays) : null;
  const end = today ? addDays(today, maxDays) : null;
  const fee = zone === "inside" ? insideFee : outsideFee;

  return (
    <div className="delivBox">
      <div className="delivHead">
        <span className="flex items-center gap-1.5">
          <Truck size={15} />
          <b>{tr("Estimated delivery", "আনুমানিক ডেলিভারি")}</b>
        </span>
        <div className="delivToggle" role="group" aria-label={tr("Delivery zone", "ডেলিভারি এলাকা")}>
          <button
            type="button"
            className={zone === "inside" ? "active" : ""}
            aria-pressed={zone === "inside"}
            onClick={() => setZone("inside")}
          >
            {tr("Inside Dhaka", "ঢাকার ভেতরে")}
          </button>
          <button
            type="button"
            className={zone === "outside" ? "active" : ""}
            aria-pressed={zone === "outside"}
            onClick={() => setZone("outside")}
          >
            {tr("Outside Dhaka", "ঢাকার বাইরে")}
          </button>
        </div>
      </div>
      <div className="delivMeta">
        <div>
          <MapPin size={14} />
          <span>
            {tr("Expected arrival:", "পৌঁছাতে পারে:")}{" "}
            <b>
              {start && end
                ? `${formatDay(start, bn)} – ${formatDay(end, bn)}`
                : zone === "inside"
                  ? tr("1–2 business days", "১–২ কার্যদিবস")
                  : tr("3–5 business days", "৩–৫ কার্যদিবস")}
            </b>
          </span>
        </div>
        <strong className="delivFee">{money(Number(fee || 0))}</strong>
      </div>
      <small>
        {zone === "inside"
          ? tr("1–2 days · Cash on Delivery available", "১–২ দিন · ক্যাশ অন ডেলিভারি সুবিধা")
          : tr("3–5 days nationwide · Cash on Delivery", "৩–৫ দিন সারাদেশে · ক্যাশ অন ডেলিভারি")}
      </small>
    </div>
  );
}

export function RecentlyViewedStrip({
  items,
  onClear,
  tr,
}: {
  items: Product[];
  onClear: () => void;
  tr: Translate;
}) {
  if (!items.length) return null;

  return (
    <section className="recentSection print:hidden">
      <div className="row mb-4">
        <h2 className="flex items-center gap-2">
          <Clock size={20} className="text-[var(--blue)]" />
          {tr("Recently viewed", "সম্প্রতি দেখেছেন")}
        </h2>
        <button type="button" className="link text-sm" onClick={onClear}>
          {tr("Clear history", "মুছুন")}
        </button>
      </div>
      <div className="recentRail">
        {items.map((item) => (
          <a key={item.id} href={productPath(item)} className="recentCard">
            <div className="recentThumb">
              <img src={item.image} alt={item.name} loading="lazy" />
            </div>
            <span title={item.name}>{item.name}</span>
            <strong>{money(item.price)}</strong>
          </a>
        ))}
      </div>
    </section>
  );
}
