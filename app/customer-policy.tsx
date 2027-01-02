import { FileText, MessageCircle, Phone, ShieldCheck } from "lucide-react";

type Translate = (en: string, bn: string) => string;

type Props = {
  page: "privacy-policy" | "terms-of-service";
  settings: { brand: string; contact: string };
  tr: Translate;
};

function privacySections(tr: Translate) {
  return [
    [
      tr("Orders and accounts", "অর্ডার ও অ্যাকাউন্ট"),
      tr(
        "We use your name, phone number, address, delivery instructions and order details to confirm purchases, arrange delivery, handle returns and answer questions. If you register, we also use your sign-in details to manage your account and show your orders.",
        "কেনাকাটা নিশ্চিত করতে, পণ্য পৌঁছাতে, রিটার্নের ব্যবস্থা করতে ও প্রশ্নের উত্তর দিতে আমরা আপনার নাম, ফোন নম্বর, ঠিকানা, ডেলিভারি নির্দেশনা ও অর্ডারের তথ্য ব্যবহার করি। নিবন্ধন করলে আপনার লগইন তথ্য দিয়ে অ্যাকাউন্ট পরিচালনা করি এবং আপনার অর্ডারগুলো দেখাই।",
      ),
      tr(
        "We keep support messages and any evidence you send to review a claim. If you post a review, other shoppers can see your name, rating and comments.",
        "অভিযোগ যাচাইয়ের জন্য আমরা আপনার মেসেজ ও পাঠানো প্রমাণ সংরক্ষণ করি। রিভিউ দিলে অন্য ক্রেতারা আপনার নাম, রেটিং ও মন্তব্য দেখতে পাবেন।",
      ),
    ],
    [
      tr("Who receives your information", "যাদের সঙ্গে তথ্য শেয়ার করি"),
      tr(
        "We share the order and delivery details needed by our fulfilment partner ResellKori, the supplier and the courier. They may use these details to verify, pack, deliver or collect your order. We may share unboxing evidence with the supplier to assess a return.",
        "অর্ডার যাচাই, প্যাকিং, ডেলিভারি ও ফেরত আনার জন্য প্রয়োজনীয় তথ্য আমাদের সহযোগী ResellKori, পণ্য সরবরাহকারী ও কুরিয়ারকে দিই। রিটার্নের অনুরোধ যাচাই করতে সরবরাহকারীকে আনবক্সিং ভিডিও বা ছবি পাঠাতে পারি।",
      ),
      tr(
        "Hosting and messaging providers help us run the shop. We may contact you by phone or WhatsApp. If staff alerts are enabled, Telegram or browser notifications may carry order and contact details to our team.",
        "দোকান পরিচালনায় আমরা হোস্টিং ও মেসেজিং সেবা ব্যবহার করি। ফোন বা হোয়াটসঅ্যাপে আপনার সঙ্গে যোগাযোগ করতে পারি। কর্মীদের জন্য নোটিফিকেশন চালু থাকলে টেলিগ্রাম বা ব্রাউজারের মাধ্যমে আমাদের টিম অর্ডার ও যোগাযোগের তথ্য পেতে পারে।",
      ),
    ],
    [
      tr("Cookies and browser storage", "কুকি ও ব্রাউজারে সংরক্ষিত তথ্য"),
      tr(
        "Cookies keep you signed in. Your browser remembers your cart, wishlist, comparisons, recent products, language and theme. You can clear site data in your browser, which may sign you out and remove these saved items.",
        "কুকি আপনাকে লগইন অবস্থায় রাখে। কার্ট, পছন্দের তালিকা, তুলনার তালিকা, সম্প্রতি দেখা পণ্য, ভাষা ও থিম ব্রাউজারে থাকে। ব্রাউজার থেকে সাইটের তথ্য মুছলে আপনি লগআউট হয়ে যেতে পারেন এবং এসব তালিকা মুছে যেতে পারে।",
      ),
    ],
    [
      tr("Analytics and advertising", "বিশ্লেষণ ও বিজ্ঞাপন"),
      tr(
        "Google Analytics helps us understand how shoppers use our store. It may receive page views, product and cart activity, order IDs and amounts, and browser and session identifiers.",
        "ক্রেতারা কীভাবে আমাদের স্টোর ব্যবহার করেন, তা বুঝতে আমরা Google Analytics ব্যবহার করি। এটি পেজ ভিউ, পণ্য ও কার্টের কার্যকলাপ, অর্ডার আইডি ও মূল্য এবং ব্রাউজার ও সেশনের শনাক্তকারী পেতে পারে।",
      ),
      tr(
        "When enabled, Meta Pixel and the Conversions API help us measure ads. Meta may receive page URLs, searches, product and cart activity, order IDs and values, support form submission events, IP addresses, browser details and cookie identifiers.",
        "চালু থাকলে Meta Pixel ও Conversions API দিয়ে বিজ্ঞাপনের ফলাফল পরিমাপ করি। Meta পেজের লিংক, অনুসন্ধান, দেখা বা কার্টে রাখা পণ্য, অর্ডার আইডি ও মূল্য, সাপোর্ট ফর্ম জমা দেওয়ার ঘটনা, আইপি ঠিকানা, ব্রাউজারের তথ্য ও কুকি শনাক্তকারী পেতে পারে।",
      ),
      tr(
        "To match activity to an account, our servers may also send Meta hashed versions of your name, phone number, district and account ID. Hashing transforms these values into codes that Meta can compare with its records. Blocking cookies alone does not stop server-side events.",
        "অ্যাকাউন্টের সঙ্গে কার্যকলাপ মেলাতে আমাদের সার্ভার আপনার নাম, ফোন নম্বর, জেলা ও অ্যাকাউন্ট আইডি হ্যাশ করে Meta-কে পাঠাতে পারে। হ্যাশ করলে তথ্য কোডে রূপান্তরিত হয়, যা Meta তার রেকর্ডের সঙ্গে মেলাতে পারে। শুধু কুকি বন্ধ করলে সার্ভার থেকে তথ্য পাঠানো বন্ধ হয় না।",
      ),
    ],
    [
      tr("Optional features", "ঐচ্ছিক সুবিধা"),
      tr(
        "If you select a map pin, OpenStreetMap receives the coordinates to look up the address. We receive the pin with your order. Voice entry uses your browser’s speech service. You can type instead. If you enable deal alerts, we use your device’s push subscription. You can turn off notifications, location or microphone access in browser settings.",
        "ম্যাপে পিন দিলে ঠিকানা খুঁজতে OpenStreetMap অবস্থানের স্থানাঙ্ক পায়। অর্ডারের সঙ্গে আমরা পিনটি পাই। মুখে বলে তথ্য দিতে ব্রাউজারের ভয়েস সেবা ব্যবহৃত হয়। চাইলে টাইপ করতে পারেন। অফারের নোটিফিকেশন চালু করলে আমরা ডিভাইসের পুশ সাবস্ক্রিপশন ব্যবহার করি। ব্রাউজারের সেটিংস থেকে নোটিফিকেশন, অবস্থান বা মাইক্রোফোনের অনুমতি বন্ধ করতে পারেন।",
      ),
    ],
    [
      tr("How long we keep records", "তথ্য কতদিন রাখি"),
      tr(
        "We keep account, order and support records as needed to provide the service, resolve disputes and meet accounting or legal obligations. Some transaction records may need to remain after a deletion request. Clearing your browser does not delete records held by the shop.",
        "সেবা দেওয়া, বিরোধ নিষ্পত্তি এবং হিসাব ও আইনি দায়িত্ব পালনের জন্য যতদিন প্রয়োজন ততদিন অ্যাকাউন্ট, অর্ডার ও সহায়তার তথ্য রাখি। মুছে ফেলার অনুরোধের পরও কিছু লেনদেনের তথ্য রাখা প্রয়োজন হতে পারে। ব্রাউজারের তথ্য মুছলে দোকানের রেকর্ড মুছে যায় না।",
      ),
    ],
  ];
}

function termsSections(tr: Translate) {
  return [
    [
      tr("Placing an order", "অর্ডার দেওয়া"),
      tr(
        "Check the model, size, colour, quantity, phone number and delivery address before you confirm. Use someone else’s details only with their permission. Keep your password and order details private. Please submit genuine orders and accurate claims.",
        "অর্ডার নিশ্চিত করার আগে মডেল, সাইজ, রং, পরিমাণ, ফোন নম্বর ও ঠিকানা মিলিয়ে নিন। অন্যের তথ্য ব্যবহারের আগে তাঁর অনুমতি নিন। পাসওয়ার্ড ও অর্ডারের তথ্য গোপন রাখুন। কেবল কেনার উদ্দেশ্যে অর্ডার করুন এবং অভিযোগে সঠিক তথ্য দিন।",
      ),
      tr(
        "We may call to confirm availability and delivery details. An order ID lets you track your request. If we cannot supply an item, we will let you know and cancel the unavailable item.",
        "স্টক ও ডেলিভারির তথ্য নিশ্চিত করতে আমরা ফোন করতে পারি। অর্ডার আইডি দিয়ে অবস্থা জানতে পারবেন। কোনো পণ্য সরবরাহ করা সম্ভব না হলে আপনাকে জানিয়ে সেই পণ্যের অর্ডার বাতিল করব।",
      ),
    ],
    [
      tr("Price and payment", "দাম ও পেমেন্ট"),
      tr(
        "Checkout shows the product price, discounts, delivery charge for your selected area and total in Bangladeshi taka. Pay the confirmed amount in cash to the courier. If a delivery fee is required in advance based on previous delivery history, we will discuss it with you before processing and deduct any amount paid from the balance due.",
        "চেকআউটে পণ্যের দাম, ছাড়, নির্বাচিত এলাকার ডেলিভারি চার্জ ও মোট টাকা দেখানো হয়। নিশ্চিত করা টাকা কুরিয়ারকে নগদ দিন। আগের ডেলিভারির ইতিহাস অনুযায়ী অগ্রিম ডেলিভারি চার্জ প্রয়োজন হলে অর্ডার প্রক্রিয়া করার আগে আপনার সঙ্গে আলোচনা করব। অগ্রিম দেওয়া টাকা বাকি পাওনা থেকে বাদ যাবে।",
      ),
    ],
    [
      tr("Delivery in Bangladesh", "বাংলাদেশে ডেলিভারি"),
      tr(
        "After confirmation, allow about 1–2 working days in Dhaka city and 3–5 working days elsewhere. Confirmation normally runs from 10 am to 5 pm on working days. Fridays, public holidays, severe weather and courier delays can affect these estimates. Please answer the courier’s call.",
        "অর্ডার নিশ্চিত হওয়ার পর ঢাকা মহানগরে সাধারণত ১–২ কর্মদিবস এবং অন্যান্য এলাকায় ৩–৫ কর্মদিবস সময় লাগে। সাধারণত কর্মদিবসে সকাল ১০টা থেকে বিকেল ৫টা পর্যন্ত অর্ডার নিশ্চিত করা হয়। শুক্রবার, সরকারি ছুটি, দুর্যোগ বা কুরিয়ারের বিলম্বে সময় বাড়তে পারে। অনুগ্রহ করে কুরিয়ারের ফোন ধরুন।",
      ),
    ],
    [
      tr("Changes, cancellations and refusal", "পরিবর্তন, বাতিল ও পার্সেল ফেরত"),
      tr(
        "Use Track order to cancel when the option is available. For corrections, contact us immediately with your order ID. After courier booking, changes may be limited or cost extra. If you decline a parcel at the door, a delivery or return fee may apply. We will explain any applicable fees before you confirm.",
        "অর্ডার ট্র্যাক পেজে বাতিলের অপশন থাকলে তা ব্যবহার করুন। ভুল সংশোধনের জন্য অর্ডার আইডিসহ দ্রুত যোগাযোগ করুন। কুরিয়ারে বুকিংয়ের পর পরিবর্তন সম্ভব না-ও হতে পারে বা বাড়তি খরচ হতে পারে। ডেলিভারির সময় পার্সেল ফিরিয়ে দিলে ডেলিভারি বা ফেরত পাঠানোর চার্জ লাগতে পারে। প্রযোজ্য চার্জ অর্ডার নিশ্চিত করার আগে জানাব।",
      ),
    ],
    [
      tr("Returns, refunds and warranties", "রিটার্ন, রিফান্ড ও ওয়ারেন্টি"),
      tr(
        "For eligible items, request a return through Track order within 7 days of delivery. Keep the original packaging, manuals and accessories. Wait for our instructions before sending anything back. We review the evidence and inspect returned items before confirming a replacement or refund, including the method and timing.",
        "যোগ্য পণ্যের জন্য ডেলিভারির ৭ দিনের মধ্যে অর্ডার ট্র্যাক পেজ থেকে রিটার্নের অনুরোধ করুন। মূল প্যাকেট, ম্যানুয়াল ও আনুষঙ্গিক জিনিস রাখুন। ফেরত পাঠানোর আগে আমাদের নির্দেশনা নিন। প্রমাণ ও ফেরত আসা পণ্য যাচাই করে বদল বা রিফান্ডের সিদ্ধান্ত, পদ্ধতি ও সময় জানাব।",
      ),
      tr(
        "Warranty coverage depends on the supplier’s terms for that product. Check the listing or warranty card and contact us if anything is unclear. These terms do not limit your rights under applicable Bangladeshi law.",
        "ওয়ারেন্টি নির্ভর করে সংশ্লিষ্ট পণ্যের জন্য সরবরাহকারীর শর্তের ওপর। পণ্যের বিবরণ বা ওয়ারেন্টি কার্ড দেখুন। প্রশ্ন থাকলে আমাদের জানান। বাংলাদেশের প্রযোজ্য আইনে আপনার অধিকার এই শর্তে সীমিত হয় না।",
      ),
    ],
  ];
}

export function CustomerPolicy({ page, settings, tr }: Props) {
  const privacy = page === "privacy-policy";
  const Icon = privacy ? ShieldCheck : FileText;
  const brand = settings.brand + ".shop";
  const sections = privacy ? privacySections(tr) : termsSections(tr);

  return (
    <article lang={tr("en", "bn")} className="panel mx-auto max-w-3xl">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--blue)]">
          <Icon size={19} aria-hidden="true" />
          {brand}
        </div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">
          {privacy
            ? tr("Privacy Policy", "গোপনীয়তা নীতি")
            : tr("Terms of Service", "সেবার শর্তাবলি")}
        </h1>
        <p className="text-sm">
          {tr(
            "Last updated 30 December 2026",
            "সর্বশেষ হালনাগাদ ৩০ ডিসেম্বর ২০২৬",
          )}
        </p>
        <p className="text-base leading-7">
          {privacy
            ? tr(
                `This policy explains how ${brand} handles your information when you browse, place an order or ask us for help.`,
                `${brand} থেকে কেনাকাটা, পণ্য দেখা বা সহায়তা নেওয়ার সময় আপনার তথ্য কীভাবে ব্যবহার করি তা এখানে জানানো হয়েছে।`,
              )
            : tr(
                `When you order from ${brand}, you buy from us. We work with suppliers and couriers to deliver your parcel. Contact us directly about your order, delivery or return.`,
                `${brand} থেকে অর্ডার করলে আপনি সরাসরি আমাদের কাছ থেকে পণ্য কেনেন। সরবরাহকারী ও কুরিয়ারের সহায়তায় আমরা পণ্য পৌঁছে দিই। অর্ডার, ডেলিভারি বা রিটার্ন নিয়ে সরাসরি আমাদের সঙ্গে যোগাযোগ করুন।`,
              )}
        </p>
      </div>
      <section className="my-6 space-y-2 rounded-xl bg-[var(--pale)] p-4">
        <h2 className="text-lg font-bold">
          {privacy
            ? tr(
                "Access, correct or delete your data",
                "তথ্য দেখা, সংশোধন বা মুছে ফেলা",
              )
            : tr("When your parcel arrives", "পার্সেল হাতে পেলে")}
        </h2>
        <div className="leading-7">
          {privacy
            ? tr(
                "Call or message us with the phone number used for your order or account. Tell us which information you want to see, correct or delete. For deletion, write “Delete my data” and include the order ID if relevant. We may verify your identity before responding. Never send a password or one-time code.",
                "অর্ডার বা অ্যাকাউন্টের ফোন নম্বর দিয়ে আমাদের কল বা মেসেজ করুন। কোন তথ্য দেখতে, সংশোধন করতে বা মুছতে চান তা জানান। মুছতে চাইলে “আমার তথ্য মুছে দিন” লিখুন এবং প্রযোজ্য হলে অর্ডার আইডি দিন। উত্তর দেওয়ার আগে আমরা পরিচয় যাচাই করতে পারি। পাসওয়ার্ড বা ওটিপি পাঠাবেন না।",
              )
            : tr(
                "Record the sealed parcel, label and entire unboxing in one continuous video. Inspect it with the courier before paying where permitted. If the item is visibly damaged or wrong, decline it and call us immediately. For damage, defects, missing parts or a wrong item, send us your order ID and video the same day. Our supplier requires evidence within 24 hours of delivery.",
                "সিল করা পার্সেল, লেবেল ও প্যাকেট খোলার পুরো প্রক্রিয়া একটানা ভিডিও করুন। কুরিয়ারের অনুমতি থাকলে টাকা দেওয়ার আগে তাঁর সামনেই পণ্য পরীক্ষা করুন। দৃশ্যমান ক্ষতি বা ভুল পণ্য দেখলে গ্রহণ না করে সঙ্গে সঙ্গে ফোন করুন। ক্ষতি, ত্রুটি, কোনো অংশের ঘাটতি বা ভুল পণ্যের ক্ষেত্রে সেদিনই অর্ডার আইডি ও ভিডিও পাঠান। সরবরাহকারীকে ডেলিভারির ২৪ ঘণ্টার মধ্যে প্রমাণ দিতে হয়।",
              )}
        </div>
        <div className="flex flex-wrap gap-4 pt-1">
          {settings.contact && (
            <>
              <a className="link" href={"tel:" + settings.contact}>
                <Phone size={16} aria-hidden="true" /> {settings.contact}
              </a>
              <a
                className="link"
                href={"https://wa.me/88" + settings.contact}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            </>
          )}
          <a className="link" href="#support">
            <MessageCircle size={16} aria-hidden="true" />
            {tr("Contact support", "সহায়তা নিন")}
          </a>
        </div>
      </section>
      <div className="divide-y divide-[var(--line)]">
        {sections.map(([heading, ...paragraphs]) => (
          <section key={heading} className="space-y-2 py-5 first:pt-0">
            <h2 className="text-xl font-bold">{heading}</h2>
            {paragraphs.map((text) => (
              <p className="leading-7" key={text}>
                {text}
              </p>
            ))}
          </section>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 border-t border-[var(--line)] pt-5">
        {privacy ? (
          <a href="/terms-of-service" className="link">
            {tr("Terms of Service", "সেবার শর্তাবলি")}
          </a>
        ) : (
          <>
            <a href="#track" className="link">
              {tr("Track order", "অর্ডার ট্র্যাক")}
            </a>
            <a href="/privacy-policy" className="link">
              {tr("Privacy Policy", "গোপনীয়তা নীতি")}
            </a>
          </>
        )}
        <a href="/return-policy" className="link">
          {tr("Return & Refund Policy", "রিটার্ন ও রিফান্ড নীতি")}
        </a>
      </div>
    </article>
  );
}
