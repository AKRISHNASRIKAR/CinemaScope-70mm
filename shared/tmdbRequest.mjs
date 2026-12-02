// What the TMDB proxy (functions/api/tmdb) accepts. Kept apart from the
// function so it can be tested with `node --test tests/`.

// Only the TMDB resources the app uses — this is not an open TMDB proxy.
//   find   → IMDb ids to TMDB films (Letterboxd / IMDb import)
//   watch  → /watch/providers/movie (streaming services by region)
export const ALLOWED_PATH = /^\/(movie|person|search|discover|trending|genre|find|watch)(\/[\w-]+)*$/;

// Query parameters the app sends. Anything else is dropped before the cache
// lookup, so adding junk parameters can't force a fresh call to TMDB.
const ALLOWED_PARAMS = new Set([
  "page",
  "query",
  "year",
  "primary_release_year",
  "include_adult",
  "language",
  "region",
  "sort_by",
  "vote_count.gte",
  "primary_release_date.gte",
  "primary_release_date.lte",
  "release_date.gte",
  "release_date.lte",
  "with_release_type",
  "with_genres",
  "with_watch_providers",
  "with_watch_monetization_types",
  "watch_region",
  "include_image_language",
  "external_source",
]);

const MAX_VALUE_LENGTH = 200;
const MAX_PAGE = 500; // TMDB's own limit

// Keeps the allowed parameters, drops empty or oversized values, clamps
// `page`, adds the default language, and sorts, so equivalent requests share
// one cache entry. Never forwards a client-supplied api_key.
export function normalizedQuery(searchParams) {
  const query = new URLSearchParams();
  for (const [key, value] of searchParams) {
    if (!ALLOWED_PARAMS.has(key) || query.has(key)) continue;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > MAX_VALUE_LENGTH) continue;
    if (key === "page") {
      const page = Number.parseInt(trimmed, 10);
      if (Number.isFinite(page) && page > 1) query.set("page", String(Math.min(page, MAX_PAGE)));
      continue;
    }
    query.set(key, trimmed);
  }
  if (!query.has("language")) query.set("language", "en-US");
  query.sort();
  return query;
}

// Another website's page calling the proxy from a visitor's browser. Server
// callers (the hero-art job) and same-site pages send no such header or a
// same-origin / same-site one.
export const isCrossSite = (request) => request.headers.get("Sec-Fetch-Site") === "cross-site";
