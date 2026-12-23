import { useRef, useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Phone,
  MessageCircle,
  Headset,
  X,
  Tag,
  Zap,
  BadgeCheck,
  ShoppingBag,
  Package,
} from "lucide-react";
type Translate = (a: string, b: string) => string;
export function Showcase({
  promo,
  target,
  tr,
  quickLinks,
}: {
  promo: { id: string; image: string; title: string; caption: string }[];
  target: (id: string) => string;
  tr: Translate;
  quickLinks?: { key: string; count: number }[];
}) {
  const [slide, set] = useState(0),
    [paused, pause] = useState(false);
  const touch = useRef([0, 0]);
  const move = (delta: number) =>
    set((i) => (i + delta + promo.length) % promo.length);
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = setTimeout(() => set((i) => (i + 1) % promo.length), 5500);
    return () => clearTimeout(timer);
  }, [slide, paused, promo.length]);
  return (
    <div className="kbBanner">
      <section
        className="kbShow"
        aria-label={tr("Featured products", "বিশেষ পণ্য")}
        onMouseEnter={() => pause(true)}
        onMouseLeave={(e) =>
          pause(e.currentTarget.contains(document.activeElement))
        }
        onFocus={() => pause(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) pause(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
        onTouchStart={(e) => {
          touch.current = [e.touches[0].clientX, e.touches[0].clientY];
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touch.current[0];
          if (
            Math.abs(dx) >
            Math.max(
              45,
              Math.abs(e.changedTouches[0].clientY - touch.current[1]),
            )
          )
            move(dx < 0 ? 1 : -1);
        }}
      >
        {promo.map((item, i) => (
          <div
            key={i}
            className={"kbFrame frame" + i}
            aria-hidden={slide !== i}
          >
            <img src={item.image} alt="" />
            <div>
              <h1>{item.title}</h1>
              <p>{item.caption}</p>
              <a tabIndex={slide === i ? 0 : -1} href={target(item.id)}>
                {tr("Shop now", "অর্ডার করুন")} <ArrowRight size={17} />
              </a>
            </div>
          </div>
        ))}
        <button
          className="kbPrev"
          aria-label={tr("Previous slide", "আগের স্লাইড")}
          onClick={() => move(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="kbNext"
          aria-label={tr("Next slide", "পরের স্লাইড")}
          onClick={() => move(1)}
        >
          <ChevronRight />
        </button>
        <div className="kbPages">
          {promo.map((_, i) => (
            <button
              key={i}
              aria-label={"Slide " + (i + 1)}
              aria-pressed={i === slide}
              onClick={() => set(i)}
            />
          ))}
        </div>
      </section>
      <div className="kbShort">
        {[
          ["offers", tr("Offers", "অফার")],
          ["new", tr("New arrivals", "নতুন পণ্য")],
          ["best", tr("Best sellers", "জনপ্রিয়")],
          ["all", tr("All products", "সব পণ্য")],
          ["track", tr("Track order", "অর্ডার ট্র্যাক")],
        ].map(([path, text], i) => {
          const Icon = [Tag, Zap, BadgeCheck, ShoppingBag, Package][i];
          const count = quickLinks?.find((q) => q.key === path)?.count;
          return (
            <a key={path} href={"#" + path}>
              <Icon size={15} />
              {text}
              {typeof count === "number" && count > 0 && path !== "track" && (
                <span className="kbChipCount">{count}</span>
              )}
            </a>
          );
        })}
      </div>
    </div>
  );
}
export function Contacts({ phone, tr }: { phone: string; tr: Translate }) {
  const [open, set] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const number = phone.replace(/\D/g, "").replace(/^88/, "");
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) set(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        set(false);
        root.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div ref={root} className="kbHelp print:hidden">
      <button
        aria-expanded={open}
        aria-label={tr("Contact support", "যোগাযোগ")}
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Headset />}
      </button>
      {open && (
        <div onClick={() => set(false)}>
          <a href="#support">
            <span>{tr("Support", "সহায়তা")}</span>
            <Headset />
          </a>
          <a
            href={"https://wa.me/88" + number}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>WhatsApp</span>
            <MessageCircle />
          </a>
          <a href={"tel:+88" + number}>
            <span>{tr("Call us", "কল করুন")}</span>
            <Phone />
          </a>
        </div>
      )}
    </div>
  );
}
