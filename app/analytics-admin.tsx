"use client";

import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  MapPin,
  Package,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";
import { transitions, type Product } from "../shared";
import { money } from "./ui";

type RangeKey = "7" | "14" | "30" | "all";
type StockFilter = "0" | "5" | "10";

function parseOrderTime(o: any): number {
  const raw = o?.createdAt ?? o?.date;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function dayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function AnalyticsAdmin({
  orders,
  products,
  onEditProduct,
}: {
  orders: any[];
  products: Product[];
  onEditProduct: (p: Product) => void;
}) {
  const [range, setRange] = useState<RangeKey>("14");
  const [stockFilter, setStockFilter] = useState<StockFilter>("5");

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const filteredOrders = useMemo(() => {
    if (range === "all") return orders;
    const days = Number(range);
    const cutoff = Date.now() - days * 86400_000;
    return orders.filter((o) => {
      const ts = parseOrderTime(o);
      return ts === 0 ? false : ts >= cutoff;
    });
  }, [orders, range]);

  const summary = useMemo(() => {
    const nonCancelled = filteredOrders.filter((o) => o.status !== "Cancelled");
    const delivered = filteredOrders.filter((o) => o.status === "Delivered");
    const paidDelivered = delivered.filter((o) => o.paid);
    const cancelledOrReturned = filteredOrders.filter((o) =>
      ["Cancelled", "Returned"].includes(o.status),
    );

    const grossRevenue = nonCancelled.reduce(
      (sum, o) => sum + Number(o.total || 0),
      0,
    );
    const paidRevenue = paidDelivered.reduce(
      (sum, o) => sum + Number(o.total || 0),
      0,
    );
    const aov = nonCancelled.length ? grossRevenue / nonCancelled.length : 0;

    let costKnownItems = 0;
    let totalItems = 0;
    let estProfit = 0;
    let profitBaseRevenue = 0;

    const itemAgg = new Map<
      string,
      { id: string; name: string; qty: number; revenue: number }
    >();
    const catAgg = new Map<string, { category: string; qty: number; revenue: number }>();

    for (const o of nonCancelled) {
      for (const it of o.items || []) {
        const qty = Number(it.qty || 1);
        const price = Number(it.price || 0);
        const rev = price * qty;
        totalItems += qty;

        const prod = productMap.get(it.id);
        if (prod && typeof prod.source_cost === "number" && prod.source_cost > 0) {
          costKnownItems += qty;
          estProfit += (price - prod.source_cost) * qty;
          profitBaseRevenue += rev;
        }

        const prevItem = itemAgg.get(it.id) || {
          id: it.id,
          name: it.name || prod?.name || "Item",
          qty: 0,
          revenue: 0,
        };
        prevItem.qty += qty;
        prevItem.revenue += rev;
        itemAgg.set(it.id, prevItem);

        const cat = prod?.category || "Uncategorized";
        const prevCat = catAgg.get(cat) || { category: cat, qty: 0, revenue: 0 };
        prevCat.qty += qty;
        prevCat.revenue += rev;
        catAgg.set(cat, prevCat);
      }
    }

    const insideCount = nonCancelled.filter((o) => o.zone === "inside").length;
    const outsideCount = nonCancelled.length - insideCount;
    const deliveryRate = filteredOrders.length
      ? (delivered.length / filteredOrders.length) * 100
      : 0;
    const cancelRate = filteredOrders.length
      ? (cancelledOrReturned.length / filteredOrders.length) * 100
      : 0;

    return {
      orderCount: filteredOrders.length,
      grossRevenue,
      paidRevenue,
      aov,
      estProfit,
      profitMargin: profitBaseRevenue ? (estProfit / profitBaseRevenue) * 100 : 0,
      costCoverage: totalItems ? (costKnownItems / totalItems) * 100 : 0,
      deliveryRate,
      cancelRate,
      insideCount,
      outsideCount,
      topProducts: Array.from(itemAgg.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 6),
      topCategories: Array.from(catAgg.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 6),
    };
  }, [filteredOrders, productMap]);

  const dailySeries = useMemo(() => {
    const days = range === "all" ? 14 : Number(range);
    const buckets: { key: string; label: string; revenue: number; count: number }[] = [];
    const byKey = new Map<string, { revenue: number; count: number }>();

    for (const o of filteredOrders) {
      if (o.status === "Cancelled") continue;
      const ts = parseOrderTime(o);
      if (!ts) continue;
      const k = dayKey(ts);
      const prev = byKey.get(k) || { revenue: 0, count: 0 };
      prev.revenue += Number(o.total || 0);
      prev.count += 1;
      byKey.set(k, prev);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400_000);
      const k = dayKey(d.getTime());
      const hit = byKey.get(k) || { revenue: 0, count: 0 };
      buckets.push({
        key: k,
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        revenue: hit.revenue,
        count: hit.count,
      });
    }
    return buckets;
  }, [filteredOrders, range]);

  const maxDailyRevenue = Math.max(1, ...dailySeries.map((b) => b.revenue));

  const restockList = useMemo(() => {
    const threshold = Number(stockFilter);
    return products
      .filter((p) => p.active && p.stock <= threshold)
      .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name));
  }, [products, stockFilter]);

  const estRestockBudget = useMemo(() => {
    let known = 0;
    let total = 0;
    for (const p of restockList) {
      const targetQty = Math.max(1, 10 - p.stock);
      if (typeof p.source_cost === "number" && p.source_cost > 0) {
        known += 1;
        total += p.source_cost * targetQty;
      }
    }
    return { known, total };
  }, [restockList]);

  const statusCounts = useMemo(
    () =>
      Object.keys(transitions).map((status) => ({
        status,
        count: filteredOrders.filter((o) => o.status === status).length,
      })),
    [filteredOrders],
  );

  const insidePct =
    summary.insideCount + summary.outsideCount > 0
      ? (summary.insideCount / (summary.insideCount + summary.outsideCount)) * 100
      : 50;

  return (
    <div className="anPage">
      <div className="row flex-wrap gap-3">
        <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <BarChart3 size={17} className="text-[var(--blue)]" />
          <span>
            Showing <b>{summary.orderCount}</b> order(s)
            {range === "all" ? " across all time" : ` in the last ${range} days`}
          </span>
        </div>
        <div className="anRanges">
          {(
            [
              ["7", "7d"],
              ["14", "14d"],
              ["30", "30d"],
              ["all", "All time"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={range === k ? "active" : ""}
              onClick={() => setRange(k)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="anKpis">
        <div className="panel anKpi">
          <span>
            <TrendingUp size={16} /> Gross Revenue
          </span>
          <strong>{money(Math.round(summary.grossRevenue))}</strong>
          <small>Excludes cancelled orders</small>
        </div>
        <div className="panel anKpi">
          <span>
            <Wallet size={16} /> Paid Deliveries
          </span>
          <strong>{money(Math.round(summary.paidRevenue))}</strong>
          <small>Collected on delivered orders</small>
        </div>
        <div className="panel anKpi">
          <span>
            <CheckCircle2 size={16} /> Est. Gross Profit
          </span>
          <strong>
            {summary.costCoverage > 0
              ? money(Math.round(summary.estProfit))
              : "—"}
          </strong>
          <small>
            {summary.costCoverage > 0
              ? `${summary.profitMargin.toFixed(1)}% margin (${Math.round(summary.costCoverage)}% cost-tracked)`
              : "Add source_cost to products to track"}
          </small>
        </div>
        <div className="panel anKpi">
          <span>
            <Package size={16} /> Avg Order Value
          </span>
          <strong>{money(Math.round(summary.aov))}</strong>
          <small>
            {summary.deliveryRate.toFixed(0)}% delivered · {summary.cancelRate.toFixed(0)}% cancelled/returned
          </small>
        </div>
      </div>

      <section className="panel space-y-4">
        <div className="row flex-wrap gap-2">
          <h2>Daily Revenue Trend</h2>
          <small>
            Peak day: <b>{money(Math.round(Math.max(0, ...dailySeries.map((b) => b.revenue))))}</b>
          </small>
        </div>
        <div className="anChart" role="img" aria-label="Daily revenue bar chart">
          {dailySeries.map((b) => {
            const pct = Math.max(b.revenue > 0 ? 6 : 2, (b.revenue / maxDailyRevenue) * 100);
            return (
              <div
                key={b.key}
                className="anBarCol"
                title={`${b.label}: ${money(Math.round(b.revenue))} (${b.count} order${b.count === 1 ? "" : "s"})`}
              >
                <div className="anBarTrack">
                  <div
                    className={"anBarFill " + (b.revenue > 0 ? "has" : "")}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span>{b.label.split(" ")[1]}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-5">
        <section className="panel min-w-0 space-y-3">
          <h2>Order Status Split</h2>
          {statusCounts.map(({ status, count }) => (
            <div key={status}>
              <div className="row text-sm">
                <span>{status}</span>
                <b>{count}</b>
              </div>
              <div className="anProgress">
                <div
                  style={{
                    width: `${(100 * count) / (summary.orderCount || 1)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="panel min-w-0 space-y-4">
          <h2 className="flex items-center gap-2">
            <MapPin size={19} className="text-[var(--blue)]" />
            Delivery Zone Split
          </h2>
          <div className="anSplitBar">
            <div className="inside" style={{ width: `${insidePct}%` }} />
            <div className="outside" style={{ width: `${100 - insidePct}%` }} />
          </div>
          <div className="anSplitLegend">
            <div>
              <i className="inside" />
              <span>Inside Dhaka</span>
              <b>{summary.insideCount}</b>
            </div>
            <div>
              <i className="outside" />
              <span>Outside Dhaka</span>
              <b>{summary.outsideCount}</b>
            </div>
          </div>

          <h3 className="font-bold text-sm pt-2 border-t border-[var(--line)]">
            Top Categories
          </h3>
          {summary.topCategories.length ? (
            <div className="anList">
              {summary.topCategories.map((c) => (
                <div key={c.category} className="row text-sm">
                  <span className="truncate">
                    {c.category} <small className="inline">({c.qty})</small>
                  </span>
                  <b>{money(Math.round(c.revenue))}</b>
                </div>
              ))}
            </div>
          ) : (
            <small>No category sales in this period.</small>
          )}
        </section>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <section className="panel min-w-0 space-y-3">
          <h2>Top Selling Gadgets</h2>
          {summary.topProducts.length ? (
            <div className="anList">
              {summary.topProducts.map((item) => (
                <div key={item.id} className="anListRow">
                  <span className="truncate">{item.name}</span>
                  <small>{item.qty} sold</small>
                  <b>{money(Math.round(item.revenue))}</b>
                </div>
              ))}
            </div>
          ) : (
            <small>No orders recorded for this time window yet.</small>
          )}
        </section>

        <section className="panel min-w-0 space-y-3">
          <div className="row flex-wrap gap-2">
            <h2 className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-600" />
              Restock Planner
            </h2>
            <div className="anRanges compact">
              {(
                [
                  ["0", "Out"],
                  ["5", "≤ 5"],
                  ["10", "≤ 10"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  className={stockFilter === k ? "active" : ""}
                  onClick={() => setStockFilter(k)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <small className="block">
            <b>{restockList.length}</b> matching product
            {restockList.length === 1 ? "" : "s"}
            {estRestockBudget.known > 0 && (
              <>
                {" "}
                · Est. cost to restock up to 10 units each:{" "}
                <b>{money(Math.round(estRestockBudget.total))}</b> (
                {estRestockBudget.known} cost-tracked)
              </>
            )}
          </small>

          {restockList.length ? (
            <div className="anRestockList">
              {restockList.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="anRestockRow"
                  title={p.name}
                  onClick={() => onEditProduct(p)}
                >
                  <span className="truncate">{p.name}</span>
                  <b className={p.stock === 0 ? "out" : "low"}>
                    {p.stock === 0 ? "Out" : `${p.stock} left`}
                  </b>
                </button>
              ))}
            </div>
          ) : (
            <small>All active products are above this stock threshold.</small>
          )}
        </section>
      </div>
    </div>
  );
}
