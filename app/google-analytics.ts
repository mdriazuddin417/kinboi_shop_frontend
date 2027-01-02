type GAItem = {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_brand?: string;
  item_variant?: string;
  price: number;
  quantity: number;
};

type GAEvent =
  | "page_view"
  | "search"
  | "view_item_list"
  | "select_item"
  | "view_item"
  | "add_to_cart"
  | "remove_from_cart"
  | "add_to_wishlist"
  | "view_cart"
  | "begin_checkout"
  | "add_payment_info"
  | "generate_lead";

type GoogleWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

const productionId =
  process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID?.trim() ?? "G-RX62F2B12V";
const debugId = process.env.NEXT_PUBLIC_GA4_DEBUG_MEASUREMENT_ID?.trim();
const productionHosts = (
  process.env.NEXT_PUBLIC_GA4_PRODUCTION_HOSTS || "kinboi.shop,www.kinboi.shop"
)
  .split(",")
  .map((host) => host.trim().toLowerCase());
const measurementIdPattern = /^G-[A-Z0-9]{6,20}$/;

let initializedId: string | undefined;
let pageLocation: string | undefined;
let pageTitle: string | undefined;
let pageReferrer: string | undefined;

function isProductionAnalyticsHost() {
  return (
    process.env.NODE_ENV === "production" &&
    productionHosts.includes(window.location.hostname)
  );
}

function destination() {
  const debug = !isProductionAnalyticsHost();
  const measurementId = debug ? debugId : productionId;
  if (!measurementId || !measurementIdPattern.test(measurementId)) return;
  if (debug && debugId === productionId) return;
  return { measurementId, debug };
}

const campaignFields = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_id",
  "utm_source_platform",
  "utm_term",
  "utm_content",
];
const clickIds = ["gclid", "gbraid", "wbraid", "dclid"];

function safePageLocation(route: string) {
  const current = new URL(window.location.href);
  const page = route.split("/")[0];
  const location = new URL(current.origin);
  if (
    page === "product" &&
    /^\/products\/[a-z0-9-]+\/[a-z0-9%-]+$/i.test(current.pathname)
  ) {
    location.pathname = current.pathname;
  } else if (page !== "home" && /^[a-z-]+$/.test(page)) {
    location.pathname = "/" + (page === "all" ? "products" : page);
  }
  for (const field of campaignFields) {
    const value = current.searchParams.get(field);
    if (value && /^[\w.-]{1,100}$/.test(value) && !/\d{8,}/.test(value)) {
      location.searchParams.set(field, value);
    }
  }
  for (const field of clickIds) {
    const value = current.searchParams.get(field);
    if (value && /^[\w-]{1,100}$/.test(value))
      location.searchParams.set(field, value);
  }
  return location.href;
}

function initialReferrer() {
  try {
    const referrer = new URL(document.referrer);
    return /^https?:$/.test(referrer.protocol) ? referrer.origin + "/" : "";
  } catch {
    return "";
  }
}

function getTag(config: NonNullable<ReturnType<typeof destination>>) {
  const w: GoogleWindow = window;
  w.dataLayer ??= [];
  w.gtag ??= function () {
    w.dataLayer!.push(arguments);
  };
  if (initializedId !== config.measurementId) {
    initializedId = config.measurementId;
    w.gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    w.gtag("js", new Date());
    w.gtag("config", config.measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: pageLocation,
      page_referrer: pageReferrer,
      page_title: pageTitle,
      ...(config.debug
        ? { debug_mode: true, app_environment: "development" }
        : {}),
    });
    const script = document.createElement("script");
    script.async = true;
    script.src =
      "https://www.googletagmanager.com/gtag/js?id=" + config.measurementId;
    document.head.append(script);
  }
  return w.gtag;
}

export function trackGooglePage(route: string, title: string) {
  const routePage = route.split("/")[0];
  if (routePage === "admin") {
    pageLocation = undefined;
    return;
  }
  if (!destination()) return;
  const location = safePageLocation(route);
  if (location === pageLocation && routePage !== "search") return;
  pageReferrer = pageLocation || pageReferrer || initialReferrer();
  pageLocation = location;
  pageTitle = title;
  trackGoogleEvent("page_view");
}

export function trackGoogleEvent(
  name: GAEvent,
  params: Record<string, unknown> = {},
) {
  const config = destination();
  if (!config || !pageLocation) return;
  getTag(config)("event", name, {
    ...params,
    send_to: config.measurementId,
    page_location: pageLocation,
    page_referrer: pageReferrer,
    page_title: pageTitle,
    ...(config.debug
      ? { debug_mode: true, app_environment: "development" }
      : {}),
  });
}

export function googleItem(
  product: {
    id: string;
    name: string;
    price: number;
    brand?: string;
    category?: string;
    variant?: string;
  },
  quantity = 1,
): GAItem {
  return {
    item_id: product.id,
    item_name: product.name.slice(0, 100),
    item_category: product.category?.slice(0, 100),
    item_brand: product.brand?.slice(0, 100),
    item_variant: product.variant?.slice(0, 100),
    price: product.price,
    quantity,
  };
}

export function googleCart(
  items: GAItem[],
  extras: Record<string, unknown> = {},
) {
  return {
    currency: "BDT",
    value: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    items,
    ...extras,
  };
}

export async function googleCheckoutContext() {
  const config = destination();
  if (!config || !pageLocation) return;
  const { measurementId, debug } = config;
  const gtag = getTag(config);
  return new Promise<
    (typeof config & { clientId: string; sessionId?: number }) | undefined
  >((resolve) => {
    let clientId: string | undefined;
    let sessionId: number | undefined;
    let responses = 0;
    function finish() {
      window.clearTimeout(timeout);
      resolve(
        clientId ? { measurementId, debug, clientId, sessionId } : undefined,
      );
    }
    function received() {
      if (++responses === 2) finish();
    }
    const timeout = window.setTimeout(finish, 400);
    gtag("get", config.measurementId, "client_id", (value: unknown) => {
      if (typeof value === "string" && /^\d{1,20}\.\d{1,20}$/.test(value))
        clientId = value;
      received();
    });
    gtag("get", config.measurementId, "session_id", (value: unknown) => {
      const session =
        typeof value === "number" || typeof value === "string"
          ? Number(value)
          : 0;
      if (Number.isSafeInteger(session) && session > 0) sessionId = session;
      received();
    });
  });
}
