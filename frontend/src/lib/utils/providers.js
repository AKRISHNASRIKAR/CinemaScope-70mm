// Where-to-watch data from TMDB (/movie/:id/watch/providers, by JustWatch),
// shaped for display. Shared by the film page and the watchlist.

const KINDS = [
  ["flatrate", "Stream"],
  ["free", "Free"],
  ["ads", "Free with ads"],
  ["rent", "Rent"],
  ["buy", "Buy"],
];

/** One entry per service, however many ways it offers the film, streaming first. */
export const mergeProviders = (regionData) => {
  const byId = new Map();
  for (const [key, kind] of KINDS) {
    for (const provider of regionData?.[key] ?? []) {
      const entry = byId.get(provider.provider_id) ?? { ...provider, kinds: [] };
      entry.kinds.push(kind);
      byId.set(provider.provider_id, entry);
    }
  }
  return [...byId.values()];
};

/** "Stream", "Rent or buy", … for one service's kinds. */
export const howToWatch = (kinds) => {
  if (kinds.includes("Stream")) return "Stream";
  if (kinds.includes("Free")) return "Free";
  if (kinds.includes("Free with ads")) return "Free with ads";
  return kinds.length > 1 ? "Rent or buy" : kinds[0];
};
