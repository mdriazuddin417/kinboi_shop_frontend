"use client";

import { useEffect, useState } from "react";
import { Calculator, RotateCcw, X } from "lucide-react";
import { money } from "./ui";

export function CpsCalculatorModal({
  title,
  initialPrice,
  initialCost,
  onClose,
  onApplyPrice,
}: {
  title: string;
  initialPrice: number;
  initialCost: number | null | undefined;
  onClose: () => void;
  onApplyPrice?: (price: number) => void | Promise<void>;
}) {
  const [sellPrice, setSellPrice] = useState(
    Math.max(0, Math.round(initialPrice || 0)),
  );
  const [cogs, setCogs] = useState(Math.max(0, Math.round(initialCost || 0)));
  const [returnRate, setReturnRate] = useState(10);
  const [otherCost, setOtherCost] = useState(30);
  const [targetProfitRate, setTargetProfitRate] = useState(10);
  const [targetAdCost, setTargetAdCost] = useState(150);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const reset = () => {
    setSellPrice(Math.max(0, Math.round(initialPrice || 0)));
    setCogs(Math.max(0, Math.round(initialCost || 0)));
    setReturnRate(10);
    setOtherCost(30);
    setTargetProfitRate(10);
    setTargetAdCost(150);
  };

  const returnLoss = Math.round(sellPrice * (returnRate / 100));
  const effectiveRevenue = sellPrice - returnLoss;
  const breakEvenAdCost = effectiveRevenue - cogs - otherCost;
  const targetProfit = Math.round(sellPrice * (targetProfitRate / 100));
  const maxAdCost = breakEvenAdCost - targetProfit;

  const breakEvenRoas =
    breakEvenAdCost > 0 ? effectiveRevenue / breakEvenAdCost : null;
  const targetRoas = maxAdCost > 0 ? effectiveRevenue / maxAdCost : null;
  const safeRoas =
    breakEvenRoas && targetRoas
      ? (breakEvenRoas + targetRoas) / 2
      : breakEvenRoas;

  const denom = 1 - returnRate / 100 - targetProfitRate / 100;
  const suggestedPrice =
    denom > 0.05 && cogs >= 0
      ? Math.ceil((cogs + otherCost + targetAdCost) / denom)
      : null;

  const marginRatio = sellPrice > 0 ? maxAdCost / sellPrice : 0;
  const marginStatus =
    maxAdCost <= 0
      ? {
          cls: "border-red-200 bg-red-50 text-red-700",
          text: "⚠️ এই দামে Ads চালালে লস হবে — বিক্রয়মূল্য বাড়ান বা খরচ কমান।",
        }
      : marginRatio < 0.2
        ? {
            cls: "border-amber-200 bg-amber-50 text-amber-800",
            text: "⚠️ Profit Margin মোটামুটি। Ad Cost ও Return Rate নিয়ন্ত্রণে রাখুন।",
          }
        : {
            cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
            text: "✅ Profit Margin ভালো অবস্থায় আছে — Ads চালানোর জন্য নিরাপদ।",
          };

  const returnStatus =
    returnRate <= 15
      ? {
          cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
          text: "✅ Return Rate স্বাস্থ্যকর অবস্থায় আছে।",
        }
      : {
          cls: "border-amber-200 bg-amber-50 text-amber-800",
          text: "⚠️ Return Rate বেশি — অর্ডার কনফার্মেশন ও ডেলিভারি ফলো-আপ বাড়ান।",
        };

  const pct = (value: number) =>
    sellPrice > 0 ? Math.max(0, Math.min(100, (value / sellPrice) * 100)) : 0;

  async function apply(nextPrice: number) {
    if (!onApplyPrice || nextPrice < 1) return;
    setApplying(true);
    try {
      await onApplyPrice(Math.round(nextPrice));
      onClose();
    } finally {
      setApplying(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="CPS Calculator"
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] overflow-y-auto text-slate-900 border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Calculator size={20} className="text-blue-600 shrink-0" />
              <span>CPS &amp; ROAS Calculator</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                Admin only
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              পণ্য: <b className="text-slate-700">{title}</b>
            </p>
          </div>
          <button
            type="button"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 shrink-0"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main 2-column body */}
        <div className="p-6 grid lg:grid-cols-12 gap-5 items-start">
          {/* Left column: KPI + ROAS + Inputs + Suggested Price */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid sm:grid-cols-12 gap-3 items-stretch">
              <div className="sm:col-span-4 rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-center items-center text-center">
                <span className="text-xs text-slate-500 font-semibold">
                  সর্বোচ্চ CPS
                </span>
                <strong
                  className={`text-3xl font-extrabold mt-1 ${
                    maxAdCost > 0 ? "text-slate-900" : "text-red-600"
                  }`}
                >
                  {money(maxAdCost)}
                </strong>
                <span className="text-[11px] text-slate-500 mt-1">
                  {sellPrice > 0
                    ? `${Math.round((maxAdCost / sellPrice) * 100)}% of price`
                    : "—"}
                </span>
              </div>

              <div className="sm:col-span-8 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
                <div className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  ROAS Zones
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-700">Break-even ROAS</span>
                  <span className="whitespace-nowrap">
                    <b className="text-amber-600 text-base">
                      {breakEvenRoas ? `${breakEvenRoas.toFixed(2)}x` : "N/A"}
                    </b>{" "}
                    <small className="text-slate-500">লাভ-ক্ষতি নেই</small>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-700">Safe Zone ROAS</span>
                  <span className="whitespace-nowrap">
                    <b className="text-emerald-600 text-base">
                      {safeRoas ? `${safeRoas.toFixed(2)}x` : "N/A"}
                    </b>{" "}
                    <small className="text-slate-500">ঝুঁকিমুক্ত এলাকা</small>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-700">Target Profit ROAS</span>
                  <span className="whitespace-nowrap">
                    <b className="text-purple-600 text-base">
                      {targetRoas ? `${targetRoas.toFixed(2)}x` : "N/A"}
                    </b>{" "}
                    <small className="text-slate-500">
                      {targetProfitRate}% লাভসহ
                    </small>
                  </span>
                </div>
              </div>
            </div>

            {/* Editable Inputs */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                হিসাবের ইনপুট (পরিবর্তন করে দেখুন)
              </div>
              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <label className="grid gap-1 font-medium text-slate-700">
                  বিক্রয় মূল্য (৳)
                  <input
                    type="number"
                    min={0}
                    className="py-2 px-3 text-sm font-semibold"
                    value={sellPrice}
                    onChange={(e) =>
                      setSellPrice(Math.max(0, Number(e.target.value)))
                    }
                  />
                </label>
                <label className="grid gap-1 font-medium text-slate-700">
                  COGS / ক্রয়মূল্য (৳)
                  <input
                    type="number"
                    min={0}
                    className="py-2 px-3 text-sm font-semibold"
                    value={cogs}
                    onChange={(e) =>
                      setCogs(Math.max(0, Number(e.target.value)))
                    }
                  />
                </label>
                <label className="grid gap-1 font-medium text-slate-700">
                  Return / Cancel (%)
                  <input
                    type="number"
                    min={0}
                    max={90}
                    className="py-2 px-3 text-sm"
                    value={returnRate}
                    onChange={(e) =>
                      setReturnRate(
                        Math.max(0, Math.min(90, Number(e.target.value))),
                      )
                    }
                  />
                </label>
                <label className="grid gap-1 font-medium text-slate-700">
                  অন্যান্য খরচ (৳)
                  <input
                    type="number"
                    min={0}
                    className="py-2 px-3 text-sm"
                    value={otherCost}
                    onChange={(e) =>
                      setOtherCost(Math.max(0, Number(e.target.value)))
                    }
                  />
                </label>
                <label className="grid gap-1 font-medium text-slate-700">
                  Target Profit (%)
                  <input
                    type="number"
                    min={0}
                    max={80}
                    className="py-2 px-3 text-sm"
                    value={targetProfitRate}
                    onChange={(e) =>
                      setTargetProfitRate(
                        Math.max(0, Math.min(80, Number(e.target.value))),
                      )
                    }
                  />
                </label>
                <label className="grid gap-1 font-medium text-slate-700">
                  Expected Ad Cost (৳)
                  <input
                    type="number"
                    min={0}
                    className="py-2 px-3 text-sm"
                    value={targetAdCost}
                    onChange={(e) =>
                      setTargetAdCost(Math.max(0, Number(e.target.value)))
                    }
                  />
                </label>
              </div>
            </div>

            {/* Suggested Price */}
            {suggestedPrice && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="text-xs text-indigo-950 space-y-0.5">
                  <div className="font-semibold">
                    Suggested Selling Price:{" "}
                    <span className="text-base text-indigo-700 font-extrabold">
                      {money(suggestedPrice)}
                    </span>
                  </div>
                  <div className="text-indigo-700">
                    COGS {money(cogs)} + অন্যান্য {money(otherCost)} + Ad{" "}
                    {money(targetAdCost)} + {returnRate}% Return +{" "}
                    {targetProfitRate}% Profit ধরে হিসাব
                  </div>
                </div>
                {onApplyPrice && (
                  <button
                    type="button"
                    className="primary py-2 px-3.5 text-xs"
                    disabled={applying}
                    onClick={() => apply(suggestedPrice)}
                  >
                    Apply {money(suggestedPrice)}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right column: Breakdown + Bar + Status */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 overflow-hidden text-sm">
              <div className="bg-slate-50 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                খরচ ও লাভের বিস্তারিত
              </div>
              <div className="divide-y divide-slate-100">
                <div className="flex justify-between px-4 py-2">
                  <span>বিক্রয় মূল্য</span>
                  <b>{money(sellPrice)}</b>
                </div>
                <div className="flex justify-between px-4 py-2">
                  <span>Return / Cancel Loss ({returnRate}%)</span>
                  <b className="text-red-600">-{money(returnLoss)}</b>
                </div>
                <div className="flex justify-between px-4 py-2 bg-slate-50/60">
                  <span className="font-medium">Effective Revenue</span>
                  <b>{money(effectiveRevenue)}</b>
                </div>
                <div className="flex justify-between px-4 py-2">
                  <span>পণ্যের খরচ (COGS)</span>
                  <b className="text-red-600">-{money(cogs)}</b>
                </div>
                <div className="flex justify-between px-4 py-2">
                  <span>অন্যান্য খরচ</span>
                  <b className="text-red-600">-{money(otherCost)}</b>
                </div>
                <div className="flex justify-between px-4 py-2">
                  <span>সর্বোচ্চ Ad Cost (CPS)</span>
                  <b className={maxAdCost > 0 ? "text-blue-700" : "text-red-700"}>
                    {maxAdCost >= 0 ? `-${money(maxAdCost)}` : money(maxAdCost)}
                  </b>
                </div>
                <div className="flex justify-between px-4 py-2.5 bg-emerald-50">
                  <span className="font-semibold text-emerald-900">
                    Target Profit ({targetProfitRate}%)
                  </span>
                  <b className="text-emerald-700 text-base">
                    {money(targetProfit)}
                  </b>
                </div>
              </div>
            </div>

            {/* Visual breakdown bar */}
            {sellPrice > 0 && (
              <div className="space-y-1.5">
                <div className="h-3 rounded-full overflow-hidden flex bg-slate-100">
                  <div
                    className="bg-slate-600"
                    style={{ width: `${pct(cogs)}%` }}
                    title={`COGS ${money(cogs)}`}
                  />
                  <div
                    className="bg-rose-400"
                    style={{ width: `${pct(returnLoss)}%` }}
                    title={`Return ${money(returnLoss)}`}
                  />
                  <div
                    className="bg-amber-400"
                    style={{ width: `${pct(otherCost)}%` }}
                    title={`Other ${money(otherCost)}`}
                  />
                  <div
                    className="bg-blue-500"
                    style={{ width: `${pct(Math.max(0, maxAdCost))}%` }}
                    title={`Max Ad ${money(maxAdCost)}`}
                  />
                  <div
                    className="bg-emerald-500"
                    style={{ width: `${pct(targetProfit)}%` }}
                    title={`Profit ${money(targetProfit)}`}
                  />
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <i className="w-2 h-2 rounded-full bg-slate-600" /> COGS
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <i className="w-2 h-2 rounded-full bg-rose-400" /> Return
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <i className="w-2 h-2 rounded-full bg-amber-400" /> Other
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <i className="w-2 h-2 rounded-full bg-blue-500" /> Max Ad
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <i className="w-2 h-2 rounded-full bg-emerald-500" /> Profit
                  </span>
                </div>
              </div>
            )}

            {/* Status alerts */}
            <div className="space-y-2 text-xs font-medium">
              <div className={`rounded-lg border px-3 py-2 ${marginStatus.cls}`}>
                {marginStatus.text}
              </div>
              <div className={`rounded-lg border px-3 py-2 ${returnStatus.cls}`}>
                {returnStatus.text}
              </div>
              {initialCost == null && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-600">
                  ℹ️ এই পণ্যের ক্রয়মূল্য (COGS) সেভ করা নেই — বাম পাশের ঘরে ম্যানুয়ালি বসিয়ে হিসাব করুন।
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex-wrap">
          <button
            type="button"
            className="secondary py-2 px-3 text-xs"
            onClick={reset}
          >
            <RotateCcw size={14} /> Reset
          </button>
          <div className="flex items-center gap-2">
            {onApplyPrice &&
              sellPrice > 0 &&
              sellPrice !== Math.round(initialPrice || 0) && (
                <button
                  type="button"
                  className="secondary py-2 px-4 text-sm"
                  disabled={applying}
                  onClick={() => apply(sellPrice)}
                >
                  {applying ? "Saving…" : `Set Price ${money(sellPrice)}`}
                </button>
              )}
            <button
              type="button"
              className="primary py-2 px-5 text-sm"
              onClick={onClose}
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
