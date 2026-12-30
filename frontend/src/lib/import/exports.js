// Reading Letterboxd and IMDb export files. No imports, so the tests can run
// it with plain Node (tests/importExports.test.mjs).
//
// Letterboxd (Settings → Import & Export → Export your data, then unzip):
//   watched.csv    Date, Name, Year, Letterboxd URI
//   ratings.csv    Date, Name, Year, Letterboxd URI, Rating (0.5–5)
//   diary.csv      … Rating, Rewatch, Tags, Watched Date
//   reviews.csv    … Rating, Rewatch, Review, Tags, Watched Date
//   watchlist.csv  Date, Name, Year, Letterboxd URI  (same columns as watched)
//   profile.csv    … Bio, Favorite Films ("https://boxd.it/…, …", the films' URIs
//                  as they appear in watched.csv and ratings.csv)
//   lists/*.csv    a header block (Date, Name, Tags, URL, Description), a blank
//                  line, then Position, Name, Year, URL, Description (your note)
//   likes/films.csv Date, Name, Year, Letterboxd URI
// The .zip itself can be dropped too (zip.js reads it; pickExportFiles below
// chooses the files, readLetterboxdExtras reads lists and likes). The deleted/
// and orphaned/ folders are left out.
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
  if (columns.has("Favorite Films") && columns.has("Username")) return { source: "letterboxd", kind: "profile" };
  if (columns.has("Letterboxd URI")) {
    if (columns.has("Review")) return { source: "letterboxd", kind: "reviews" };
    if (columns.has("Watched Date")) return { source: "letterboxd", kind: "diary" };
    if (columns.has("Rating")) return { source: "letterboxd", kind: "ratings" };
    return { source: "letterboxd", kind: name.includes("watchlist") ? "watchlist" : "watched" };
  }
  return null;
}

/** How a Letterboxd film is known before it is matched: its title and year. */
export const filmKey = (title, year) => `${title.toLowerCase()}|${year ?? ""}`;

const NOT_FILMS = /series|episode|mini|podcast|game/i;

const isoDate = (value) => (/^\d{4}-\d{2}-\d{2}/.test(value ?? "") ? value.slice(0, 10) : null);

/* Letterboxd 0.5–5 stars and IMDb 1–10 both become CinemaScope's 1–10. */
const toRating = (value, source) => {
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number) || number <= 0) return null;
  const rating = Math.round(source === "letterboxd" ? number * 2 : number);
  return Math.min(10, Math.max(1, rating));
};

/* A profile's favourite films, as the Letterboxd film URIs it lists. */
const favouriteUris = (row) =>
  (row?.["Favorite Films"] ?? "")
    .split(",")
    .map((uri) => uri.trim())
    .filter((uri) => /^https:\/\/boxd\.it\/\w+$/.test(uri))
    .slice(0, 4);

/**
 * Turns the rows of every chosen file into one entry per film:
 *   { key, title, year, imdbId, watched, watchedAt, rating, review, watchlist, favourite }
 * Later files fill gaps in earlier ones; a rating or review means watched.
 * `favourite` is the film's place (1–4) in the Letterboxd profile's favourites.
 *
 * Letterboxd films are keyed by title and year: diary and review rows carry
 * their own entry's URI, not the film's, so keying by URI would look the same
 * film up on TMDB several times.
 *
 * `extras` (from readLetterboxdExtras) adds the films that are only on a list
 * or liked, so they are matched too; those entries are neither watched nor
 * on the watchlist.
 */
export function mergeExports(files, extras = null) {
  const entries = new Map();
  const keyOfUri = new Map();
  const profile = files.find((file) => file.kind === "profile")?.rows?.[0];

  for (const { rows, source, kind } of files) {
    if (kind === "profile") continue;
    for (const row of rows) {
      if (source === "imdb" && NOT_FILMS.test(row["Title Type"] ?? "")) continue;
      const title = source === "imdb" ? row.Title : row.Name;
      if (!title) continue;
      const year = Number.parseInt(row.Year, 10) || null;
      const imdbId = source === "imdb" && /^tt\d+$/.test(row.Const) ? row.Const : null;
      const key = imdbId ?? filmKey(title, year);
      if (row["Letterboxd URI"]) keyOfUri.set(row["Letterboxd URI"], key);
      const entry = entries.get(key) ?? { key, title, year, imdbId, watched: false, watchedAt: null, rating: null, review: null, watchlist: false, favourite: null };

      if (kind === "watchlist") {
        entry.watchlist = true;
      } else {
        entry.watched = true;
        // A diary's Watched Date is when you saw it: the latest one wins. Any
        // other date is when the film was logged or rated, often long after
        // (a new member logs years of films in a week): the earliest is the
        // best guess, and only when the diary has none.
        const watchedDate = isoDate(row["Watched Date"]);
        const loggedDate = isoDate(row["Date Rated"]) ?? isoDate(row.Date);
        if (watchedDate && (!entry.fromDiary || watchedDate > entry.watchedAt)) {
          entry.watchedAt = watchedDate;
          entry.fromDiary = true;
        } else if (loggedDate && !entry.fromDiary && (!entry.watchedAt || loggedDate < entry.watchedAt)) {
          entry.watchedAt = loggedDate;
        }
        const rating = toRating(source === "imdb" ? row["Your Rating"] : row.Rating, source);
        if (rating) entry.rating = rating;
        if (row.Review?.trim()) entry.review = row.Review.trim().slice(0, 5000);
      }
      entries.set(key, entry);
    }
  }

  favouriteUris(profile).forEach((uri, index) => {
    const entry = entries.get(keyOfUri.get(uri));
    if (entry) entry.favourite = index + 1;
  });

  const extraFilms = [...(extras?.lists ?? []).flatMap((list) => list.films), ...(extras?.likes ?? [])];
  for (const { key, title, year } of extraFilms) {
    if (!entries.has(key)) entries.set(key, { key, title, year, imdbId: null, watched: false, watchedAt: null, rating: null, review: null, watchlist: false, favourite: null });
  }

  // Already seen: no need to keep it on the watchlist.
  for (const entry of entries.values()) if (entry.watched) entry.watchlist = false;
  for (const entry of entries.values()) delete entry.fromDiary;
  return [...entries.values()];
}

/* The files of a Letterboxd export this import reads, by name. */
const READ = new Set(["watched.csv", "ratings.csv", "diary.csv", "reviews.csv", "watchlist.csv", "profile.csv"]);

/** From the files in a zip ({ name, text }), the ones to import. */
export const pickExportFiles = (zipFiles) =>
  zipFiles.filter(({ name }) => {
    const parts = name.split("/");
    // Letterboxd puts them at the top; some zip tools add one folder around everything.
    return READ.has(parts.at(-1).toLowerCase()) && parts.length <= 2 && !["deleted", "orphaned", "likes", "lists"].includes(parts.at(-2));
  });

const SKIPPED_FOLDERS = /(^|\/)(deleted|orphaned)\//i;

/* A list file's two parts: the list itself, then its films. */
function readList(text) {
  const at = text.search(/^Position,/m);
  const head = text.slice(0, at < 0 ? text.length : at);
  const about = parseCsv(head.slice(Math.max(0, head.search(/^Date,/m))))[0] ?? {};
  const seen = new Set();
  const films = (at < 0 ? [] : parseCsv(text.slice(at)))
    .map((row, index) => ({ title: row.Name, year: Number.parseInt(row.Year, 10) || null, position: Number.parseInt(row.Position, 10) || index + 1, note: row.Description?.slice(0, 1000) || null }))
    .filter((film) => film.title)
    .map((film) => ({ ...film, key: filmKey(film.title, film.year) }))
    .filter((film) => !seen.has(film.key) && seen.add(film.key));
  return { name: about.Name?.slice(0, 200) || null, description: about.Description?.slice(0, 2000) || null, url: about.URL || null, createdAt: isoDate(about.Date), films };
}

/**
 * Lists and liked films from a Letterboxd zip's files ({ name, text }):
 *   lists  [{ name, description, url, createdAt, films: [{ key, title, year, position, note }] }]
 *   likes  [{ key, title, year, likedAt }]
 */
export function readLetterboxdExtras(zipFiles) {
  const lists = zipFiles
    .filter(({ name }) => /(^|\/)lists\/[^/]+\.csv$/i.test(name) && !SKIPPED_FOLDERS.test(name))
    .map(({ name, text }) => {
      const list = readList(text);
      return { ...list, name: list.name ?? name.split("/").at(-1).replace(/\.csv$/i, "").replace(/-/g, " ") };
    });
  const liked = zipFiles.find(({ name }) => /(^|\/)likes\/films\.csv$/i.test(name) && !SKIPPED_FOLDERS.test(name));
  const likes = (liked ? parseCsv(liked.text) : [])
    .filter((row) => row.Name)
    .map((row) => {
      const year = Number.parseInt(row.Year, 10) || null;
      return { key: filmKey(row.Name, year), title: row.Name, year, likedAt: isoDate(row.Date) };
    });
  return { lists, likes };
}

/** How many lists, listed films and liked films a Letterboxd zip holds. */
export function exportExtras(zipFiles) {
  const { lists, likes } = readLetterboxdExtras(zipFiles);
  return { lists: lists.length, listFilms: lists.reduce((total, list) => total + list.films.length, 0), likedFilms: likes.length };
}

/**
 * Every Letterboxd diary entry, one per viewing (a rewatch is its own entry):
 *   [{ key, sourceKey, watchedOn, rating, rewatch, tags }]
 * sourceKey is the entry's own Letterboxd URI, so importing twice updates it.
 */
export function diaryLog(files) {
  return files
    .filter((file) => file.source === "letterboxd" && file.kind === "diary")
    .flatMap((file) => file.rows)
    .map((row) => ({
      key: filmKey(row.Name ?? "", Number.parseInt(row.Year, 10) || null),
      sourceKey: row["Letterboxd URI"]?.slice(0, 200) || null,
      watchedOn: isoDate(row["Watched Date"]),
      rating: toRating(row.Rating, "letterboxd"),
      rewatch: /^yes$/i.test(row.Rewatch ?? ""),
      tags: (row.Tags ?? "").split(",").map((tag) => tag.trim().slice(0, 100)).filter(Boolean).slice(0, 30),
    }))
    .filter((entry) => entry.watchedOn && entry.key.length > 1);
}

/** The bio from a Letterboxd profile.csv, if there is one. */
export const profileBio = (files) => files.find((file) => file.kind === "profile")?.rows?.[0]?.Bio?.trim().slice(0, 500) || null;
