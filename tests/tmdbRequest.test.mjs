// node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";

import { ALLOWED_PATH, isCrossSite, normalizedQuery } from "../shared/tmdbRequest.mjs";

const q = (search) => normalizedQuery(new URLSearchParams(search)).toString();

test("allows the TMDB resources the app uses", () => {
  for (const path of ["/movie/550", "/search/movie", "/discover/movie", "/watch/providers/movie", "/find/tt0137523", "/person/287/movie_credits"]) {
    assert.ok(ALLOWED_PATH.test(path), path);
  }
});

test("refuses everything else", () => {
  for (const path of ["/account", "/authentication/token/new", "/movie/550/../../account", "/list/1", "/"]) {
    assert.ok(!ALLOWED_PATH.test(path), path);
  }
});

test("drops unknown parameters and any client api_key", () => {
  assert.equal(q("query=dune&api_key=stolen&cachebust=123"), "language=en-US&query=dune");
});

test("equivalent requests share one cache key", () => {
  assert.equal(q("page=2&query=dune"), q("query=dune&page=2&x=1"));
});

test("page 1 is the default, and pages stop at 500", () => {
  assert.equal(q("query=dune&page=1"), q("query=dune"));
  assert.equal(q("page=99999"), "language=en-US&page=500");
  assert.equal(q("page=abc"), "language=en-US");
});

test("drops empty and oversized values", () => {
  assert.equal(q(`query=${"a".repeat(201)}&region=`), "language=en-US");
});

test("keeps a requested language", () => {
  assert.equal(q("language=fr-FR"), "language=fr-FR");
});

test("refuses pages on other sites, allows servers and this site", () => {
  const req = (value) => new Request("https://cscope.akrishnasrikar.dev/api/tmdb/movie/550", value ? { headers: { "Sec-Fetch-Site": value } } : {});
  assert.equal(isCrossSite(req("cross-site")), true);
  assert.equal(isCrossSite(req("same-origin")), false);
  assert.equal(isCrossSite(req("none")), false);
  assert.equal(isCrossSite(req()), false);
});
