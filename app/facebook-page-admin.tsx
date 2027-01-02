"use client";

import {
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  RotateCcw,
  Send,
  Share2,
  TriangleAlert,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { productPath } from "../seo";
import type { Product } from "../shared";
import { api, money } from "./ui";

type FbPostEvent = "published" | "manual" | "test";
type FbPostStatus = "sent" | "failed";

type FbPostLog = {
  id: string;
  productId: string;
  productTitle: string;
  imageUrl: string;
  productUrl: string;
  price: number;
  currency: "BDT";
  availability: "in stock" | "out of stock";
  caption: string;
  event: FbPostEvent;
  status: FbPostStatus;
  httpStatus?: number;
  error?: string;
  attempts: number;
  createdAt: string;
  updatedAt: string;
};

type FbStatus = {
  configured: boolean;
  webhookHost: string;
  siteUrl: string;
  siteUrlIsPublic: boolean;
  config: {
    autoPostOnPublish: boolean;
    onlyInStock: boolean;
  };
  postedProductIds: string[];
  logs: FbPostLog[];
};

function shortDetails(product: Product, maxLen = 220): string {
  const raw = (
    product.seoDescription ||
    product.details ||
    product.description ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim();
  if (raw.length <= maxLen) return raw;
  return raw.slice(0, maxLen - 1).trimEnd() + "…";
}

function buildCaption(
  product: Product,
  productUrl: string,
  detailsText: string,
): string {
  const priceText = money(product.price);
  const hasDiscount = product.original > product.price;
  const pct = hasDiscount
    ? Math.round(100 - (100 * product.price) / product.original)
    : 0;
  const priceLine = hasDiscount
    ? `💰 Price: ${priceText} (Regular ${money(product.original)} · ${pct}% OFF)`
    : `💰 Price: ${priceText}`;
  const stockLine =
    product.stock > 0
      ? "🚚 Cash on Delivery across Bangladesh"
      : "📦 Currently out of stock — check back soon";
  const lines = [product.name.trim(), "", priceLine];
  const cleanDetails = detailsText.replace(/\r\n/g, "\n").trim();
  if (cleanDetails) lines.push("", cleanDetails);
  lines.push("", stockLine, `🛒 Order now: ${productUrl}`);
  return lines.join("\n").slice(0, 2000);
}

function isLocalUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    return (
      parsed.protocol !== "https:" ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1"
    );
  } catch {
    return true;
  }
}

export function FacebookPageAdmin({
  products,
  notify,
}: {
  products: Product[];
  notify: (msg: string) => void;
}) {
  const [status, setStatus] = useState<FbStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [posting, setPosting] = useState<"" | "post" | "test">("");
  const [retryingId, setRetryingId] = useState("");
  const [query, setQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "unposted" | "in_stock">(
    "unposted",
  );
  const [logFilter, setLogFilter] = useState<"all" | "sent" | "failed">("all");
  const [selectedId, setSelectedId] = useState("");
  const [details, setDetails] = useState("");
  const [caption, setCaption] = useState("");
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [browserOrigin, setBrowserOrigin] = useState("");

  useEffect(() => {
    setBrowserOrigin(window.location.origin);
  }, []);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = (await api("fbPostStatus")) as FbStatus;
      setStatus(data);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const postedSet = useMemo(
    () => new Set(status?.postedProductIds || []),
    [status],
  );

  const activeProducts = useMemo(
    () => products.filter((p) => p.active),
    [products],
  );

  const candidateProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeProducts.filter((p) => {
      if (filterMode === "unposted" && postedSet.has(p.id)) return false;
      if (filterMode === "in_stock" && p.stock <= 0) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeProducts, query, filterMode, postedSet]);

  useEffect(() => {
    if (selectedId && activeProducts.some((p) => p.id === selectedId)) return;
    const preferred =
      candidateProducts.find((p) => p.stock > 0) ||
      candidateProducts[0] ||
      activeProducts[0];
    if (preferred) setSelectedId(preferred.id);
  }, [selectedId, candidateProducts, activeProducts]);

  const selected = useMemo(
    () => activeProducts.find((p) => p.id === selectedId) || null,
    [activeProducts, selectedId],
  );

  const previewOrigin =
    status?.siteUrl || browserOrigin || "https://www.kinboi.shop";
  const previewUrl = selected ? previewOrigin + productPath(selected) : "";
  const previewImageUrl = useMemo(() => {
    if (!selected?.image) return "";
    try {
      return new URL(selected.image, previewOrigin).href;
    } catch {
      return selected.image;
    }
  }, [selected, previewOrigin]);

  useEffect(() => {
    if (!selected) return;
    const nextDetails = shortDetails(selected);
    setDetails(nextDetails);
    setCaption(buildCaption(selected, previewUrl, nextDetails));
    setAllowDuplicate(false);
  }, [selected?.id, previewUrl]);

  const alreadyPosted = Boolean(selected && postedSet.has(selected.id));
  const linkNeedsPublicUrl = Boolean(previewUrl && isLocalUrl(previewUrl));
  const imageNeedsPublicUrl = Boolean(
    previewImageUrl && isLocalUrl(previewImageUrl),
  );

  const filteredLogs = useMemo(() => {
    const logs = status?.logs || [];
    if (logFilter === "all") return logs;
    return logs.filter((entry) => entry.status === logFilter);
  }, [status, logFilter]);

  async function saveConfig(next: FbStatus["config"]) {
    if (savingConfig) return;
    setSavingConfig(true);
    try {
      const updated = (await api("fbPostConfig", next)) as FbStatus;
      setStatus(updated);
      notify("Facebook Page posting rules saved");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setSavingConfig(false);
    }
  }

  async function submitPost(mode: "post" | "test") {
    if (!selected || posting) return;
    setPosting(mode);
    try {
      const result = (await api(
        mode === "test" ? "fbPostTest" : "fbPostProduct",
        {
          productId: selected.id,
          customCaption: caption,
          customDetails: details,
          allowDuplicate: mode === "post" ? allowDuplicate : undefined,
          siteOrigin: browserOrigin || undefined,
        },
      )) as { ok: boolean; log: FbPostLog; status: FbStatus };
      setStatus(result.status);
      if (result.ok) {
        notify(
          mode === "test"
            ? "Test photo post payload sent to Make.com"
            : "Product sent to Facebook Page via Make.com",
        );
        if (mode === "post") setAllowDuplicate(false);
      } else {
        notify(result.log.error || "Make.com webhook delivery failed");
      }
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setPosting("");
    }
  }

  async function retryLog(logId: string) {
    if (retryingId) return;
    setRetryingId(logId);
    try {
      const result = (await api("fbPostRetry", { logId })) as {
        ok: boolean;
        log: FbPostLog;
        status: FbStatus;
      };
      setStatus(result.status);
      notify(
        result.ok
          ? "Retry delivered to Make.com"
          : result.log.error || "Retry failed",
      );
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setRetryingId("");
    }
  }

  function resetCaption() {
    if (!selected) return;
    const nextDetails = shortDetails(selected);
    setDetails(nextDetails);
    setCaption(buildCaption(selected, previewUrl, nextDetails));
  }

  const postedActiveCount = activeProducts.filter((p) =>
    postedSet.has(p.id),
  ).length;

  return (
    <section className="panel space-y-5">
      <div className="row flex-wrap gap-3">
        <div>
          <h2 className="flex items-center gap-2">
            <Share2 size={20} className="text-[var(--blue)]" />
            Facebook Page Photo Posts (Make.com)
          </h2>
          <small>
            Post products directly to your Facebook Page with photo, title,
            price, details, and link via a free Make.com Custom Webhook.
            Separate from Meta Commerce Manager catalog sync.
          </small>
        </div>
        <button
          type="button"
          className="secondary"
          disabled={loading}
          onClick={() => void loadStatus()}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="mktStatusGrid">
        <div
          className={"mktStatusCard " + (status?.configured ? "ok" : "warn")}
        >
          <span>MAKE_FB_WEBHOOK_URL</span>
          <b>
            {status?.configured
              ? `Configured (${status.webhookHost})`
              : "Not set on backend"}
          </b>
        </div>
        <div
          className={
            "mktStatusCard " + (status?.siteUrlIsPublic ? "ok" : "warn")
          }
        >
          <span>Public SITE_URL</span>
          <b>
            {status?.siteUrl
              ? status.siteUrlIsPublic
                ? status.siteUrl
                : `${status.siteUrl} (local)`
              : "Not set (using fallback)"}
          </b>
        </div>
        <div className="mktStatusCard">
          <span>Posted Active Products</span>
          <b>
            {postedActiveCount} / {activeProducts.length}
          </b>
        </div>
      </div>

      <div className="mktChannelRow">
        <label className="mktSwitch">
          <input
            type="checkbox"
            disabled={!status || savingConfig}
            checked={Boolean(status?.config.autoPostOnPublish)}
            onChange={(e) =>
              status &&
              void saveConfig({
                ...status.config,
                autoPostOnPublish: e.target.checked,
              })
            }
          />
          <span>
            <b>Auto-post newly published products</b>
            <small>
              Triggers server-side when a product is created active or switched
              from hidden to active
            </small>
          </span>
        </label>
        <label className="mktSwitch">
          <input
            type="checkbox"
            disabled={!status || savingConfig}
            checked={status?.config.onlyInStock ?? true}
            onChange={(e) =>
              status &&
              void saveConfig({
                ...status.config,
                onlyInStock: e.target.checked,
              })
            }
          />
          <span>
            <b>Only auto-post in-stock products</b>
            <small>
              Skips out-of-stock products during automatic publish triggers
            </small>
          </span>
        </label>
      </div>

      <div className="fbComposer">
        <div className="fbPickerCol">
          <div className="row flex-wrap gap-2">
            <h3 className="font-bold text-sm">Select Product to Post</h3>
            <div className="anRanges compact">
              {(
                [
                  ["unposted", "Unposted"],
                  ["in_stock", "In stock"],
                  ["all", "All"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  className={filterMode === k ? "active" : ""}
                  onClick={() => setFilterMode(k)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <input
            type="search"
            placeholder="Search by title, category, or ID…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <select
            aria-label="Choose product"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {!candidateProducts.length && (
              <option value="">No matching products</option>
            )}
            {candidateProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {postedSet.has(p.id) ? "✓ [Posted] " : ""}
                {p.name} — {money(p.price)} (
                {p.stock > 0 ? `${p.stock} in stock` : "Out"})
              </option>
            ))}
          </select>

          {selected && (
            <div className="fbPreviewCard">
              <div className="fbPreviewImg">
                {selected.image ? (
                  <img src={selected.image} alt={selected.name} />
                ) : (
                  <small>No image</small>
                )}
              </div>
              <div className="fbPreviewMeta">
                <b>{selected.name}</b>
                <div className="fbPreviewTags">
                  <span className="fbTag">{money(selected.price)}</span>
                  <span
                    className={
                      "fbTag " + (selected.stock > 0 ? "ok" : "warn")
                    }
                  >
                    {selected.stock > 0
                      ? `In stock (${selected.stock})`
                      : "Out of stock"}
                  </span>
                  {alreadyPosted && (
                    <span className="fbTag sent">Already posted</span>
                  )}
                </div>
                <small className="truncate" title={previewUrl}>
                  {previewUrl}
                </small>
              </div>
            </div>
          )}
        </div>

        <div className="fbCaptionCol">
          <div className="row flex-wrap gap-2">
            <h3 className="font-bold text-sm">Post Details & Caption</h3>
            <button
              type="button"
              className="link text-xs inline-flex items-center gap-1"
              onClick={resetCaption}
              disabled={!selected}
            >
              <RotateCcw size={13} />
              Reset from product
            </button>
          </div>

          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Short details (optional)</span>
            <input
              type="text"
              maxLength={600}
              value={details}
              placeholder="Key feature or short highlight"
              onChange={(e) => {
                const next = e.target.value;
                setDetails(next);
                if (selected) {
                  setCaption(buildCaption(selected, previewUrl, next));
                }
              }}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span className="faqFieldLabel">
              <span>Facebook caption</span>
              <small>{caption.length}/2000</small>
            </span>
            <textarea
              rows={7}
              maxLength={2000}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </label>

          {(linkNeedsPublicUrl || imageNeedsPublicUrl) && (
            <div className="fbWarnBox">
              <TriangleAlert size={15} />
              <span>
                {linkNeedsPublicUrl && imageNeedsPublicUrl
                  ? "Product URL and image URL are not public HTTPS links. Set SITE_URL=https://www.kinboi.shop on the backend before live posting."
                  : linkNeedsPublicUrl
                    ? "Product URL uses localhost/HTTP. Set SITE_URL=https://www.kinboi.shop on the backend so Facebook shoppers get the live link."
                    : "Image URL must be publicly reachable over HTTPS for Make.com's Facebook Pages module."}
              </span>
            </div>
          )}

          {alreadyPosted && (
            <label className="fbDupCheck">
              <input
                type="checkbox"
                checked={allowDuplicate}
                onChange={(e) => setAllowDuplicate(e.target.checked)}
              />
              <span>
                This product ID was already posted. Check to allow re-posting.
              </span>
            </label>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="primary"
              disabled={
                !selected ||
                !status?.configured ||
                Boolean(posting) ||
                (alreadyPosted && !allowDuplicate) ||
                !selected.image?.trim()
              }
              onClick={() => void submitPost("post")}
            >
              <Send size={15} />
              {posting === "post"
                ? "Posting…"
                : "Post to Facebook Page"}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={
                !selected ||
                !status?.configured ||
                Boolean(posting) ||
                !selected.image?.trim()
              }
              onClick={() => void submitPost("test")}
            >
              <FlaskConical size={15} />
              {posting === "test" ? "Sending test…" : "Send test post"}
            </button>
          </div>
          {!status?.configured && !loading && (
            <small className="text-amber-700">
              Add <code>MAKE_FB_WEBHOOK_URL</code> to{" "}
              <code>backend/.env</code> (never in frontend code) and restart the
              backend server to enable posting.
            </small>
          )}
        </div>
      </div>

      <div className="mktLogBox">
        <div className="row flex-wrap gap-2 mb-3">
          <h3 className="flex items-center gap-2 font-bold text-sm">
            <CheckCircle2 size={16} />
            Facebook Post History ({filteredLogs.length})
          </h3>
          <div className="anRanges compact">
            {(
              [
                ["all", "All"],
                ["sent", "Sent"],
                ["failed", "Failed"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={logFilter === k ? "active" : ""}
                onClick={() => setLogFilter(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length ? (
          <div className="fbLogList">
            {filteredLogs.map((entry) => (
              <div key={entry.id} className="fbLogRow">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <b className="truncate">{entry.productTitle}</b>
                    <span className={"mktBadge " + entry.status}>
                      {entry.status}
                    </span>
                    <span className="fbTag">{entry.event}</span>
                  </div>
                  <small className="block truncate">
                    {money(entry.price)} · {entry.availability} · attempt
                    {entry.attempts === 1 ? "" : "s"}: {entry.attempts}
                    {entry.error ? ` · ${entry.error}` : ""}
                  </small>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <time>
                    {new Date(entry.updatedAt).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                  {entry.status === "failed" && (
                    <button
                      type="button"
                      className="secondary"
                      disabled={Boolean(retryingId)}
                      onClick={() => void retryLog(entry.id)}
                    >
                      {retryingId === entry.id ? "Retrying…" : "Retry"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <small>
            No Facebook Page posts logged yet. Send a test post to a test Page
            first to verify your Make.com mapping.
          </small>
        )}
      </div>

      <details className="mktGuide">
        <summary>
          Make.com Setup Guide (Free Plan · Custom Webhook → Facebook Pages)
        </summary>
        <ol>
          <li>
            In Make.com, create a new Scenario and add the first module:{" "}
            <b>Webhooks → Custom webhook</b>. Click <b>Add</b>, name it (e.g.{" "}
            <i>Kinboi FB Post</i>), and copy the generated HTTPS URL (
            <code>https://hook.eu2.make.com/...</code> or your region).
          </li>
          <li>
            Store it as a secret on the backend server:{" "}
            <code>MAKE_FB_WEBHOOK_URL=https://hook.&lt;region&gt;.make.com/...</code>{" "}
            and set <code>SITE_URL=https://www.kinboi.shop</code> in{" "}
            <code>backend/.env</code> (never in frontend code or git). Restart
            the backend.
          </li>
          <li>
            Leave Make.com listening (<b>Redetermine data structure</b>), then
            click <b>Send test post</b> above so Make.com detects{" "}
            <code>productId</code>, <code>title</code>, <code>price</code>,{" "}
            <code>currency</code>, <code>productUrl</code>,{" "}
            <code>imageUrl</code>, <code>availability</code>,{" "}
            <code>details</code>, <code>caption</code>, and <code>isTest</code>.
          </li>
          <li>
            Add the second module:{" "}
            <b>Facebook Pages → Upload a Photo</b> (or Create a Photo). Connect
            your Facebook account and choose your <b>test Page</b> first. Map{" "}
            <b>Photo URL / File URL</b> → <code>imageUrl</code> and{" "}
            <b>Caption / Description</b> → <code>caption</code>. (If your module
            asks for a file instead of a URL, add <b>HTTP → Get a file</b> with{" "}
            <code>imageUrl</code> in between.)
          </li>
          <li>
            Click <b>Run once</b> in Make.com and verify the photo, caption,
            price, and link on the test Page. Then switch to your live Kinboi
            Page, optionally add a filter (<code>isTest</code> Equal to{" "}
            <code>false</code>) so test sends don&apos;t publish live, turn the
            scenario <b>ON</b> (Immediate), and enable{" "}
            <b>Auto-post newly published products</b> when ready.
          </li>
        </ol>
      </details>
    </section>
  );
}
