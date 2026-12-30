"use client";

import {
  CheckCircle2,
  Clock,
  MessageCircle,
  PackageCheck,
  Phone,
  RotateCcw,
  ShieldCheck,
  Truck,
  XCircle,
} from "lucide-react";

type Props = {
  settings: {
    brand?: string;
    contact?: string;
    returns?: string;
  };
  tr: (en: string, bd: string) => string;
};

export function ReturnPolicy({ settings, tr }: Props) {
  const brand = (settings?.brand || "Kinboi") + ".shop";
  const contact = settings?.contact?.trim() || "";
  const storeNote = settings?.returns?.trim();
  const waNumber = contact
    ? contact.startsWith("88")
      ? contact
      : "88" + contact.replace(/^\+/, "")
    : "";

  const highlights = [
    {
      icon: Clock,
      title: tr("7-day window", "৭ দিনের সময়সীমা"),
      text: tr(
        "Request a return within 7 days of delivery.",
        "ডেলিভারির ৭ দিনের মধ্যে রিটার্নের অনুরোধ করুন।",
      ),
    },
    {
      icon: PackageCheck,
      title: tr("Original condition", "মূল অবস্থা"),
      text: tr(
        "Keep the product, original box, and all accessories.",
        "পণ্য, মূল বক্স এবং সব অ্যাক্সেসরিজ অক্ষত রাখুন।",
      ),
    },
    {
      icon: RotateCcw,
      title: tr("Easy request", "সহজ প্রক্রিয়া"),
      text: tr(
        "Start from Order Tracking or contact support.",
        "অর্ডার ট্র্যাকিং বা সাপোর্টে যোগাযোগ করে শুরু করুন।",
      ),
    },
  ];

  const eligible = [
    tr(
      "Product is damaged, defective, or not working on arrival.",
      "পণ্যটি ক্ষতিগ্রস্ত, ত্রুটিপূর্ণ বা কাজ না করলে।",
    ),
    tr(
      "Wrong item, model, color, or quantity was delivered.",
      "ভুল পণ্য, মডেল, রঙ বা পরিমাণ ডেলিভারি হলে।",
    ),
    tr(
      "Unused item with original packaging, seals, tags, and all included accessories intact.",
      "অব্যবহৃত পণ্য যা মূল প্যাকেজিং, সিল, ট্যাগ এবং সব অ্যাক্সেসরিজসহ অক্ষত আছে।",
    ),
  ];

  const ineligible = [
    tr(
      "Requests made more than 7 days after delivery.",
      "ডেলিভারির ৭ দিন পার হওয়ার পর করা অনুরোধ।",
    ),
    tr(
      "Products showing physical damage, water damage, or signs of misuse after delivery.",
      "ডেলিভারির পর শারীরিক ক্ষতি, পানির ক্ষতি বা অপব্যবহারের চিহ্ন থাকা পণ্য।",
    ),
    tr(
      "Missing original box, warranty card, cables, or accessories.",
      "মূল বক্স, ওয়ারেন্টি কার্ড, কেবল বা অ্যাক্সেসরিজ অনুপস্থিত থাকলে।",
    ),
    tr(
      "Items opened or used where resale hygiene or safety is affected (for example, ear tips or personal care blades), unless defective on arrival.",
      "খোলা বা ব্যবহৃত পণ্য যেখানে হাইজিন বা নিরাপত্তা জড়িত (যেমন ইয়ার টিপস বা পার্সোনাল কেয়ার ব্লেড), যদি না শুরু থেকেই ত্রুটিপূর্ণ হয়।",
    ),
  ];

  const steps = [
    {
      title: tr("Check your order", "আপনার অর্ডার যাচাই করুন"),
      text: tr(
        "Open Track Order with your order ID and phone number.",
        "আপনার অর্ডার আইডি ও ফোন নম্বর দিয়ে অর্ডার ট্র্যাক পেজে যান।",
      ),
    },
    {
      title: tr("Submit a return request", "রিটার্নের অনুরোধ পাঠান"),
      text: tr(
        "Select Request return or reach out by phone/WhatsApp with a brief description and clear photos or video of the issue.",
        "রিটার্নের অনুরোধ বাটনে ক্লিক করুন অথবা সমস্যার সংক্ষিপ্ত বিবরণ ও ছবি/ভিডিওসহ ফোন বা হোয়াটসঅ্যাপে যোগাযোগ করুন।",
      ),
    },
    {
      title: tr("Verification & pickup", "যাচাই ও সংগ্রহ"),
      text: tr(
        "Our support team confirms eligibility and coordinates courier pickup or drop-off instructions.",
        "আমাদের সাপোর্ট টিম অনুরোধ যাচাই করে কুরিয়ার পিকআপ বা ফেরত পাঠানোর নির্দেশনা জানাবে।",
      ),
    },
    {
      title: tr("Replacement or refund", "বদল বা রিফান্ড"),
      text: tr(
        "Once we receive and inspect the returned item, we arrange a replacement or refund through our support team.",
        "ফেরত পাওয়া পণ্যটি পরীক্ষা করার পর আমরা রিপ্লেসমেন্ট বা রিফান্ডের ব্যবস্থা করব।",
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-2">
      <section className="panel space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--blue)]">
          <ShieldCheck size={18} />
          <span>{brand}</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
          {tr("Return & Refund Policy", "রিটার্ন ও রিফান্ড নীতি")}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
          {tr(
            `At ${brand}, we want you to shop with confidence. If something arrives damaged, defective, or different from what you ordered, you can request a return within 7 days of delivery.`,
            `${brand}-এ নিশ্চিন্তে কেনাকাটা করুন। কোনো পণ্য ক্ষতিগ্রস্ত, ত্রুটিপূর্ণ বা অর্ডারের সাথে অমিল হলে ডেলিভারির ৭ দিনের মধ্যে রিটার্নের অনুরোধ করতে পারবেন।`,
          )}
        </p>
        {storeNote && (
          <div className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-4 text-sm font-medium text-[var(--ink)]">
            {storeNote}
          </div>
        )}
        <div className="grid gap-3 pt-2 sm:grid-cols-3">
          {highlights.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4"
            >
              <Icon size={20} className="mb-2 text-[var(--blue)]" />
              <div className="font-bold text-[var(--ink)]">{title}</div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                {text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="panel space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--ink)]">
            <CheckCircle2 size={20} className="text-[var(--green)]" />
            {tr("Eligible for return", "রিটার্নের যোগ্য")}
          </h2>
          <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--muted)]">
            {eligible.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--green)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--ink)]">
            <XCircle size={20} className="text-[var(--blue)]" />
            {tr("Not eligible for return", "রিটার্নের অযোগ্য")}
          </h2>
          <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--muted)]">
            {ineligible.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--blue)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel space-y-4">
        <h2 className="text-lg font-bold text-[var(--ink)]">
          {tr("How to request a return", "কীভাবে রিটার্নের অনুরোধ করবেন")}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {steps.map(({ title, text }, idx) => (
            <div
              key={title}
              className="flex gap-3 rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--pale)] text-xs font-extrabold text-[var(--blue)]">
                {idx + 1}
              </span>
              <div>
                <div className="font-bold text-[var(--ink)]">{title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  {text}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="pt-1">
          <a href="#track" className="link text-sm font-semibold">
            {tr("Go to Order Tracking", "অর্ডার ট্র্যাকিংয়ে যান")}
          </a>
        </div>
      </section>

      <section className="panel space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--ink)]">
          <Truck size={20} className="text-[var(--blue)]" />
          {tr(
            "Exchanges, Refunds & Shipping",
            "এক্সচেঞ্জ, রিফান্ড ও ডেলিভারি চার্জ",
          )}
        </h2>
        <div className="space-y-3 text-sm leading-relaxed text-[var(--muted)]">
          <p>
            <strong className="text-[var(--ink)]">
              {tr("Inspection & approval: ", "পরীক্ষা ও অনুমোদন: ")}
            </strong>
            {tr(
              "Returned items are inspected upon arrival to confirm they meet the return criteria above.",
              "ফেরত আসা পণ্যগুলো উপরের শর্ত পূরণ করে কিনা তা যাচাই করা হয়।",
            )}
          </p>
          <p>
            <strong className="text-[var(--ink)]">
              {tr("Exchanges: ", "এক্সচেঞ্জ: ")}
            </strong>
            {tr(
              "If a replacement is in stock, we ship a replacement item after your return is approved.",
              "স্টকে থাকলে অনুমোদনের পর রিপ্লেসমেন্ট পণ্য পাঠানো হয়।",
            )}
          </p>
          <p>
            <strong className="text-[var(--ink)]">
              {tr("Refunds: ", "রিফান্ড: ")}
            </strong>
            {tr(
              "If a replacement is unavailable or a refund is approved, our support team will confirm the refund method and timeline with you.",
              "রিপ্লেসমেন্ট পাওয়া না গেলে বা রিফান্ড অনুমোদিত হলে আমাদের সাপোর্ট টিম রিফান্ড পদ্ধতি ও সময়সীমা জানিয়ে দেবে।",
            )}
          </p>
          <p>
            <strong className="text-[var(--ink)]">
              {tr("Defective or wrong items: ", "ত্রুটিপূর্ণ বা ভুল পণ্য: ")}
            </strong>
            {tr(
              "Contact us on the day of delivery with your order ID and a continuous video showing the sealed parcel, label and full unboxing. We need to submit evidence to the supplier within 24 hours, even though our shop accepts eligible return requests for 7 days.",
              "ডেলিভারির দিনই অর্ডার আইডি এবং সিল করা পার্সেল, লেবেল ও প্যাকেট খোলার একটানা ভিডিওসহ আমাদের জানান। আমাদের দোকানে যোগ্য পণ্যের রিটার্নের অনুরোধ ৭ দিন পর্যন্ত করা গেলেও সরবরাহকারীকে ২৪ ঘণ্টার মধ্যে প্রমাণ দিতে হয়।",
            )}
          </p>
        </div>
      </section>

      <section className="panel space-y-3">
        <h2 className="text-lg font-bold text-[var(--ink)]">
          {tr("Need help with a return?", "রিটার্ন নিয়ে সাহায্য প্রয়োজন?")}
        </h2>
        <p className="text-sm text-[var(--muted)]">
          {tr(
            "Reach our customer support team with your order ID and phone number.",
            "আপনার অর্ডার আইডি ও ফোন নম্বরসহ আমাদের কাস্টমার সাপোর্টে যোগাযোগ করুন।",
          )}
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-1 text-sm font-semibold">
          {contact && (
            <a href={"tel:" + contact} className="link">
              <Phone size={16} />
              {contact}
            </a>
          )}
          {waNumber && (
            <a
              href={"https://wa.me/" + waNumber}
              target="_blank"
              rel="noopener noreferrer"
              className="link"
            >
              <MessageCircle size={16} />
              WhatsApp
            </a>
          )}
          <a href="#support" className="link">
            {tr("Customer support form", "কাস্টমার সাপোর্ট ফর্ম")}
          </a>
        </div>
      </section>
    </div>
  );
}
