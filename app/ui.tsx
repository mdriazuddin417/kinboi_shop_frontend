import {
    Banknote,
    Check,
    CircleCheck,
    Clock3,
    Copy,
    ExternalLink,
    MapPin,
    PackageCheck,
    Printer,
    ShoppingBag,
    Truck,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { transitions } from "../shared";
import { ConfirmAction } from "./confirm-action";
export const money = (n: number) => "৳" + n.toLocaleString("en-US");
export async function api(action?: string, data: any = {}) {
  const r = await fetch("/api", {
    cache: "no-store",
    ...(action
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, action }),
        }
      : {}),
  });
  const v = await r.json();
  if (!r.ok) throw Error(v.message || "Please try again");
  return v;
}
export async function homeApi(limit = 5, section?: string) {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (section) qs.set("section", section);
  const r = await fetch(`/api/home?${qs.toString()}`, { cache: "no-store" });
  const v = await r.json();
  if (!r.ok) throw Error(v.message || "Could not load home screen");
  return v;
}
export function Form({
  children,
  onSave,
  label,
  disabled = false,
}: {
  disabled?: boolean;
  children: ReactNode;
  onSave: (values: any) => Promise<any>;
  label: string;
}) {
  const [busy, set] = useState(false),
    [error, warn] = useState("");
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || disabled) return;
        set(true);
        warn("");
        try {
          await onSave(Object.fromEntries(new FormData(e.currentTarget)));
        } catch (e) {
          warn((e as Error).message);
        } finally {
          set(false);
        }
      }}
    >
      {children}
      {error && (
        <p className="text-red-600" role="alert">
          {error}
        </p>
      )}
      <button className="primary" disabled={busy || disabled}>
        {busy ? "Please wait…" : label}
      </button>
    </form>
  );
}
export function Field({
  name,
  label = name,
  type = "text",
  value = "",
  options,
  optional = false,
}: any) {
  const attrs = { name, defaultValue: value, required: !optional };
  return (
    <label className="grid gap-1 capitalize">
      {label}
      {options ? (
        <select {...attrs}>
          {options.map((v: string) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...attrs} />
      ) : (
        <input
          {...attrs}
          type={type}
          min={type === "number" ? 0 : undefined}
          minLength={type === "password" ? 8 : undefined}
          pattern={type === "tel" ? "01[3-9][0-9]{8}" : undefined}
          placeholder={
            type === "tel"
              ? "01XXXXXXXXX"
              : type === "password"
                ? "8+ characters"
                : ""
          }
        />
      )}
    </label>
  );
}
export function Receipt({
  order: o,
  admin = false,
  products = [],
  update,
  bn = false,
}: any) {
  const t = (a: string, b: string) => (bn ? b : a);
  const states: Record<string, string> = {
    Pending: "অপেক্ষমাণ",
    Confirmed: "নিশ্চিত",
    Shipped: "পাঠানো হয়েছে",
    Delivered: "ডেলিভারি হয়েছে",
    Cancelled: "বাতিল",
    Returned: "ফেরত এসেছে",
    "Return requested": "ফেরতের অনুরোধ",
  };
  const label = (k: string) => (bn ? states[k] || k : k);
  const date = (s: string) =>
    new Date(s).toLocaleString(bn ? "bn-BD" : "en-GB", {
      timeZone: "Asia/Dhaka",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  const num = (n: number) => n.toLocaleString(bn ? "bn-BD" : "en-US");
  const price = (n: number) => "৳" + num(n);
  const stages = ["Pending", "Confirmed", "Shipped", "Delivered"];
  const icons = [Clock3, PackageCheck, Truck, CircleCheck];
  const step = stages.indexOf(o.status);
  const [copied, copy] = useState(false);
  let addr = o.address.trim();
  for (const field of [o.thana, o.district])
    if (
      field?.trim() &&
      !addr.toLowerCase().includes(field.trim().toLowerCase())
    )
      addr += ", " + field.trim();
  return (
    <article className={"receiptCard " + (admin ? "staffBill" : "")}>
      <section className="panel orderIntro">
        <div className="pair">
          <div>
            <small>{t("Order ID", "অর্ডার আইডি")}</small>
            <div className="idCopy">
              <h2>{o.id}</h2>
              <button
                className="print:hidden"
                aria-label={t("Copy order ID", "অর্ডার আইডি কপি করুন")}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(o.id);
                    copy(true);
                    setTimeout(() => copy(false), 1800);
                  } catch {
                    const field = document.getElementById(
                      "manual-" + o.id,
                    ) as HTMLInputElement | null;
                    if (field) {
                      field.hidden = false;
                      field.focus();
                      field.select();
                    }
                  }
                }}
              >
                {copied ? <Check /> : <Copy />}
              </button>
            </div>
          </div>
          <span className={"orderState state" + step}>{label(o.status)}</span>
        </div>
        <input
          hidden
          readOnly
          className="print:hidden"
          id={"manual-" + o.id}
          value={o.id}
          aria-label={t("Copy order ID", "অর্ডার আইডি কপি করুন")}
          onFocus={(e) => e.target.select()}
        />
        <small>{date(o.date)}</small>
        {step >= 0 ? (
          <ol className="progressSteps">
            {stages.map((k, i) => {
              const Icon = icons[i];
              return (
                <li
                  key={k}
                  className={i <= step ? "reached" : ""}
                  aria-current={i === step ? "step" : undefined}
                >
                  <span>
                    <Icon size={19} />
                  </span>
                  {label(k)}
                </li>
              );
            })}
          </ol>
        ) : null}
        <details className="historyList">
          <summary>{t("Order history", "অর্ডারের ইতিহাস")}</summary>
          {o.history.map((h: any, i: number) => (
            <div className="pair" key={i}>
              {label(h.status)}
              <small>{date(h.date)}</small>
            </div>
          ))}
        </details>
      </section>
      <div className="receiptBody">
        <section className="panel itemList">
          <h3>
            <ShoppingBag />
            {t("Order summary", "অর্ডারের বিবরণ")}
          </h3>
          {o.items.map((i: any) => (
            (() => {
              const sourceItem = admin
                ? products.find((product: any) => product.id === i.id)?.source_item
                : undefined;
              let sourceUrl: string | undefined;
              try {
                const parsed = new URL(sourceItem);
                if (parsed.protocol === "https:" && !parsed.username && !parsed.password) {
                  sourceUrl = parsed.href;
                }
              } catch {
                // Products without an HTTPS supplier URL have no source link.
              }
              return (
                <div className="receiptLine" key={i.id + "|" + i.variant}>
                  <img
                    src={i.image}
                    alt=""
                    onError={(event) => {
                      // An older receipt can reference a retired product photo.
                      if (event.currentTarget.getAttribute("src") !== "/icon.png")
                        event.currentTarget.src = "/icon.png";
                    }}
                  />
                  <div>
                    {i.name}
                    <small>
                      {price(i.price)} × {num(i.qty)}
                    </small>
                    {sourceUrl && (
                      <a
                        className="link inline-flex items-center gap-1 print:hidden"
                        href={sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t("Product source", "পণ্যের উৎস")}
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                  <b>{price(i.price * i.qty)}</b>
                </div>
              );
            })()
          ))}
          <div className="pair">
            {t("Subtotal", "পণ্যের দাম")}
            <b>{price(o.subtotal)}</b>
          </div>
          <div className="pair">
            {t("Delivery fee", "ডেলিভারি চার্জ")}
            <b>{price(o.shipping)}</b>
          </div>
          {!!o.discount && (
            <div className="pair">
              {t("Discount", "ছাড়")} {o.code}
              <b>−{price(o.discount)}</b>
            </div>
          )}
          <div className="pair receiptTotal">
            {t("Total", "সর্বমোট")}
            <b>{price(o.total)}</b>
          </div>
        </section>
        <div className="receiptSide">
          <section className="panel">
            <h3>
              <MapPin />
              {t("Delivery address", "ডেলিভারির ঠিকানা")}
            </h3>
            <b>{o.name}</b>
            <div>{o.phone}</div>
            <p>{addr}</p>
            <small>
              {o.zone === "inside"
                ? t("Inside Dhaka", "ঢাকার ভেতরে")
                : t("Outside Dhaka", "ঢাকার বাইরে")}
            </small>
            {o.pin && (
              <a
                className="link"
                href={
                  "https://www.google.com/maps/search/?api=1&query=" +
                  o.pin.join(",")
                }
                target="_blank"
                rel="noreferrer"
              >
                <MapPin size={15} />
                {t("View delivery pin", "ম্যাপে ঠিকানা দেখুন")}
                <ExternalLink size={14} />
              </a>
            )}
            {o.note && (
              <p>
                {t("Note", "নোট")} · {o.note}
              </p>
            )}
          </section>
          <section className="panel">
            <h3>
              <Banknote />
              {t("Payment", "পেমেন্ট")}
            </h3>
            <div className="pair">
              {t("Cash on delivery", "ক্যাশ অন ডেলিভারি")}
              <b>{o.paid ? t("Paid", "পরিশোধিত") : t("Unpaid", "বাকি")}</b>
            </div>
          </section>
        </div>
      </div>
      <div className="invoiceButtons print:hidden">
        <button className="secondary" onClick={() => window.print()}>
          <Printer size={16} />
          {t("Print invoice", "ইনভয়েস প্রিন্ট করুন")}
        </button>
        {transitions[o.status]
          .filter((s) => admin || ["Cancelled", "Return requested"].includes(s))
          .map((s) => {
            const cancel = s === "Cancelled";
            const action = cancel
              ? t("Cancel order", "অর্ডার বাতিল")
              : s === "Return requested"
                ? t("Request return", "ফেরতের অনুরোধ")
                : s === "Confirmed"
                  ? t("Confirm order", "অর্ডার নিশ্চিত করুন")
                  : t("Mark as " + s, label(s) + " হিসেবে চিহ্নিত করুন");
            return (
              <ConfirmAction
                key={o.id + o.status + s}
                className={cancel ? "secondary cancelOrder" : "primary"}
                title={
                  cancel
                    ? t("Cancel this order?", "অর্ডারটি বাতিল করবেন?")
                    : s === "Return requested"
                      ? t("Request a return?", "ফেরতের অনুরোধ করবেন?")
                      : t(
                          "Update order status?",
                          "অর্ডারের অবস্থা পরিবর্তন করবেন?",
                        )
                }
                description={
                  <>
                    {t("Order", "অর্ডার")} <b>{o.id}</b>
                    <div className="kbChange">
                      <span>{label(o.status)}</span>
                      <span aria-hidden>→</span>
                      <strong>{label(s)}</strong>
                    </div>
                  </>
                }
                action={action}
                danger={cancel}
                bn={bn}
                onAccept={() => update(s)}
              >
                {admin && !cancel ? "Mark " + s : action}
              </ConfirmAction>
            );
          })}
      </div>
    </article>
  );
}
