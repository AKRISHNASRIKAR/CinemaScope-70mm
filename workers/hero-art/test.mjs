// node --test workers/hero-art/test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { selectCandidates, parseScores, combineScores, nextFilm, prune } from "./src/judge.js";
import { tmdbUrl } from "./src/index.js";

const DAY = 86_400_000;
const image = (path, extra = {}) => ({ file_path: path, iso_639_1: null, width: 1920, vote_average: 0, vote_count: 0, ...extra });

test("candidates are textless, large JPEGs, ten at most", () => {
  const backdrops = [
    image("/a.jpg"), image("/text.jpg", { iso_639_1: "en" }), image("/small.jpg", { width: 800 }), image("/v.svg"),
    ...Array.from({ length: 20 }, (_, i) => image(`/${i}.jpg`)),
  ];
  const picked = selectCandidates({ backdrops });
  assert.equal(picked.length, 10);
  assert.equal(picked[0].file_path, "/a.jpg");
  assert.ok(picked.every((x) => !["/text.jpg", "/small.jpg", "/v.svg"].includes(x.file_path)));
  assert.deepEqual(selectCandidates(undefined), []);
});

test("scores parse from objects, fenced JSON and reject anything unusable", () => {
  assert.deepEqual(parseScores({ scores: [1, 2] }, 2), [1, 2]);
  assert.deepEqual(parseScores('```json\n{"scores": [8.5, "3"]}\n```', 2), [8.5, 3]);
  for (const bad of ["no", '{"scores":[1]}', '{"scores":[1,11]}', '{"scores":[1,null,"x"]}', undefined, "{broken}"]) {
    assert.equal(parseScores(bad, 2), null, String(bad));
  }
});

test("judges are weighted and votes settle near-ties", () => {
  const two = [image("/a.jpg"), image("/b.jpg", { vote_average: 6, vote_count: 10 })];
  assert.equal(combineScores(two, [{ weight: 1, scores: [8.5, 8] }]).path, "/b.jpg");
  assert.equal(combineScores(two, [{ weight: 1, scores: [9.5, 8] }]).path, "/a.jpg");
  assert.equal(combineScores([image("/a.jpg"), image("/b.jpg")], [{ weight: 1, scores: [9, 5] }, { weight: 0.25, scores: [0, 9] }]).path, "/a.jpg");
});

test("new films first, then stale ones; failures wait a day", () => {
  const now = 100 * DAY;
  const films = [{ id: 1 }, { id: 2 }, { id: 3 }];
  assert.equal(nextFilm(films, {}, now).id, 1);
  assert.equal(nextFilm(films, { 1: { failedAt: now - 1000 } }, now).id, 2);
  assert.equal(nextFilm(films, { 1: { failedAt: now - 2 * DAY } }, now).id, 1);
  const fresh = { judgedAt: now - DAY };
  assert.equal(nextFilm(films, { 1: fresh, 2: fresh, 3: fresh }, now), null);
  assert.equal(nextFilm(films, { 1: { judgedAt: now - 8 * DAY }, 2: { judgedAt: now - 9 * DAY }, 3: fresh }, now).id, 2);
});

test("films that left the list are forgotten after a month", () => {
  const now = 100 * DAY;
  const kept = prune({ 1: { judgedAt: now - 60 * DAY }, 2: { judgedAt: now - 60 * DAY }, 3: { judgedAt: now - DAY } }, [{ id: 1 }], now);
  assert.deepEqual(Object.keys(kept), ["1", "3"]);
});

test("calls TMDB directly with the Worker's own key", () => {
  const url = tmdbUrl("/movie/550/images?include_image_language=null", "k");
  assert.equal(url.origin, "https://api.themoviedb.org");
  assert.equal(url.pathname, "/3/movie/550/images");
  assert.equal(url.searchParams.get("api_key"), "k");
  assert.equal(url.searchParams.get("include_image_language"), "null");
  assert.equal(url.searchParams.get("language"), "en-US");
});
