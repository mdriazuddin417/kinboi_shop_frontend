"use client";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Globe,
  Heart,
  House,
  LayoutGrid,
  MessageCircle,
  Minus,
  Moon,
  Package,
  PackageCheck,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Sun,
  Tag,
  Truck,
  UserRound,
  Zap
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { productPath } from "../seo";
import type { HomeCategory, HomePayload, HomeProduct, HomeSection, Product } from "../shared";
import Admin from "./admin";
import { BackInStockAlert, BundleBox } from "./bundle-box";
import { Catalog } from "./catalog";
import { CompareBar, CompareView, MAX_COMPARE } from "./compare";
import { DeliveryEstimate, RecentlyViewedStrip } from "./delivery-estimate";
import { FinderStrip, GadgetFinder, type UseCaseKey } from "./gadget-finder";
import { googleCart, googleItem, trackGoogleEvent, trackGooglePage } from "./google-analytics";
import BrandLoader from "./loader";
import { trackMetaEvent } from "./meta-events";
import { currentRoute, go, listenForNavigation, navigate, usePageTitle } from "./navigation";
import { optionName, Selections } from "./options";
import { OrderFlow } from "./orders";
import {
  CustomerPushButton,
  OfflineIndicator,
  PWAInstallButton,
  ServiceWorkerRegister,
} from "./pwa-install";
import QuickSearch, { searchProducts } from "./quick-search";
import { ReturnPolicy } from "./return-policy";
import { CustomerPolicy } from "./customer-policy";
import { Contacts, Showcase } from "./showcase";
import { api, Field, Form, homeApi, money, Receipt } from "./ui";
type Cart = Record<string, number>;
const discount = (p: Product) =>
  p.original > p.price ? Math.round(100 - (100 * p.price) / p.original) : 0;
export default function Store({
  initial,
  initialHome = null,
  initialRoute = "all",
}: {
  initial?: any;
  initialHome?: HomePayload | null;
  initialRoute?: string;
}) {
  const [db, set] = useState<any>(initial),
    [homeData, setHome] = useState<HomePayload | null>(initialHome),
    [error, err] = useState(""),
    [route, nav] = useState(initialRoute),
    [cart, setCart] = useState<Cart>({}),
    [wish, setWish] = useState<string[]>([]),
    [compareIds, setCompareIds] = useState<string[]>([]),
    [recentIds, setRecentIds] = useState<string[]>([]),
    [bn, lang] = useState(false),
    [q, search] = useState(""),
    [picked, setSelected] = useState(""),
    [gallery, setGallery] = useState(""),
    [qty, amount] = useState(1),
    [message, msg] = useState(""),
    [receipt, show] = useState<any>();
  const [night, dark] = useState(false);
  useEffect(() => {
    dark(localStorage.kinTheme === "dark");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("night", night);
  }, [night]);
  usePageTitle(db, route, bn);
  const lastTrackedRoute = useRef("");
  useEffect(() => {
    if (!db || route === lastTrackedRoute.current || currentRoute() !== route) return;
    lastTrackedRoute.current = route;
    const [rPage, ...rRest] = route.split("/");
    const rParam = rRest.join("/");
    const title = rPage === "search" ? "Search | Kinboi"
      : rPage === "category" ? "Category | Kinboi"
      : document.title;
    trackGooglePage(route, title);
    if (rPage === "admin") return;
    trackMetaEvent("PageView");
    if (rPage === "product") {
      const item = (db.products || []).find(
        (x: Product) => x.active && x.id === rParam,
      );
      if (item) {
        setRecentIds((prev) => {
          const next = [item.id, ...prev.filter((id) => id !== item.id)].slice(0, 10);
          try {
            localStorage.recentProducts = JSON.stringify(next);
          } catch {}
          return next;
        });
        trackMetaEvent("ViewContent", {
          contentIds: [item.id],
          contentName: item.name,
          contentCategory: item.category,
          value: item.price,
          currency: "BDT",
        });
        trackGoogleEvent("view_item", googleCart([googleItem(item)]));
      }
    } else if (rPage === "search" && rParam.trim()) {
      trackMetaEvent("Search", { searchString: rParam.trim() });
      trackGoogleEvent("search");
    } else if (rPage === "checkout") {
      trackMetaEvent("InitiateCheckout");
    }
  }, [db, route]);
  
  const timer = useRef<any>(null);
  const catRailRef = useRef<HTMLDivElement>(null);
  const scrollCategories = (dir: -1 | 1) => {
    catRailRef.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  };
  const notify = (s: string) => {
    msg(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => msg(""), 3200);
  };
  const [online, connected] = useState(false);
  const homeVersion = useRef<number | null>(initialHome?.version ?? null);
  const reloadHome = async () => {
    const incomingHome = (await homeApi(5)) as HomePayload;
    homeVersion.current = incomingHome.version;
    setHome((prev) =>
      prev && prev.version > incomingHome.version ? prev : incomingHome,
    );
  };
  const reload = async () => {
    const incoming = await api();
    set((prev: any) =>
      prev &&
      prev.version >= incoming.version &&
      prev.user?.id === incoming.user?.id
        ? prev
        : incoming,
    );
    if (homeVersion.current !== incoming.version) {
      reloadHome().catch(() => {});
    }
    connected(true);
  };
  useEffect(() => {
    let pending = false;
    const sync = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        await reload();
      } catch {
        connected(false);
      } finally {
        pending = false;
      }
    };
    const clock = setInterval(sync, 2000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(clock);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    if (!receipt?.id || route !== "track" || !db) return;
    let alive = true;
    const updated = db.orders.find((o: any) => o.id === receipt.id);
    if (updated) show(updated);
    else
      api("track", { id: receipt.id, phone: receipt.phone })
        .then((o) => {
          if (alive) show(o);
        })
        .catch(() => {});
    return () => {
      alive = false;
    };
  }, [db, route, receipt?.id]);
  useEffect(() => {
    const read = () => {
      let hash = "all";
      try {
        hash = currentRoute();
      } catch {}
      nav(hash);
      search(hash.startsWith("search/") ? hash.slice(7) : "");
      if (hash.startsWith("compare/") && hash.slice(8).trim()) {
        const ids = Array.from(
          new Set(
            hash
              .slice(8)
              .split(",")
              .map((id) => id.trim())
              .filter(Boolean),
          ),
        ).slice(0, MAX_COMPARE);
        if (ids.length) {
          setCompareIds(ids);
          try {
            localStorage.compare = JSON.stringify(ids);
          } catch {}
        }
      }
      amount(1);
      setGallery("");
      setSelected("");

      window.scrollTo(0, 0);
    };
    const stop=listenForNavigation(read);
    read();
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    try {
      setCart(JSON.parse(localStorage.cart || "{}"));
      setWish(JSON.parse(localStorage.wish || "[]"));
      const storedRecent = JSON.parse(localStorage.recentProducts || "[]");
      if (Array.isArray(storedRecent)) {
        setRecentIds(
          storedRecent.filter((x): x is string => typeof x === "string").slice(0, 10),
        );
      }
      const storedCompare = JSON.parse(localStorage.compare || "[]");
      if (Array.isArray(storedCompare) && !currentRoute().startsWith("compare/")) {
        setCompareIds(
          storedCompare.filter((x): x is string => typeof x === "string").slice(0, MAX_COMPARE),
        );
      }
      lang(localStorage.lang === "bn");
    } catch {}
    reload().catch(() =>
      setTimeout(
        () =>
          reload().catch(() =>
            err("Could not reach the shop. Please refresh."),
          ),
        2000,
      ),
    );
    return () => {
      stop();window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
    };
  }, []);
  if (!db && !error) return <BrandLoader />;
  if (!db)
    return (
      <main className="wrap py-24">
        <h2>{error || "Opening store…"}</h2>
      </main>
    );
  const { settings: s, user: u, categories: cats } = db;
  const tr = (en: string, bd: string) => (bn ? bd : en);
  const products: Product[] = db.products.filter((p: Product) => p.active);
  const [page, ...rest] = route.split("/"),
    param = rest.join("/");
  const p = products.find((i) => i.id === param);
  const rows = products.flatMap((i) =>
    Object.keys(cart)
      .filter((k) => cart[k] > 0 && (k === i.id || k.startsWith(i.id + "|")))
      .map((key) => {
        const variant = key.slice(i.id.length + 1) || undefined;
        const row = i.options?.find((r) => optionName(r) === variant);
        const image =
          row?.image ||
          i.variants
            ?.split("\n")
            .map((v) => v.trim().split("|"))
            .find((v) => v[0] === variant)?.[1] ||
          i.image;
        return {
          ...i,
          key,
          variant,
          image,
          stock: row?.stock ?? i.stock,
          qty: cart[key],
        };
      }),
  );
  const count = rows.reduce((n, i) => n + i.qty, 0);
  const saveCart = (c: Cart) => {
    setCart(c);
    localStorage.cart = JSON.stringify(c);
  };
  const add = (i: Product, n = 1, checkout = false, variant?: string) => {
    if ((i.variants || i.options?.length) && !variant && n > 0) {
      navigate(productPath(i));
      return;
    }
    const key = i.id + (variant ? "|" + variant : "");
    const used = rows.reduce(
      (a, row) => a + (row.id === i.id ? row.qty : 0),
      0,
    );
    const row = i.options?.find((r) => optionName(r) === variant);
    if (
      n > 0 &&
      (i.options?.length
        ? !row || (cart[key] || 0) + n > Math.min(99, row.stock)
        : used + n > Math.min(99, i.stock))
    ) {
      notify(tr("Stock limit reached", "স্টক সীমা অতিক্রম করেছে"));
      return;
    }
    const previous = cart[key] || 0;
    const quantity = Math.max(0, previous + n);
    saveCart({ ...cart, [key]: quantity });
    if (quantity !== previous) {
      trackGoogleEvent(
        n > 0 ? "add_to_cart" : "remove_from_cart",
        googleCart([googleItem({ ...i, variant }, Math.abs(quantity - previous))]),
      );
    }
    if (n > 0) {
      trackMetaEvent("AddToCart", {
        contentIds: [i.id],
        contentName: i.name,
        contentCategory: i.category,
        value: i.price * n,
        numItems: n,
        currency: "BDT",
      });
    }
    if (checkout) go("checkout");
    else if (n > 0) notify(tr("Added to cart", "কার্টে যোগ হয়েছে"));
  };
  const compareProducts = compareIds
    .map((id) => products.find((item) => item.id === id))
    .filter((item): item is Product => Boolean(item));
  const reviewStats: Record<string, { rating: number; count: number }> = {};
  for (const r of db.reviews || []) {
    if (!r?.approved || !r.product) continue;
    const prev = reviewStats[r.product] || { rating: 0, count: 0 };
    const count = prev.count + 1;
    reviewStats[r.product] = {
      rating: (prev.rating * prev.count + Number(r.rating || 0)) / count,
      count,
    };
  }
  const saveCompare = (ids: string[]) => {
    const clean = Array.from(new Set(ids)).slice(0, MAX_COMPARE);
    setCompareIds(clean);
    try {
      localStorage.compare = JSON.stringify(clean);
    } catch {}
  };
  const syncCompareUrl = () => {
    if (route.startsWith("compare/")) {
      history.replaceState(history.state, "", "/#compare");
      nav("compare");
    }
  };
  const addCompare = (id: string) => {
    if (compareIds.includes(id)) return;
    if (compareProducts.length >= MAX_COMPARE) {
      notify(
        tr(
          `You can compare up to ${MAX_COMPARE} gadgets at once`,
          `একসাথে সর্বোচ্চ ${MAX_COMPARE}টি গ্যাজেট তুলনা করা যায়`,
        ),
      );
      return;
    }
    const nextIds = [...compareProducts.map((item) => item.id), id];
    saveCompare(nextIds);
    notify(
      tr(
        `Added to compare (${nextIds.length}/${MAX_COMPARE})`,
        `তুলনায় যোগ হয়েছে (${nextIds.length}/${MAX_COMPARE})`,
      ),
    );
  };
  const removeCompare = (id: string) => {
    saveCompare(compareIds.filter((x) => x !== id));
    syncCompareUrl();
  };
  const clearCompare = () => {
    saveCompare([]);
    syncCompareUrl();
  };
  const toggleCompare = (id: string) => {
    if (compareIds.includes(id)) {
      removeCompare(id);
      notify(tr("Removed from compare", "তুলনা থেকে বাদ দেওয়া হয়েছে"));
    } else {
      addCompare(id);
    }
  };
  const heart = (i: Product) => {
    const on = wish.includes(i.id);
    return (
      <button
        aria-label="Save product"
        className={"flex items-center gap-2 " + (on ? "text-rose-500" : "")}
        onClick={() => {
          const list = on ? wish.filter((x) => x !== i.id) : [...wish, i.id];
          setWish(list);
          localStorage.wish = JSON.stringify(list);
          if (!on) {
            trackGoogleEvent("add_to_wishlist", googleCart([googleItem(i)]));
            trackMetaEvent("AddToWishlist", {
              contentIds: [i.id],
              contentName: i.name,
              contentCategory: i.category,
              value: i.price,
              currency: "BDT",
            });
          }
        }}
      >
        <Heart size={19} fill={on ? "currentColor" : "none"} />
        {on
          ? tr("Saved", "সেভ হয়েছে")
          : tr("Save to wishlist", "পছন্দের তালিকায় রাখুন")}
      </button>
    );
  };
  function cardMeta(i: HomeProduct | Product) {
    const off = "discountPercent" in i ? i.discountPercent : discount(i);
    const save =
      "saveAmount" in i
        ? i.saveAmount
        : off > 0
          ? i.original - i.price
          : 0;
    const inStock = "inStock" in i ? i.inStock : i.stock > 0;
    const rating = "rating" in i ? i.rating : 0;
    const reviewCount = "reviewCount" in i ? i.reviewCount : 0;
    const soldCount =
      "soldCount" in i ? i.soldCount : db.sales?.[i.id] || 0;
    const full = products.find((p) => p.id === i.id);
    const hasOptions =
      "hasOptions" in i
        ? i.hasOptions
        : Boolean(i.variants || i.options?.length);
    return { off, save, inStock, rating, reviewCount, soldCount, full, hasOptions };
  }
  function card(i: HomeProduct | Product, listId?: string) {
    const { off, save, inStock, rating, reviewCount, soldCount, full, hasOptions } =
      cardMeta(i);
    const href = productPath(full ?? (i as Product));
    const select = () => {
      if (listId) {
        trackGoogleEvent("select_item", {
          item_list_id: listId,
          items: [googleItem(i)],
        });
      }
    };
    return (
      <article
        className={"product " + (!inStock ? "empty-stock" : "")}
        key={i.id}
      >
        <div className="photo">
          {!!off && <b className="sale">−{off}%</b>}
          {!inStock && (
            <span className="sold">{tr("Out of stock", "স্টক শেষ")}</span>
          )}
          <a href={href} onClick={select}>
            <img src={i.image} alt={i.name} />
          </a>
          <button
            type="button"
            className={"compareBtn " + (compareIds.includes(i.id) ? "active" : "")}
            aria-pressed={compareIds.includes(i.id)}
            aria-label={
              compareIds.includes(i.id)
                ? tr("Remove from compare", "তুলনা থেকে বাদ দিন")
                : tr("Add to compare", "তুলনায় যোগ করুন")
            }
            title={
              compareIds.includes(i.id)
                ? tr("In compare list", "তুলনায় যুক্ত আছে")
                : tr("Compare", "তুলনা করুন")
            }
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare(i.id);
            }}
          >
            <ArrowLeftRight size={14} />
          </button>
        </div>
        <a className="title" title={i.name} href={href} onClick={select}>
          {i.name}
        </a>
        {i.brand?.trim() && (
          <span className="cardBrand">{i.brand.trim()}</span>
        )}
        {(reviewCount > 0 || soldCount > 0) && (
          <div className="cardStats">
            {reviewCount > 0 && (
              <span>
                ★ {rating.toFixed(1)} <small>({reviewCount})</small>
              </span>
            )}
            {soldCount > 0 && (
              <span>
                {soldCount} {tr("sold", "বিক্রি")}
              </span>
            )}
          </div>
        )}
        <div className="price">
          <strong>{money(i.price)}</strong>
          {!!off && <del>{money(i.original)}</del>}
        </div>
        <div className="saving">
          {save > 0 ? tr("Save ", "সাশ্রয় ") + money(save) : ""}
        </div>
        {inStock ? (
          <button
            className="primary buy"
            onClick={() => {
              select();
              if (hasOptions || !full) navigate(href);
              else add(full, 1, true);
            }}
          >
            <ShoppingCart size={16} />
            অর্ডার করুন
          </button>
        ) : (
          <a className="secondary buy" href={href} onClick={select}>
            {tr("View details", "বিস্তারিত")}
          </a>
        )}
      </article>
    );
  }
  const grid = (list: (HomeProduct | Product)[], listId?: string) =>
    list.length ? (
      <div className="products">{list.map((item) => card(item, listId))}</div>
    ) : (
      <div className="panel text-center">
        No products here yet.{" "}
        <a className="link" href="#all">
          Browse all products
        </a>
      </div>
    );
  const section = (
    title: string,
    href: string,
    list: (HomeProduct | Product)[],
  ) => (
    <section>
      <div className="row mb-5">
        <h2>{title}</h2>
        <a href={"#" + href} className="link">
          {tr("View all", "সব দেখুন")} <ArrowRight size={16} />
        </a>
      </div>
      {grid(list.slice(0, 5))}
    </section>
  );
  const dynamicSection = (sec: HomeSection) =>
    section(tr(sec.titleEn, sec.titleBn), sec.route, sec.items);
  const offers = [...products]
      .filter((i) => i.hotDeal || discount(i) > 0)
      .sort(
        (a, b) =>
          Number(Boolean(b.hotDeal)) - Number(Boolean(a.hotDeal)) ||
          Number(b.stock > 0) - Number(a.stock > 0) ||
          discount(b) - discount(a),
      ),
    featured = [...products]
      .filter((i) => i.featured)
      .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
  const best = [...products].sort((a, b) => {
    const sold = (i: Product) => db.sales?.[i.id] || 0;
    return (
      Number(Boolean(b.bestSeller)) - Number(Boolean(a.bestSeller)) ||
      sold(b) - sold(a) ||
      Number(b.stock > 0) - Number(a.stock > 0)
    );
  });
  const fresh = [...products].sort((a, b) => {
    const manual =
      Number(Boolean(b.newArrival)) - Number(Boolean(a.newArrival));
    if (manual) return manual;
    const ta = a.createdAt ?? 0;
    const tb = b.createdAt ?? 0;
    if (ta !== tb) return tb - ta;
    return 0;
  });
  const promo = homeData?.banners?.length
    ? homeData.banners.map((b) => ({
        image: b.image,
        title:
          b.id === "hero" && bn && b.title === "Turn up your sound."
            ? "সুরে মাতুন।"
            : b.title,
        caption: b.caption,
        id: b.productId,
      }))
    : [
        {
          image: s.heroImage,
          title:
            bn && s.headline === "Turn up your sound."
              ? "সুরে মাতুন।"
              : s.headline,
          caption: s.subtitle,
          id: s.heroProduct,
        },
        {
          image: s.watchImage,
          title: s.watchTitle,
          caption: s.watchCaption,
          id: s.watchProduct,
        },
        {
          image: s.budsImage,
          title: s.budsTitle,
          caption: s.budsCaption,
          id: s.budsProduct,
        },
      ];
  
  const target = (id: string) =>
    products.some((i) => i.id === id)
      ? productPath(products.find((i) => i.id === id)!)
      : "#all";
  const categoryItems: HomeCategory[] = homeData?.categories?.length
    ? homeData.categories
    : cats
        .map((c: any) => {
          const matching = products.filter((i) => i.category === c.name);
          const cover = matching.find((i) => i.stock > 0) || matching[0];
          return {
            id: c.id,
            name: c.name,
            image: cover?.image || "",
            productCount: matching.length,
            inStockCount: matching.filter((i) => i.stock > 0).length,
          };
        })
        .sort(
          (a: HomeCategory, b: HomeCategory) =>
            b.productCount - a.productCount || a.name.localeCompare(b.name),
        );
  const formatCategoryLabel = (name: string) =>
    /^[a-z]/.test(name) ? name[0].toUpperCase() + name.slice(1) : name;
  const categoryList = (
    <div className="catRail">
      <button
        type="button"
        className="catArrow prev"
        aria-label={tr("Previous categories", "আগের ক্যাটাগরি")}
        onClick={() => scrollCategories(-1)}
      >
        <ChevronLeft size={16} />
      </button>
      <div className="categories" ref={catRailRef}>
        {categoryItems.map((c) => {
          const label = formatCategoryLabel(c.name);
          return (
            <a
              key={c.id}
              href={"#category/" + encodeURIComponent(c.name)}
              title={label}
            >
              <div className="catThumb">
                {c.image ? (
                  <img src={c.image} alt={label} loading="lazy" />
                ) : (
                  <LayoutGrid size={22} />
                )}
              </div>
              <div className="catInfo">
                <span className="catName">{label}</span>
                {c.productCount > 0 && (
                  <small className="catCount">
                    {c.productCount}{" "}
                    {tr(c.productCount === 1 ? "item" : "items", "টি")}
                  </small>
                )}
              </div>
            </a>
          );
        })}
      </div>
      <button
        type="button"
        className="catArrow next"
        aria-label={tr("Next categories", "পরের ক্যাটাগরি")}
        onClick={() => scrollCategories(1)}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
  const home = (
    <div className="space-y-9">
      <Showcase {...{ promo, target, tr }} />
      <div className="benefits">
        {[
          [
            Truck,
            tr("Nationwide delivery", "সারাদেশে ডেলিভারি"),
            "All 64 districts",
          ],
          [
            PackageCheck,
            tr("Cash on delivery", "ক্যাশ অন ডেলিভারি"),
            "Pay at your doorstep",
          ],
          [RotateCcw, tr("Easy returns", "সহজ রিটার্ন"), "7-day return window"],
          [ShieldCheck, tr("Genuine products", "আসল পণ্য"), "Quality checked"],
        ].map(([Icon, a, b]: any) => (
          <div key={a}>
            <Icon size={27} />
            <div>
              <b>{a}</b>
              <small>{b}</small>
            </div>
          </div>
        ))}
      </div>
      <FinderStrip
        tr={tr}
        onSelect={({ use, max }) => {
          const qs = new URLSearchParams();
          if (use) qs.set("use", use);
          if (max) qs.set("max", String(max));
          const qStr = qs.toString();
          go(qStr ? "finder/" + qStr : "finder");
        }}
      />
      <section>
        <div className="row mb-5">
          <h2>{tr("Shop by category", "ক্যাটাগরি")}</h2>
          <a href="#all" className="link">
            {tr("View all", "সব দেখুন")} <ArrowRight size={16} />
          </a>
        </div>
        {categoryList}
      </section>
      {homeData?.sections
        ? dynamicSection(homeData.sections.hotDeals)
        : section(tr("Hot deals", "বিশেষ অফার"), "offers", offers)}
      <div className="grid md:grid-cols-2 gap-5">
        {promo.slice(1).map((a, j) => (
          <a
            key={j}
            href={target(a.id)}
            className={"poster slide" + (j + 1)}
            style={{ "--art": 'url("' + a.image + '")' } as React.CSSProperties}
          >
            <b>KINBOI.SHOP</b>
            <h2>{a.title}</h2>
            <span>{a.caption}</span>
            <strong>{tr("Shop now", "কিনুন")} →</strong>
          </a>
        ))}
      </div>
      {homeData?.sections
        ? dynamicSection(homeData.sections.featured)
        : section(tr("Featured products", "বিশেষ পণ্য"), "featured", featured)}
      {homeData?.sections
        ? dynamicSection(homeData.sections.newArrivals)
        : section(tr("New arrivals", "নতুন পণ্য"), "new", fresh)}
      {homeData?.sections
        ? dynamicSection(homeData.sections.bestSellers)
        : section(tr("Best sellers", "জনপ্রিয় পণ্য"), "best", best)}
      <RecentlyViewedStrip
        items={recentIds
          .map((id) => products.find((item) => item.id === id))
          .filter((item): item is Product => Boolean(item))
          .slice(0, 8)}
        onClear={() => {
          setRecentIds([]);
          try {
            localStorage.removeItem("recentProducts");
          } catch {}
        }}
        tr={tr}
      />
    </div>
  );
  const links: Record<string, string> = {
    all: tr("All products", "সব পণ্য"),
    offers: tr("Offers", "অফার"),
    new: tr("New arrivals", "নতুন পণ্য"),
    best: tr("Best sellers", "জনপ্রিয়"),
    featured: tr("Featured", "বিশেষ"),
    wish: tr("Wishlist", "পছন্দ"),
    category: param,
    search: "Results for “" + param + "”",
  };
  function catalog() {
    let list =
      (
        {
          offers,
          new: fresh,
          best,
          featured,
          wish: products.filter((i) => wish.includes(i.id)),
          category: fresh.filter((i) =>
            param === "Earphones & Headphones"
              ? ["Headphones", "Earbuds"].includes(i.category)
              : i.category === param,
          ),
          search: searchProducts(products,param),
        } as Record<string, Product[]>
      )[page] || fresh;
    return (
      <Catalog
        key={route}
        items={list}
        sales={db.sales}
        title={links[page]}
        grid={(visible) => grid(visible, page)}
        analyticsListId={page}
        bn={bn}
        initialSort={page === "best" ? "Best sellers" : "Newest"}
        categories={(cats || []).map((c: any) => String(c.name || ""))}
        showCategoryFilter={page !== "category"}
      />
    );
  }
  const step = (n: number, fn: (n: number) => void, cap: number) => (
    <div className="step">
      <button aria-label="Decrease" disabled={n <= 1} onClick={() => fn(-1)}>
        <Minus size={15} />
      </button>
      {n}
      <button aria-label="Increase" disabled={n >= cap} onClick={() => fn(1)}>
        <Plus size={15} />
      </button>
    </div>
  );
  const options =
    p?.variants
      ?.split("\n")
      .filter(Boolean)
      .map((x) => x.trim().split("|")) || [];
  const matrix = p?.options || [];
  const selectedRow =
    matrix.find((r) => optionName(r) === picked) ||
    matrix.find((r) => r.stock) ||
    matrix[0];
  const available = selectedRow?.stock ?? p?.stock ?? 0;
  const choice = selectedRow
    ? [optionName(selectedRow), selectedRow.image || p?.image || ""]
    : options.find((v) => v[0] === picked) || options[0];
  const slides = [
    {
      type: "image",
      url: p?.image || "",
      label: tr("Cover image", "প্রধান ছবি"),
      option: "",
    },
    ...(p?.media || []).map(({ type, url }, index) => ({
      type,
      url,
      label:
        (type === "video" ? tr("Video", "ভিডিও") : tr("Image", "ছবি")) +
        " " + (index + 2),
      option: "",
    })),
    ...(selectedRow
      ? selectedRow.image && selectedRow.image !== p?.image
        ? [[optionName(selectedRow), selectedRow.image]]
        : []
      : options
    ).map(([option, url]) => ({ type: "image", url, label: option, option })),
  ];
  const shown =
    slides.find((slide) => slide.url === gallery) ||
    slides.find((slide) => slide.url === choice?.[1]) ||
    slides[0];
  const reviews = db.reviews.filter(
    (r: any) => r.product === p?.id && r.approved,
  );
  const detail = p ? (
    <div className="pd">
      <div className="crumb">
        <a href="#home">{tr("Home", "হোম")}</a> ›{" "}
        <a href={"#category/" + encodeURIComponent(p.category)}>{p.category}</a>
      </div>
      <section className="panel pdBuy">
        <div>
          {shown.type === "video" ? (
            <video
              key={shown.url}
              className="heroItem"
              controls
              playsInline
              preload="metadata"
              src={shown.url}
              aria-label={p.name}
            />
          ) : (
            <img className="heroItem" src={shown.url} alt={p.name} />
          )}
          {slides.length > 1 && (
            <div className="chips">
              {slides.map((slide, index) => (
                <button
                  aria-label={slide.label}
                  key={index}
                  aria-pressed={shown === slide}
                  onClick={() => {
                    setGallery(slide.url);
                    if (slide.option) setSelected(slide.option);
                  }}
                >
                  {slide.type === "video" ? (
                    <CirclePlay className="w-11 h-11" />
                  ) : (
                    <img src={slide.url} alt="" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="pdInfo">
          <h1>{p.name}</h1>
          <div className="priceBand">
            <strong>{money(p.price)}</strong>
            {!!discount(p) && (
              <>
                <del>{money(p.original)}</del>
                <b>
                  {discount(p)}% {tr("off", "ছাড়")}
                </b>
              </>
            )}
          </div>
          {selectedRow && (
            <Selections
              rows={matrix}
              current={selectedRow}
              tr={tr}
              pick={(r) => {
                amount(1);
                setGallery("");
                setSelected(optionName(r));
              }}
            />
          )}
          {!!choice && !selectedRow && (
            <div>
              {tr("Choose an option", "রং বেছে নিন")}
              <div className="chips">
                {options.map(([name, url]) => (
                  <button
                    key={name}
                    aria-pressed={choice[0] === name}
                    onClick={() => {
                      setSelected(name);
                      setGallery(url);
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <span style={{ color: available ? "var(--green)" : "#e02535" }}>
            {available
              ? available < 5
                ? tr(
                    "Only " + available + " left",
                    "মাত্র " + available + "টি বাকি",
                  )
                : tr("✓ In stock", "✓ স্টকে আছে")
              : tr("Sold out", "স্টক শেষ")}
          </span>
          <div className="flex items-center gap-3">
            {tr("Quantity", "পরিমাণ")}
            {step(qty, (n) => amount(qty + n), Math.min(available, 99))}
          </div>
          <div className="orderButtons">
            <button
              className="primary"
              disabled={!available}
              onClick={() => add(p, qty, true, choice?.[0])}
            >
              অর্ডার করুন
            </button>
            <button
              className="secondary"
              disabled={!available}
              onClick={() => add(p, qty, false, choice?.[0])}
            >
              <ShoppingCart size={17} />
              {tr("Add to cart", "কার্টে রাখুন")}
            </button>
            <a className="secondary" href={"tel:+88" + s.contact}>
              <Phone size={16} />
              কল করুন
            </a>
            <a
              className="primary whatsapp"
              href={
                "https://wa.me/88" +
                s.contact +
                "?text=" +
                encodeURIComponent(
                  p.name + " " + (choice?.[0] || "") + " × " + qty,
                )
              }
              onClick={(event) => {
                event.preventDefault();
                const productUrl = new URL(
                  productPath(p),
                  window.location.origin,
                ).href;
                const text = `${p.name} ${choice?.[0] || ""} × ${qty}\n${productUrl}`;
                window.open(
                  `https://wa.me/88${s.contact}?text=${encodeURIComponent(text)}`,
                  "_blank",
                  "noopener,noreferrer",
                );
              }}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={18} />
              WhatsApp
            </a>
          </div>
          <BackInStockAlert
            product={p}
            tr={tr}
            onSubmitPhone={(phone) => {
              trackMetaEvent("Lead", {
                phone,
                contentIds: [p.id],
                contentName: p.name,
              });
              notify(
                tr("Back-in-stock alert saved", "স্টক অ্যালার্ট সেভ হয়েছে"),
              );
            }}
          />
          <div className="pdWish">
            {heart(p)}
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                className={
                  "flex items-center gap-2 " +
                  (compareIds.includes(p.id) ? "cmpTextActive" : "")
                }
                aria-pressed={compareIds.includes(p.id)}
                onClick={() => toggleCompare(p.id)}
              >
                <ArrowLeftRight size={17} />
                {compareIds.includes(p.id)
                  ? tr("In compare", "তুলনায় আছে")
                  : tr("Compare", "তুলনা করুন")}
              </button>
              {compareProducts.length >= 2 && (
                <a className="link" href="#compare">
                  {tr(`View compare (${compareProducts.length})`, `তুলনা দেখুন (${compareProducts.length})`)}
                </a>
              )}
            </div>
          </div>
          <DeliveryEstimate
            insideFee={Number(s.inside ?? 80)}
            outsideFee={Number(s.outside ?? 130)}
            bn={bn}
            tr={tr}
          />
          <div className="pdTrust">
            <span>
              <PackageCheck />
              {tr("Cash on Delivery", "ক্যাশ অন ডেলিভারি")}
            </span>
            <span>
              <Truck />
              {tr("Delivery across Bangladesh", "সারাদেশে ডেলিভারি")}
            </span>
            <a href="#track">
              <ShieldCheck />
              {tr("Track your order", "অর্ডার ট্র্যাক")}
            </a>
          </div>
        </div>
      </section>
      <section className="panel pdCopy">
        <h2>{tr("Product details", "পণ্যের বিস্তারিত")}</h2>
        <strong>{p.name}</strong>
        {p.details?.split(/\n\s*\n/).map((para, i) => (
          <p key={i} lang="bn">
            {para}
          </p>
        ))}
        <h3>{tr("Features", "বৈশিষ্ট্য")}</h3>
        <ul>
          {p.description
            .split(/\n+|[•·]/)
            .map((v) => v.trim())
            .filter(Boolean)
            .map((feature, i) => (
              <li key={i}>{feature}</li>
            ))}
        </ul>
        {p.faqs?.length ? (
          <div className="product-faq">
            <h3>{tr("Common questions", "সাধারণ প্রশ্ন")}</h3>
            {p.faqs.map((faq, i) => (
              <details key={i}>
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        ) : null}
      </section>
      <section className="panel pdCopy">
        <h2>
          {tr("Customer reviews", "ক্রেতাদের মতামত")} ({reviews.length})
        </h2>
        {!reviews.length && (
          <small>
            {tr(
              "No reviews yet. Customers can review after delivery.",
              "এখনও কোনো রিভিউ নেই। পণ্য পাওয়ার পর রিভিউ দিতে পারবেন।",
            )}
          </small>
        )}
        {reviews.map((r: any) => (
          <p key={r.id}>
            {r.name} · {"★".repeat(r.rating)} · {r.text}
          </p>
        ))}
        {u &&
          db.orders.some(
            (o: any) =>
              o.status === "Delivered" &&
              o.items.some((i: any) => i.id === p.id),
          ) && (
            <details>
              <summary>{tr("Write a review", "রিভিউ লিখুন")}</summary>
              <Form
                label={tr("Submit review", "জমা দিন")}
                onSave={async (v) => {
                  await api("review", { ...v, id: p.id, rating: +v.rating });
                  notify(
                    tr("Submitted for approval", "অনুমোদনের জন্য পাঠানো হয়েছে"),
                  );
                }}
              >
                <Field
                  name="rating"
                  label={tr("Rating", "রেটিং")}
                  options={["5", "4", "3", "2", "1"]}
                />
                <Field
                  name="text"
                  label={tr("Your review", "আপনার মতামত")}
                  type="textarea"
                />
              </Form>
            </details>
          )}
      </section>
      <BundleBox
        current={p}
        products={products}
        tr={tr}
        onAddBundle={(items) => {
          const next = { ...cart };
          let added = 0;
          let addedValue = 0;
          const addedIds: string[] = [];
          const addedItems: ReturnType<typeof googleItem>[] = [];
          for (const it of items) {
            const cur = next[it.id] || 0;
            if (cur < Math.min(99, it.stock)) {
              next[it.id] = cur + 1;
              added += 1;
              addedValue += it.price;
              addedIds.push(it.id);
              addedItems.push(googleItem(it));
            }
          }
          if (added > 0) {
            saveCart(next);
            trackGoogleEvent("add_to_cart", googleCart(addedItems));
            trackMetaEvent("AddToCart", {
              contentIds: addedIds,
              value: addedValue,
              numItems: added,
              currency: "BDT",
            });
            notify(
              tr(
                `Added ${added} item(s) to cart`,
                `${added}টি পণ্য কার্টে যোগ হয়েছে`,
              ),
            );
          } else {
            notify(tr("Stock limit reached", "স্টক সীমা অতিক্রম করেছে"));
          }
        }}
      />
      <h2 className="relatedTitle">{tr("Related products", "সম্পর্কিত পণ্য")}</h2>
      {grid(
        products
          .filter((i) => i.id !== p.id)
          .sort(
            (a, b) =>
              Number(b.category === p.category) -
              Number(a.category === p.category),
          )
          .slice(0, 5),
      )}
      <RecentlyViewedStrip
        items={recentIds
          .filter((id) => id !== p.id)
          .map((id) => products.find((item) => item.id === id))
          .filter((item): item is Product => Boolean(item))
          .slice(0, 8)}
        onClear={() => {
          setRecentIds([]);
          try {
            localStorage.removeItem("recentProducts");
          } catch {}
        }}
        tr={tr}
      />
    </div>
  ) : (
    <a href="#all">Product unavailable. Browse products →</a>
  );
  const track = (o: any) => {
    show(o);
    go("track");
  };
  const receiptView = receipt && (
    <Receipt
      order={receipt}
      bn={bn}
      update={async (status: string) => {
        try {
          show(
            await api("status", {
              id: receipt.id,
              phone: receipt.phone,
              status,
            }),
          );
          await reload();
        } catch (e) {
          notify((e as Error).message);
        }
      }}
    />
  );
  const auth = (
    <div className="panel narrow space-y-5">
      <h1>
        {page === "register"
          ? "Create account"
          : page === "admin"
            ? tr("Admin sign in", "অ্যাডমিন লগইন")
            : tr("Sign in", "লগইন")}
      </h1>
      {/* {page === "account" && (
        <div className="pb-5 border-b border-[var(--line)]">
          <a href="#admin" className="secondary w-full min-h-12">
            <LayoutDashboard size={18} aria-hidden="true" />
            {tr("Admin dashboard", "অ্যাডমিন ড্যাশবোর্ড")}
          </a>
        </div>
      )} */}
      <Form
        key={page}
        label={page === "register" ? "Create account" : "Sign in"}
        onSave={async (values) => {
          await api(page === "register" ? "register" : "login", values);
          await reload();
          go(page === "admin" ? "admin" : "account");
        }}
      >
        {page === "register" && <Field name="name" />}
        <Field name="phone" type="tel" />
        <Field name="password" type="password" />
      </Form>
      {page === "register" && (
       
        <div className="text-center text-sm text-[var(--text-muted)]">
 <a className="link" href="#account">
          Sign in
        </a>
        </div>
      )}
     { page !== "register" &&<div className="text-center text-sm text-[var(--text-muted)]">
        <a className="link" href="#register">
        Create account
      </a>
      </div>}
    </div>
  );
  const signOut = async () => {
    await api("logout");
    show(null);
    await reload();
    go("home");
  };
  const account = u ? (
    <div className="space-y-5">
      <div className="row">
        <h1>{u.name}</h1>
        <button className="secondary" onClick={signOut}>
          Sign out
        </button>
      </div>
      {u.admin && (
        <a className="primary" href="#admin">
          Open admin dashboard →
        </a>
      )}
      <h2>Your orders</h2>
      {!db.orders.length && <p>No orders yet</p>}
      {db.orders.map((o: any) => (
        <button
          key={o.id}
          className="panel row w-full"
          onClick={() => track(o)}
        >
          {o.id} · {o.status}
          <b>{money(o.total)}</b>
        </button>
      ))}
    </div>
  ) : (
    auth
  );
  const content =
    page === "home" ? (
      home
    ) : page === "categories" ? (
      <section className="category-page space-y-5">
        <div className="row">
          <h1>{tr("Categories", "ক্যাটাগরি")}</h1>
          <a href="#all" className="link">
            {links.all} →
          </a>
        </div>
        {categoryList}
      </section>
    ) : Object.hasOwn(links, page) ? (
      catalog()
    ) : page === "compare" ? (
      <CompareView
        products={products}
        selected={compareProducts}
        sales={db.sales || {}}
        reviewStats={reviewStats}
        onAdd={addCompare}
        onRemove={removeCompare}
        onClear={clearCompare}
        onAddToCart={(item) => add(item, 1, false)}
        onNavigate={navigate}
        onNotify={notify}
        tr={tr}
      />
    ) : page === "finder" ? (
      (() => {
        const qs = new URLSearchParams(param);
        const rawUse = (qs.get("use") || "all") as UseCaseKey;
        const rawMax = Number(qs.get("max") || 0);
        return (
          <GadgetFinder
            key={route}
            products={products}
            sales={db.sales || {}}
            initialUse={
              [
                "all",
                "gaming",
                "office",
                "travel",
                "home",
                "audio",
                "grooming",
                "power",
              ].includes(rawUse)
                ? rawUse
                : "all"
            }
            initialMax={Number.isFinite(rawMax) && rawMax > 0 ? rawMax : 0}
            grid={grid}
            tr={tr}
          />
        );
      })()
    ) : page === "product" ? (
      detail
    ) : page === "cart" || page === "checkout" ? (
      <OrderFlow
        {...{ rows, step, add, u, s, tr, count }}
        checkout={page === "checkout"}
        done={(o: any) => {
          trackMetaEvent("Purchase", {
            orderId: o?.id,
            value: Number(o?.total || 0),
            currency: "BDT",
            contentIds: Array.isArray(o?.items)
              ? o.items.map((it: any) => String(it.id || "")).filter(Boolean)
              : [],
            numItems: Array.isArray(o?.items)
              ? o.items.reduce((sum: number, it: any) => sum + Number(it.qty || 1), 0)
              : undefined,
            phone: o?.phone,
            customerName: o?.name,
            city: o?.zone,
          });
          fetch("/api/order-alert", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: o?.id,
              customerName: o?.name,
              phone: o?.phone,
              address: o?.address,
              total: Number(o?.total || 0),
              zone: o?.zone,
              itemCount: Array.isArray(o?.items)
                ? o.items.reduce((sum: number, it: any) => sum + Number(it.qty || 1), 0)
                : 1,
            }),
          }).catch(() => {});
          saveCart({});
          sessionStorage.removeItem("coupon");
          track(o);
          notify(
            tr(
              "Order placed! Save your order ID.",
              "অর্ডার হয়েছে। অর্ডার আইডি সংরক্ষণ করুন।",
            ),
          );
          reload().catch(() => {});
        }}
      />
    ) : page === "track" ? (
      <div className={"tracking " + (!receipt ? "lookupOnly" : "")}>
        <div className="trackingHead print:hidden">
          <h1>
            {receipt
              ? tr("Order details", "অর্ডারের বিস্তারিত")
              : tr("Track order", "অর্ডার ট্র্যাক")}
          </h1>
          {receipt && (
            <button className="link" onClick={() => show(undefined)}>
              <Search size={15} />
              {tr("Track another order", "অন্য অর্ডার খুঁজুন")}
            </button>
          )}
        </div>
        {receiptView || (
          <section className="panel trackLookup">
            <Form
              label={tr("Track", "অর্ডার খুঁজুন")}
              onSave={async (v) => {
                try {
                  show(
                    await api("track", {
                      id: v.id.trim().toUpperCase(),
                      phone: v.phone
                        .replace(/[০-৯]/g, (c: string) =>
                          String(c.charCodeAt(0) - 2534),
                        )
                        .replace(/[\s-]/g, "")
                        .replace(/^\+?88/, ""),
                    }),
                  );
                } catch (err) {
                  throw Error(
                    tr(
                      (err as Error).message,
                      "অর্ডার আইডি ও মোবাইল নম্বর মিলিয়ে আবার চেষ্টা করুন।",
                    ),
                  );
                }
              }}
            >
              <label>
                {tr("Order number", "অর্ডার নম্বর")}
                <input name="id" placeholder="KB-12AB3456" autoCapitalize="characters" spellCheck={false} required />
              </label>
              <label>
                {tr("Mobile number", "মোবাইল নম্বর")}
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="01XXXXXXXXX"
                  required
                />
              </label>
            </Form>
          </section>
        )}
      </div>
    ) : page === "admin" ? (
      u?.admin ? (
        <Admin {...{ db, reload, notify, online, onSignOut: signOut }} />
      ) : u ? (
        account
      ) : (
        auth
      )
    ) : page === "return-policy" ? (
      <ReturnPolicy settings={s} tr={tr} />
    ) : page === "privacy-policy" || page === "terms-of-service" ? (
      <CustomerPolicy page={page} settings={s} tr={tr} />
    ) : page === "support" ? (
      <div className="panel narrow space-y-5">
        <h2>Support</h2>
        <a href={"tel:" + s.contact} className="link">
          <Phone size={16} />
          {s.contact}
        </a>
        <a className="link ml-4" href={"https://wa.me/88" + s.contact}>
          WhatsApp
        </a>
        <Form
          label="Send message"
          onSave={async (v) => {
            await api("support", v);
            trackGoogleEvent("generate_lead");
            trackMetaEvent("Lead", {
              phone: v?.phone,
              customerName: v?.name,
            });
            notify("Message received");
          }}
        >
          <Field name="name" />
          <Field name="phone" type="tel" />
          <Field name="text" label="Message" type="textarea" />
        </Form>
        <h2>Returns</h2>
        <p>{s.returns}</p>
        <a href="/return-policy" className="link">
          {tr("Read full return policy", "সম্পূর্ণ রিটার্ন নীতি দেখুন")}
        </a>
        <h2>{tr("Privacy and terms", "গোপনীয়তা ও শর্তাবলি")}</h2>
        {s.privacy && !s.privacy.startsWith("This demo stores order and account details") && (
          <p>{s.privacy}</p>
        )}
        <div className="flex flex-wrap gap-4">
          <a href="/privacy-policy" className="link">
            {tr("Privacy Policy", "গোপনীয়তা নীতি")}
          </a>
          <a href="/terms-of-service" className="link">
            {tr("Terms of Service", "সেবার শর্তাবলি")}
          </a>
        </div>
      </div>
    ) : (
      account
    );
  return (
    <>
      <header
        className={
          page === "home" || page === "all"
            ? "print:hidden"
            : "inner print:hidden"
        }
      >
        <div className="top">
          <div className="wrap row">
            <span>
              {bn && s.announcement === "Cash on delivery across Bangladesh"
                ? "সারাদেশে ক্যাশ অন ডেলিভারি"
                : s.announcement}
              <a href={"tel:" + s.contact} className="linephone">
                {" "}
                · {s.contact}
              </a>
            </span>
            <div className="flex gap-5 items-center">
              <PWAInstallButton tr={tr} compact />
              <a href="#track">{tr("Track order", "অর্ডার ট্র্যাক")}</a>
              <button
                aria-label={tr("Switch to Bangla", "ইংরেজিতে দেখুন")}
                onClick={() => {
                  lang(!bn);
                  localStorage.lang = bn ? "en" : "bn";
                }}
              >
                <Globe size={14} />
                {bn ? "বাংলা" : "English"}
              </button>
              <button
                className="theme"
                aria-label="Switch theme"
                onClick={() => {
                  dark(!night);
                  localStorage.kinTheme = night ? "light" : "dark";
                }}
              >
                {night ? <Moon size={15} /> : <Sun size={15} />}
              </button>
            </div>
          </div>
        </div>
        <div className="wrap mast">
          {page !== "home" && (
            <button
              className="back"
              aria-label="Back"
              onClick={() => {
                if (window.history.length > 1) history.back();
                else go("home");
              }}
            >
              <ArrowLeft size={21} />
            </button>
          )}
          <a className="logo" href="#home" aria-label={s.brand + ".shop home"}>
            {s.brand.trim().toLowerCase() === "kinboi" ? (
              <img
                className="kinboi-mark"
                src="/kinboi-logo.webp"
                width={120}
                height={60}
                alt="কিনবোই.shop"
              />
            ) : (
              <>
                {s.brand}
                <i>.shop</i>
              </>
            )}
          </a>
          <QuickSearch products={products} q={q} search={search} go={go} tr={tr}/>
          <div className="actions">
            <a href="#track" className="trackLink">
              <Package size={18} /> {tr("Track order", "ট্র্যাক")}
            </a>
            <a
              href={u?.admin ? "#admin" : "#account"}
              aria-label={u?.admin ? "Admin panel" : "Account"}
            >
              <UserRound />
              <span>{u ? u.name.split(" ")[0] : tr("Sign in", "লগইন")}</span>
            </a>
            <a href="#compare" aria-label={tr("Compare gadgets", "গ্যাজেট তুলনা")} title={tr("Compare gadgets", "গ্যাজেট তুলনা")}>
              <ArrowLeftRight size={19} />
              {!!compareProducts.length && <em>{compareProducts.length}</em>}
            </a>
            <a href="#wish" aria-label="Wishlist">
              <Heart />
              {!!wish.length && <em>{wish.length}</em>}
            </a>
            <a href="/cart" className="basketLink" aria-label="Shopping bag">
              <ShoppingCart size={19} />
              {tr("Cart", "কার্ট")}
              {rows.length > 0 && <em>{count}</em>}
            </a>
          </div>
        </div>
      </header>
      <div className="shopnavBar print:hidden">
        <nav className="wrap shopnav" aria-label={tr("Quick links", "দ্রুত লিংক")}>
          {[
            { path: "all", label: tr("All products", "সব পণ্য"), Icon: ShoppingBag },
            { path: "offers", label: tr("Offers", "অফার"), Icon: Tag },
            { path: "finder", label: tr("Gadget Finder", "গ্যাজেট ফাইন্ডার"), Icon: Sparkles },
            { path: "new", label: tr("New arrivals", "নতুন পণ্য"), Icon: Zap },
            { path: "best", label: tr("Best sellers", "জনপ্রিয়"), Icon: BadgeCheck },
            { path: "track", label: tr("Track order", "অর্ডার ট্র্যাক"), Icon: Package },
          ].map(({ path, label, Icon }) => {
            const count = homeData?.quickLinks?.find((q) => q.key === path)?.count;
            return (
              <a
                key={path}
                href={"#" + path}
                className={page === path ? "current" : ""}
              >
                <Icon size={15} />
                {label}
                {typeof count === "number" &&
                  count > 0 &&
                  path !== "track" &&
                  path !== "finder" && (
                    <span className="kbChipCount">{count}</span>
                  )}
              </a>
            );
          })}
        </nav>
      </div>
      <main className={"wrap page-" + page}>{content}</main>
      <nav aria-label="Mobile navigation" className="dock print:hidden">
        {[
          ["all", tr("Shop", "শপ"), House],
          ["categories", tr("Categories", "ক্যাটাগরি"), LayoutGrid],
          ["offers", tr("Deals", "অফার"), Zap],
          ["cart", tr("Bag", "ব্যাগ"), ShoppingBag],
          ["account", tr("Account", "অ্যাকাউন্ট"), UserRound],
        ].map(([k, label, Icon]: any) => {
          const current =
            page === k ||
            (k === "categories" &&
              ["category", "search", "product"].includes(page)) ||
            (k === "cart" && page === "checkout") ||
            (k === "account" && ["register", "admin", "track"].includes(page));
          return (
            <a
              key={k}
              href={
                k === "cart"
                  ? "/cart"
                  : k === "account" && u?.admin
                    ? "#admin"
                    : "#" + k
              }
              className={current ? "chosen" : ""}
              aria-current={current ? "page" : undefined}
              onClick={() => window.scrollTo(0, 0)}
            >
              <Icon size={21} strokeWidth={current ? 2.6 : 1.9} />
              {label}
              {k === "cart" && rows.length > 0 && <em>{count}</em>}
            </a>
          );
        })}
      </nav>
      <footer className="print:hidden">
        <div className="wrap footgrid">
          <div>
            <a
              className="logo"
              href="#home"
              aria-label={s.brand + ".shop home"}
            >
              {s.brand.trim().toLowerCase() === "kinboi" ? (
                <img
                  className="kinboi-mark"
                  src="/kinboi-logo.webp"
                  width={120}
                  height={60}
                  alt="কিনবোই.shop"
                />
              ) : (
                <>
                  {s.brand}
                  <i>.shop</i>
                </>
              )}
            </a>
            <p>{s.tagline}</p>
          </div>
          <div>
            <b>Shop</b>
            <a href="#all">All products</a>
            <a href="#offers">Offers</a>
            <a href="#best">Best sellers</a>
            <a href="#new">New arrivals</a>
            <a href="#compare">{tr("Compare gadgets", "গ্যাজেট তুলনা")}</a>
            <a href="#finder">{tr("Gadget finder", "গ্যাজেট ফাইন্ডার")}</a>
          </div>
          <div>
            <b>Help</b>
            <a href="#track">Track order</a>
            <a href="/cart">Cart</a>
            <a href="#account">My account</a>
            <a href="#wish">Wishlist</a>
            <a href="#support">{tr("Customer support", "গ্রাহক সহায়তা")}</a>
            <div className="flex flex-wrap gap-2 pt-2">
              <PWAInstallButton tr={tr} />
              <CustomerPushButton tr={tr} onNotify={notify} />
            </div>
          </div>
          <div>
            <b>Contact</b>
            <a href={"tel:" + s.contact}>
              <Phone size={16} />
              {s.contact}
            </a>
            <p>Payment · Cash on delivery</p>
          </div>
        </div>
        <div className="wrap row legal">
          <span suppressHydrationWarning>
            © {new Date().getFullYear()} {s.brand}.shop
          </span>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <a href="/return-policy">{tr("Return policy", "রিটার্ন নীতি")}</a>
            <a href="/privacy-policy">{tr("Privacy Policy", "গোপনীয়তা নীতি")}</a>
            <a href="/terms-of-service">{tr("Terms of Service", "সেবার শর্তাবলি")}</a>
            <a href="#admin">Admin</a>
          </div>
        </div>
      </footer>
      {page !== "admin" && (
        <Contacts key={page} phone={s.contact} tr={tr}/>
      )}
      {compareProducts.length > 0 &&
        page !== "compare" &&
        page !== "admin" &&
        page !== "checkout" && (
          <CompareBar
            items={compareProducts}
            onRemove={removeCompare}
            onClear={clearCompare}
            onCompare={() => go("compare")}
            tr={tr}
          />
        )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
      <ServiceWorkerRegister />
      <OfflineIndicator tr={tr} />
    </>
  );
}
