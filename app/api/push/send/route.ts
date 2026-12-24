import { NextRequest, NextResponse } from "next/server";
import {
  dispatchWebPush,
  isSameOrigin,
  verifyAdminCookie,
  type PushRole,
} from "../../../push-server";

export const dynamic = "force-dynamic";

function sanitizeLocalUrl(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return "/#offers";
  const trimmed = raw.trim();
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return trimmed.startsWith("#") ? "/" + trimmed : trimmed;
  }
  return "/#offers";
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { message: "Cross-origin request denied" },
      { status: 403 },
    );
  }

  const isAdmin = await verifyAdminCookie(req);
  if (!isAdmin) {
    return NextResponse.json(
      { message: "Admin authentication required" },
      { status: 401 },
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

  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 80)
      : "Kinboi.shop";
  const message =
    typeof body.body === "string" ? body.body.trim().slice(0, 220) : "";
  if (!message) {
    return NextResponse.json(
      { message: "Notification message is required" },
      { status: 400 },
    );
  }

  const target: PushRole | "all" =
    body.target === "admin"
      ? "admin"
      : body.target === "all"
        ? "all"
        : "customer";

  const result = await dispatchWebPush(target, {
    title,
    body: message,
    url: sanitizeLocalUrl(body.url),
    tag: target === "admin" ? "kinboi-admin-test" : "kinboi-deal",
    urgent: target === "admin",
  });

  return NextResponse.json(result);
}
