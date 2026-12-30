import { useEffect } from "react";
import { pageTitle, productPath, productSEO, safeJSON } from "../seo";
import type { Product } from "../shared";

const storePaths = new Set([
  "/cart",
  "/checkout",
  "/return-policy",
  "/privacy-policy",
  "/terms-of-service",
]);

export function currentRoute() {
  if (!location.hash && storePaths.has(location.pathname))
    return location.pathname.slice(1);
  const product = location.pathname.match(/^\/products\/([^/]+)\//);
  return (
    decodeURIComponent(location.hash.slice(1)) ||
    (product ? "product/" + product[1] : location.pathname === "/" ? "home" : "all")
  );
}
export function usePageTitle(db: any, route: string, bn: boolean) {
  useEffect(() => {
    if (!db || currentRoute() !== route) return;
    if (route === "admin" && db.user?.admin) return;
    document.title = pageTitle(route, db, bn);
    const item =
      route.startsWith("product/") &&
      db.products.find((p: Product) => p.active && p.id === route.slice(8));
    const ld = document.querySelector("#kinboi-schema");
    if (item) {
      const path = productPath(item);
      if (location.pathname !== path || location.hash)
        history.replaceState(history.state, "", path);
      const meta = productSEO(db, item, location.origin);
      if (ld) ld.textContent = safeJSON(meta.schema);
      for (const [key, value] of Object.entries({
        description: meta.description,
        "og:title": meta.title,
        "og:url": meta.url,
        "og:image": meta.image,
        "og:description": meta.description,
        "twitter:title": meta.title,
        "twitter:description": meta.description,
        "twitter:image": meta.image,
      })) {
        document
          .querySelector(
            'meta[name="' + key + '"],meta[property="' + key + '"]',
          )
          ?.setAttribute("content", value);
      }
      document
        .querySelector('link[rel="canonical"]')
        ?.setAttribute("href", meta.url);
    } else if (!route.startsWith("product/")) {
      if (ld) ld.textContent = "";
      document
        .querySelector('link[rel="canonical"]')
        ?.setAttribute("href", location.origin + location.pathname);
    }
  }, [db, route, bn]);
}
// Keep the mounted store and its cart while updating the address bar.
export function navigate(href: string) {
  const target = new URL(href, location.href);
  if (target.href !== location.href) history.pushState(null, "", target.href);
  window.dispatchEvent(new Event("kinboi:navigate"));
}
export function go(route: string) {
  navigate(storePaths.has("/" + route) ? "/" + route : "/#" + route);
}
export function listenForNavigation(read: () => void) {
  function follow(event: MouseEvent) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const a =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>("a[href]")
        : null;
    if (
      !a ||
      a.target ||
      a.hasAttribute("download") ||
      a.origin !== location.origin
    )
      return;
    const href = a.getAttribute("href")!;
    if (
      !href.startsWith("#") &&
      !storePaths.has(a.pathname) &&
      !/^\/(?:products(?:\/[^/]+\/[^/]+)?)?$/.test(a.pathname)
    )
      return;
    event.preventDefault();
    navigate(href.startsWith("#") ? "/" + href : href);
  }
  document.addEventListener("click", follow);
  window.addEventListener("kinboi:navigate", read);
  return () => {
    document.removeEventListener("click", follow);
    window.removeEventListener("kinboi:navigate", read);
  };
}
