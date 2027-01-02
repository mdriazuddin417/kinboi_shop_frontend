"use client";

import {
  Activity,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Info,
  Megaphone,
  Rss,
  Send,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Product } from "../shared";
import { FacebookPageAdmin } from "./facebook-page-admin";
import {
  getMetaConfig,
  getMetaEventLog,
  META_EVENTS_LIST,
  saveMetaConfig,
  trackMetaEvent,
  type MetaEventLog,
  type MetaTrackingConfig,
} from "./meta-events";

type CapiStatus = {
  configured: boolean;
  pixelIdSet: boolean;
  pixelIdMasked: string;
  tokenSet: boolean;
  testEventCodeSet: boolean;
};

export function MarketingAdmin({
  products,
  notify,
}: {
  products: Product[];
  notify: (msg: string) => void;
}) {
  const [config, setConfig] = useState<MetaTrackingConfig>(getMetaConfig);
  const [capiStatus, setCapiStatus] = useState<CapiStatus | null>(null);
  const [eventLog, setEventLog] = useState<MetaEventLog[]>([]);
  const [copiedKey, setCopiedKey] = useState("");
  const [testing, setTesting] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    setConfig(getMetaConfig());
    setEventLog(getMetaEventLog());
    fetch("/api/meta-capi", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setCapiStatus(data as CapiStatus))
      .catch(() => setCapiStatus(null));
  }, []);

  const stats = useMemo(() => {
    const active = products.filter((p) => p.active);
    return {
      active: active.length,
      inStock: active.filter((p) => p.stock > 0).length,
      outOfStock: active.filter((p) => p.stock <= 0).length,
      onSale: active.filter((p) => p.original > p.price).length,
      missingImage: active.filter((p) => !p.image?.trim()).length,
      missingBrand: active.filter((p) => !p.brand?.trim()).length,
      missingDesc: active.filter(
        (p) => !(p.seoDescription || p.details || p.description || "").trim(),
      ).length,
    };
  }, [products]);

  const feedLinks = [
    {
      key: "xml-all",
      title: "Meta & Google XML Feed (All active)",
      path: "/feed.xml",
      desc: "Standard RSS 2.0 + Google Merchant namespace for Facebook/Instagram Commerce Manager & Google Merchant Center.",
      icon: Rss,
    },
    {
      key: "xml-stock",
      title: "In-Stock Only XML Feed",
      path: "/feed.xml?in_stock=1",
      desc: "Only includes products currently in stock so ad spend focuses on available gadgets.",
      icon: CheckCircle2,
    },
    {
      key: "csv-all",
      title: "Catalog CSV Export",
      path: "/feed.csv",
      desc: "Spreadsheet-ready product catalog for manual upload into Meta Commerce Manager or Excel audits.",
      icon: FileSpreadsheet,
    },
  ];

  async function copyUrl(key: string, path: string) {
    const full = `${origin || window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedKey(key);
      notify("Feed URL copied");
      setTimeout(() => setCopiedKey(""), 2000);
    } catch {
      notify("Could not copy URL");
    }
  }

  function updateConfig(next: MetaTrackingConfig) {
    setConfig(next);
    saveMetaConfig(next);
  }

  async function sendTestEvent() {
    if (testing) return;
    setTesting(true);
    try {
      const sample = products.find((p) => p.active);
      const entry = await trackMetaEvent(
        "ViewContent",
        {
          contentIds: sample ? [sample.id] : ["test-item"],
          contentName: sample?.name || "Test Gadget",
          contentCategory: sample?.category || "Gadgets",
          value: sample?.price || 1000,
          currency: "BDT",
          useTestMode: true,
        },
        { force: true },
      );
      setEventLog(getMetaEventLog());
      if (entry.status === "sent") {
        notify("Test event delivered to Meta CAPI");
      } else if (entry.status === "unconfigured") {
        notify("Set META_PIXEL_ID and META_CAPI_ACCESS_TOKEN on the server first");
      } else {
        notify(entry.detail || "Test event failed");
      }
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="mktGrid">
      <section className="panel space-y-5">
        <div className="row flex-wrap gap-3">
          <div>
            <h2 className="flex items-center gap-2">
              <Megaphone size={20} className="text-[var(--blue)]" />
              Catalog Feeds (Meta & Google Merchant)
            </h2>
            <small>
              Auto-generated live from your active product catalog—no manual re-exports needed.
            </small>
          </div>
        </div>

        <div className="mktStats">
          <div>
            <strong>{stats.active}</strong>
            <small>Active products</small>
          </div>
          <div>
            <strong>{stats.inStock}</strong>
            <small>In stock</small>
          </div>
          <div>
            <strong>{stats.outOfStock}</strong>
            <small>Out of stock</small>
          </div>
          <div>
            <strong>{stats.onSale}</strong>
            <small>On sale</small>
          </div>
        </div>

        <div className="mktFeedList">
          {feedLinks.map(({ key, title, path, desc, icon: Icon }) => {
            const fullUrl = `${origin}${path}`;
            return (
              <div key={key} className="mktFeedRow">
                <div className="mktFeedInfo">
                  <div className="flex items-center gap-2">
                    <Icon size={17} className="text-[var(--blue)] shrink-0" />
                    <b>{title}</b>
                  </div>
                  <p>{desc}</p>
                  <code>{fullUrl}</code>
                </div>
                <div className="mktFeedActions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => copyUrl(key, path)}
                  >
                    {copiedKey === key ? <Check size={15} /> : <Copy size={15} />}
                    {copiedKey === key ? "Copied" : "Copy URL"}
                  </button>
                  <a
                    className="secondary"
                    href={path}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {key === "csv-all" ? (
                      <>
                        <Download size={15} />
                        Download
                      </>
                    ) : (
                      <>
                        <ExternalLink size={15} />
                        Open
                      </>
                    )}
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mktHealth">
          <h3>
            <Info size={16} />
            Feed Readiness Check
          </h3>
          <ul>
            <li className={stats.missingImage ? "warn" : "ok"}>
              {stats.missingImage ? (
                <TriangleAlert size={15} />
              ) : (
                <CheckCircle2 size={15} />
              )}
              {stats.missingImage
                ? `${stats.missingImage} active product(s) missing an image URL`
                : "All active products have cover images"}
            </li>
            <li className={stats.missingBrand ? "warn" : "ok"}>
              {stats.missingBrand ? (
                <TriangleAlert size={15} />
              ) : (
                <CheckCircle2 size={15} />
              )}
              {stats.missingBrand
                ? `${stats.missingBrand} product(s) have no brand (feed uses store brand fallback)`
                : "All active products have brand names"}
            </li>
            <li className={stats.missingDesc ? "warn" : "ok"}>
              {stats.missingDesc ? (
                <TriangleAlert size={15} />
              ) : (
                <CheckCircle2 size={15} />
              )}
              {stats.missingDesc
                ? `${stats.missingDesc} product(s) missing description (feed uses title fallback)`
                : "All active products have descriptions"}
            </li>
          </ul>
          <details className="mktGuide">
            <summary>How to connect to Facebook / Instagram Shop & Google Merchant</summary>
            <ol>
              <li>
                <b>Meta Commerce Manager:</b> Go to Catalog → Data sources → Add items → Data feed → Scheduled feed, then paste <code>{origin}/feed.xml</code>.
              </li>
              <li>
                <b>Google Merchant Center:</b> Go to Products → Feeds → Add product source → Add products from a file → Scheduled fetch, then paste <code>{origin}/feed.xml</code>.
              </li>
              <li>
                Set your real HTTPS <code>SITE_URL</code> in server environment variables so every product link in the feed uses your live domain.
              </li>
            </ol>
          </details>
        </div>
      </section>

      <FacebookPageAdmin products={products} notify={notify} />

      <section className="panel space-y-5">
        <div className="row flex-wrap gap-3">
          <div>
            <h2 className="flex items-center gap-2">
              <ShieldCheck size={20} className="text-[var(--blue)]" />
              Meta Pixel & Conversion API (CAPI) Controls
            </h2>
            <small>
              Tokens stay strictly on the server via environment variables; toggle which events fire below.
            </small>
          </div>
          <button
            type="button"
            className="primary"
            disabled={testing}
            onClick={sendTestEvent}
          >
            <Send size={15} />
            {testing ? "Sending…" : "Send test event"}
          </button>
        </div>

        <div className="mktStatusGrid">
          <div className={"mktStatusCard " + (capiStatus?.pixelIdSet ? "ok" : "warn")}>
            <span>META_PIXEL_ID</span>
            <b>
              {capiStatus?.pixelIdSet
                ? `Configured (${capiStatus.pixelIdMasked})`
                : "Not set"}
            </b>
          </div>
          <div className={"mktStatusCard " + (capiStatus?.tokenSet ? "ok" : "warn")}>
            <span>META_CAPI_ACCESS_TOKEN</span>
            <b>{capiStatus?.tokenSet ? "Configured on server" : "Not set"}</b>
          </div>
          <div className={"mktStatusCard " + (capiStatus?.testEventCodeSet ? "ok" : "")}>
            <span>META_TEST_EVENT_CODE</span>
            <b>
              {capiStatus?.testEventCodeSet ? "Test mode active" : "Optional (unset)"}
            </b>
          </div>
        </div>

        <div className="mktChannelRow">
          <label className="mktSwitch">
            <input
              type="checkbox"
              checked={config.pixelEnabled}
              onChange={(e) =>
                updateConfig({ ...config, pixelEnabled: e.target.checked })
              }
            />
            <span>
              <b>Browser Pixel (fbq)</b>
              <small>Deduplicates events with CAPI using shared event IDs</small>
            </span>
          </label>
          <label className="mktSwitch">
            <input
              type="checkbox"
              checked={config.capiEnabled}
              onChange={(e) =>
                updateConfig({ ...config, capiEnabled: e.target.checked })
              }
            />
            <span>
              <b>Server-Side CAPI</b>
              <small>Sends SHA-256 hashed customer data from /api/meta-capi</small>
            </span>
          </label>
        </div>

        <div>
          <h3 className="font-bold text-sm mb-3">Active Event Triggers</h3>
          <div className="mktEventGrid">
            {META_EVENTS_LIST.map(({ key, label, desc }) => (
              <label key={key} className="mktEventCard">
                <input
                  type="checkbox"
                  checked={config.events[key]}
                  onChange={(e) =>
                    updateConfig({
                      ...config,
                      events: { ...config.events, [key]: e.target.checked },
                    })
                  }
                />
                <span>
                  <b>{label}</b>
                  <small>{desc}</small>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="mktLogBox">
          <div className="row mb-2">
            <h3 className="flex items-center gap-2 font-bold text-sm">
              <Activity size={16} />
              Recent Event Log (this session)
            </h3>
            <button
              type="button"
              className="link text-xs"
              onClick={() => setEventLog(getMetaEventLog())}
            >
              Refresh log
            </button>
          </div>
          {eventLog.length ? (
            <div className="mktLogList">
              {eventLog.map((entry) => (
                <div key={entry.id} className="mktLogRow">
                  <b>{entry.eventName}</b>
                  <span className={"mktBadge " + entry.status}>
                    {entry.status.replace("_", " ")}
                  </span>
                  <small className="truncate">{entry.detail}</small>
                  <time>
                    {new Date(entry.at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </time>
                </div>
              ))}
            </div>
          ) : (
            <small>
              No events logged in this browser session yet. Browse a product or click &ldquo;Send test event&rdquo;.
            </small>
          )}
        </div>
      </section>
    </div>
  );
}
