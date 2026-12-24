"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  PhoneCall,
  Printer,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { money } from "./ui";

type OrderNote = {
  id: string;
  text: string;
  at: number;
};

const QUICK_NOTES = [
  "Called — customer confirmed",
  "No answer — call again",
  "Requested delivery tomorrow",
  "Address verified",
];

function normalizePhoneKey(raw: string): string {
  return String(raw || "")
    .replace(/\D/g, "")
    .replace(/^88/, "");
}

function makeBarWidths(seed: string): number[] {
  const out: number[] = [2, 1, 2, 1];
  for (let i = 0; i < seed.length; i++) {
    const code = seed.charCodeAt(i);
    out.push((code % 3) + 1);
    out.push(((code >> 2) % 2) + 1);
    out.push(((code >> 4) % 3) + 1);
  }
  out.push(2, 1, 2);
  return out;
}

function OrderBarcode({ code }: { code: string }) {
  const bars = useMemo(() => makeBarWidths(code || "KINBOI"), [code]);
  const totalWidth = bars.reduce((s, w) => s + w + 1, 0);
  let x = 0;
  return (
    <svg
      className="slipBarcode"
      viewBox={`0 0 ${totalWidth} 36`}
      role="img"
      aria-label={`Order barcode ${code}`}
    >
      {bars.map((w, idx) => {
        const rect =
          idx % 2 === 0 ? (
            <rect key={idx} x={x} y={0} width={w} height={36} fill="#000" />
          ) : null;
        x += w + 1;
        return rect;
      })}
    </svg>
  );
}

export function AdminOrderTools({
  order,
  allOrders,
  storeBrand,
  storeContact,
  notify,
}: {
  order: any;
  allOrders: any[];
  storeBrand: string;
  storeContact: string;
  notify: (msg: string) => void;
}) {
  const [notes, setNotes] = useState<OrderNote[]>([]);
  const [draft, setDraft] = useState("");
  const [slipOpen, setSlipOpen] = useState(false);

  const storageKey = `kinboiOrderNotes:${order.id}`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      setNotes(Array.isArray(saved) ? saved : []);
    } catch {
      setNotes([]);
    }
  }, [storageKey]);

  const customerHistory = useMemo(() => {
    const phoneKey = normalizePhoneKey(order.phone);
    if (!phoneKey) {
      return { total: 1, delivered: 0, cancelled: 0, returned: 0 };
    }
    const matching = allOrders.filter(
      (o) => normalizePhoneKey(o.phone) === phoneKey,
    );
    return {
      total: matching.length,
      delivered: matching.filter((o) => o.status === "Delivered").length,
      cancelled: matching.filter((o) => o.status === "Cancelled").length,
      returned: matching.filter((o) =>
        ["Returned", "Return requested"].includes(o.status),
      ).length,
    };
  }, [order.phone, allOrders]);

  function saveNotes(next: OrderNote[]) {
    setNotes(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  }

  function addNote(text: string) {
    const clean = text.trim();
    if (!clean) return;
    const entry: OrderNote = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: clean.slice(0, 280),
      at: Date.now(),
    };
    saveNotes([entry, ...notes]);
    setDraft("");
    notify("Order note saved");
  }

  const riskCount = customerHistory.cancelled + customerHistory.returned;
  const riskClass =
    riskCount >= 2 ? "risk" : customerHistory.delivered >= 1 ? "repeat" : "new";

  return (
    <div className="otGrid print:hidden">
      <section className="panel otCard">
        <div className="row flex-wrap gap-2">
          <div className="flex items-center gap-2">
            {riskClass === "risk" ? (
              <AlertTriangle size={18} className="text-rose-600" />
            ) : riskClass === "repeat" ? (
              <UserCheck size={18} className="text-[var(--green)]" />
            ) : (
              <CheckCircle2 size={18} className="text-[var(--blue)]" />
            )}
            <b>Customer History & COD Check</b>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => setSlipOpen(true)}
          >
            <Printer size={15} />
            Thermal Packing Slip
          </button>
        </div>

        <div className="otHistoryRow">
          <span className={"otBadge " + riskClass}>
            {riskClass === "risk"
              ? `Caution: ${riskCount} cancelled/returned`
              : riskClass === "repeat"
                ? `Repeat buyer (${customerHistory.delivered} delivered)`
                : "First-time buyer"}
          </span>
          <small>
            Total orders from this phone: <b>{customerHistory.total}</b> ·
            Delivered: <b>{customerHistory.delivered}</b> · Cancelled:{" "}
            <b>{customerHistory.cancelled}</b> · Returned:{" "}
            <b>{customerHistory.returned}</b>
          </small>
        </div>
      </section>

      <section className="panel otCard space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardList size={18} className="text-[var(--blue)]" />
          <b>Internal Order Notes & Call Log</b>
        </div>

        <div className="otPresets">
          {QUICK_NOTES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => addNote(preset)}
            >
              <PhoneCall size={12} />
              {preset}
            </button>
          ))}
        </div>

        <form
          className="otNoteForm"
          onSubmit={(e) => {
            e.preventDefault();
            addNote(draft);
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add confirmation call note or courier instruction…"
            maxLength={280}
          />
          <button type="submit" className="secondary" disabled={!draft.trim()}>
            Add note
          </button>
        </form>

        {notes.length ? (
          <div className="otNotesList">
            {notes.map((n) => (
              <div key={n.id} className="otNoteRow">
                <div>
                  <span>{n.text}</span>
                  <small>
                    {new Date(n.at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </small>
                </div>
                <button
                  type="button"
                  aria-label="Delete note"
                  onClick={() => saveNotes(notes.filter((x) => x.id !== n.id))}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <small>
            No call notes yet. Notes are saved locally in this browser.
          </small>
        )}
      </section>

      {slipOpen && (
        <div
          className="slipOverlay"
          role="dialog"
          aria-modal="true"
          aria-label="Thermal packing slip preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSlipOpen(false);
          }}
        >
          <div className="slipModal">
            <div className="row mb-3 print:hidden">
              <b>80mm Thermal Label & Packing Slip</b>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="primary"
                  onClick={() => window.print()}
                >
                  <Printer size={15} />
                  Print
                </button>
                <button
                  type="button"
                  className="secondary"
                  aria-label="Close"
                  onClick={() => setSlipOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <article className="thermalSlip">
              <div className="slipHeader">
                <strong>{storeBrand}.shop</strong>
                <small>Hotline: {storeContact}</small>
                <small>{order.date || new Date().toLocaleDateString()}</small>
              </div>

              <div className="slipCodeWrap">
                <OrderBarcode code={String(order.id)} />
                <b>{order.id}</b>
                <span className="slipZone">
                  {order.zone === "inside" ? "INSIDE DHAKA" : "OUTSIDE DHAKA"}
                </span>
              </div>

              <div className="slipBlock">
                <small>DELIVER TO</small>
                <b>{order.name}</b>
                <div>{order.phone}</div>
                <p>{order.address}</p>
                {order.note && <p className="slipNote">Note: {order.note}</p>}
              </div>

              <div className="slipCod">
                <span>{order.paid ? "PAID ORDER" : "CASH ON DELIVERY"}</span>
                <strong>{money(Number(order.total || 0))}</strong>
              </div>

              <table className="slipItems">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.items || []).map((it: any, i: number) => (
                    <tr key={i}>
                      <td>
                        {it.name}
                        {it.variant ? ` (${it.variant})` : ""}
                      </td>
                      <td>{it.qty}</td>
                      <td>{money(Number(it.price || 0) * Number(it.qty || 1))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="slipTotals">
                <div>
                  <span>Subtotal</span>
                  <span>{money(Number(order.subtotal || 0))}</span>
                </div>
                <div>
                  <span>Delivery</span>
                  <span>{money(Number(order.shipping || 0))}</span>
                </div>
                {Number(order.discount || 0) > 0 && (
                  <div>
                    <span>Discount</span>
                    <span>−{money(Number(order.discount))}</span>
                  </div>
                )}
                <div className="grand">
                  <span>TOTAL</span>
                  <span>{money(Number(order.total || 0))}</span>
                </div>
              </div>

              <p className="slipFoot">Thank you for shopping with {storeBrand}.shop!</p>
            </article>
          </div>
        </div>
      )}
    </div>
  );
}
