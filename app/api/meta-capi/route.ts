import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ALLOWED_EVENTS = new Set([
  "PageView",
  "ViewContent",
  "Search",
  "AddToCart",
  "AddToWishlist",
  "InitiateCheckout",
  "Purchase",
  "Lead",
]);

function isSameOrigin(req: NextRequest): boolean {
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

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function normalizePhone(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880") && digits.length >= 12) return digits;
  if (digits.startsWith("01") && digits.length === 11) return "88" + digits;
  return digits.length >= 7 && digits.length <= 15 ? digits : "";
}

function maskPixelId(id: string): string {
  if (!id) return "";
  if (id.length <= 4) return "••••";
  return `${"•".repeat(Math.max(4, id.length - 4))}${id.slice(-4)}`;
}

function getConfig() {
  const rawPixelId = (process.env.META_PIXEL_ID || "").trim();
  const validPixelId = /^\d{6,20}$/.test(rawPixelId) ? rawPixelId : "";
  const token = (process.env.META_CAPI_ACCESS_TOKEN || "").trim();
  const testCode = (process.env.META_TEST_EVENT_CODE || "").trim();
  return { validPixelId, token, testCode };
}

export async function GET() {
  const { validPixelId, token, testCode } = getConfig();
  return NextResponse.json({
    configured: Boolean(validPixelId && token),
    pixelIdSet: Boolean(validPixelId),
    pixelIdMasked: maskPixelId(validPixelId),
    tokenSet: Boolean(token),
    testEventCodeSet: Boolean(testCode),
  });
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { message: "Cross-origin request denied" },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ message: "Invalid payload" }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const eventName =
    typeof body.eventName === "string" ? body.eventName.trim() : "";
  if (!ALLOWED_EVENTS.has(eventName)) {
    return NextResponse.json(
      { message: "Unsupported Meta event name" },
      { status: 400 },
    );
  }

  const eventId =
    typeof body.eventId === "string" && /^[A-Za-z0-9._:-]{6,80}$/.test(body.eventId)
      ? body.eventId
      : crypto.randomUUID();

  let eventSourceUrl: string | undefined;
  if (typeof body.eventSourceUrl === "string" && body.eventSourceUrl.trim()) {
    try {
      const parsedUrl = new URL(body.eventSourceUrl);
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        eventSourceUrl = parsedUrl.href;
      }
    } catch {
      // Ignore malformed source URL.
    }
  }

  const customData: Record<string, unknown> = { currency: "BDT" };
  if (typeof body.value === "number" && Number.isFinite(body.value) && body.value >= 0) {
    customData.value = Number(body.value.toFixed(2));
  }
  if (typeof body.currency === "string" && /^[A-Z]{3}$/.test(body.currency)) {
    customData.currency = body.currency;
  }
  if (Array.isArray(body.contentIds)) {
    customData.content_ids = body.contentIds
      .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      .slice(0, 50)
      .map((x) => x.trim().slice(0, 80));
    customData.content_type = "product";
  }
  if (typeof body.contentName === "string" && body.contentName.trim()) {
    customData.content_name = body.contentName.trim().slice(0, 150);
  }
  if (typeof body.contentCategory === "string" && body.contentCategory.trim()) {
    customData.content_category = body.contentCategory.trim().slice(0, 100);
  }
  if (typeof body.searchString === "string" && body.searchString.trim()) {
    customData.search_string = body.searchString.trim().slice(0, 150);
  }
  if (
    typeof body.numItems === "number" &&
    Number.isFinite(body.numItems) &&
    body.numItems > 0
  ) {
    customData.num_items = Math.floor(body.numItems);
  }
  if (typeof body.orderId === "string" && body.orderId.trim()) {
    customData.order_id = body.orderId.trim().slice(0, 60);
  }

  const { validPixelId, token, testCode } = getConfig();
  if (!validPixelId || !token) {
    return NextResponse.json({
      sent: false,
      configured: false,
      eventName,
      eventId,
      reason: "Server META_PIXEL_ID or META_CAPI_ACCESS_TOKEN not configured",
    });
  }

  const userData: Record<string, unknown> = {};
  const userAgent = req.headers.get("user-agent");
  if (userAgent) userData.client_user_agent = userAgent.slice(0, 300);
  const forwardedIp = (req.headers.get("x-forwarded-for") || "")
    .split(",")[0]
    .trim();
  if (forwardedIp) userData.client_ip_address = forwardedIp;
  const fbp = req.cookies.get("_fbp")?.value;
  if (fbp) userData.fbp = fbp;
  const fbc = req.cookies.get("_fbc")?.value;
  if (fbc) userData.fbc = fbc;

  const phone = normalizePhone(body.phone);
  if (phone) userData.ph = [sha256(phone)];
  if (typeof body.email === "string" && body.email.includes("@")) {
    userData.em = [sha256(body.email.trim().toLowerCase())];
  }
  if (typeof body.customerName === "string" && body.customerName.trim()) {
    const first = body.customerName.trim().toLowerCase().split(/\s+/)[0];
    if (first) userData.fn = [sha256(first)];
  }
  if (typeof body.city === "string" && body.city.trim()) {
    userData.ct = [sha256(body.city.trim().toLowerCase().replace(/[^a-z]/g, ""))];
  }

  const metaPayload: Record<string, unknown> = {
    data: [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: "website",
        ...(eventSourceUrl ? { event_source_url: eventSourceUrl } : {}),
        user_data: userData,
        custom_data: customData,
      },
    ],
    ...(testCode || body.useTestMode ? { test_event_code: testCode || undefined } : {}),
  };

  try {
    const endpoint = `https://graph.facebook.com/v21.0/${validPixelId}/events`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...metaPayload, access_token: token }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        {
          sent: false,
          configured: true,
          eventName,
          eventId,
          status: res.status,
          reason:
            (result as { error?: { message?: string } })?.error?.message ||
            "Meta API rejected event",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      sent: true,
      configured: true,
      eventName,
      eventId,
      eventsReceived:
        (result as { events_received?: number })?.events_received ?? 1,
    });
  } catch {
    return NextResponse.json(
      {
        sent: false,
        configured: true,
        eventName,
        eventId,
        reason: "Could not reach Meta Conversions API",
      },
      { status: 502 },
    );
  }
}
