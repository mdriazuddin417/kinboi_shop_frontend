import { NextRequest, NextResponse } from "next/server";
import {
  getSubscriptionsMap,
  isAllowedPushEndpoint,
  isSameOrigin,
  verifyAdminCookie,
  type PushRole,
} from "../../../push-server";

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

  const role: PushRole = body.role === "admin" ? "admin" : "customer";
  if (role === "admin") {
    const isAdmin = await verifyAdminCookie(req);
    if (!isAdmin) {
      return NextResponse.json(
        { message: "Admin sign-in required for order alerts" },
        { status: 401 },
      );
    }
  }

  const sub = body.subscription as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  const endpoint = sub?.endpoint;
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;

  if (
    !isAllowedPushEndpoint(endpoint) ||
    typeof p256dh !== "string" ||
    !p256dh.trim() ||
    typeof auth !== "string" ||
    !auth.trim()
  ) {
    return NextResponse.json(
      { message: "Invalid push subscription" },
      { status: 400 },
    );
  }

  const map = getSubscriptionsMap();
  map.set(endpoint, {
    endpoint,
    keys: { p256dh: p256dh.trim(), auth: auth.trim() },
    role,
    createdAt: Date.now(),
  });

  return NextResponse.json({ saved: true, role });
}

export async function DELETE(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { message: "Cross-origin request denied" },
      { status: 403 },
    );
  }

  let endpoint = "";
  try {
    const body = (await req.json()) as { endpoint?: unknown };
    if (typeof body?.endpoint === "string") endpoint = body.endpoint;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  if (endpoint) {
    getSubscriptionsMap().delete(endpoint);
  }
  return NextResponse.json({ removed: true });
}
