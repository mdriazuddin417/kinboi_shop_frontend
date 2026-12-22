"use client";

import {
  ExternalLink,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "../shared";
import { api, money } from "./ui";

type CompetitorPrice = NonNullable<Product["competitorPrices"]>[number];
type MetaAd = {
  id: string;
  advertiser: string;
  pageId: string;
  title: string;
  body: string;
  description: string;
  caption: string;
  startTime: string;
  stopTime: string;
  platforms: string[];
  snapshotUrl: string;
};

type WebSearchResult = {
  title: string;
  source: string;
  link: string;
  snippet: string;
  image: string;
  price: number | null;
  currency: string;
};

function priceMention(ad: MetaAd) {
  const text = [ad.title, ad.body, ad.description, ad.caption].join(" ");
  const match = text.match(
    /(?:৳\s*|BDT\s*|Tk\.?\s*|Taka\s*)([0-9][0-9,]*(?:\.\d{1,2})?)|([0-9][0-9,]*(?:\.\d{1,2})?)\s*(?:৳|BDT|Tk\.?|Taka)/i,
  );
  const value = match?.[1] || match?.[2];
  return value ? Math.round(Number(value.replaceAll(",", ""))) : null;
}

function isMetaSnapshot(url: string) {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "facebook.com" || parsed.hostname.endsWith(".facebook.com"))
    );
  } catch {
    return false;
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
  const [searchedTerm, setSearchedTerm] = useState(product.name);
  const [ads, setAds] = useState<MetaAd[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [searching, setSearching] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchError, setSearchError] = useState("");
  const requestId = useRef(0);
  const [competitor, setCompetitor] = useState("");
  const [price, setPrice] = useState("");
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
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

  async function searchAds(term: string, append = false) {
    const request = ++requestId.current;
    setSearchError("");
    if (append) setLoadingMore(true);
    else {
      setSearching(true);
      setLoadingMore(false);
      setSearchedTerm(term);
      setAds([]);
      setNextCursor(null);
    }
    try {
      const result = await api("metaAdsSearch", {
        searchTerms: term,
        ...(append && nextCursor ? { after: nextCursor } : {}),
      });
      if (request !== requestId.current) return;
      setAds((current) => {
        const incoming = result.ads as MetaAd[];
        if (!append) return incoming;
        const existing = new Set(current.map((ad) => ad.id));
        return [...current, ...incoming.filter((ad) => !existing.has(ad.id))];
      });
      setNextCursor(result.nextCursor || null);
    } catch (reason) {
      if (request === requestId.current) {
        setSearchError((reason as Error).message || "Could not search Meta Ads Library.");
      }
    } finally {
      if (request === requestId.current) {
        setSearching(false);
        setLoadingMore(false);
      }
    }
  }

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
    void searchAds(product.name);
    void searchWeb(product.name);
    return () => {
      requestId.current += 1;
      webRequestId.current += 1;
    };
  }, [product.id]);

  function addAdPrice(ad: MetaAd, amount: number) {
    setPrices((current) => [
      {
        competitor: ad.advertiser,
        price: amount,
        url: ad.snapshotUrl,
        notes: `Price mentioned in ad copy; verify offer. ${ad.title}`.slice(0, 300),
        checkedAt: Date.now(),
      },
      ...current,
    ].slice(0, 30));
    setError("");
  }

  function addWebPrice(result: WebSearchResult) {
    const amount = result.price;
    if (!amount) return;
    setPrices((current) => [
      {
        competitor: result.source,
        price: amount,
        url: result.link,
        notes: `Listed competitor price found by ${webProvider || "web search"}. ${result.title}`.slice(0, 300),
        checkedAt: Date.now(),
      },
      ...current,
    ].slice(0, 30));
    setError("");
  }

  function addPrice() {
    const amount = Math.round(Number(price));
    if (!competitor.trim() || amount < 1) {
      setError("Enter a competitor name and a valid price.");
      return;
    }
    if (url.trim() && !/^https:\/\//i.test(url.trim())) {
      setError("Competitor link must start with https://");
      return;
    }
    setError("");
    setPrices((current) => [
      {
        competitor: competitor.trim(),
        price: amount,
        ...(url.trim() ? { url: url.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        checkedAt: Date.now(),
      },
      ...current,
    ].slice(0, 30));
    setCompetitor("");
    setPrice("");
    setUrl("");
    setNotes("");
  }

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
              Competitor ads &amp; price comparison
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
            <p className="text-xs text-slate-600">Meta Ads Library · Bangladesh</p>
          </div>
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              if (searchTerm.trim()) {
                void searchAds(searchTerm.trim());
                void searchWeb(searchTerm.trim());
              }
            }}
          >
            <label className="sr-only" htmlFor="meta-ad-search">Search Meta ads</label>
            <input
              id="meta-ad-search"
              maxLength={120}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search ad text or product name"
              className="min-w-0 flex-1"
            />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="primary" disabled={searching || webSearching || !searchTerm.trim()}>
                {searching || webSearching ? <LoaderCircle className="animate-spin" size={16} /> : <Search size={16} />}
                {searching || webSearching ? "Searching…" : "Search ads"}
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

        <section aria-live="polite" aria-busy={searching || loadingMore} className="mb-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-semibold">Matching ads {ads.length > 0 && <span className="text-sm font-normal text-slate-500">({ads.length} loaded)</span>}</h3>
            {!searching && searchTerm.trim() && (
              <button type="button" className="secondary" onClick={() => void searchAds(searchTerm.trim())}>
                <RefreshCw size={15} /> Refresh
              </button>
            )}
          </div>

          {searchError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
              <p>{searchError}</p>
              <p className="mt-1 text-xs">Meta controls API access by token, ad type, and market. Some commercial ads may not be available.</p>
            </div>
          )}

          {searching && ads.length === 0 && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-sm text-slate-500">
              <LoaderCircle className="animate-spin" size={18} /> Searching Meta Ads Library…
            </div>
          )}

          {!searching && !searchError && ads.length === 0 && (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-slate-600">
              No ads were returned for this search. Try a shorter product name or different keywords.
            </p>
          )}

          {ads.length > 0 && (
            <div className="grid gap-3">
              {ads.map((ad) => {
                const mentionedPrice = priceMention(ad);
                return (
                  <article key={ad.id} className="grid overflow-hidden rounded-xl border bg-white md:grid-cols-[210px_minmax(0,1fr)]">
                    {isMetaSnapshot(ad.snapshotUrl) ? (
                      <iframe
                        title={`Ad preview from ${ad.advertiser}`}
                        src={ad.snapshotUrl}
                        loading="lazy"
                        className="h-[310px] w-full border-0 bg-slate-50 md:h-[340px]"
                        sandbox="allow-scripts allow-same-origin"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex h-[200px] items-center justify-center bg-slate-100 text-sm text-slate-500">Preview unavailable</div>
                    )}
                    <div className="flex min-w-0 flex-col gap-2 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{ad.advertiser}</p>
                          <p className="text-xs text-slate-500">{ad.platforms.length ? ad.platforms.join(" · ") : "Meta ad"}</p>
                        </div>
                        {mentionedPrice ? (
                          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-sm font-bold text-emerald-800">৳{mentionedPrice.toLocaleString("en-US")}</span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">No price in copy</span>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold">{ad.title}</h4>
                      {ad.body && <p className="line-clamp-4 whitespace-pre-line text-sm text-slate-600">{ad.body}</p>}
                      {ad.description && <p className="line-clamp-2 text-xs text-slate-500">{ad.description}</p>}
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs text-slate-500">
                        <span>{ad.startTime ? `Started ${new Date(ad.startTime).toLocaleDateString()}` : "Delivery date unavailable"}</span>
                        {mentionedPrice && (
                          <button type="button" className="secondary" onClick={() => addAdPrice(ad, mentionedPrice)}>
                            <Plus size={14} /> Add observed price
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {nextCursor && !searching && !searchError && (
            <button
              type="button"
              className="secondary mx-auto mt-3"
              disabled={loadingMore}
              onClick={() => void searchAds(searchedTerm, true)}
            >
              {loadingMore ? <LoaderCircle className="animate-spin" size={16} /> : <Plus size={16} />}
              {loadingMore ? "Loading more ads…" : "Load more ads"}
            </button>
          )}
          <p className="mt-2 text-xs text-slate-500">
            Prices are detected from ad text only and are not verified. Some ads do not list a price. Results depend on Meta API access and market coverage.
          </p>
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
                        <b className="shrink-0 text-emerald-700">{money(result.price)}</b>
                      ) : (
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">Price unavailable</span>
                      )}
                    </div>
                    {result.snippet && <p className="line-clamp-3 text-xs text-slate-600">{result.snippet}</p>}
                    <div className="flex flex-wrap justify-between gap-2">
                      {result.price && (
                        <button type="button" className="secondary" onClick={() => addWebPrice(result)}>
                          <Plus size={14} /> Add price
                        </button>
                      )}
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
            No competitor prices recorded yet. Add an observed price from an ad or enter one manually below.
          </p>
        )}

        <div className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">
            Competitor / shop name
            <input maxLength={120} value={competitor} onChange={(event) => setCompetitor(event.target.value)} placeholder="Example: Shop name" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Observed price (৳)
            <input type="number" min={1} step={1} value={price} onChange={(event) => setPrice(event.target.value)} placeholder="e.g. 1290" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Ad or product link (optional)
            <input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" />
          </label>
          <label className="grid gap-1 text-sm font-medium sm:col-span-2">
            Notes (optional)
            <input maxLength={300} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Offer, delivery charge, bundle, product differences…" />
          </label>
          <button type="button" className="secondary sm:col-span-2 sm:justify-self-start" onClick={addPrice}>
            <Plus size={16} /> Add observed price
          </button>
        </div>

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
