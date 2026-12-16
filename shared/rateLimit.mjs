// A per-visitor budget for calls to TMDB, kept in the edge cache.
//
// The TMDB proxy's origin check stops other *websites* borrowing it from a
// browser, but scripts send no Sec-Fetch-Site header. This budget limits how
// many times one IP address can make the proxy call TMDB: cached answers are
// free and never counted, so normal browsing never comes near it, while a
// script walking through page=1..500 or random searches runs out within a
// minute and is then served only what is already cached.
//
// The counter lives in caches.default, which is per data centre and not
// atomic, so the limit is approximate: two requests in the same instant can
// both read the same count. That is fine for its job, which is stopping
// volume, not counting exactly. A visitor's requests all land in the same
// data centre, so per-data-centre counting still sees all of them.

export const UPSTREAM_CALLS_PER_MINUTE = 60;
const WINDOW_SECONDS = 60;

/** The visitor's address as Cloudflare saw it ("unknown" in local tools). */
export const clientIp = (request) => request.headers.get("CF-Connecting-IP") ?? "unknown";

/** The cache key for one IP's counter of one kind in the current minute. */
export function counterKey(origin, name, ip, now = Date.now()) {
  const window = Math.floor(now / (WINDOW_SECONDS * 1_000));
  return new Request(`${origin}/__rate/${name}/${encodeURIComponent(ip)}/${window}`);
}

/**
 * Counts `cost` uses (default one) of the `name` budget for this request's IP
 * and says whether it may go ahead. `cache` is caches.default (passed in so tests can use a
 * fake). The write happens in waitUntil so the visitor never waits for it.
 */
export async function takeBudget({ request, cache, waitUntil, name, limit, cost = 1, now = Date.now() }) {
  const key = counterKey(new URL(request.url).origin, name, clientIp(request), now);
  const hit = await cache.match(key);
  const used = hit ? Number(await hit.text()) || 0 : 0;
  if (used + cost > limit) return false;
  waitUntil(
    cache.put(
      key,
      new Response(String(used + cost), { headers: { "Cache-Control": `max-age=${WINDOW_SECONDS * 2}` } })
    )
  );
  return true;
}

/** One call to TMDB by the proxy, from the visitor's budget. */
export const takeUpstreamCall = ({ limit = UPSTREAM_CALLS_PER_MINUTE, ...rest }) =>
  takeBudget({ ...rest, name: "tmdb", limit });
