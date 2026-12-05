const TMDB_BASE_URL = "https://api.themoviedb.org/3";

const DEFAULT_REVALIDATE = 3600;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 120;
const rateLimitStore = new Map();

// This route is an unauthenticated public endpoint, so it must not become a
// general-purpose passthrough to TMDB. Only the resources lib/tmdbClient.js
// actually calls are accepted.
const ALLOWED_RESOURCES = new Set([
  "movie",
  "tv",
  "trending",
  "discover",
  "person",
  "search",
]);

const ALLOWED_PARAMS = new Set([
  "page",
  "language",
  "query",
  "include_adult",
  "append_to_response",
  "sort_by",
  "with_genres",
  "primary_release_date.gte",
  "primary_release_date.lte",
  "first_air_date.gte",
  "first_air_date.lte",
  "vote_count.gte",
  "vote_average.gte",
  "with_original_language",
  "region",
  "watch_region",
  "with_watch_monetization_types",
  "with_watch_providers",
  "year",
  "first_air_date_year",
]);

function revalidateFor(path) {
  if (path.startsWith("search/")) return 300;
  if (path.includes("external_ids")) return 86400;
  return DEFAULT_REVALIDATE;
}

function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  if (entry.count > RATE_LIMIT_MAX) return true;
  return false;
}

function isAllowedOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser/server-side callers

  try {
    const originUrl = new URL(origin);
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    if (host && originUrl.host === host.split(",")[0].trim()) return true;

    const requestOrigin = new URL(request.url).origin;
    if (originUrl.origin === requestOrigin) return true;

    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (configuredSiteUrl && originUrl.origin === new URL(configuredSiteUrl).origin) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

export async function GET(request, { params }) {
  const apiKey =
    process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY;

  if (!apiKey) {
    return Response.json(
      { status_message: "TMDB API key is not configured" },
      { status: 500 },
    );
  }

  if (!isAllowedOrigin(request)) {
    return Response.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const ip = getClientIp(request);
  if (isRateLimited(ip)) {
    return Response.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  const { path: segments } = await params;
  const path = Array.isArray(segments) ? segments.join("/") : segments;

  if (!path) {
    return Response.json({ error: "Missing path" }, { status: 400 });
  }

  // Reject anything that is not a known TMDB resource, plus path traversal and
  // absolute URLs that would otherwise redirect the server-keyed fetch.
  const parts = path.split("/");
  const isSafe =
    parts.every(
      (s) => s.length > 0 && s !== "." && s !== ".." && !s.includes("\\"),
    ) && ALLOWED_RESOURCES.has(parts[0]);

  if (!isSafe) {
    return Response.json({ error: "Unsupported TMDB resource" }, { status: 400 });
  }

  const incoming = new URL(request.url).searchParams;
  const outgoing = new URLSearchParams();
  for (const [key, value] of incoming.entries()) {
    if (key === "api_key") continue;
    if (!ALLOWED_PARAMS.has(key)) continue;
    outgoing.append(key, value);
  }

  // Prevent abuse of the proxied key for adult-content results.
  if (path.startsWith("search/") || incoming.has("include_adult")) {
    outgoing.set("include_adult", "false");
  }

  const page = outgoing.get("page");
  if (page !== null) {
    const pageNum = Number(page);
    if (!Number.isFinite(pageNum) || pageNum < 1) outgoing.delete("page");
    else outgoing.set("page", String(Math.min(500, Math.floor(pageNum))));
  }

  outgoing.set("api_key", apiKey);

  const revalidate = revalidateFor(path);

  try {
    const res = await fetch(`${TMDB_BASE_URL}/${path}?${outgoing}`, {
      next: { revalidate },
      headers: { accept: "application/json" },
    });

    return new Response(await res.text(), {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") || "application/json",
        "cache-control": `public, s-maxage=${revalidate}, stale-while-revalidate=86400`,
      },
    });
  } catch (error) {
    return Response.json(
      { status_message: "Failed to reach TMDB" },
      { status: 502 },
    );
  }
}