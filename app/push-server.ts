import type { NextRequest } from "next/server";
import webpush from "web-push";
import { apiCandidates } from "./data";

export type PushRole = "admin" | "customer";

export type StoredSubscription = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  role: PushRole;
  createdAt: number;
};

export type PushMessage = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  urgent?: boolean;
};

const ALLOWED_PUSH_HOSTS = [
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
  "wns.windows.com",
  "push.services.mozilla.com",
];

const globalStore = globalThis as typeof globalThis & {
  __kinboiPushSubs?: Map<string, StoredSubscription>;
};

export function getSubscriptionsMap(): Map<string, StoredSubscription> {
  if (!globalStore.__kinboiPushSubs) {
    globalStore.__kinboiPushSubs = new Map();
  }
  return globalStore.__kinboiPushSubs;
}

export function getPushEnv() {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || "").trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subject =
    (process.env.VAPID_SUBJECT || "mailto:admin@kinboi.shop").trim();
  const telegramToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const telegramChatId = (process.env.TELEGRAM_CHAT_ID || "").trim();
  return {
    publicKey,
    privateKey,
    subject,
    pushConfigured: Boolean(publicKey && privateKey),
    telegramToken,
    telegramChatId,
    telegramConfigured: Boolean(telegramToken && telegramChatId),
  };
}

export function isSameOrigin(req: NextRequest): boolean {
  const originHeader = req.headers.get("origin");
  if (!originHeader) return true;
  const hostHeader = (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (!hostHeader) return false;
  try {
    return new URL(originHeader).host.toLowerCase() === hostHeader;
  } catch {
    return false;
  }
}

export function isAllowedPushEndpoint(raw: unknown): raw is string {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 600) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_PUSH_HOSTS.some(
      (allowed) => host === allowed || host.endsWith("." + allowed),
    );
  } catch {
    return false;
  }
}

export async function verifyAdminCookie(req: NextRequest): Promise<boolean> {
  const cookie = req.headers.get("cookie");
  if (!cookie) return false;
  for (const baseUrl of apiCandidates()) {
    try {
      const target = new URL("/api", baseUrl);
      const res = await fetch(target, {
        headers: { cookie, accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as { user?: { admin?: boolean } };
      return Boolean(data?.user?.admin === true);
    } catch {
      // Try next backend candidate.
    }
  }
  return false;
}

export async function dispatchWebPush(
  targetRole: PushRole | "all",
  payload: PushMessage,
): Promise<{ sent: number; failed: number; removed: number; configured: boolean }> {
  const env = getPushEnv();
  if (!env.pushConfigured) {
    return { sent: 0, failed: 0, removed: 0, configured: false };
  }

  webpush.setVapidDetails(env.subject, env.publicKey, env.privateKey);
  const subs = getSubscriptionsMap();
  const targets = Array.from(subs.values()).filter(
    (entry) => targetRole === "all" || entry.role === targetRole,
  );

  let sent = 0;
  let failed = 0;
  let removed = 0;
  const serialized = JSON.stringify(payload);

  await Promise.all(
    targets.map(async (entry) => {
      try {
        await webpush.sendNotification(
          { endpoint: entry.endpoint, keys: entry.keys },
          serialized,
          { TTL: payload.urgent ? 3600 : 86400 },
        );
        sent += 1;
      } catch (err: unknown) {
        const status = (err as { statusCode?: number })?.statusCode;
        if (status === 404 || status === 410) {
          subs.delete(entry.endpoint);
          removed += 1;
        } else {
          failed += 1;
        }
      }
    }),
  );

  return { sent, failed, removed, configured: true };
}

export async function sendTelegramAlert(
  text: string,
): Promise<{ sent: boolean; configured: boolean; reason?: string }> {
  const env = getPushEnv();
  if (!env.telegramConfigured) {
    return { sent: false, configured: false };
  }
  try {
    const endpoint = `https://api.telegram.org/bot${env.telegramToken}/sendMessage`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: env.telegramChatId,
        text: text.slice(0, 3500),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        sent: false,
        configured: true,
        reason: `Telegram returned HTTP ${res.status}`,
      };
    }
    return { sent: true, configured: true };
  } catch {
    return {
      sent: false,
      configured: true,
      reason: "Could not reach Telegram API",
    };
  }
}
