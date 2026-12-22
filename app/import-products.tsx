"use client";

import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  SearchCheck,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { CpsCalculatorModal } from "./cps-calculator";
import { api, money } from "./ui";

type PricingRule = {
  type: "percentage" | "fixed" | "manual";
  value: number;
};

type ImportOptions = {
  uploadMedia: boolean;
  multipleImages: boolean;
  importVideos: boolean;
  createCategory: boolean;
  skipDuplicates: boolean;
  saveAsDraft: boolean;
  markFeatured: boolean;
};

type PreviewData = {
  name: string;
  sku: string;
  brand: string;
  category: string;
  description: string;
  details: string;
  cost: number | null;
  reference: number | null;
  suggested: number | null;
  stock: number | null;
  available: boolean | null;
  options: {
    attributes?: { name: string; value: string }[];
    stock: number | null;
    image: string;
  }[];
  media: { type: "image" | "video"; url: string }[];
  warnings: string[];
};

type ImportItem = {
  id: string;
  url: string;
  status: "ready" | "duplicate" | "out_of_stock" | "error" | "imported";
  error?: string;
  duplicateReason?: string;
  selected: boolean;
  preview?: PreviewData;
  buyPrice: number | null;
  sellPrice: number | null;
  originalPrice: number;
  importedProductId?: string;
  copiedMediaCount?: number;
};

type EditedItem = {
  selected: boolean;
  name: string;
  category: string;
  brand: string;
  description: string;
  details: string;
  price: number;
  original: number;
  stock: number;
  expanded: boolean;
};

type ImportJob = {
  id: string;
  createdAt: number;
  updatedAt: number;
  mode: "single" | "bulk" | "category" | "trending";
  input: string;
  limit: number;
  pricing: PricingRule & { categoryRules?: Record<string, PricingRule> };
  options: ImportOptions;
  status: "previewing" | "ready" | "importing" | "completed" | "failed";
  progress: {
    total: number;
    processed: number;
    imported: number;
    duplicates: number;
    failed: number;
  };
  items?: ImportItem[];
  errors: string[];
};

type SyncResult = {
  checked: number;
  changes: {
    id: string;
    name: string;
    oldCost: number | null;
    newCost: number | null;
    oldAvailable: boolean | null;
    newAvailable: boolean | null;
    stockUpdated: boolean;
  }[];
  errors: { id: string; name: string; error: string }[];
};

const defaultOptions: ImportOptions = {
  uploadMedia: true,
  multipleImages: true,
  importVideos: true,
  createCategory: true,
  skipDuplicates: true,
  saveAsDraft: false,
  markFeatured: true,
};

const TRENDING_PRODUCTS_URL =
  "https://resellkori.com/best-trendy-products-to-resell/";

function calcPrice(
  buyPrice: number | null,
  category: string,
  rule: PricingRule,
  categoryRules: { category: string; type: PricingRule["type"]; value: number }[],
) {
  if (buyPrice === null || buyPrice <= 0) return null;
  const override = categoryRules.find(
    (r) => r.category.trim().toLowerCase() === category.trim().toLowerCase(),
  );
  const active = override ? { type: override.type, value: override.value } : rule;
  if (active.type === "manual") return Math.ceil(buyPrice);
  if (active.type === "fixed") return Math.ceil(buyPrice + active.value);
  return Math.ceil(buyPrice * (1 + active.value / 100));
}

function statusBadge(status: ImportItem["status"]) {
  const map = {
    ready: { label: "Ready", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    duplicate: { label: "Duplicate", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    out_of_stock: { label: "Out of stock", cls: "bg-rose-50 text-rose-700 border-rose-200" },
    error: { label: "Failed", cls: "bg-red-50 text-red-700 border-red-200" },
    imported: { label: "Imported", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  };
  const info = map[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${info.cls}`}>
      {info.label}
    </span>
  );
}

export function ImportProducts({
  reload,
  notify,
}: {
  reload: () => Promise<void>;
  notify: (msg: string) => void;
}) {
  const [mode, setMode] = useState<"single" | "bulk" | "category" | "trending">("category");
  const [input, setInput] = useState("");
  const [limit, setLimit] = useState(20);
  const [profitType, setProfitType] = useState<PricingRule["type"]>("percentage");
  const [profitValue, setProfitValue] = useState(30);
  const [categoryRules, setCategoryRules] = useState<
    { category: string; type: PricingRule["type"]; value: number }[]
  >([]);
  const [options, setOptions] = useState<ImportOptions>(defaultOptions);

  const [statusMeta, setStatusMeta] = useState<{
    cloudinaryConfigured: boolean;
    resellKoriConfigured: boolean;
    importedProductCount: number;
  } | null>(null);
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [activeJob, setActiveJob] = useState<ImportJob | null>(null);
  const [edits, setEdits] = useState<Record<string, EditedItem>>({});

  const [fetching, setFetching] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [applyStockReduction, setApplyStockReduction] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [cpsItemId, setCpsItemId] = useState<string | null>(null);
  const [preparingSeo, setPreparingSeo] = useState(false);

  function hydrateEdits(job: ImportJob) {
    const next: Record<string, EditedItem> = {};
    for (const item of job.items ?? []) {
      next[item.id] = {
        selected: item.selected,
        name: item.preview?.name || "",
        category: item.preview?.category || "General",
        brand: item.preview?.brand || "Kinboi",
        description: item.preview?.description || item.preview?.name || "",
        details: item.preview?.details || "",
        price: item.sellPrice ?? 0,
        original: item.originalPrice ?? 0,
        stock: item.preview?.stock ?? 0,
        expanded: false,
      };
    }
    setEdits(next);
  }

  async function loadJobs() {
    try {
      const data = await api("importJobs", {});
      setJobs(data.jobs || []);
      setStatusMeta({
        cloudinaryConfigured: Boolean(data.cloudinaryConfigured),
        resellKoriConfigured: Boolean(data.resellKoriConfigured),
        importedProductCount: Number(data.importedProductCount || 0),
      });
      if (!data.cloudinaryConfigured) {
        setOptions((prev) => ({ ...prev, uploadMedia: false }));
      }
    } catch (e) {
      notify((e as Error).message);
    }
  }

  useEffect(() => {
    loadJobs();
  }, []);

  async function handlePreview(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) {
      notify("Enter a ResellKori product or category URL");
      return;
    }
    setFetching(true);
    try {
      const ruleMap: Record<string, PricingRule> = {};
      for (const r of categoryRules) {
        if (r.category.trim()) {
          ruleMap[r.category.trim()] = { type: r.type, value: Number(r.value) || 0 };
        }
      }
      const job: ImportJob = await api("importPreview", {
        mode,
        input: input.trim(),
        limit: Math.max(1, Math.min(100, Number(limit) || 20)),
        pricing: {
          type: profitType,
          value: Number(profitValue) || 0,
          categoryRules: Object.keys(ruleMap).length ? ruleMap : undefined,
        },
        options,
      });
      setActiveJob(job);
      hydrateEdits(job);
      await loadJobs();
      notify(`Fetched ${job.progress.total} product(s) for preview`);
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setFetching(false);
    }
  }

  function applyPricingToPreview() {
    if (!activeJob?.items?.length) return;
    setEdits((prev) => {
      const next = { ...prev };
      for (const item of activeJob.items!) {
        const current = next[item.id];
        if (!current || item.status === "imported") continue;
        const recalculated = calcPrice(
          item.buyPrice,
          current.category,
          { type: profitType, value: Number(profitValue) || 0 },
          categoryRules,
        );
        if (recalculated !== null) {
          next[item.id] = {
            ...current,
            price: recalculated,
            original:
              item.preview?.suggested && item.preview.suggested > recalculated
                ? Math.ceil(item.preview.suggested)
                : 0,
          };
        }
      }
      return next;
    });
    notify("Prices recalculated for preview");
  }

  async function handleCommit() {
    if (!activeJob?.items?.length) return;
    const selectedItems = activeJob.items
      .filter((item) => edits[item.id]?.selected && item.status !== "imported" && item.preview)
      .map((item) => {
        const ed = edits[item.id];
        const mappedOptions = item.preview?.options?.length
          ? item.preview.options.map((opt) => ({
              attributes: opt.attributes,
              kind: "",
              color: "",
              size: "",
              stock: opt.stock ?? 0,
              image: opt.image || "",
            }))
          : undefined;
        return {
          id: item.id,
          name: ed.name.trim(),
          category: ed.category.trim(),
          brand: ed.brand.trim() || "Kinboi",
          description: ed.description.trim() || ed.name.trim(),
          details: ed.details.trim(),
          price: Math.max(1, Math.round(Number(ed.price) || 0)),
          original: Math.max(0, Math.round(Number(ed.original) || 0)),
          stock: Math.max(0, Math.round(Number(ed.stock) || 0)),
          options: mappedOptions,
        };
      });

    if (!selectedItems.length) {
      notify("Select at least one ready product to import");
      return;
    }

    setCommitting(true);
    try {
      const updated: ImportJob = await api("importCommit", {
        jobId: activeJob.id,
        items: selectedItems,
        options,
      });
      setActiveJob(updated);
      hydrateEdits(updated);
      await Promise.all([reload(), loadJobs()]);
      notify(
        `Import finished: ${updated.progress.imported} imported, ${updated.progress.duplicates} skipped, ${updated.progress.failed} failed`,
      );
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setCommitting(false);
    }
  }

  async function handleRetryFailed() {
    if (!activeJob) return;
    setRetrying(true);
    try {
      const updated: ImportJob = await api("importRetry", { jobId: activeJob.id });
      setActiveJob(updated);
      hydrateEdits(updated);
      await loadJobs();
      notify("Retried failed items");
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setRetrying(false);
    }
  }

  async function openJob(id: string) {
    try {
      const job: ImportJob = await api("importJob", { id });
      setActiveJob(job);
      hydrateEdits(job);
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function removeJob(id: string) {
    try {
      await api("importDeleteJob", { id });
      if (activeJob?.id === id) {
        setActiveJob(null);
        setEdits({});
      }
      await loadJobs();
      notify("Import history removed");
    } catch (err) {
      notify((err as Error).message);
    }
  }

  async function handleSync() {
    setSyncing(true);
    try {
      const res: SyncResult = await api("importSync", { applyStockReduction });
      setSyncResult(res);
      await reload();
      notify(`Checked ${res.checked} imported product(s), ${res.changes.length} change(s)`);
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setSyncing(false);
    }
  }

  async function handlePrepareSeoAeo() {
    setPreparingSeo(true);
    try {
      const result = await api("importSeoAeo", {});
      await reload();
      notify(
        `SEO/AEO prepared for ${result.updated} imported products; ${result.active} are published.`,
      );
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setPreparingSeo(false);
    }
  }

  function openGoogleIndexing() {
    const host = window.location.hostname.replace(/^www\./, "");
    const property = `sc-domain:${host}`;
    const url = `https://search.google.com/search-console/sitemaps?resource_id=${encodeURIComponent(property)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  const readyItems = (activeJob?.items ?? []).filter(
    (i) => i.status !== "imported" && i.preview,
  );
  const selectedCount = (activeJob?.items ?? []).filter(
    (i) => edits[i.id]?.selected && i.status !== "imported" && i.preview,
  ).length;
  const failedCount = (activeJob?.items ?? []).filter((i) => i.status === "error").length;

  return (
    <div className="space-y-5">
      {statusMeta && (!statusMeta.resellKoriConfigured || !statusMeta.cloudinaryConfigured) && (
        <div className="panel border-amber-200 bg-amber-50 text-amber-900 text-sm space-y-1">
          {!statusMeta.resellKoriConfigured && (
            <p className="flex items-center gap-2">
              <AlertTriangle size={16} />
              Set <code>RESELLKORI_PHONE</code> and <code>RESELLKORI_PASSWORD</code> in backend env for wholesale prices.
            </p>
          )}
          {!statusMeta.cloudinaryConfigured && (
            <p className="flex items-center gap-2">
              <AlertTriangle size={16} />
              Cloudinary is not configured. Media will link directly unless <code>CLOUDINARY_*</code> env vars are set.
            </p>
          )}
        </div>
      )}

      <form onSubmit={handlePreview} className="panel space-y-4">
        <div className="row flex-wrap">
          <div>
            <h2>Import Products from ResellKori</h2>
            <p className="text-sm text-slate-500">
              Preview products, review wholesale cost &amp; selling price, then import selected items into Kinboi.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <label className="grid gap-1 text-sm font-medium">
            Source
            <select value="resellkori" disabled>
              <option value="resellkori">ResellKori</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Import Type
            <select
              value={mode}
              onChange={(e) => {
                const nextMode = e.target.value as typeof mode;
                setMode(nextMode);
                setInput((current) =>
                  nextMode === "trending"
                    ? TRENDING_PRODUCTS_URL
                    : current === TRENDING_PRODUCTS_URL
                      ? ""
                      : current,
                );
              }}
            >
              <option value="single">Single Product URL</option>
              <option value="bulk">Bulk URLs (multiple lines)</option>
              <option value="category">Category Import</option>
              <option value="trending">Fetch Trend Products</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Quantity (1–100)
            <input
              type="number"
              min={1}
              max={100}
              value={limit}
              disabled={mode === "single"}
              onChange={(e) => setLimit(Number(e.target.value))}
            />
          </label>
        </div>

        {mode === "trending" ? (
          <div className="rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-slate-700">
            Fetch the latest products from ResellKori’s trend list: {" "}
            <a
              href={TRENDING_PRODUCTS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-orange-700 underline"
            >
              Open trend products
            </a>
          </div>
        ) : (
          <label className="grid gap-1 text-sm font-medium">
            {mode === "single"
              ? "ResellKori Product URL"
              : mode === "category"
                ? "ResellKori Category URL"
                : "Product URLs (one per line)"}
            {mode === "bulk" ? (
              <textarea
                rows={4}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={"https://resellkori.com/product/example-one/\nhttps://resellkori.com/product/example-two/"}
              />
            ) : (
              <input
                type="url"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === "category"
                    ? "https://resellkori.com/product-category/electronics/"
                    : "https://resellkori.com/product/example-product/"
                }
              />
            )}
          </label>
        )}

        <div className="grid md:grid-cols-3 gap-4 items-end">
          <label className="grid gap-1 text-sm font-medium">
            Profit Type
            <select
              value={profitType}
              onChange={(e) => setProfitType(e.target.value as PricingRule["type"])}
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (৳)</option>
              <option value="manual">Manual Price</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {profitType === "percentage"
              ? "Profit Percentage (%)"
              : profitType === "fixed"
                ? "Profit Amount (৳)"
                : "Default Margin (manual)"}
            <input
              type="number"
              min={0}
              max={100000}
              disabled={profitType === "manual"}
              value={profitValue}
              onChange={(e) => setProfitValue(Number(e.target.value))}
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              className="secondary"
              onClick={() =>
                setCategoryRules((prev) => [
                  ...prev,
                  { category: "", type: "percentage", value: 25 },
                ])
              }
            >
              + Category rule
            </button>
            {activeJob?.items?.length ? (
              <button
                type="button"
                className="secondary"
                onClick={applyPricingToPreview}
              >
                Recalc prices
              </button>
            ) : null}
          </div>
        </div>

        {categoryRules.length > 0 && (
          <div className="grid gap-2 rounded-xl border border-slate-200 p-3 bg-slate-50">
            <small className="font-semibold text-slate-600">
              Category pricing overrides (take precedence over default)
            </small>
            {categoryRules.map((rule, idx) => (
              <div key={idx} className="grid sm:grid-cols-4 gap-2 items-center">
                <input
                  placeholder="Category (e.g. Electronics)"
                  value={rule.category}
                  onChange={(e) =>
                    setCategoryRules((prev) =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, category: e.target.value } : r,
                      ),
                    )
                  }
                />
                <select
                  value={rule.type}
                  onChange={(e) =>
                    setCategoryRules((prev) =>
                      prev.map((r, i) =>
                        i === idx
                          ? { ...r, type: e.target.value as PricingRule["type"] }
                          : r,
                      ),
                    )
                  }
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed (৳)</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={rule.value}
                  onChange={(e) =>
                    setCategoryRules((prev) =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, value: Number(e.target.value) } : r,
                      ),
                    )
                  }
                />
                <button
                  type="button"
                  className="secondary text-red-600"
                  onClick={() =>
                    setCategoryRules((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-sm">
          {(
            [
              ["uploadMedia", "Upload images to Cloudinary"],
              ["multipleImages", "Import multiple images"],
              ["importVideos", "Import videos"],
              ["createCategory", "Auto-create missing category"],
              ["skipDuplicates", "Skip duplicate products"],
              ["saveAsDraft", "Save as draft (hidden)"],
              ["markFeatured", "Mark as featured"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={options[key]}
                disabled={key === "uploadMedia" && statusMeta?.cloudinaryConfigured === false}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, [key]: e.target.checked }))
                }
              />
              {label}
            </label>
          ))}
        </div>

        <div className="flex gap-3 flex-wrap">
          <button type="submit" className="primary" disabled={fetching}>
            {fetching ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            {fetching
              ? mode === "trending"
                ? "Fetching trend products…"
                : "Fetching from ResellKori…"
              : mode === "trending"
                ? "Fetch Trend Products"
                : "Fetch Products"}
          </button>
        </div>
      </form>

      {activeJob && (
        <div className="panel space-y-4">
          <div className="row flex-wrap">
            <div>
              <h2>Preview &amp; Edit</h2>
              <p className="text-xs text-slate-500">
                Total: <b>{activeJob.progress.total}</b> · Imported:{" "}
                <b className="text-blue-700">{activeJob.progress.imported}</b> · Duplicates:{" "}
                <b className="text-amber-700">{activeJob.progress.duplicates}</b> · Failed:{" "}
                <b className="text-red-700">{activeJob.progress.failed}</b>
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  setEdits((prev) => {
                    const next = { ...prev };
                    const shouldSelect = readyItems.some(
                      (i) => !next[i.id]?.selected && i.status === "ready",
                    );
                    for (const item of readyItems) {
                      if (next[item.id]) {
                        next[item.id] = {
                          ...next[item.id],
                          selected:
                            shouldSelect &&
                            (item.status === "ready" || !options.skipDuplicates),
                        };
                      }
                    }
                    return next;
                  })
                }
              >
                Toggle Ready
              </button>
              {failedCount > 0 && (
                <button
                  type="button"
                  className="secondary"
                  disabled={retrying}
                  onClick={handleRetryFailed}
                >
                  {retrying ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
                  Retry Failed ({failedCount})
                </button>
              )}
              <button
                type="button"
                className="primary"
                disabled={committing || selectedCount === 0}
                onClick={handleCommit}
              >
                {committing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                {committing
                  ? "Importing products…"
                  : `Import Selected (${selectedCount})`}
              </button>
            </div>
          </div>

          {activeJob.errors?.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 space-y-1">
              {activeJob.errors.map((err, i) => (
                <p key={i}>{err}</p>
              ))}
            </div>
          )}

          <div className="divide-y">
            {(activeJob.items ?? []).map((item) => {
              const ed = edits[item.id];
              const thumb = item.preview?.media?.find((m) => m.type === "image")?.url;
              return (
                <div key={item.id} className="py-3 space-y-3">
                  <div className="flex gap-3 items-start flex-wrap">
                    <input
                      type="checkbox"
                      className="mt-2"
                      checked={Boolean(ed?.selected)}
                      disabled={item.status === "imported" || !item.preview}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [item.id]: { ...prev[item.id], selected: e.target.checked },
                        }))
                      }
                    />
                    {thumb ? (
                      <img
                        src={thumb}
                        alt=""
                        className="w-14 h-14 object-contain rounded border bg-white shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded border bg-slate-100 shrink-0 flex items-center justify-center text-xs text-slate-400">
                        No img
                      </div>
                    )}

                    <div className="flex-1 min-w-52 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {statusBadge(item.status)}
                        <span className="text-xs text-slate-500">
                          {item.preview?.media?.length || 0} media
                        </span>
                        {item.preview?.sku && (
                          <span className="text-xs text-slate-500">
                            SKU: {item.preview.sku}
                          </span>
                        )}
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 inline-flex items-center gap-1"
                        >
                          Source <ExternalLink size={12} />
                        </a>
                      </div>

                      {item.preview && ed ? (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          <input
                            className="sm:col-span-2 text-sm"
                            value={ed.name}
                            disabled={item.status === "imported"}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [item.id]: { ...prev[item.id], name: e.target.value },
                              }))
                            }
                            placeholder="Product title"
                          />
                          <input
                            className="text-sm"
                            value={ed.category}
                            disabled={item.status === "imported"}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [item.id]: { ...prev[item.id], category: e.target.value },
                              }))
                            }
                            placeholder="Category"
                          />
                          <input
                            className="text-sm"
                            type="number"
                            min={0}
                            disabled={item.status === "imported"}
                            value={ed.stock}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ...prev[item.id],
                                  stock: Number(e.target.value),
                                },
                              }))
                            }
                            placeholder="Stock"
                          />
                        </div>
                      ) : (
                        <p className="text-sm text-slate-700 break-all">{item.url}</p>
                      )}

                      <div className="flex gap-4 text-xs flex-wrap items-center">
                        <span>
                          Buy (admin only):{" "}
                          <b>{item.buyPrice !== null ? money(item.buyPrice) : "Unknown"}</b>
                        </span>
                        {item.preview?.suggested ? (
                          <span>
                            Market: <b>{money(item.preview.suggested)}</b>
                          </span>
                        ) : null}
                        {ed && item.preview && (
                          <label className="inline-flex items-center gap-1.5">
                            Sell ৳:
                            <input
                              type="number"
                              min={1}
                              className="w-24 py-1 px-2 text-xs"
                              disabled={item.status === "imported"}
                              value={ed.price}
                              onChange={(e) =>
                                setEdits((prev) => ({
                                  ...prev,
                                  [item.id]: {
                                    ...prev[item.id],
                                    price: Number(e.target.value),
                                  },
                                }))
                              }
                            />
                          </label>
                        )}
                        {ed && item.buyPrice !== null && ed.price > 0 && (
                          <span className={ed.price > item.buyPrice ? "text-emerald-700 font-semibold" : "text-red-700 font-semibold"}>
                            Profit: {money(ed.price - item.buyPrice)}
                          </span>
                        )}
                        {item.duplicateReason && (
                          <span className="text-amber-700">{item.duplicateReason}</span>
                        )}
                        {item.error && (
                          <span className="text-red-600 inline-flex items-center gap-1">
                            <XCircle size={13} /> {item.error}
                          </span>
                        )}
                        {item.preview && (
                          <>
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 text-indigo-700 font-semibold underline"
                              onClick={() => setCpsItemId(item.id)}
                            >
                              <Calculator size={12} /> CPS
                            </button>
                            <button
                              type="button"
                              className="text-blue-600 underline"
                              onClick={() =>
                                setEdits((prev) => ({
                                  ...prev,
                                  [item.id]: {
                                    ...prev[item.id],
                                    expanded: !prev[item.id].expanded,
                                  },
                                }))
                              }
                            >
                              {ed?.expanded ? "Hide details" : "Edit details"}
                            </button>
                          </>
                        )}
                      </div>

                      {item.preview?.warnings?.length ? (
                        <div className="text-xs text-amber-700">
                          {item.preview.warnings.join(" · ")}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {ed?.expanded && item.preview && (
                    <div className="ml-7 grid gap-2 rounded-lg border bg-slate-50 p-3 text-sm">
                      <div className="grid sm:grid-cols-2 gap-2">
                        <label className="grid gap-1 text-xs font-medium">
                          Brand
                          <input
                            value={ed.brand}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [item.id]: { ...prev[item.id], brand: e.target.value },
                              }))
                            }
                          />
                        </label>
                        <label className="grid gap-1 text-xs font-medium">
                          Original / List price (0 for none)
                          <input
                            type="number"
                            min={0}
                            value={ed.original}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ...prev[item.id],
                                  original: Number(e.target.value),
                                },
                              }))
                            }
                          />
                        </label>
                      </div>
                      <label className="grid gap-1 text-xs font-medium">
                        Description
                        <textarea
                          rows={3}
                          value={ed.description}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [item.id]: {
                                ...prev[item.id],
                                description: e.target.value,
                              },
                            }))
                          }
                        />
                      </label>
                      <label className="grid gap-1 text-xs font-medium">
                        Full Details
                        <textarea
                          rows={3}
                          value={ed.details}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [item.id]: { ...prev[item.id], details: e.target.value },
                            }))
                          }
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="panel space-y-3">
        <div>
          <h2>SEO / AEO &amp; Google</h2>
          <p className="text-sm text-slate-500">
            Prepare search metadata and factual product FAQs for imported ResellKori products. Google crawling is managed through your verified Search Console property; indexing and ranking are not guaranteed.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <button
            type="button"
            className="primary"
            disabled={preparingSeo || !statusMeta?.importedProductCount}
            onClick={handlePrepareSeoAeo}
          >
            {preparingSeo ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Sparkles size={16} />
            )}
            {preparingSeo ? "Preparing…" : "Prepare SEO / AEO"}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={openGoogleIndexing}
          >
            <SearchCheck size={16} /> Google Index / Sitemap
          </button>
        </div>
        <p className="text-xs text-slate-500">
          The Google button opens Search Console for this domain. Sign in with Google in that tab—no Google password or API key is stored here—then submit <span className="font-medium">/sitemap.xml</span> once. New active products are included in the sitemap automatically; drafts stay hidden. Google decides when to crawl and index them.
        </p>
      </div>

      <div className="panel space-y-3">
        <div className="row flex-wrap">
          <div>
            <h2>Supplier Sync</h2>
            <p className="text-sm text-slate-500">
              {statusMeta?.importedProductCount || 0} imported ResellKori product(s) tracked. Checks cost &amp; availability without silently changing your selling prices or descriptions.
            </p>
          </div>
          <div className="flex gap-3 items-center flex-wrap">
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={applyStockReduction}
                onChange={(e) => setApplyStockReduction(e.target.checked)}
              />
              Set stock to 0 if supplier is out of stock
            </label>
            <button
              type="button"
              className="secondary"
              disabled={syncing || !statusMeta?.importedProductCount}
              onClick={handleSync}
            >
              {syncing ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
              {syncing ? "Checking…" : "Check Updates"}
            </button>
          </div>
        </div>

        {syncResult && (
          <div className="text-sm space-y-2 border-t pt-3">
            <p>
              Checked <b>{syncResult.checked}</b> product(s) · Changes:{" "}
              <b>{syncResult.changes.length}</b> · Errors:{" "}
              <b>{syncResult.errors.length}</b>
            </p>
            {syncResult.changes.map((c) => (
              <div key={c.id} className="text-xs rounded border p-2 bg-slate-50">
                <b>{c.name}</b> — Cost: {c.oldCost ?? "?"} → {c.newCost ?? "?"} · Available:{" "}
                {String(c.oldAvailable)} → {String(c.newAvailable)}
                {c.stockUpdated ? " · Stock set to 0" : ""}
              </div>
            ))}
            {syncResult.errors.map((e) => (
              <div key={e.id} className="text-xs text-red-700">
                {e.name}: {e.error}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel space-y-3">
        <h2>Import History</h2>
        {!jobs.length ? (
          <p className="text-sm text-slate-500">No import jobs yet.</p>
        ) : (
          <div className="divide-y">
            {jobs.map((job) => (
              <div key={job.id} className="row py-2.5 flex-wrap text-sm">
                <div className="flex-1 min-w-44">
                  <b className="capitalize">
                    {job.mode === "trending" ? "Trend products" : job.mode}
                  </b> · {job.status} ·{" "}
                  <span className="text-slate-500">
                    {new Date(job.createdAt).toLocaleString()}
                  </span>
                  <p className="text-xs text-slate-500 truncate max-w-md">
                    {job.input}
                  </p>
                </div>
                <span className="text-xs text-slate-600">
                  {job.progress.imported}/{job.progress.total} imported ·{" "}
                  {job.progress.duplicates} dup · {job.progress.failed} err
                </span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => openJob(job.id)}
                >
                  Open
                </button>
                <button
                  type="button"
                  className="secondary text-red-600"
                  aria-label="Delete job"
                  onClick={() => removeJob(job.id)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {cpsItemId && (() => {
        const item = activeJob?.items?.find((i) => i.id === cpsItemId);
        const ed = item ? edits[item.id] : undefined;
        if (!item || !ed) return null;
        return (
          <CpsCalculatorModal
            title={ed.name || item.preview?.name || item.url}
            initialPrice={ed.price}
            initialCost={item.buyPrice}
            onClose={() => setCpsItemId(null)}
            onApplyPrice={
              item.status === "imported"
                ? undefined
                : (price) => {
                    setEdits((prev) => ({
                      ...prev,
                      [item.id]: { ...prev[item.id], price },
                    }));
                    notify(`Preview price updated to ${money(price)}`);
                  }
            }
          />
        );
      })()}
    </div>
  );
}
