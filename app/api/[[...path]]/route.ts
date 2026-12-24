import { NextRequest, NextResponse } from "next/server";
import { apiCandidates } from "../../data";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path?: string[] }> };

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

function isValidSegments(segments: string[]): boolean {
  return segments.every(
    (seg) =>
      seg.length > 0 &&
      seg !== "." &&
      seg !== ".." &&
      SAFE_SEGMENT.test(seg),
  );
}

function isSameOrigin(req: NextRequest): boolean {
  const originHeader = req.headers.get("origin");
  if (!originHeader) return true;
  const hostHeader = (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (!hostHeader) return false;
  try {
    return new URL(originHeader).host.toLowerCase() === hostHeader;
  } catch {
    return false;
  }
}

function buildTargetUrl(
  baseUrl: string,
  segments: string[],
  search: string,
): URL | null {
  try {
    const base = new URL(baseUrl);
    if (base.protocol !== "http:" && base.protocol !== "https:") return null;
    const suffix = segments.length > 0 ? "/" + segments.join("/") : "";
    const target = new URL(`/api${suffix}${search}`, base.origin);
    if (target.origin !== base.origin) return null;
    if (!target.pathname.startsWith("/api")) return null;
    return target;
  } catch {
    return null;
  }
}

function buildUpstreamHeaders(req: NextRequest): Headers {
  const headers = new Headers();
  const accept = req.headers.get("accept");
  const contentType = req.headers.get("content-type");
  const cookie = req.headers.get("cookie");
  const authorization = req.headers.get("authorization");
  if (accept) headers.set("accept", accept);
  if (contentType) headers.set("content-type", contentType);
  if (cookie) headers.set("cookie", cookie);
  if (authorization) headers.set("authorization", authorization);
  return headers;
}

function copyResponseHeaders(upstream: Response): Headers {
  const headers = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  headers.set("cache-control", "no-store");

  const getSetCookie = (
    upstream.headers as Headers & { getSetCookie?: () => string[] }
  ).getSetCookie;
  const cookies =
    typeof getSetCookie === "function" ? getSetCookie.call(upstream.headers) : [];
  for (const cookie of cookies) {
    // Strip upstream Domain attribute so cookies remain scoped to the storefront origin.
    const scoped = cookie.replace(/;\s*Domain=[^;]*/gi, "");
    headers.append("set-cookie", scoped);
  }
  return headers;
}

async function proxy(req: NextRequest, context: RouteContext) {
  const { path = [] } = await context.params;
  if (!isValidSegments(path)) {
    return NextResponse.json({ message: "Invalid API path" }, { status: 400 });
  }

  if (MUTATING_METHODS.has(req.method) && !isSameOrigin(req)) {
    return NextResponse.json(
      { message: "Cross-origin request denied" },
      { status: 403 },
    );
  }

  const upstreamHeaders = buildUpstreamHeaders(req);
  const body =
    MUTATING_METHODS.has(req.method) && req.body
      ? await req.arrayBuffer()
      : undefined;

  for (const baseUrl of apiCandidates()) {
    const target = buildTargetUrl(baseUrl, path, req.nextUrl.search);
    if (!target) continue;

    try {
      const upstream = await fetch(target, {
        method: req.method,
        headers: upstreamHeaders,
        body: body && body.byteLength > 0 ? body : undefined,
        cache: "no-store",
        redirect: "manual",
        signal: AbortSignal.timeout(15000),
      });

      const responseHeaders = copyResponseHeaders(upstream);
      const responseBody =
        req.method === "HEAD" || upstream.status === 204
          ? null
          : await upstream.arrayBuffer();

      return new NextResponse(responseBody, {
        status: upstream.status,
        headers: responseHeaders,
      });
    } catch {
      // Try the next configured API endpoint on network failure instead of crashing the stream.
    }
  }

  return NextResponse.json(
    { message: "Backend API temporarily unavailable" },
    { status: 502 },
  );
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
