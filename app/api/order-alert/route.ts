import { NextRequest, NextResponse } from "next/server";
import {
  dispatchWebPush,
  isSameOrigin,
  sendTelegramAlert,
  verifyAdminCookie,
} from "../../push-server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { message: "Cross-origin request denied" },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ message: "Invalid payload" }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const isTest = Boolean(body.test);
  if (isTest) {
    const isAdmin = await verifyAdminCookie(req);
    if (!isAdmin) {
      return NextResponse.json(
        { message: "Admin authentication required for test alerts" },
        { status: 401 },
      );
    }
  }

  const orderId =
    typeof body.orderId === "string" && body.orderId.trim()
      ? body.orderId.trim().slice(0, 40)
      : isTest
        ? "TEST-ORDER"
        : "NEW-ORDER";
  const customerName =
    typeof body.customerName === "string" && body.customerName.trim()
      ? body.customerName.trim().slice(0, 60)
      : "Customer";
  const phone =
    typeof body.phone === "string" && body.phone.trim()
      ? body.phone.replace(/[\r\n\t]+/g, " ").trim().slice(0, 30)
      : "";
  const address =
    typeof body.address === "string" && body.address.trim()
      ? body.address.replace(/\s+/g, " ").trim().slice(0, 300)
      : "";
  const total =
    typeof body.total === "number" && Number.isFinite(body.total) && body.total >= 0
      ? Math.round(body.total)
      : 0;
  const zoneLabel =
    body.zone === "inside" ? "Inside Dhaka" : "Outside Dhaka";
  const itemCount =
    typeof body.itemCount === "number" && Number.isFinite(body.itemCount) && body.itemCount > 0
      ? Math.floor(body.itemCount)
      : 1;

  const title = isTest
    ? `Test Order Alert (${orderId})`
    : `New Order: ${orderId}`;
  const summary = `${customerName}${phone ? ` (${phone})` : ""} · ৳${total.toLocaleString("en-US")} · ${itemCount} item(s) · ${zoneLabel}`;
  const telegramLines = [
    isTest ? "🧪 Test Order Alert — Kinboi.shop" : "🛒 New Order — Kinboi.shop",
    `Order ID: ${orderId}`,
    `Customer: ${customerName}`,
    ...(phone ? [`Phone: ${phone}`] : []),
    ...(address ? [`Address: ${address}`] : []),
    `Items: ${itemCount}`,
    `Zone: ${zoneLabel}`,
    `Total: ৳${total.toLocaleString("en-US")} (COD)`,
  ];
  const telegramText = telegramLines.join("\n");

  const [pushResult, telegramResult] = await Promise.all([
    dispatchWebPush("admin", {
      title,
      body: summary,
      url: "/#admin",
      tag: `order-${orderId}`,
      urgent: true,
    }),
    sendTelegramAlert(telegramText),
  ]);

  return NextResponse.json({
    push: pushResult,
    telegram: telegramResult,
  });
}
