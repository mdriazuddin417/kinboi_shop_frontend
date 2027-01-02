
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  ShoppingCart,
  Mic,
  MapPin,
  MapPinned,
  CircleHelp,
  ChevronDown,
} from "lucide-react";
import { api, money } from "./ui";
import { productPath } from "../seo";
import { LocationPicker, detect, voiceFields, digits } from "./place";
import type { Product } from "../shared";
import { googleCart, googleCheckoutContext, googleItem, trackGoogleEvent } from "./google-analytics";
type Row = Product & { key: string; qty: number; variant?: string };
type Tr = (en: string, bn: string) => string;
function Faq({ s, tr }: { s: any; tr: Tr }) {
  const topics = [
    [
      tr("How do I place an order?", "কীভাবে অর্ডার করব?"),
      tr(
        "Choose a product and quantity. Select Order now or open your cart and proceed to checkout. Enter your details, check the total and confirm once.",
        "পণ্য ও পরিমাণ বেছে অর্ডার করুন চাপুন। অথবা কার্ট থেকে চেকআউটে যান। তথ্য দিয়ে মোট টাকা দেখে একবার অর্ডার নিশ্চিত করুন।",
      ),
    ],
    [
      tr("What do I write in each box?", "কোন ঘরে কী লিখব?"),
      tr(
        "Enter the recipient’s name, an active 11-digit number and the house, road, area, thana and district. Use the note for landmarks or delivery instructions.",
        "প্রাপকের নাম, সচল ১১ সংখ্যার মোবাইল নম্বর, বাড়ি, রাস্তা, এলাকা, থানা ও জেলা লিখুন। প্রয়োজনে নোটে কাছের পরিচিত স্থান লিখুন।",
      ),
    ],
    [
      tr(
        "Why must the mobile number be correct?",
        "সঠিক মোবাইল নম্বর কেন জরুরি?",
      ),
      tr(
        "Our team and the courier may call about delivery. You also need this number and your order ID to track the parcel.",
        "অর্ডার নিশ্চিত করতে ও পণ্য দিতে এই নম্বরে ফোন আসতে পারে। অর্ডার ট্র্যাক করতেও নম্বরটি লাগবে।",
      ),
    ],
    [
      tr("How much is the delivery charge?", "ডেলিভারি চার্জ কত?"),
      tr("Inside Dhaka ", "ঢাকার ভেতরে ") +
        money(s.inside) +
        tr(" and outside Dhaka ", " এবং ঢাকার বাইরে ") +
        money(s.outside) +
        tr(
          ". Check the detected area before confirming.",
          "। অর্ডারের আগে এলাকা মিলিয়ে নিন।",
        ),
    ],
    [
      tr("How many days does delivery take?", "ডেলিভারিতে কত দিন লাগে?"),
      tr(
        "Timing depends on your area and courier availability. Contact us with your district and thana for an estimate.",
        "এলাকা ও কুরিয়ারের ওপর সময় নির্ভর করে। আনুমানিক সময় জানতে জেলা ও থানা জানিয়ে যোগাযোগ করুন।",
      ),
    ],
    [
      tr(
        "How do I pay? Do I have to pay in advance?",
        "কীভাবে টাকা দেব? অগ্রিম লাগবে?",
      ),
      tr(
        "This checkout takes no advance payment. Pay the courier in cash. If a delivery fee is needed in advance, we will discuss it with you before processing.",
        "চেকআউটে অগ্রিম টাকা নেওয়া হয় না। কুরিয়ারকে নগদ দিন। অগ্রিম ডেলিভারি চার্জ প্রয়োজন হলে অর্ডার প্রক্রিয়া করার আগে আপনার সঙ্গে আলোচনা করব।",
      ),
    ],
    [
      tr("What happens after I order?", "অর্ডারের পর কী হবে?"),
      tr(
        "Save the order ID shown on your receipt. We may call to confirm. Open Track order to check progress.",
        "রসিদের অর্ডার আইডি রাখুন। নিশ্চিত করতে ফোন আসতে পারে। অর্ডার ট্র্যাক থেকে অবস্থা দেখুন।",
      ),
    ],
    [
      tr(
        "Can I check the product before I pay?",
        "টাকা দেওয়ার আগে পণ্য দেখতে পারব?",
      ),
      tr(
        "Check with us before ordering. Opening a parcel before payment depends on the courier’s rules.",
        "আগে পার্সেল খোলা কুরিয়ারের নিয়মের ওপর নির্ভর করে। অর্ডারের আগে আমাদের জিজ্ঞেস করুন।",
      ),
    ],
    [
      tr(
        "Can I return or exchange the product later?",
        "পণ্য ফেরত বা বদল করা যাবে?",
      ),
      tr("For exchanges contact support. ", "বদলাতে সাপোর্টে যোগাযোগ করুন। ") +
        (s.returns ===
        "Request a return within 7 days of delivery from order tracking. Keep the original box and accessories."
          ? tr(
              s.returns,
              "পণ্য পাওয়ার ৭ দিনের মধ্যে অর্ডার ট্র্যাক থেকে ফেরতের অনুরোধ করুন। বাক্স ও সব আনুষঙ্গিক জিনিস রাখুন।",
            )
          : s.returns),
    ],
    [
      tr("Is there a warranty?", "ওয়ারেন্টি আছে কি?"),
      tr(
        "Coverage varies by product. Check the listing or confirm the terms with us before buying.",
        "পণ্যভেদে ওয়ারেন্টি ভিন্ন। বিবরণ দেখুন বা কেনার আগে জেনে নিন।",
      ),
    ],
    [
      tr(
        "Can I cancel the order or correct a mistake?",
        "অর্ডার বাতিল বা ভুল সংশোধন করব কীভাবে?",
      ),
      tr(
        "Use Track order and choose Cancel if available. To correct a phone number or address, contact support immediately with your order ID.",
        "অর্ডার ট্র্যাকে বাতিলের অপশন থাকলে ব্যবহার করুন। নম্বর বা ঠিকানা সংশোধনে দ্রুত অর্ডার আইডিসহ যোগাযোগ করুন।",
      ),
    ],
    [
      tr("How do I contact you?", "যোগাযোগ করব কীভাবে?"),
      <span>
        {tr("Call ", "ফোন করুন ")}
        <a className="link" href={"tel:+88" + s.contact}>
          {s.contact}
        </a>
        {tr(" or ", " অথবা ")}
        <a className="link" href="#support">
          {tr("message support", "মেসেজ দিন")}
        </a>
      </span>,
    ],
  ];
  return (
    <section className="panel faq">
      <div className="flex items-center gap-3">
        <CircleHelp />
        <div>
          <h2>{tr("Good to know before you order", "অর্ডারের আগে জেনে নিন")}</h2>
          <small>
            {tr(
              "Press a question to read its answer.",
              "উত্তর দেখতে প্রশ্নে চাপুন।",
            )}
          </small>
        </div>
      </div>
      <div className="questions">
        {topics.map(([q, a], i) => (
          <details key={i}>
            <summary>
              <b>{i + 1}</b>
              {q}
              <ChevronDown size={15} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
export function OrderFlow({
  rows,
  step,
  add,
  u,
  s,
  tr,
  count,
  checkout,
  done,
}: {
  rows: Row[];
  step: any;
  add: any;
  u: any;
  s: any;
  tr: Tr;
  count: number;
  checkout: boolean;
  done: any;
}) {
  const [code, apply] = useState(""),
    [draft, enter] = useState(""),
    [quote, setQuote] = useState<any>(),
    [error, warn] = useState(""),
    [busy, sending] = useState(false);
  const [pin, setPin] = useState<[number, number]>(),
    [locating, pending] = useState(false);
  const [name, setName] = useState(u?.name || ""),
    [phone, setPhone] = useState(u?.phone || ""),
    [address, setAddress] = useState(""),
    [manual, override] = useState(""),
    [edit, change] = useState(false),
    [district, setDistrict] = useState<string>(),
    [thana, setThana] = useState<string>();
  const [lang, voiceLang] = useState("bn-BD"),
    [msg, say] = useState(""),
    [listening, listen] = useState(false),
    rec = useRef<any>(null);
  useEffect(() => {
    const c = sessionStorage.coupon || "";
    apply(c);
    enter(c);
    return () => rec.current?.abort();
  }, []);
  const area = detect(address),
    zone = manual || area.zone;
  function update(a: string) {
    setAddress(a);
    override("");
    setDistrict(undefined);
    setThana(undefined);
  }
  const items = rows.map(({ id, variant, qty }) => ({ id, variant, qty }));
  const key = JSON.stringify([
    items,
    zone,
    code,
    s.inside,
    s.outside,
    rows.map((x) => [x.stock, x.price]),
  ]);
  useEffect(() => {
    let active = true;
    warn("");
    if (items.length)
      api("quote", { items, zone, code })
        .then((v) => {
          if (active) setQuote({ ...v, key });
        })
        .catch((e) => {
          if (active) {
            setQuote(null);
            warn(e.message);
          }
        });
    return () => {
      active = false;
    };
  }, [key]);
  const q = quote?.key === key ? quote : null;
  const lastFunnelEvent = useRef("");
  function analyticsCart(quotation: NonNullable<typeof q>) {
    const discountRatio = quotation.subtotal ? quotation.discount / quotation.subtotal : 0;
    const items = rows.map((row) => {
      const item = googleItem(row, row.qty);
      const discount = Math.round(item.price * discountRatio * 100) / 100;
      return { ...item, price: Math.round((item.price - discount) * 100) / 100, discount };
    });
    return googleCart(items, {
      value: quotation.subtotal - quotation.discount,
      ...(quotation.code ? { coupon: quotation.code.slice(0, 100) } : {}),
    });
  }
  useEffect(() => {
    const event = checkout ? "begin_checkout" : "view_cart";
    if (!q || !count || event === lastFunnelEvent.current) return;
    lastFunnelEvent.current = event;
    trackGoogleEvent(event, analyticsCart(q));
  }, [checkout, count, q]);
  const total = q ? money(q.total - (checkout ? 0 : q.shipping)) : "…";
  function voice() {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const R =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!R) {
      say(
        tr(
          "Voice entry is unavailable here. Please type your details.",
          "এই ব্রাউজারে ভয়েস সুবিধা নেই। তথ্য লিখুন।",
        ),
      );
      return;
    }
    const r = (rec.current = new R());
    r.lang = lang;
    r.onend = () => listen(false);
    r.onerror = () =>
      say(
        tr(
          "Check microphone permission or type below.",
          "মাইক্রোফোনের অনুমতি দিন বা লিখুন।",
        ),
      );
    r.onresult = (e: any) => {
      const v = voiceFields(e.results[0][0].transcript);
      if (v.name) setName(v.name);
      if (v.phone) setPhone(v.phone);
      if (v.address) update(v.address);
      say(
        tr("Check all three fields before confirming.", "তিনটি ঘর মিলিয়ে নিন।"),
      );
    };
    try {
      say("");
      listen(true);
      r.start();
    } catch {
      listen(false);
      r.onerror();
    }
  }
  const errorBox = error && (
    <div role="alert" className="text-red-600">
      {error}{" "}
      {code && (
        <button type="button" className="underline" onClick={() => coupon("")}>
          {tr("Remove coupon", "কুপন সরান")}
        </button>
      )}
    </div>
  );
  function coupon(c: string) {
    sessionStorage.coupon = c;
    enter(c);
    apply(c);
  }
  const summary = (
    <aside className="panel bill">
      {checkout ? (
        <>
          <div className="pair">
            <h2>{tr("Your order", "আপনার অর্ডার")}</h2>
            <small>
              {count} {tr(count === 1 ? "item" : "items", "টি পণ্য")}
            </small>
          </div>
          {rows.map((i) => (
            <div key={i.key} className="billItem">
              <div>
                <img alt="" src={i.image} />
                <b>{i.qty}</b>
              </div>
              <div>
                <strong>{i.name}</strong>
                <small>
                  {i.variant} {money(i.price)} × {i.qty}
                </small>
              </div>
              <b>{money(i.price * i.qty)}</b>
            </div>
          ))}
        </>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            coupon(draft.trim().toUpperCase());
          }}
        >
          <input
            aria-label="Coupon code"
            placeholder={tr("COUPON CODE", "কুপন কোড")}
            value={draft}
            onChange={(e) => enter(e.target.value)}
          />
          <button className="secondary">{tr("Apply", "প্রয়োগ")}</button>
        </form>
      )}
      <hr />
      <div className="pair">
        {tr("Subtotal", "পণ্যের দাম")}
        <span>{q ? money(q.subtotal) : "…"}</span>
      </div>
      {!!q?.discount && (
        <div className="pair text-emerald-600">
          <button onClick={() => coupon("")}>{code} ×</button>−
          {money(q.discount)}
        </div>
      )}
      <div className="pair">
        {tr("Delivery charge", "ডেলিভারি চার্জ")}
        <span>
          {checkout
            ? money(s[zone])
            : tr("Calculated at checkout", "চেকআউটে হিসাব হবে")}
        </span>
      </div>
      <hr />
      <h2 className="pair" aria-live="polite">
        {tr("Total", "মোট")}
        <span>{total}</span>
      </h2>
      {errorBox}
      {checkout ? (
        <>
          {!address && (
            <small>
              {tr(
                "Outside Dhaka delivery is shown until you enter your address.",
                "ঠিকানা দিলে ডেলিভারি চার্জ আপডেট হবে। এখন ঢাকার বাইরের চার্জ দেখানো হচ্ছে।",
              )}
            </small>
          )}
          <a className="link text-center" href="/cart">
            {tr("Change cart", "কার্ট পরিবর্তন")}
          </a>
        </>
      ) : (
        <>
          <a className="primary" href={q ? "/checkout" : undefined}>
            {tr("Proceed to checkout", "চেকআউটে যান")}
            <ArrowRight size={17} />
          </a>
          <a href="/#all" className="secondary">
            {tr("Continue shopping", "আরও কেনাকাটা করুন")}
          </a>
        </>
      )}
    </aside>
  );
  if (!checkout || !count)
    return (
      <section className="bagPage">
        <h1>
          {tr("Cart", "কার্ট")} {count > 0 && <small>({count})</small>}
        </h1>
        {!count ? (
          <div className="panel noCart">
            <ShoppingCart />
            <p>{tr("Your cart is empty.", "আপনার কার্ট খালি।")}</p>
            <a href="/#all" className="primary">
              {tr("Continue shopping", "কেনাকাটা করুন")}
            </a>
          </div>
        ) : (
          <div className="bagGrid">
            <div>
              {rows.map((i) => (
                <article className="panel cartLine" key={i.key}>
                  <img src={i.image} alt={i.name} />
                  <div>
                    <a href={productPath(i)}>
                      {i.name} {i.variant && "· " + i.variant}
                    </a>
                    <p>
                      {money(i.price)} × {i.qty} ={" "}
                      <strong>{money(i.price * i.qty)}</strong>
                    </p>
                    <div className="pair">
                      {step(
                        i.qty,
                        (n: number) => add(i, n, false, i.variant),
                        i.stock,
                      )}
                      <button
                        className="text-red-600"
                        onClick={() => add(i, -i.qty, false, i.variant)}
                      >
                        {tr("Remove", "সরান")}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {summary}
          </div>
        )}
      </section>
    );
  return (
    <div className="payPage" aria-busy={busy}>
      <div className="payGrid">
        <form
          className="panel ship"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!q || busy || listening || locating) return;
            sending(true);
            warn("");
            const note = new FormData(e.currentTarget).get("note");
            try {
              trackGoogleEvent("add_payment_info", {
                ...analyticsCart(q),
                payment_type: "Cash on delivery",
              });
              const ga4 = await googleCheckoutContext();
              done(
                await api("checkout", {
                  name,
                  phone,
                  address,
                  zone,
                  items,
                  note,
                  code,
                  total: q.total,
                  pin,
                  district: district ?? area.district,
                  thana: thana ?? area.thana,
                  ga4,
                }),
              );
            } catch (e) {
              warn((e as Error).message);
              sending(false);
            }
          }}
        >
          <h1>
            {tr(
              "Fill in the form below with the correct details to place your order",
              "অর্ডার করতে নিচের ফর্মে সঠিক তথ্য দিন",
            )}
          </h1>
          <div className="voice">
            <div className="flex gap-2 flex-wrap items-center">
              <button className="primary" type="button" onClick={voice}>
                <Mic size={16} />
                {listening
                  ? tr("Stop listening", "থামুন")
                  : tr("Fill the form by voice", "মুখে বলে ফর্ম পূরণ করুন")}
              </button>
              <div>
                {["bn-BD", "en-US"].map((l, i) => (
                  <button
                    type="button"
                    key={l}
                    aria-pressed={lang === l}
                    onClick={() => voiceLang(l)}
                  >
                    {i ? "English" : "বাংলা"}
                  </button>
                ))}
              </div>
            </div>
            <small>
              {msg ||
                (lang === "bn-BD"
                  ? "বলুন “আমার নাম হাসান, ফোন নম্বর ০১৭…, ঠিকানা বাড়ি ১২, ধানমন্ডি, ঢাকা”। এরপর তথ্য মিলিয়ে নিন।"
                  : "Say “My name is Hasan, phone number 017…, address House 12, Dhanmondi, Dhaka”. Check each field.")}
            </small>
          </div>
          <label>
            {tr("Your name", "আপনার নাম")} *
            <input
              required
              autoComplete="name"
              maxLength={180}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tr("Your full name", "পুরো নাম")}
            />
          </label>
          <label>
            {tr("Mobile number", "মোবাইল নম্বর")} *
            <input
              type="tel"
              autoComplete="tel"
              required
              pattern="01[3-9][0-9]{8}"
              value={phone}
              onChange={(e) =>
                setPhone(
                  digits(e.target.value)
                    .replace(/[^0-9]/g, "")
                    .replace(/^880/, "0"),
                )
              }
              placeholder={tr(
                "Your 11-digit mobile number",
                "১১ সংখ্যার মোবাইল নম্বর",
              )}
            />
            <small>
              {tr(
                "Please use an active number. We may call to confirm before dispatch.",
                "সচল নম্বর দিন। পণ্য পাঠানোর আগে ফোন করা হতে পারে।",
              )}
            </small>
          </label>
          <div>
            <label>
              {tr("Full address", "সম্পূর্ণ ঠিকানা")} *
              <textarea
                autoComplete="street-address"
                required
                minLength={6}
                maxLength={2000}
                value={address}
                onChange={(e) => update(e.target.value)}
                placeholder={tr(
                  "House no, road, area, thana, district",
                  "বাড়ি, রাস্তা, এলাকা, থানা, জেলা",
                )}
              />
            </label>
            <small>
              {tr(
                "Include house, road, area, thana and district in Bangla or English.",
                "বাংলা বা ইংরেজিতে বাড়ি, রাস্তা, এলাকা, থানা ও জেলা লিখুন।",
              )}
            </small>
            <LocationPicker
              {...{ tr, update, address, pin, setPin, pending }}
            />
            <div className={address ? "matched" : "areaPick"}>
              {address && (
                <>
                  ✓ {tr("District", "জেলা")}{" "}
                  <b>{(district ?? area.district) || "—"}</b> ·{" "}
                  {tr("Thana", "থানা")} <b>{(thana ?? area.thana) || "—"}</b>{" "}
                  ·{" "}
                </>
              )}
              {zone === "inside"
                ? tr("Inside Dhaka", "ঢাকার ভেতরে")
                : tr("Outside Dhaka", "ঢাকার বাইরে")}{" "}
              <button
                type="button"
                className="underline"
                onClick={() => change(!edit)}
              >
                {tr("Change", "পরিবর্তন")}
              </button>
            </div>
            {edit && (
              <div className="grid gap-2">
                <input
                  aria-label="District"
                  placeholder={tr("District", "জেলা")}
                  value={district ?? area.district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    override(detect(e.target.value).zone);
                  }}
                />
                <input
                  aria-label="Thana"
                  placeholder={tr("Thana", "থানা")}
                  value={thana ?? area.thana}
                  onChange={(e) => setThana(e.target.value)}
                />
                <select
                  aria-label="Delivery zone"
                  value={zone}
                  onChange={(e) => override(e.target.value)}
                >
                  <option value="inside">
                    {tr("Inside Dhaka", "ঢাকার ভিতরে")} · {money(s.inside)}
                  </option>
                  <option value="outside">
                    {tr("Outside Dhaka", "ঢাকার বাইরে")} · {money(s.outside)}
                  </option>
                </select>
              </div>
            )}
          </div>
          <label>
            {tr("Order note (optional)", "অর্ডার নোট (ঐচ্ছিক)")}
            <input name="note" maxLength={300} />
          </label>
          <h2>{tr("Payment method", "পেমেন্ট পদ্ধতি")}</h2>
          <div className="cod">
            <input
              type="radio"
              checked
              readOnly
              aria-label="Cash on Delivery"
            />
            {tr("Cash on Delivery", "ক্যাশ অন ডেলিভারি")}
            <small>
              {tr(
                "Pay cash when you receive the product",
                "পণ্য পেয়ে নগদ টাকা দিন",
              )}
            </small>
          </div>
          <div className="space-y-2 rounded-xl bg-[var(--soft)] p-3 text-sm leading-relaxed">
            <div>
              {tr(
                "Check the parcel with the courier and record the full unboxing. Report damage or a wrong item immediately. If you refuse delivery, a delivery or return charge may apply.",
                "কুরিয়ারের সামনে পার্সেল পরীক্ষা করুন এবং খোলার পুরো ভিডিও রাখুন। ক্ষতি বা ভুল পণ্য পেলে সঙ্গে সঙ্গে জানান। পার্সেল ফিরিয়ে দিলে ডেলিভারি বা ফেরত পাঠানোর চার্জ লাগতে পারে।",
              )}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <a href="/terms-of-service" target="_blank" rel="noopener" className="link">
                {tr("Terms of Service", "সেবার শর্তাবলি")}
              </a>
              <a href="/privacy-policy" target="_blank" rel="noopener" className="link">
                {tr("Privacy Policy", "গোপনীয়তা নীতি")}
              </a>
            </div>
          </div>
          {errorBox}
          <button
            className="primary confirmOrder"
            disabled={!q || busy || listening || locating}
          >
            {busy ? tr("Placing order…","অর্ডার হচ্ছে…") : tr("Confirm order", "অর্ডার নিশ্চিত করুন")}
            <b>
              {tr("Total", "মোট")} {total}
            </b>
          </button>
          <small className="text-center">
            {tr(
              "Our team may call you to confirm the order.",
              "অর্ডার নিশ্চিত করতে আমাদের টিম ফোন করতে পারে।",
            )}
          </small>
        </form>
        {summary}
      </div>
      <Faq {...{ s, tr }} />
    </div>
  );
}
