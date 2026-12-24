"use client";

import {
  Bell,
  BellRing,
  CheckCircle2,
  Send,
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  playOrderChime,
  showDeviceNotification,
  subscribeDevicePush,
} from "./pwa-install";

type PushConfigResponse = {
  pushConfigured: boolean;
  vapidPublicKey: string;
  telegramConfigured: boolean;
  counts: { total: number; admin: number; customer: number };
};

export function AdminAlerts({
  notify,
  soundEnabled,
  onToggleSound,
  liveAlertsEnabled,
  onToggleLiveAlerts,
}: {
  notify: (msg: string) => void;
  soundEnabled: boolean;
  onToggleSound: (on: boolean) => void;
  liveAlertsEnabled: boolean;
  onToggleLiveAlerts: (on: boolean) => void;
}) {
  const [cfg, setCfg] = useState<PushConfigResponse | null>(null);
  const [permission, setPermission] = useState<string>("default");
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [testingServer, setTestingServer] = useState(false);
  const [sendingDeal, setSendingDeal] = useState(false);
  const [dealTitle, setDealTitle] = useState("Flash Deal at Kinboi.shop!");
  const [dealBody, setDealBody] = useState("");
  const [dealUrl, setDealUrl] = useState("/#offers");

  async function loadConfig() {
    try {
      const res = await fetch("/api/push/config", { cache: "no-store" });
      if (res.ok) setCfg((await res.json()) as PushConfigResponse);
    } catch {
      setCfg(null);
    }
  }

  useEffect(() => {
    loadConfig();
    if (typeof window !== "undefined") {
      setPermission(
        "Notification" in window ? Notification.permission : "unsupported",
      );
      setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent));
      setIsStandalone(
        window.matchMedia("(display-mode: standalone)").matches ||
          (window.navigator as unknown as { standalone?: boolean }).standalone ===
            true,
      );
    }
  }, []);

  async function enableAdminDevice() {
    if (subscribing) return;
    setSubscribing(true);
    try {
      const result = await subscribeDevicePush(
        "admin",
        cfg?.vapidPublicKey || "",
      );
      setPermission(
        typeof Notification !== "undefined"
          ? Notification.permission
          : "unsupported",
      );
      if (result.ok) {
        onToggleLiveAlerts(true);
        await loadConfig();
      }
      notify(result.message);
    } finally {
      setSubscribing(false);
    }
  }

  async function testLocalNotification() {
    if (typeof Notification === "undefined") {
      notify("Browser notifications are not supported here.");
      return;
    }
    if (Notification.permission !== "granted") {
      const p = await Notification.requestPermission();
      setPermission(p);
      if (p !== "granted") {
        notify("Please allow notification permission first.");
        return;
      }
    }
    if (soundEnabled) playOrderChime();
    const ok = await showDeviceNotification(
      "New Order: KB-TEST1234",
      "Rahim · ৳1,850 · 2 item(s) · Inside Dhaka",
      "/#admin",
      true,
    );
    notify(
      ok
        ? "Test notification sent to this device!"
        : "Could not display notification on this device.",
    );
  }

  async function testServerAlerts() {
    if (testingServer) return;
    setTestingServer(true);
    try {
      const res = await fetch("/api/order-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          test: true,
          orderId: "KB-TEST01",
          customerName: "Test Customer",
          phone: "01700000000",
          address: "House 12, Road 4, Dhanmondi, Dhaka",
          total: 1490,
          zone: "inside",
          itemCount: 1,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        push?: { sent?: number; configured?: boolean };
        telegram?: { sent?: boolean; configured?: boolean; reason?: string };
        message?: string;
      };
      if (!res.ok) {
        notify(data.message || "Test alert failed");
        return;
      }
      const parts: string[] = [];
      if (data.push?.configured) parts.push(`Push sent: ${data.push.sent || 0}`);
      else parts.push("Push: VAPID keys unset");
      if (data.telegram?.configured) {
        parts.push(
          data.telegram.sent
            ? "Telegram: delivered!"
            : `Telegram: ${data.telegram.reason || "failed"}`,
        );
      } else {
        parts.push("Telegram: unset");
      }
      notify(parts.join(" · "));
    } finally {
      setTestingServer(false);
    }
  }

  async function sendCustomerDeal(e: React.FormEvent) {
    e.preventDefault();
    if (sendingDeal || !dealBody.trim()) return;
    setSendingDeal(true);
    try {
      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "customer",
          title: dealTitle.trim() || "Kinboi.shop",
          body: dealBody.trim(),
          url: dealUrl,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        configured?: boolean;
        sent?: number;
        failed?: number;
        message?: string;
      };
      if (!res.ok) {
        notify(data.message || "Could not send notification");
        return;
      }
      if (!data.configured) {
        notify("Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY on the server first.");
        return;
      }
      notify(
        `Sent to ${data.sent || 0} subscriber(s)${data.failed ? ` (${data.failed} failed)` : ""}`,
      );
      setDealBody("");
    } finally {
      setSendingDeal(false);
    }
  }

  return (
    <div className="mktGrid">
      <section className="panel space-y-5">
        <div className="row flex-wrap gap-3">
          <div>
            <h2 className="flex items-center gap-2">
              <BellRing size={20} className="text-[var(--blue)]" />
              Admin Mobile Order Alerts & PWA
            </h2>
            <small>
              Get alerted on your phone or desktop whenever a customer places a new order.
            </small>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="primary"
              disabled={subscribing}
              onClick={enableAdminDevice}
            >
              <Smartphone size={15} />
              {subscribing
                ? "Enabling…"
                : permission === "granted"
                  ? "Sync this device"
                  : "Enable order alerts"}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={testLocalNotification}
            >
              <Bell size={15} />
              Test notification
            </button>
          </div>
        </div>

        {isIOS && !isStandalone && (
          <div className="alertHint">
            <b>iPhone / iPad Tip:</b> Tap <b>Share → Add to Home Screen</b> first, open the installed Kinboi app, then tap <b>Enable order alerts</b> above to receive iOS push notifications.
          </div>
        )}

        <div className="mktChannelRow">
          <label className="mktSwitch">
            <input
              type="checkbox"
              checked={liveAlertsEnabled}
              onChange={(e) => onToggleLiveAlerts(e.target.checked)}
            />
            <span>
              <b>Live New-Order Alerts (works now)</b>
              <small>
                Fires a phone/desktop notification automatically when a new Pending order arrives
              </small>
            </span>
          </label>
          <label className="mktSwitch">
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => onToggleSound(e.target.checked)}
            />
            <span>
              <b className="flex items-center gap-1.5">
                {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                Order Chime Sound
              </b>
              <small>Plays a short chime whenever a new order enters the queue</small>
            </span>
          </label>
        </div>

        <div className="mktStatusGrid">
          <div
            className={
              "mktStatusCard " + (permission === "granted" ? "ok" : "warn")
            }
          >
            <span>This device permission</span>
            <b>
              {permission === "granted"
                ? "Allowed"
                : permission === "denied"
                  ? "Blocked in browser"
                  : "Not enabled yet"}
            </b>
          </div>
          <div
            className={
              "mktStatusCard " + (cfg?.pushConfigured ? "ok" : "warn")
            }
          >
            <span>Closed-App Web Push (VAPID)</span>
            <b>
              {cfg?.pushConfigured
                ? `Active (${cfg.counts.admin} admin · ${cfg.counts.customer} customer)`
                : "Set VAPID keys on server"}
            </b>
          </div>
          <div
            className={
              "mktStatusCard " + (cfg?.telegramConfigured ? "ok" : "")
            }
          >
            <span>Telegram Bot Order Alert</span>
            <b>
              {cfg?.telegramConfigured ? "Connected" : "Optional (unset)"}
            </b>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="secondary"
            disabled={testingServer}
            onClick={testServerAlerts}
          >
            <Send size={15} />
            {testingServer ? "Testing…" : "Test Push & Telegram Alert"}
          </button>
          <small>
            Works immediately when `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` or `VAPID_*` keys are set in server environment variables.
          </small>
        </div>
      </section>

      <section className="panel space-y-4">
        <div>
          <h2 className="flex items-center gap-2">
            <CheckCircle2 size={20} className="text-[var(--blue)]" />
            Send Deal Alert to Customers
          </h2>
          <small>
            Broadcast a flash sale, restock, or offer alert to subscribed customers ({cfg?.counts.customer || 0} active in this server session).
          </small>
        </div>

        <form className="grid gap-3 max-w-xl" onSubmit={sendCustomerDeal}>
          <label className="grid gap-1 text-sm font-semibold">
            Notification title
            <input
              value={dealTitle}
              maxLength={80}
              onChange={(e) => setDealTitle(e.target.value)}
              placeholder="Flash Deal at Kinboi.shop!"
              required
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Message
            <textarea
              value={dealBody}
              maxLength={220}
              onChange={(e) => setDealBody(e.target.value)}
              placeholder="Up to 35% off wireless earbuds & power banks today — Cash on Delivery!"
              required
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Open link when tapped
            <select
              value={dealUrl}
              onChange={(e) => setDealUrl(e.target.value)}
            >
              <option value="/#offers">Offers & Hot Deals (/#offers)</option>
              <option value="/#new">New Arrivals (/#new)</option>
              <option value="/#best">Best Sellers (/#best)</option>
              <option value="/#finder">Gadget Finder (/#finder)</option>
              <option value="/">Home Page (/)</option>
            </select>
          </label>
          <div>
            <button
              type="submit"
              className="primary"
              disabled={sendingDeal || !dealBody.trim()}
            >
              <Send size={15} />
              {sendingDeal ? "Sending…" : "Send push alert"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
