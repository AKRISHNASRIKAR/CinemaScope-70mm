// node --test tests/
// Letterboxd import: reading the .zip in the browser, the profile's favourites,
// diary dates, and the signed-in matcher at /api/import/match.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";

import { detectExport, diaryLog, exportExtras, mergeExports, parseCsv, pickExportFiles, profileBio, readLetterboxdExtras } from "../frontend/src/lib/import/exports.js";
import { MAX_BATCH, cleanEntry, matchBatch } from "../frontend/src/lib/import/match.js";
import { isZip, readZipCsvs } from "../frontend/src/lib/import/zip.js";
import { onRequestPost } from "../functions/api/import/match.js";

// ── A small zip writer (stored and deflated entries) ────────────────────────
function zip(entries) {
  const locals = [];
  const directory = [];
  let offset = 0;
  for (const { name, text, store = false } of entries) {
    const nameBytes = Buffer.from(name);
    const raw = Buffer.from(text);
    const data = store ? raw : deflateRawSync(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(store ? 0 : 8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(store ? 0 : 8, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBytes, data);
    directory.push(central, nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const directoryBytes = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directoryBytes.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, directoryBytes, end]));
}

const LIST = `Letterboxd list export v7
Date,Name,Tags,URL,Description
2024-01-01,Best of 2024,,https://boxd.it/l1,

Position,Name,Year,URL,Description
1,Aavesham,2024,https://boxd.it/a1,
2,Lucky Baskhar,2024,https://boxd.it/a2,"Dulquer, at his best"
3,Aavesham,2024,https://boxd.it/a1,
`;

const EXPORT = [
  { name: "profile.csv", text: "Date Joined,Username,Given Name,Family Name,Email Address,Location,Website,Bio,Pronoun,Favorite Films\n2023-01-01,someone,,,,,,Films and more films,,\"https://boxd.it/f2, https://boxd.it/f1\"\n" },
  { name: "watched.csv", text: "Date,Name,Year,Letterboxd URI\n2023-02-01,Athadu,2005,https://boxd.it/f1\n2023-02-01,Pokiri,2006,https://boxd.it/f2\n" },
  { name: "ratings.csv", text: "Date,Name,Year,Letterboxd URI,Rating\n2025-06-01,Athadu,2005,https://boxd.it/f1,4.5\n", store: true },
  { name: "diary.csv", text: "Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\n2024-03-03,Pokiri,2006,https://boxd.it/d9,4,Yes,,2024-03-02\n" },
  { name: "lists/best-of-2024.csv", text: LIST },
  { name: "likes/films.csv", text: "Date,Name,Year,Letterboxd URI\n2024-01-01,Athadu,2005,https://boxd.it/f1\n" },
  { name: "deleted/lists/old.csv", text: LIST },
  { name: "deleted/diary.csv", text: "Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\n2022-01-01,Gone,2001,https://boxd.it/x,,,,2022-01-01\n" },
];

const readExport = async () => {
  const inside = await readZipCsvs(zip(EXPORT));
  const files = pickExportFiles(inside).map(({ name, text }) => {
    const rows = parseCsv(text);
    return { name, rows, ...detectExport(rows, name) };
  });
  return { inside, files };
};

test("reads every .csv out of a Letterboxd zip, stored or deflated", async () => {
  const bytes = zip(EXPORT);
  assert.equal(isZip(bytes), true);
  assert.equal(isZip(new TextEncoder().encode("Date,Name\n")), false);
  const inside = await readZipCsvs(bytes);
  assert.deepEqual(inside.map((file) => file.name), EXPORT.map((file) => file.name));
  assert.equal(inside[2].text, EXPORT[2].text);
  await assert.rejects(readZipCsvs(new TextEncoder().encode("not a zip at all, honestly")), /isn't a zip/);
});

test("imports the top-level files and counts lists and likes", async () => {
  const { inside, files } = await readExport();
  assert.deepEqual(files.map((file) => `${file.name}:${file.kind}`), ["profile.csv:profile", "watched.csv:watched", "ratings.csv:ratings", "diary.csv:diary"]);
  assert.deepEqual(exportExtras(inside), { lists: 1, listFilms: 2, likedFilms: 1 });
  assert.equal(profileBio(files), "Films and more films");
});

test("one entry per film, favourites in order, diary dates win", async () => {
  const { files } = await readExport();
  const byTitle = Object.fromEntries(mergeExports(files).map((entry) => [entry.title, entry]));
  assert.deepEqual(Object.keys(byTitle).sort(), ["Athadu", "Pokiri"], "diary URIs don't make a second Pokiri");
  assert.equal(byTitle.Pokiri.favourite, 1);
  assert.equal(byTitle.Athadu.favourite, 2);
  assert.equal(byTitle.Pokiri.watchedAt, "2024-03-02", "the diary's Watched Date");
  assert.equal(byTitle.Athadu.watchedAt, "2023-02-01", "first logged, not the later rating");
  assert.equal(byTitle.Athadu.rating, 9);
  assert.equal("fromDiary" in byTitle.Pokiri, false);
});

test("reads lists and liked films, leaving out deleted/", async () => {
  const { inside } = await readExport();
  const { lists, likes } = readLetterboxdExtras(inside);
  assert.equal(lists.length, 1);
  assert.deepEqual(
    { ...lists[0], films: lists[0].films.map(({ title, position, note }) => `${position}. ${title}${note ? ` (${note})` : ""}`) },
    { name: "Best of 2024", description: null, url: "https://boxd.it/l1", createdAt: "2024-01-01", films: ["1. Aavesham", "2. Lucky Baskhar (Dulquer, at his best)"] },
    "a film listed twice is kept once, at its first place"
  );
  assert.deepEqual(likes, [{ key: "athadu|2005", title: "Athadu", year: 2005, likedAt: "2024-01-01" }]);
});

test("keeps every diary entry, rewatches and tags included", async () => {
  const { files } = await readExport();
  assert.deepEqual(diaryLog(files), [{ key: "pokiri|2006", sourceKey: "https://boxd.it/d9", watchedOn: "2024-03-02", rating: 8, rewatch: true, tags: [] }]);
  const tagged = diaryLog([{ source: "letterboxd", kind: "diary", rows: [{ Name: "Jersey", Year: "2019", "Letterboxd URI": "https://boxd.it/j", Rating: "", Rewatch: "", Tags: "theatre, with friends", "Watched Date": "2019-04-19" }, { Name: "Undated", Year: "2001", "Watched Date": "" }] }]);
  assert.deepEqual(tagged, [{ key: "jersey|2019", sourceKey: "https://boxd.it/j", watchedOn: "2019-04-19", rating: null, rewatch: false, tags: ["theatre", "with friends"] }], "an entry with no date is left out");
});

test("films only on a list or liked are matched too, without being marked watched", async () => {
  const { inside, files } = await readExport();
  const entries = mergeExports(files, readLetterboxdExtras(inside));
  const aavesham = entries.find((entry) => entry.title === "Aavesham");
  assert.equal(entries.length, 4, "Athadu and Pokiri, plus the two listed films");
  assert.equal(aavesham.watched, false);
  assert.equal(aavesham.watchlist, false);
  assert.equal(entries.find((entry) => entry.title === "Athadu").watched, true, "liking a watched film changes nothing");
});

// ── Matching ────────────────────────────────────────────────────────────────
test("cleans what is sent to the matcher", () => {
  assert.deepEqual(cleanEntry({ title: "  Jersey ", year: "2019", imdbId: "tt7212754", extra: "x" }), { title: "Jersey", year: 2019, imdbId: "tt7212754" });
  assert.deepEqual(cleanEntry({ title: 5, year: 99999, imdbId: "javascript:" }), { title: "", year: null, imdbId: null });
});

test("matches by IMDb id, then title and year, then a year either side", async () => {
  const asked = [];
  const lookup = async (path, params) => {
    asked.push(`${path} ${params.query ?? ""} ${params.primary_release_year ?? ""}`.trim());
    if (path === "/find/tt0111161") return { movie_results: [{ id: 278, title: "The Shawshank Redemption", poster_path: "/s.jpg", release_date: "1994-09-23", vote_average: 9 }] };
    if (params.primary_release_year === "2019") return { results: [] };
    if (params.query === "Jersey") return { results: [{ id: 1, title: "Jersey", release_date: "2022-04-14" }, { id: 2, title: "Jersey", release_date: "2018-12-31" }] };
    return { results: [] };
  };
  const [shawshank, jersey, none] = await matchBatch([{ title: "x", imdbId: "tt0111161" }, { title: "Jersey", year: 2019 }, { title: "Nothing", year: 2001 }], lookup);
  assert.deepEqual(shawshank, { id: 278, title: "The Shawshank Redemption", poster_path: "/s.jpg", release_date: "1994-09-23" });
  assert.equal(jersey.id, 2);
  assert.equal(none, null);
  assert.ok(asked.includes("/search/movie Jersey 2019"));
});

// ── /api/import/match ───────────────────────────────────────────────────────
const ENV = { VITE_SUPABASE_URL: "https://db.test", VITE_SUPABASE_ANON_KEY: "anon", TMDB_API_KEY: "key" };
let tmdbCalls;
let store;
let subrequests; // everything the free plan counts: fetches and cache operations
let tmdbAnswer;

globalThis.caches = {
  default: {
    async match(request) {
      subrequests += 1;
      return store.get(request.url)?.clone();
    },
    async put(request, response) {
      subrequests += 1;
      store.set(request.url, response.clone());
    },
  },
};
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  subrequests += 1;
  if (url === "https://db.test/auth/v1/user") {
    const signedIn = init.headers.Authorization === "Bearer good-token" && init.headers.apikey === "anon";
    return signedIn ? Response.json({ id: "user-1" }) : new Response("{}", { status: 401 });
  }
  tmdbCalls.push(url);
  return Response.json(tmdbAnswer);
};

beforeEach(() => {
  tmdbCalls = [];
  store = new Map();
  subrequests = 0;
  tmdbAnswer = { results: [{ id: 42, title: "Found", release_date: "2020-01-01" }] };
});

const post = async (body, { token = "good-token", site = "same-origin" } = {}) => {
  const pending = [];
  const request = new Request("https://cscope.test/api/import/match", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Sec-Fetch-Site": site, "CF-Connecting-IP": "1.2.3.4", ...(token && { Authorization: `Bearer ${token}` }) },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const response = await onRequestPost({ request, env: ENV, waitUntil: (promise) => pending.push(promise) });
  await Promise.all(pending);
  return response;
};

test("the matcher is for signed-in members on this site", async () => {
  assert.equal((await post({ films: [{ title: "A" }] }, { token: null })).status, 401);
  assert.equal((await post({ films: [{ title: "A" }] }, { token: "bad" })).status, 401);
  assert.equal((await post({ films: [{ title: "A" }] }, { site: "cross-site" })).status, 403);
  assert.equal(tmdbCalls.length, 0);
});

test("the matcher checks the batch", async () => {
  assert.equal((await post("not json")).status, 400);
  assert.equal((await post({ films: [] })).status, 400);
  assert.equal((await post({ films: Array.from({ length: MAX_BATCH + 1 }, () => ({ title: "A" })) })).status, 400);
  assert.equal((await post({ films: [{ title: "x".repeat(20_000) }] })).status, 413);
});

test("the matcher answers in order and shares the TMDB cache", async () => {
  const first = await post({ films: [{ title: "Found", year: 2020 }, { title: "" }] });
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { results: [{ id: 42, title: "Found", poster_path: null, release_date: "2020-01-01" }, null], retry: [] });
  assert.equal(tmdbCalls.length, 1);
  assert.match(tmdbCalls[0], /search\/movie\?.*primary_release_year=2020/);
  await post({ films: [{ title: "Found", year: 2020 }] });
  assert.equal(tmdbCalls.length, 1, "the second time comes from the cache");
});

test("a batch of films nobody can find stays under the free plan's 50 subrequests", async () => {
  tmdbAnswer = { results: [], movie_results: [] }; // every lookup misses: three each
  const films = Array.from({ length: MAX_BATCH }, (_, index) => ({ title: `Nothing ${index}`, year: 2001, imdbId: `tt100000${index}` }));
  const response = await post({ films });
  assert.equal(response.status, 200);
  const { results, retry } = await response.json();
  assert.equal(results.length, MAX_BATCH);
  assert.ok(subrequests <= 50, `${subrequests} subrequests`);
  assert.ok(retry.length < MAX_BATCH, "most films are answered");
});

test("the member's import budget counts films, once per request", async () => {
  const many = Array.from({ length: MAX_BATCH }, (_, index) => ({ title: `Film ${index}`, year: 2020 }));
  let status = 200;
  let requests = 0;
  while (status === 200 && requests < 200) {
    status = (await post({ films: many })).status;
    requests += 1;
  }
  assert.equal(status, 429);
  assert.equal(requests - 1, 600 / MAX_BATCH, "600 films a minute");
});
