import {
    BarChart3,
    BellRing,
    Calculator,
    Clock,
    Download,
    LayoutDashboard,
    LogOut,
    Megaphone,
    MessagesSquare,
    Package,
    PackageX,
    RefreshCw,
    Settings,
    Shapes,
    ShoppingBag,
    Star,
    Store,
    TicketPercent,
    Users,
    Wallet,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { transitions } from "../shared";
import { AdminAlerts } from "./admin-alerts";
import { AnalyticsAdmin } from "./analytics-admin";
import { CompetitorResearch } from "./competitor-research";
import { ConfirmAction } from "./confirm-action";
import { CpsCalculatorModal } from "./cps-calculator";
import { FaqsEditor } from "./faq-editor";
import { ImportProducts } from "./import-products";
import { MarketingAdmin } from "./marketing-admin";
import { MediaEditor } from "./media-editor";
import { AdminOrderTools } from "./order-tools";
import { playOrderChime, showDeviceNotification } from "./pwa-install";
import { CategoryPicker, ProductOptions } from "./options";
import {
    ProductDetails,
    ProductFilters,
    allFilters,
    matches,
} from "./product-tools";
import { Field, Form, Receipt, api, money } from "./ui";
const defaults: any = {
  products: {
    name: "",
    category: "",
    brand: "",
    description: "",
    details: "",
    variants: "",
    faqs: [],
    price: 1,
    original: 0,
    stock: 0,
    image: "",
    active: true,
    hotDeal: false,
    featured: false,
    newArrival: false,
    bestSeller: false,
  },
  categories: { name: "" },
  coupons: { code: "", percent: 10, minimum: 0, active: true },
};
const labels: any = {
  original: "List price (0 for none)",
  inside: "Delivery inside Dhaka",
  outside: "Delivery outside Dhaka",
  contact: "Support mobile",
  headline: "Hero headline",
  details: "Product details (paragraphs)",
  variants: "Options (one per line, e.g. Black|/products/6.webp)",
  subtitle: "Hero description",
  minimum: "Minimum spend",
  hotDeal: "Hot deal",
  featured: "Featured",
  newArrival: "New arrival",
  bestSeller: "Best seller",
};
const PLACEMENT_OPTIONS = [
  { key: "hotDeal", label: "Hot Deal" },
  { key: "featured", label: "Featured" },
  { key: "newArrival", label: "New Arrival" },
  { key: "bestSeller", label: "Best Seller" },
] as const;
function download(rows: any[]) {
  const keys = [
    "id",
    "date",
    "name",
    "phone",
    "address",
    "status",
    "subtotal",
    "shipping",
    "discount",
    "total",
    "paid",
  ];
  const csv = [keys, ...rows.map((r) => keys.map((k) => r[k]))]
    .map((row) =>
      row
        .map(
          (x) =>
            '"' +
            String(x)
              .replace(/^[\s=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv" }),
  );
  link.download = "orders.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}
export default function Admin({ db, reload, notify, online, onSignOut }: any) {
  const [uploading, setUploading] = useState(false);
  const [togglingKey, setTogglingKey] = useState("");
  const [cpsProduct, setCpsProduct] = useState<any>(null);
  const [competitorProduct, setCompetitorProduct] = useState<any>(null);
  const [filters, changeFilters] = useState(allFilters);
  const [liveAlertsEnabled, setLiveAlertsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const seenOrderIds = useRef<Set<string> | null>(null);
  const [g, tab] = useState("overview"),
    [selected, edit] = useState<any>(null),
    [query, search] = useState(""),
    [filter, setFilter] = useState("");
  useEffect(() => {
    try {
      const savedAlerts = localStorage.getItem("kinboiAdminAlerts");
      const savedSound = localStorage.getItem("kinboiAdminSound");
      if (savedAlerts === "0") setLiveAlertsEnabled(false);
      if (savedSound === "0") setSoundEnabled(false);
    } catch {}
  }, []);
  useEffect(() => {
    const label =
      g === "users"
        ? "Customers"
        : g === "overview"
          ? "Admin dashboard"
          : g === "alerts"
            ? "Alerts & PWA"
            : g[0].toUpperCase() + g.slice(1);
    document.title =
      (selected?.name || selected?.id || "") +
      (selected ? " · " : "") +
      label +
      " | " +
      db.settings.brand +
      ".shop";
  }, [g, selected, db]);
  const orders: any[] = db.orders,
    low = db.products.filter((p: any) => p.stock <= 5);
  useEffect(() => {
    const currentIds = new Set(orders.map((o) => String(o.id)));
    if (seenOrderIds.current === null) {
      seenOrderIds.current = currentIds;
      return;
    }
    const freshOrders = orders.filter(
      (o) => !seenOrderIds.current!.has(String(o.id)) && o.status === "Pending",
    );
    seenOrderIds.current = currentIds;
    if (freshOrders.length && liveAlertsEnabled) {
      const latest = freshOrders[0];
      const msgText = `${latest.name || "Customer"} · ${money(Number(latest.total || 0))} · ${latest.zone === "inside" ? "Inside Dhaka" : "Outside Dhaka"}`;
      notify(`New order: ${latest.id} (${money(Number(latest.total || 0))})`);
      if (soundEnabled) playOrderChime();
      showDeviceNotification(
        `New Order: ${latest.id}`,
        msgText,
        "/#admin",
        true,
      );
    }
  }, [orders, liveAlertsEnabled, soundEnabled]);
  const rows = (db[g] instanceof Array ? db[g] : []).filter(
    (x: any) =>
      (g !== "products" || matches(x, filters)) &&
      (!filter || x.status === filter) &&
      JSON.stringify(x).toLowerCase().includes(query.toLowerCase()),
  );
  const active =
    g === "settings"
      ? db.settings
      : g === "orders" && selected
        ? orders.find((o) => o.id === selected.id) || selected
        : selected;
  const mutate = async (action: string, data: any) => {
    const result = await api(action, { group: g, ...data });
    await reload();
    edit(null);
    notify(result.warning || "Changes saved");
  };
  const run = (action: string, id: string) =>
    mutate(action, { id }).catch((e) => notify(e.message));
  const toggleHomePlacement = async (
    product: any,
    placement: (typeof PLACEMENT_OPTIONS)[number]["key"],
    label: string,
  ) => {
    const busyKey = `${product.id}:${placement}`;
    if (togglingKey) return;
    setTogglingKey(busyKey);
    try {
      const next = !Boolean(product[placement]);
      await api("togglePlacement", {
        id: product.id,
        placement,
        value: next,
      });
      await reload();
      notify(`${label} ${next ? "enabled" : "removed"}`);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setTogglingKey("");
    }
  };
  function go(k: string) {
    changeFilters(allFilters);
    tab(k);
    edit(null);
    search("");
    setFilter("");
  }
  const tabs: any = {
    overview: LayoutDashboard,
    analytics: BarChart3,
    orders: ShoppingBag,
    products: Package,
    imports: Download,
    categories: Shapes,
    coupons: TicketPercent,
    users: Users,
    reviews: Star,
    tickets: MessagesSquare,
    marketing: Megaphone,
    alerts: BellRing,
    settings: Settings,
  };
  return (
    <section className="manage">
      <aside className="rail print:hidden">
        <b>Store manager</b>
        <div className="admin-tabs">
          {Object.entries(tabs).map(([k, Icon]: any) => (
            <button
              key={k}
              className={g === k ? "selected" : ""}
              onClick={() => go(k)}
            >
              <Icon size={18} />
              {k === "users"
                ? "Customers"
                : k === "imports"
                  ? "Import products"
                  : k === "marketing"
                    ? "Marketing & Feeds"
                    : k === "alerts"
                      ? "Alerts & PWA"
                      : k}
              {k === "orders" && orders.some((o) => o.status === "Pending") && (
                <span>
                  {orders.filter((o) => o.status === "Pending").length}
                </span>
              )}
            </button>
          ))}
        </div>
      </aside>
      <div className="min-w-0 space-y-5">
        <div className="row adminHead print:hidden">
          <div>
            <h1>
              {g === "users"
                ? "Customers"
                : g === "overview"
                  ? "Store overview"
                  : g === "imports"
                    ? "Import products"
                    : g === "marketing"
                      ? "Marketing & Feeds"
                      : g === "alerts"
                        ? "Alerts & PWA"
                        : g}
            </h1>
            <small className={online ? "text-emerald-700" : "text-amber-700"}>
              {online ? "● Live · updates every 2s" : "Reconnecting…"}
            </small>
          </div>
          <div className="flex gap-2">
            <button
              className="secondary"
              aria-label="Refresh"
              onClick={() => reload().catch((e: any) => notify(e.message))}
            >
              <RefreshCw size={17} />
            </button>
            <a
              className="primary"
              href="/products?sort=newest"
              target="_blank"
              rel="noopener"
            >
              <Store size={17} />
              View shop
            </a>
            {onSignOut && (
              <button
                type="button"
                className="secondary"
                onClick={() => onSignOut().catch((e: any) => notify(e.message))}
              >
                <LogOut size={16} />
                Sign out
              </button>
            )}
          </div>
        </div>
        {g === "imports" ? (
          <ImportProducts reload={reload} notify={notify} />
        ) : g === "marketing" ? (
          <MarketingAdmin products={db.products || []} notify={notify} />
        ) : g === "alerts" ? (
          <AdminAlerts
            notify={notify}
            soundEnabled={soundEnabled}
            onToggleSound={(on) => {
              setSoundEnabled(on);
              try {
                localStorage.setItem("kinboiAdminSound", on ? "1" : "0");
              } catch {}
            }}
            liveAlertsEnabled={liveAlertsEnabled}
            onToggleLiveAlerts={(on) => {
              setLiveAlertsEnabled(on);
              try {
                localStorage.setItem("kinboiAdminAlerts", on ? "1" : "0");
              } catch {}
            }}
          />
        ) : g === "analytics" ? (
          <AnalyticsAdmin
            orders={orders}
            products={db.products || []}
            onEditProduct={(p) => {
              go("products");
              edit(p);
            }}
          />
        ) : g === "overview" ? (
          <>
            <div className="metrics">
              {Object.entries({
                "Paid deliveries": money(
                  orders
                    .filter((o) => o.status === "Delivered" && o.paid)
                    .reduce((n, o) => n + o.total, 0),
                ),
                Orders: orders.length,
                Pending: orders.filter((o) => o.status === "Pending").length,
                "Low stock": low.length,
              }).map(([k, v], ix) => {
                const Icon = [Wallet, ShoppingBag, Clock, PackageX][ix];
                return (
                  <div className="panel" key={k}>
                    <Icon size={21} />
                    {k}
                    <h1>{String(v)}</h1>
                  </div>
                );
              })}
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <div className="panel space-y-3">
                <h2>Order breakdown</h2>
                {Object.keys(transitions).map((k) => {
                  const n = orders.filter((o) => o.status === k).length;
                  return (
                    <div key={k}>
                      <div className="row">
                        {k}
                        <b>{n}</b>
                      </div>
                      <div className="bg-slate-100 rounded h-2">
                        <div
                          className="bg-orange-500 h-2 rounded"
                          style={{
                            width: (100 * n) / (orders.length || 1) + "%",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="panel space-y-4">
                <h2>Restock soon</h2>
                {!low.length && <p>Stock levels look good.</p>}
                {low.map((p: any) => (
                  <button
                    className="row w-full"
                    key={p.id}
                    onClick={() => {
                      go("products");
                      edit(p);
                    }}
                  >
                    {p.name}
                    <b>{p.stock} left</b>
                  </button>
                ))}
                <h2>Recent orders</h2>
                {!orders.length && <p>No orders yet.</p>}
                {orders.slice(0, 5).map((o) => (
                  <button
                    key={o.id}
                    className="row w-full"
                    onClick={() => {
                      go("orders");
                      edit(o);
                    }}
                  >
                    {o.id}
                    <b>{money(o.total)}</b>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : active ? (
          <>
            {g !== "settings" && (
              <button className="print:hidden" onClick={() => edit(null)}>
                ← Back to list
              </button>
            )}
            {g === "orders" ? (
              <div className="space-y-4">
                <Receipt
                  order={active}
                  admin
                  products={db.products}
                  update={async (status: string) => {
                    try {
                      edit(await api("status", { id: active.id, status }));
                      await reload();
                    } catch (e) {
                      notify((e as Error).message);
                    }
                  }}
                />
                <AdminOrderTools
                  order={active}
                  allOrders={orders}
                  storeBrand={db.settings.brand || "Kinboi"}
                  storeContact={db.settings.contact || ""}
                  notify={notify}
                />
              </div>
            ) : (
              <div className="panel max-w-2xl">
                <Form
                  key={g + active.id}
                  disabled={uploading}
                  label={uploading ? "Uploading media…" : "Save changes"}
                  onSave={async (values) => {
                    const data: any = {};
                    for (const [k, v] of Object.entries(active))
                      if (k !== "id")
                        data[k] = [
                          "source_sku",
                          "source_cost",
                          "source_suggested",
                          "source_available",
                          "source_synced_at",
                          "createdAt",
                        ].includes(k)
                          ? v
                          : typeof v === "boolean"
                            ? !!values[k]
                            : typeof v === "number"
                              ? Number(values[k])
                              : values[k];
                    if (g === "products") {
                      if (values.optionError)
                        throw new Error(values.optionError);
                      const cleanBrand = String(values.brand ?? "").trim();
                      if (cleanBrand) data.brand = cleanBrand;
                      else delete data.brand;
                      data.media = JSON.parse(values.media);
                      data.options = JSON.parse(values.options || "[]");
                      data.variants = values.variants || "";
                      data.stock = Number(values.stock);
                      data.source_item = values.source_item.trim();
                      data.hotDeal = Boolean(values.hotDeal);
                      data.featured = Boolean(values.featured);
                      data.newArrival = Boolean(values.newArrival);
                      data.bestSeller = Boolean(values.bestSeller);
                      const rawFaqs = JSON.parse(values.faqs || "[]");
                      const cleanedFaqs: { question: string; answer: string }[] = [];
                      for (let i = 0; i < rawFaqs.length; i++) {
                        const question = String(rawFaqs[i]?.question ?? "").trim();
                        const answer = String(rawFaqs[i]?.answer ?? "").trim();
                        if (!question && !answer) continue;
                        if (!question || !answer) {
                          throw new Error(
                            `FAQ ${i + 1} needs both a question and an answer.`,
                          );
                        }
                        if (question.length > 180) {
                          throw new Error(
                            `FAQ ${i + 1} question must be 180 characters or fewer.`,
                          );
                        }
                        if (answer.length > 600) {
                          throw new Error(
                            `FAQ ${i + 1} answer must be 600 characters or fewer.`,
                          );
                        }
                        cleanedFaqs.push({ question, answer });
                      }
                      if (cleanedFaqs.length > 8) {
                        throw new Error("Add up to 8 FAQs per product.");
                      }
                      data.faqs = cleanedFaqs;
                    }
                    await mutate("save", {
                      createCategory:
                        g === "products" && values.createCategory === "yes",
                      id: active.id,
                      data,
                      previous: active,
                    });
                  }}
                >
                  {Object.entries(active).map(([k, v]) =>
                    g === "products" && k === "description" ? (
                      <div key="description" className="grid gap-4">
                        <label>
                          Source item (optional)
                          <input
                            type="text"
                            name="source_item"
                            maxLength={2048}
                            defaultValue={active.source_item || ""}
                            placeholder="Supplier link, item code or reference"
                          />
                          <small className="block mt-1">
                            Visible to admins only
                            {active.source_cost != null &&
                              ` · Wholesale cost: ${money(active.source_cost)}`}
                            {active.source_suggested != null &&
                              ` · Market price: ${money(active.source_suggested)}`}
                          </small>
                        </label>
                        <Field
                          name="description"
                          label="Description"
                          value={v}
                          type="textarea"
                        />
                      </div>
                    ) : g === "products" && k === "category" ? (
                      <CategoryPicker
                        key="category"
                        categories={db.categories}
                        value={active.category}
                      />
                    ) : g === "products" && k === "stock" ? (
                      <ProductOptions key="options" item={active} />
                    ) : g === "products" && k === "image" ? (
                      <MediaEditor
                        key="image"
                        product={active}
                        setUploading={setUploading}
                      />
                    ) : g === "products" && k === "featured" ? (
                      <fieldset key="placements" className="placementGroup">
                        <legend>Home screen placements (optional)</legend>
                        <small>
                          Leave unchecked for automatic dynamic sorting. Check any
                          box to pin this product to the top of that section.
                        </small>
                        <div className="placementChecks">
                          {PLACEMENT_OPTIONS.map((opt) => (
                            <label key={opt.key}>
                              <input
                                type="checkbox"
                                name={opt.key}
                                defaultChecked={Boolean(active[opt.key])}
                              />{" "}
                              {opt.label}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ) : [
                        "id",
                        "variants",
                        "options",
                        "source_item",
                        "source_sku",
                        "source_cost",
                        "source_suggested",
                        "source_available",
                        "source_synced_at",
                        "createdAt",
                        "hotDeal",
                        "newArrival",
                        "bestSeller",
                        "media",
                        "faqs",
                      ].includes(k) ? null : typeof v === "boolean" ? (
                      <label key={k}>
                        <input type="checkbox" name={k} defaultChecked={v} />{" "}
                        {labels[k] || k}
                      </label>
                    ) : (
                      <Field
                        key={k}
                        name={k}
                        optional={
                          k === "details" ||
                          k === "variants" ||
                          k === "brand"
                        }
                        label={labels[k] || k.replace(/[A-Z]/g, " $&")}
                        value={v}
                        type={
                          typeof v === "number"
                            ? "number"
                            : [
                                  "description",
                                  "details",
                                  "variants",
                                  "returns",
                                  "privacy",
                                ].includes(k)
                              ? "textarea"
                              : "text"
                        }
                        options={
                          k === "category"
                            ? db.categories.map((c: any) => c.name)
                            : k.endsWith("Product")
                              ? db.products.map((p: any) => p.id)
                              : undefined
                        }
                      />
                    ),
                  )}
                  {g === "products" && <FaqsEditor faqs={active.faqs} />}
                </Form>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex gap-3 flex-wrap">
              <input
                className="flex-1"
                placeholder={"Search " + g}
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {defaults[g] && (
                <button className="primary" onClick={() => edit(defaults[g])}>
                  + Add new
                </button>
              )}
              {g === "orders" && (
                <>
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="">All statuses</option>
                    {Object.keys(transitions).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <button className="secondary" onClick={() => download(rows)}>
                    Export CSV
                  </button>
                </>
              )}
            </div>
            {g === "products" && (
              <ProductFilters
                products={db.products}
                count={rows.length}
                value={filters}
                onChange={changeFilters}
                reset={() => {
                  changeFilters(allFilters);
                  search("");
                }}
              />
            )}
            <div className="panel divide-y">
              {!rows.length && "No records found."}
              {rows.map((r: any) => (
                <div
                  key={r.id}
                  className={
                    "row py-3 flex-wrap " +
                    (g === "products" ? "productEntry" : "")
                  }
                >
                  {r.image && (
                    <img
                      className="w-12 h-12 object-contain"
                      src={r.image}
                      alt=""
                    />
                  )}
                  <div className="flex-1 min-w-40 break-words">
                    <b>
                      {g === "orders" ? r.id + " · " : ""}
                      {r.name || r.code}
                    </b>
                    <p>
                      {r.phone} {r.status} {r.text}{" "}
                      {r.rating &&
                        r.rating +
                          "★ · " +
                          db.products.find((p: any) => p.id === r.product)
                            ?.name}
                      {r.price &&
                        r.id +
                          " · " +
                          money(r.price) +
                          " · " +
                          r.stock +
                          " in stock"}{" "}
                      {r.percent && r.percent + "% off"}{" "}
                      {r.active === false && "Hidden"}{" "}
                      {r.total && money(r.total)} {r.admin && "Admin"}
                    </p>
                    {g === "products" && (
                      <div className="placementToggles">
                        {PLACEMENT_OPTIONS.map((opt) => {
                          const on = Boolean(r[opt.key]);
                          const busy = togglingKey === `${r.id}:${opt.key}`;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              aria-pressed={on}
                              disabled={busy}
                              className={
                                "placementChip " + (on ? "active" : "")
                              }
                              title={`Toggle ${opt.label} on home screen`}
                              onClick={() =>
                                toggleHomePlacement(r, opt.key, opt.label)
                              }
                            >
                              {on ? "✓ " : "+ "}
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {g === "products" && (
                    <>
                      <ProductDetails item={r} edit={() => edit(r)} />
                      <button
                        type="button"
                        className="secondary"
                        title="Compare competitor ads and prices"
                        onClick={() => setCompetitorProduct(r)}
                      >
                        Competitor prices
                        {r.competitorPrices?.length
                          ? ` (${r.competitorPrices.length})`
                          : ""}
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        title="CPS & ROAS Calculator"
                        onClick={() => setCpsProduct(r)}
                      >
                        <Calculator size={15} />
                        CPS
                      </button>
                    </>
                  )}
                  {(defaults[g] || g === "orders") && (
                    <button className="secondary" onClick={() => edit(r)}>
                      {g === "orders" ? "Manage" : "Edit"}
                    </button>
                  )}
                  {defaults[g] ? (
                    <ConfirmAction
                      className="text-red-600"
                      danger
                      title="Delete this entry?"
                      description={
                        <>
                          This will permanently delete{" "}
                          <b>{r.name || r.code || r.id}</b>.
                        </>
                      }
                      action="Delete"
                      onAccept={() => mutate("delete", { id: r.id })}
                    >
                      Delete
                    </ConfirmAction>
                  ) : g === "orders" ? (
                    <ConfirmAction
                      className="text-red-600"
                      danger
                      title="Delete this order?"
                      description={
                        <>
                          This permanently deletes order <b>{r.id}</b> and its history.
                          {r.status === "Pending" || r.status === "Confirmed"
                            ? " Reserved product stock will be restored."
                            : r.status === "Cancelled" || r.status === "Returned"
                              ? " Stock has already been restored."
                              : " Product stock will not be changed."}
                        </>
                      }
                      action="Delete order"
                      onAccept={() => mutate("delete", { id: r.id })}
                    >
                      Delete
                    </ConfirmAction>
                  ) : (
                    !r.admin && (
                      <button
                        className="secondary"
                        onClick={() => run("toggle", r.id)}
                      >
                        {
                          {
                            users: r.blocked ? "Unblock" : "Block",
                            tickets: r.resolved ? "Reopen" : "Resolve",
                            orders: r.paid ? "Mark unpaid" : "Mark paid",
                            reviews: r.approved ? "Hide" : "Approve",
                          }[g]
                        }
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      {cpsProduct && (
        <CpsCalculatorModal
          title={cpsProduct.name}
          initialPrice={cpsProduct.price}
          initialCost={cpsProduct.source_cost}
          onClose={() => setCpsProduct(null)}
          onApplyPrice={async (price) => {
            try {
              const { id, ...rest } = cpsProduct;
              await api("save", {
                group: "products",
                id,
                data: { ...rest, price },
                previous: cpsProduct,
              });
              await reload();
              notify(`Price updated to ${money(price)}`);
            } catch (e) {
              notify((e as Error).message);
              throw e;
            }
          }}
        />
      )}
      {competitorProduct && (
        <CompetitorResearch
          product={competitorProduct}
          onClose={() => setCompetitorProduct(null)}
          onSave={async (competitorPrices) => {
            const { id, ...data } = competitorProduct;
            await api("save", {
              group: "products",
              id,
              previous: competitorProduct,
              data: { ...data, competitorPrices },
            });
            await reload();
            notify("Competitor prices saved");
          }}
        />
      )}
    </section>
  );
}
