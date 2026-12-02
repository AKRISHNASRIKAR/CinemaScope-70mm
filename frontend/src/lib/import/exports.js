// Reading Letterboxd and IMDb export files. No imports, so the tests can run
// it with plain Node (tests/importExports.test.mjs).
//
// Letterboxd (Settings → Import & Export → Export your data, then unzip):
//   watched.csv    Date, Name, Year, Letterboxd URI
//   ratings.csv    Date, Name, Year, Letterboxd URI, Rating (0.5–5)
//   diary.csv      … Rating, Rewatch, Tags, Watched Date
//   reviews.csv    … Rating, Rewatch, Review, Tags, Watched Date
//   watchlist.csv  Date, Name, Year, Letterboxd URI  (same columns as watched)
// IMDb (Your ratings / Your watchlist → ⋯ → Export):
//   ratings        Const, Your Rating (1–10), Date Rated, Title, …, Title Type, …, Year
//   watchlist      Position, Const, Created, …, Title, …, Title Type, …, Year

/** RFC 4180 CSV: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }

  const [header = [], ...body] = rows.filter((cells) => cells.some((cell) => cell.trim()));
  const keys = header.map((name) => name.trim());
  return body.map((cells) => Object.fromEntries(keys.map((key, index) => [key, (cells[index] ?? "").trim()])));
}

/* What a file is, from its columns (and, for Letterboxd's look-alike watched
   and watchlist files, its name). */
export function detectExport(rows, fileName = "") {
  const columns = new Set(Object.keys(rows[0] ?? {}));
  const name = fileName.toLowerCase();
  if (columns.has("Const")) {
    return { source: "imdb", kind: columns.has("Position") || name.includes("watchlist") ? "watchlist" : "ratings" };
  }
  if (columns.has("Letterboxd URI")) {
    if (columns.has("Review")) return { source: "letterboxd", kind: "reviews" };
    if (columns.has("Watched Date")) return { source: "letterboxd", kind: "diary" };
    if (columns.has("Rating")) return { source: "letterboxd", kind: "ratings" };
    return { source: "letterboxd", kind: name.includes("watchlist") ? "watchlist" : "watched" };
  }
  return null;
}

const NOT_FILMS = /series|episode|mini|podcast|game/i;

const isoDate = (value) => (/^\d{4}-\d{2}-\d{2}/.test(value ?? "") ? value.slice(0, 10) : null);

/* Letterboxd 0.5–5 stars and IMDb 1–10 both become CinemaScope's 1–10. */
const toRating = (value, source) => {
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number) || number <= 0) return null;
  const rating = Math.round(source === "letterboxd" ? number * 2 : number);
  return Math.min(10, Math.max(1, rating));
};

/**
 * Turns the rows of every chosen file into one entry per film:
 *   { key, title, year, imdbId, watched, watchedAt, rating, review, watchlist }
 * Later files fill gaps in earlier ones; a rating or review means watched.
 */
export function mergeExports(files) {
  const entries = new Map();

  for (const { rows, source, kind } of files) {
    for (const row of rows) {
      if (source === "imdb" && NOT_FILMS.test(row["Title Type"] ?? "")) continue;
      const title = source === "imdb" ? row.Title : row.Name;
      if (!title) continue;
      const year = Number.parseInt(row.Year, 10) || null;
      const imdbId = source === "imdb" && /^tt\d+$/.test(row.Const) ? row.Const : null;
      const key = imdbId ?? row["Letterboxd URI"] ?? `${title.toLowerCase()}|${year ?? ""}`;
      const entry = entries.get(key) ?? { key, title, year, imdbId, watched: false, watchedAt: null, rating: null, review: null, watchlist: false };

      if (kind === "watchlist") {
        entry.watchlist = true;
      } else {
        entry.watched = true;
        const date = isoDate(row["Watched Date"]) ?? isoDate(row["Date Rated"]) ?? isoDate(row.Date);
        if (date && (!entry.watchedAt || date > entry.watchedAt)) entry.watchedAt = date;
        const rating = toRating(source === "imdb" ? row["Your Rating"] : row.Rating, source);
        if (rating) entry.rating = rating;
        if (row.Review?.trim()) entry.review = row.Review.trim().slice(0, 5000);
      }
      entries.set(key, entry);
    }
  }

  // Already seen: no need to keep it on the watchlist.
  for (const entry of entries.values()) if (entry.watched) entry.watchlist = false;
  return [...entries.values()];
}
