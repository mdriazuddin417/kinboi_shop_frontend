"use client";

import { Bell, BellRing, Download, Share, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerAppSW(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    return null;
  }
}

export async function showDeviceNotification(
  title: string,
  body: string,
  url = "/",
  urgent = false,
): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  try {
    const reg =
      (await navigator.serviceWorker?.ready.catch(() => null)) ||
      (await registerAppSW());
    if (reg) {
      await reg.showNotification(title, {
        body,
        icon: "/app-192.png",
        badge: "/app-64.png",
        tag: urgent ? `order-${Date.now()}` : "kinboi-local",
        requireInteraction: urgent,
        data: { url },
      });
      return true;
    }
    new Notification(title, { body, icon: "/app-192.png" });
    return true;
  } catch {
    return false;
  }
}

export function playOrderChime(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [660, 880, 1046];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.12;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.28);
    });
  } catch {
    // Browser autoplay policy may block chime until user interacts.
  }
}

export async function subscribeDevicePush(
  role: "admin" | "customer",
  vapidPublicKey: string,
): Promise<{ ok: boolean; mode: "push" | "local" | "denied" | "error"; message: string }> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return {
      ok: false,
      mode: "error",
      message: "Notifications are not supported on this browser.",
    };
  }

  const permission =
    Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;

  if (permission !== "granted") {
    return {
      ok: false,
      mode: "denied",
      message: "Notification permission was denied in browser settings.",
    };
  }

  const reg = await registerAppSW();
  if (!reg || !("pushManager" in reg) || !vapidPublicKey) {
    return {
      ok: true,
      mode: "local",
      message:
        role === "admin"
          ? "Live browser alerts enabled while this tab/app is open. Add VAPID keys on the server for closed-app background push."
          : "Deal notifications enabled on this device.",
    };
  }

  try {
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }
    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, subscription: sub.toJSON() }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      return {
        ok: false,
        mode: "error",
        message: err.message || "Could not save push subscription.",
      };
    }
    return {
      ok: true,
      mode: "push",
      message:
        role === "admin"
          ? "Background order alerts active on this device!"
          : "Subscribed to deal & offer push alerts!",
    };
  } catch {
    return {
      ok: false,
      mode: "error",
      message: "Could not complete push subscription on this device.",
    };
  }
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    registerAppSW();
  }, []);
  return null;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (typeof navigator !== "undefined" && typeof navigator.onLine === "boolean") {
      setIsOnline(navigator.onLine);
    }
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  return isOnline;
}

export function OfflineIndicator({
  tr,
}: {
  tr: (en: string, bn: string) => string;
}) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="offlineBanner print:hidden" role="status">
      <span className="offlineDot" />
      {tr(
        "Offline mode — showing cached content.",
        "অফলাইন মোড — সংরক্ষিত তথ্য দেখানো হচ্ছে।",
      )}
    </div>
  );
}

export function PWAInstallButton({
  tr,
  compact = false,
}: {
  tr: (en: string, bn: string) => string;
  compact?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        className={compact ? "pwaTopBtn" : "secondary pwaFooterBtn"}
        onClick={install}
      >
        <Download size={14} />
        {tr("Install app", "অ্যাপ ইনস্টল")}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          className={compact ? "pwaTopBtn" : "secondary pwaFooterBtn"}
          onClick={() => setShowGuide(true)}
        >
          <Smartphone size={14} />
          {tr("Install app", "অ্যাপ ইনস্টল")}
        </button>
        {showGuide && (
          <div
            className="cmpModalBackdrop print:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={tr("Install on iPhone or iPad", "iPhone/iPad-এ ইনস্টল")}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGuide(false);
            }}
          >
            <div className="pwaGuideModal">
              <div className="row mb-3">
                <h3>{tr("Install Kinboi App", "Kinboi অ্যাপ ইনস্টল করুন")}</h3>
                <button
                  type="button"
                  aria-label={tr("Close", "বন্ধ করুন")}
                  onClick={() => setShowGuide(false)}
                >
                  <X size={18} />
                </button>
              </div>
              <ol>
                <li>
                  {tr("Tap the ", "Safari টুলবারে ")}
                  <strong>
                    <Share size={13} className="inline mx-1" />
                    Share
                  </strong>
                  {tr(" button in Safari.", " বাটনে ট্যাপ করুন।")}
                </li>
                <li>
                  {tr("Scroll down and tap ", "নিচে স্ক্রল করে ")}
                  <strong>Add to Home Screen</strong>
                  {tr(".", " সিলেক্ট করুন।")}
                </li>
                <li>
                  {tr(
                    "Open the app from your home screen to enable faster browsing and notifications.",
                    "হোম স্ক্রিন থেকে ওপেন করলেই দ্রুত ব্রাউজিং ও নোটিফিকেশন পাবেন।",
                  )}
                </li>
              </ol>
              <button
                type="button"
                className="primary w-full mt-4"
                onClick={() => setShowGuide(false)}
              >
                {tr("Got it", "বুঝেছি")}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function CustomerPushButton({
  tr,
  onNotify,
}: {
  tr: (en: string, bn: string) => string;
  onNotify: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    try {
      setSubscribed(
        localStorage.getItem("kinboiCustomerAlerts") === "1" &&
          typeof Notification !== "undefined" &&
          Notification.permission === "granted",
      );
    } catch {}
  }, []);

  async function toggleAlerts() {
    if (busy) return;
    setBusy(true);
    try {
      if (subscribed) {
        localStorage.removeItem("kinboiCustomerAlerts");
        setSubscribed(false);
        const reg = await navigator.serviceWorker?.ready.catch(() => null);
        const sub = await reg?.pushManager?.getSubscription().catch(() => null);
        if (sub) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          }).catch(() => {});
          await sub.unsubscribe().catch(() => {});
        }
        onNotify(tr("Deal alerts turned off", "অফার নোটিফিকেশন বন্ধ হয়েছে"));
        return;
      }

      const cfg = (await fetch("/api/push/config", { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => ({}))) as { vapidPublicKey?: string };

      const result = await subscribeDevicePush(
        "customer",
        cfg.vapidPublicKey || "",
      );
      if (result.ok) {
        localStorage.setItem("kinboiCustomerAlerts", "1");
        setSubscribed(true);
      }
      onNotify(
        result.ok
          ? tr("Deal alerts enabled!", "অফার নোটিফিকেশন চালু হয়েছে!")
          : result.message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={"pwaAlertBtn " + (subscribed ? "active" : "")}
      disabled={busy}
      onClick={toggleAlerts}
    >
      {subscribed ? <BellRing size={14} /> : <Bell size={14} />}
      {subscribed
        ? tr("Deal alerts on", "অ্যালার্ট চালু")
        : tr("Get deal alerts", "অফার অ্যালার্ট পান")}
    </button>
  );
}
