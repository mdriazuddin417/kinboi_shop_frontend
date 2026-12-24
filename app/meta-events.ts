"use client";

export type MetaEventName =
  | "PageView"
  | "ViewContent"
  | "Search"
  | "AddToCart"
  | "AddToWishlist"
  | "InitiateCheckout"
  | "Purchase"
  | "Lead";

export type MetaTrackingConfig = {
  pixelEnabled: boolean;
  capiEnabled: boolean;
  events: Record<MetaEventName, boolean>;
};

export type MetaEventLog = {
  id: string;
  eventName: MetaEventName;
  eventId: string;
  at: number;
  status: "sent" | "pixel_only" | "unconfigured" | "failed" | "disabled";
  detail?: string;
};

export const META_CONFIG_KEY = "kinboiMetaConfig";
export const META_EVENTS_LIST: {
  key: MetaEventName;
  label: string;
  desc: string;
}[] = [
  { key: "PageView", label: "PageView", desc: "Page navigation views" },
  { key: "ViewContent", label: "ViewContent", desc: "Product detail views" },
  { key: "Search", label: "Search", desc: "Catalog search queries" },
  { key: "AddToCart", label: "AddToCart", desc: "Items added to cart" },
  { key: "AddToWishlist", label: "AddToWishlist", desc: "Items saved to wishlist" },
  { key: "InitiateCheckout", label: "InitiateCheckout", desc: "Checkout page opened" },
  { key: "Purchase", label: "Purchase", desc: "Completed COD orders" },
  { key: "Lead", label: "Lead", desc: "Support / inquiry submissions" },
];

export const DEFAULT_META_CONFIG: MetaTrackingConfig = {
  pixelEnabled: true,
  capiEnabled: true,
  events: {
    PageView: true,
    ViewContent: true,
    Search: true,
    AddToCart: true,
    AddToWishlist: true,
    InitiateCheckout: true,
    Purchase: true,
    Lead: true,
  },
};

const sessionLog: MetaEventLog[] = [];

export function getMetaConfig(): MetaTrackingConfig {
  if (typeof window === "undefined") return DEFAULT_META_CONFIG;
  try {
    const raw = localStorage.getItem(META_CONFIG_KEY);
    if (!raw) return DEFAULT_META_CONFIG;
    const parsed = JSON.parse(raw) as Partial<MetaTrackingConfig>;
    return {
      pixelEnabled: parsed.pixelEnabled ?? DEFAULT_META_CONFIG.pixelEnabled,
      capiEnabled: parsed.capiEnabled ?? DEFAULT_META_CONFIG.capiEnabled,
      events: {
        ...DEFAULT_META_CONFIG.events,
        ...(parsed.events || {}),
      },
    };
  } catch {
    return DEFAULT_META_CONFIG;
  }
}

export function saveMetaConfig(config: MetaTrackingConfig): void {
  try {
    localStorage.setItem(META_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors.
  }
}

export function getMetaEventLog(): MetaEventLog[] {
  return [...sessionLog];
}

function pushLog(entry: MetaEventLog) {
  sessionLog.unshift(entry);
  if (sessionLog.length > 25) sessionLog.length = 25;
}

function makeEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export type TrackMetaPayload = {
  value?: number;
  currency?: string;
  contentIds?: string[];
  contentName?: string;
  contentCategory?: string;
  searchString?: string;
  numItems?: number;
  orderId?: string;
  phone?: string;
  email?: string;
  customerName?: string;
  city?: string;
  useTestMode?: boolean;
};

export async function trackMetaEvent(
  eventName: MetaEventName,
  payload: TrackMetaPayload = {},
  options?: { force?: boolean },
): Promise<MetaEventLog> {
  const config = getMetaConfig();
  const eventId = makeEventId();
  const at = Date.now();

  if (!options?.force && !config.events[eventName]) {
    const entry: MetaEventLog = {
      id: `${eventId}-off`,
      eventName,
      eventId,
      at,
      status: "disabled",
      detail: "Event disabled in controls",
    };
    pushLog(entry);
    return entry;
  }

  let firedPixel = false;
  if (
    typeof window !== "undefined" &&
    (options?.force || config.pixelEnabled)
  ) {
    const w = window as Window & {
      fbq?: (...args: unknown[]) => void;
    };
    if (typeof w.fbq === "function") {
      try {
        w.fbq(
          "track",
          eventName,
          {
            currency: payload.currency || "BDT",
            ...(typeof payload.value === "number" ? { value: payload.value } : {}),
            ...(payload.contentIds?.length
              ? { content_ids: payload.contentIds, content_type: "product" }
              : {}),
            ...(payload.contentName ? { content_name: payload.contentName } : {}),
            ...(payload.contentCategory
              ? { content_category: payload.contentCategory }
              : {}),
            ...(payload.searchString
              ? { search_string: payload.searchString }
              : {}),
            ...(payload.numItems ? { num_items: payload.numItems } : {}),
          },
          { eventID: eventId },
        );
        firedPixel = true;
      } catch {
        // Ignore third-party pixel errors.
      }
    }
  }

  if (!options?.force && !config.capiEnabled) {
    const entry: MetaEventLog = {
      id: `${eventId}-px`,
      eventName,
      eventId,
      at,
      status: firedPixel ? "pixel_only" : "disabled",
      detail: firedPixel ? "Browser Pixel only" : "CAPI disabled",
    };
    pushLog(entry);
    return entry;
  }

  try {
    const res = await fetch("/api/meta-capi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventName,
        eventId,
        eventSourceUrl:
          typeof window !== "undefined" ? window.location.href : undefined,
        ...payload,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      sent?: boolean;
      configured?: boolean;
      reason?: string;
    };
    const entry: MetaEventLog = {
      id: eventId,
      eventName,
      eventId,
      at,
      status: data.sent
        ? "sent"
        : data.configured === false
          ? "unconfigured"
          : "failed",
      detail: data.sent
        ? firedPixel
          ? "Pixel + CAPI deduplicated"
          : "CAPI delivered"
        : data.reason || "Check server configuration",
    };
    pushLog(entry);
    return entry;
  } catch {
    const entry: MetaEventLog = {
      id: eventId,
      eventName,
      eventId,
      at,
      status: "failed",
      detail: "Network error reaching /api/meta-capi",
    };
    pushLog(entry);
    return entry;
  }
}
