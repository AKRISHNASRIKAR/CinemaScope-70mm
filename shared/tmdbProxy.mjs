// The TMDB proxy with edge caching. Served at /api/tmdb by
// functions/api/tmdb/[[path]].js, and called in-process by the link previews
// (shared/linkPreview.mjs).
//
// Runs as a Worker on the same origin as the frontend, so:
//   1. The TMDB API key never leaves the server (Pages secret TMDB_API_KEY).
//   2. Responses are cached at the edge (Cache API) per the TTL map below.
//   3. Stale-while-revalidate: an expired copy younger than 2 × TTL is served
//      at once and refreshed after the response (waitUntil). Older copies are
//      refreshed first, and still served if TMDB is down.
//   4. Concurrent misses for the same key share one TMDB call (in this
//      isolate, and in Cloudflare's own cache via the fetch `cf` options).
//   5. Each visitor gets a budget of TMDB calls a minute (shared/rateLimit.mjs).
//      Cached answers are free; over budget, only cached copies are served.
//   6. No CORS: the browser calls /api/tmdb/... on its own origin.
//   7. Only known paths and query parameters pass (tmdbRequest.mjs), pages on
//      other sites are refused, so the key can't be borrowed, and so are
//      crawlers and scripts that say what they are (bots.mjs).
//
// URL pattern: /api/tmdb/<tmdb-path>?<tmdb-query-params>
// Example:     /api/tmdb/movie/550
//              /api/tmdb/search/movie?query=inception&page=1
//
// Response headers added:
//   X-Cache: HIT | MISS | STALE   (STALE: an old copy, refreshing or TMDB down)
//   X-Cache-Age: <seconds since the copy was fetched>   (HIT/STALE only)

import { ALLOWED_PATH, isCrossSite, normalizedQuery } from "./tmdbRequest.mjs";
import { takeUpstreamCall } from "./rateLimit.mjs";
import { cacheDecision } from "./tmdbCache.mjs";
import { mayUseTmdb } from "./bots.mjs";

const TMDB_BASE = "https://api.themoviedb.org/3";

// Endpoint TTL map (seconds) — most-specific patterns first; first match wins.
const TTL_MAP = [
  [/^\/movie\/\d+\/credits$/, 7 * 86_400],
  [/^\/movie\/\d+\/release_dates$/, 7 * 86_400],
  [/^\/movie\/\d+\/images$/, 7 * 86_400],
  [/^\/person\/\d+\/movie_credits$/, 7 * 86_400],
  [/^\/person\/\d+$/, 7 * 86_400],
  [/^\/movie\/\d+$/, 7 * 86_400],
  [/^\/movie\/\d+\/watch\/providers$/, 6 * 3_600],
  [/^\/movie\/\d+\/similar$/, 86_400],
  [/^\/movie\/\d+\/videos$/, 86_400],
  [/^\/movie\/top_rated$/, 12 * 3_600],
  [/^\/movie\/upcoming$/, 6 * 3_600],
  [/^\/movie\/now_playing$/, 2 * 3_600],
  [/^\/movie\/popular$/, 3_600],
  [/^\/discover\/movie$/, 3 * 3_600],
  [/^\/watch\/providers\/movie$/, 86_400],
  [/^\/find\/tt\d+$/, 7 * 86_400],
  [/^\/search\/movie$/, 1_800],
];
const DEFAULT_TTL = 3_600;

// Entries stay in the edge cache this long past their TTL so an expired copy
// can still be served if TMDB is down.
const STALE_WINDOW = 7 * 86_400;

// How long the browser may reuse a response without asking the edge again.
const BROWSER_MAX_AGE = 60;

const FETCHED_AT = "X-Fetched-At";

// How long Cloudflare's fetch cache may keep TMDB's answer. Short, so it only
// collapses bursts of identical misses and never makes our copy look fresher
// than it is by more than a few minutes.
const FETCH_CACHE_TTL = 300;

// TMDB calls already on their way, by cache key. A second request for the same
// key waits for the first instead of calling TMDB again. Holds plain values
// only (status and text), which is safe to share between requests.
const inflight = new Map();

const ttlFor = (path) => TTL_MAP.find(([pattern]) => pattern.test(path))?.[1] ?? DEFAULT_TTL;

const errorResponse = (status, error, message) =>
  new Response(JSON.stringify({ error, message }), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const clientResponse = (body, cacheStatus, ageSeconds) =>
  new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": `public, max-age=${BROWSER_MAX_AGE}`,
      "X-Cache": cacheStatus,
      ...(ageSeconds === undefined ? {} : { "X-Cache-Age": String(ageSeconds) }),
    },
  });

/**
 * One proxied TMDB request. `request` is the visitor's (for the budget and
 * the checks); `path` and `searchParams` say what to look up. `internal` is
 * set by the link-preview functions, which call this in-process instead of
 * over HTTP, and have done their own caller checks. `metered: false` skips the
 * visitor's budget of TMDB calls: the import matcher charges its own budget
 * once per request instead (two cache operations per lookup would use up the
 * free plan's 50 subrequests).
 */
export async function handleTmdb({ request, env, waitUntil, path, searchParams, internal = false, metered = true }) {
  const url = new URL(request.url);

  if (!ALLOWED_PATH.test(path)) return errorResponse(404, "not_found", "Unknown TMDB resource.");
  if (!internal) {
    if (isCrossSite(request)) return errorResponse(403, "forbidden", "This proxy serves CinemaScope only.");
    if (!mayUseTmdb(request)) return errorResponse(403, "forbidden", "Automated clients may not use this proxy.");
  }

  const takeCall = metered ? takeUpstreamCall : async () => true;
  const query = normalizedQuery(searchParams);
  const ttl = ttlFor(path);

  // Synthetic same-origin GET used purely as the cache key.
  const cacheKey = new Request(`${url.origin}/api/tmdb${path}?${query}`);
  const cache = caches.default;

  // ── 1. Cache lookup ────────────────────────────────────────────────────────
  const cached = await cache.match(cacheKey);
  const ageSeconds = cached
    ? Math.floor((Date.now() - Number(cached.headers.get(FETCHED_AT))) / 1_000)
    : undefined;
  const decision = cacheDecision(ageSeconds, ttl);

  if (decision === "fresh") return clientResponse(cached.body, "HIT", ageSeconds);

  const stale = (message) =>
    cached
      ? clientResponse(cached.body, "STALE", ageSeconds)
      : errorResponse(503, "upstream_unavailable", message);

  if (!env.TMDB_API_KEY) return stale("TMDB_API_KEY is not configured.");

  // One TMDB call, shared by every request for this key that arrives while it
  // runs, and stored in the edge cache when it succeeds.
  const refresh = () => {
    let call = inflight.get(cacheKey.url);
    if (!call) {
      call = fetchTmdb(env, path, query, ttl)
        .then(async (result) => {
          if (result.ok) await cache.put(cacheKey, cacheEntry(result.body, ttl));
          return result;
        })
        .finally(() => inflight.delete(cacheKey.url));
      inflight.set(cacheKey.url, call);
    }
    return call;
  };

  // ── 2. Recently expired: answer now, refresh after the response ──────────
  if (decision === "revalidate") {
    if (!inflight.has(cacheKey.url) && (await takeCall({ request, cache, waitUntil }))) {
      waitUntil(refresh().catch(() => {})); // a failed refresh changes nothing; the next request tries again
    }
    return clientResponse(cached.body, "STALE", ageSeconds);
  }

  // ── 3. Missing or too old: fetch from TMDB first ─────────────────────────
  // Joining a call that is already running costs nothing; a new one is counted.
  if (!inflight.has(cacheKey.url) && !(await takeCall({ request, cache, waitUntil }))) {
    return cached
      ? clientResponse(cached.body, "STALE", ageSeconds)
      : errorResponse(429, "rate_limited", "Too many new requests. Try again in a minute.");
  }

  let result;
  try {
    result = await refresh();
  } catch {
    return stale("TMDB upstream unreachable.");
  }

  // A real 404 (bad film id) is the client's answer, not an outage.
  if (result.status === 404) return errorResponse(404, "not_found", "TMDB resource not found.");
  if (!result.ok) return stale(`TMDB returned ${result.status}.`);

  return clientResponse(result.body, "MISS");
}

async function fetchTmdb(env, path, query, ttl) {
  const upstreamQuery = new URLSearchParams(query);
  upstreamQuery.set("api_key", env.TMDB_API_KEY);
  const upstream = await fetch(`${TMDB_BASE}${path}?${upstreamQuery}`, {
    headers: { Accept: "application/json" },
    // Cloudflare's cache in front of TMDB collapses identical misses arriving
    // together in a data centre (and across data centres with tiered cache).
    // Errors are never kept.
    cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": Math.min(ttl, FETCH_CACHE_TTL), "300-599": -1 } },
  });
  return { ok: upstream.ok, status: upstream.status, body: upstream.ok ? await upstream.text() : null };
}

const cacheEntry = (body, ttl) =>
  new Response(body, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": `public, max-age=${ttl + STALE_WINDOW}`,
      [FETCHED_AT]: String(Date.now()),
    },
  });

export const methodNotAllowed = () => errorResponse(405, "method_not_allowed", "HTTP method not allowed.");
