import { NextResponse } from "next/server";
import { getPushEnv, getSubscriptionsMap } from "../../../push-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const env = getPushEnv();
  const all = Array.from(getSubscriptionsMap().values());
  const adminCount = all.filter((s) => s.role === "admin").length;
  const customerCount = all.filter((s) => s.role === "customer").length;

  return NextResponse.json({
    pushConfigured: env.pushConfigured,
    vapidPublicKey: env.pushConfigured ? env.publicKey : "",
    telegramConfigured: env.telegramConfigured,
    counts: {
      total: all.length,
      admin: adminCount,
      customer: customerCount,
    },
  });
}
