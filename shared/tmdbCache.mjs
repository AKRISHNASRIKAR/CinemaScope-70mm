// What the TMDB proxy does with a cached copy of a given age. Kept apart from
// the function so it can be tested with `node --test tests/`.
//
//   fresh       younger than its TTL: serve it
//   revalidate  up to 2 × TTL: serve it now, refresh after the response
//   refetch     older, or nothing cached: ask TMDB first (the old copy is
//               still the fallback if TMDB fails or the visitor is over budget)

export const REVALIDATE_FACTOR = 2;

export function cacheDecision(ageSeconds, ttl) {
  if (ageSeconds === undefined || !Number.isFinite(ageSeconds)) return "refetch";
  if (ageSeconds < ttl) return "fresh";
  if (ageSeconds < ttl * REVALIDATE_FACTOR) return "revalidate";
  return "refetch";
}
