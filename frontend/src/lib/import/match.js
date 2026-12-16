// Finding the TMDB film for an imported title (Letterboxd / IMDb import).
// No imports: the import page runs it in the browser, the Pages Function
// functions/api/import/match.js runs it at the edge, and the tests run it in
// plain Node. `lookup(path, params)` returns TMDB's JSON, or null.

/** Most films sent to /api/import/match at once. Each can take three lookups,
    and a lookup up to three subrequests (cache read, TMDB, cache write), under
    the free plan's 50 per request. */
export const MAX_BATCH = 5;

/** The parts of an entry worth sending, checked, so a request can't smuggle anything else. */
export function cleanEntry(entry) {
  const title = typeof entry?.title === "string" ? entry.title.trim().slice(0, 300) : "";
  const year = Number.parseInt(entry?.year, 10);
  const imdbId = typeof entry?.imdbId === "string" && /^tt\d{5,10}$/.test(entry.imdbId) ? entry.imdbId : null;
  return { title, year: year >= 1870 && year <= 2100 ? year : null, imdbId };
}

/* What the import page keeps of a TMDB film. */
const summary = (film) =>
  film
    ? { id: film.id, title: film.title ?? film.original_title ?? "", poster_path: film.poster_path ?? null, release_date: film.release_date ?? null }
    : null;

/**
 * The TMDB film for one entry: by IMDb id when there is one, else by title and
 * year, then by title alone within a year either side.
 */
export async function findFilm(entry, lookup) {
  const { title, year, imdbId } = cleanEntry(entry);
  if (imdbId) {
    const found = await lookup(`/find/${imdbId}`, { external_source: "imdb_id" });
    if (found?.movie_results?.[0]) return summary(found.movie_results[0]);
  }
  if (!title) return null;
  if (year) {
    const exact = await lookup("/search/movie", { query: title, primary_release_year: String(year), include_adult: "false" });
    if (exact?.results?.[0]) return summary(exact.results[0]);
  }
  const loose = await lookup("/search/movie", { query: title, include_adult: "false" });
  const results = loose?.results ?? [];
  if (!year) return summary(results[0]);
  return summary(results.find((film) => Math.abs(Number(film.release_date?.slice(0, 4)) - year) <= 1));
}

/** Every entry of a batch, in order: a film summary or null. */
export const matchBatch = (entries, lookup) => Promise.all(entries.map((entry) => findFilm(entry, lookup)));
