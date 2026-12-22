"use client";

import {
    ExternalLink,
    LoaderCircle,
    RefreshCw,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "../shared";
import { api, money } from "./ui";

type CompetitorPrice = NonNullable<Product["competitorPrices"]>[number];
type WebSearchResult = {
  title: string;
  source: string;
  link: string;
  snippet: string;
  image: string;
  price: number | null;
  currency: string;
};

function formatSearchPrice(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: /^[A-Z]{3}$/.test(currency) ? currency : "BDT",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en")}`;
  }
}

export function CompetitorResearch({
  product,
  onClose,
  onSave,
}: {
  product: Product;
  onClose: () => void;
  onSave: (prices: CompetitorPrice[]) => Promise<void>;
}) {
  const [prices, setPrices] = useState<CompetitorPrice[]>(
    product.competitorPrices ?? [],
  );
  const [searchTerm, setSearchTerm] = useState(product.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [webResults, setWebResults] = useState<WebSearchResult[]>([]);
  const [webProvider, setWebProvider] = useState("");
  const [webSearching, setWebSearching] = useState(true);
  const [webError, setWebError] = useState("");
  const webRequestId = useRef(0);

  const stats = useMemo(() => {
    if (!prices.length) return null;
    const values = prices.map((entry) => entry.price);
    const average = values.reduce((total, value) => total + value, 0) / values.length;
    return {
      low: Math.min(...values),
      high: Math.max(...values),
      average,
      delta: average - product.price,
    };
  }, [prices, product.price]);

  async function searchWeb(term: string) {
    const request = ++webRequestId.current;
    setWebSearching(true);
    setWebError("");
    setWebResults([]);
    setWebProvider("");
    try {
      const result = await api("competitorWebSearch", { searchTerms: term });
      if (request !== webRequestId.current) return;
      setWebProvider(result.provider || "Web search");
      setWebResults((result.results || []) as WebSearchResult[]);
    } catch (reason) {
      if (request === webRequestId.current) {
        setWebError((reason as Error).message || "Could not search competitor products.");
      }
    } finally {
      if (request === webRequestId.current) setWebSearching(false);
    }
  }

  useEffect(() => {
    setSearchTerm(product.name);
    setPrices(product.competitorPrices ?? []);
    void searchWeb(product.name);
    return () => {
      webRequestId.current += 1;
    };
  }, [product.id]);

  async function save() {
    setSaving(true);
    setError("");
    try {
      await onSave(prices);
      onClose();
    } catch (reason) {
      setError((reason as Error).message || "Could not save competitor prices.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="competitor-research-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-2xl">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="competitor-research-title" className="text-xl font-bold">
              Competitor product research
            </h2>
            <p className="mt-1 text-sm text-slate-600">{product.name}</p>
          </div>
          <button type="button" className="secondary" onClick={onClose} disabled={saving} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <section className="my-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <small className="text-slate-600">Your current price</small>
              <p className="text-lg font-bold">{money(product.price)}</p>
            </div>
            <p className="text-xs text-slate-600">Compare listed products and prices</p>
          </div>
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              if (searchTerm.trim()) void searchWeb(searchTerm.trim());
            }}
          >
            <label className="sr-only" htmlFor="competitor-product-search">Search competitor products</label>
            <input
              id="competitor-product-search"
              maxLength={120}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search product name or model"
              className="min-w-0 flex-1"
            />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="primary" disabled={webSearching || !searchTerm.trim()}>
                {webSearching ? <LoaderCircle className="animate-spin" size={16} /> : <Search size={16} />}
                {webSearching ? "Searching…" : "Search products"}
              </button>
              <a
                className="secondary"
                href={competitorSearchUrl(product, searchTerm)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={15} /> Open Facebook Ads Library
              </a>
            </div>
          </form>
        </section>

        <section aria-live="polite" aria-busy={webSearching} className="mb-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-semibold">
              Competitor products
              {webProvider && <span className="text-sm font-normal text-slate-500"> · {webProvider}</span>}
            </h3>
            {!webSearching && searchTerm.trim() && (
              <button type="button" className="secondary" onClick={() => void searchWeb(searchTerm.trim())}>
                <RefreshCw size={15} /> Refresh
              </button>
            )}
          </div>

          {webError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
              {webError}
            </div>
          )}

          {webSearching && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-sm text-slate-500">
              <LoaderCircle className="animate-spin" size={18} /> Searching competitor product pages…
            </div>
          )}

          {!webSearching && !webError && webResults.length === 0 && (
            <p className="rounded-xl border border-dashed p-5 text-center text-sm text-slate-600">
              No competitor product listings were returned. Try a shorter product name or a specific model number.
            </p>
          )}

          {webResults.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {webResults.map((result, index) => (
                <article key={`${result.link}-${index}`} className="overflow-hidden rounded-xl border bg-white">
                  {result.image ? (
                    <img
                      src={result.image}
                      alt=""
                      loading="lazy"
                      className="h-40 w-full object-contain bg-slate-50 p-2"
                    />
                  ) : (
                    <div className="flex h-32 items-center justify-center bg-slate-50 text-xs text-slate-400">No preview image</div>
                  )}
                  <div className="grid gap-2 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-500">{result.source}</p>
                        <h4 className="line-clamp-2 text-sm font-semibold">{result.title}</h4>
                      </div>
                      {result.price ? (
                        <b className="shrink-0 text-emerald-700">{formatSearchPrice(result.price, result.currency)}</b>
                      ) : (
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">Price unavailable</span>
                      )}
                    </div>
                    {result.snippet && <p className="line-clamp-3 text-xs text-slate-600">{result.snippet}</p>}
                    <div className="flex flex-wrap justify-between gap-2">
                      <a
                        className="secondary"
                        href={result.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open listing <ExternalLink size={14} />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {stats ? (
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Competitor entries", String(prices.length)],
              ["Lowest observed", money(stats.low)],
              ["Average observed", money(Math.round(stats.average))],
              ["Highest observed", money(stats.high)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border p-3">
                <small className="text-slate-500">{label}</small>
                <p className="font-bold">{value}</p>
              </div>
            ))}
            <p className="col-span-2 text-sm sm:col-span-4">
              {stats.delta > 0
                ? `Your price is ৳${Math.round(stats.delta).toLocaleString("en-US")} below the observed average.`
                : stats.delta < 0
                  ? `Your price is ৳${Math.abs(Math.round(stats.delta)).toLocaleString("en-US")} above the observed average.`
                  : "Your price matches the observed average."} This is a market reference, not an automatic price recommendation.
            </p>
          </div>
        ) : (
          <p className="mb-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            No saved competitor price research yet.
          </p>
        )}

        {prices.length > 0 && (
          <div className="mt-4 divide-y rounded-xl border">
            {prices.map((entry, index) => (
              <div key={`${entry.checkedAt}-${index}`} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                <div className="min-w-40 flex-1">
                  <b>{entry.competitor}</b>
                  <p className="text-xs text-slate-500">
                    {new Date(entry.checkedAt).toLocaleDateString()} {entry.notes ? `· ${entry.notes}` : ""}
                  </p>
                </div>
                <b>{money(entry.price)}</b>
                {entry.url && <span className="text-xs text-slate-500">Ad preview saved</span>}
                <button
                  type="button"
                  className="secondary text-red-700"
                  aria-label={`Remove ${entry.competitor} price`}
                  onClick={() => setPrices((current) => current.filter((_, i) => i !== index))}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}

        {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
        <footer className="mt-5 flex justify-end gap-2">
          <button type="button" className="secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="button" className="primary" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save research"}
          </button>
        </footer>
      </div>
    </div>
  );
}

export function competitorSearchUrl(product: Product, queryText?: string) {
  const query = new URLSearchParams({
    active_status: "all",
    ad_type: "ALL",
    country: "BD",
    media_type: "all",
    q: queryText ?? product.name,
  });
  return `https://www.facebook.com/ads/library/?${query.toString()}`;
}
