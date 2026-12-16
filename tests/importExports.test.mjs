import { test } from "node:test";
import assert from "node:assert/strict";

import { detectExport, mergeExports, parseCsv } from "../frontend/src/lib/import/exports.js";

test("parses quoted fields, doubled quotes, newlines and a BOM", () => {
  const rows = parseCsv('﻿Name,Review\r\n"Dune, Part Two","Said ""wow"".\nTwice."\r\nHer,\r\n');
  assert.deepEqual(rows, [
    { Name: "Dune, Part Two", Review: 'Said "wow".\nTwice.' },
    { Name: "Her", Review: "" },
  ]);
});

test("tells the export files apart", () => {
  const lb = (header, name) => detectExport(parseCsv(`${header}\nx`), name);
  assert.deepEqual(lb("Date,Name,Year,Letterboxd URI", "watched.csv"), { source: "letterboxd", kind: "watched" });
  assert.deepEqual(lb("Date,Name,Year,Letterboxd URI", "watchlist.csv"), { source: "letterboxd", kind: "watchlist" });
  assert.deepEqual(lb("Date,Name,Year,Letterboxd URI,Rating", "ratings.csv"), { source: "letterboxd", kind: "ratings" });
  assert.deepEqual(lb("Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date", "diary.csv"), { source: "letterboxd", kind: "diary" });
  assert.deepEqual(lb("Const,Your Rating,Date Rated,Title,URL,Title Type,IMDb Rating,Runtime (mins),Year", "ratings.csv"), { source: "imdb", kind: "ratings" });
  assert.deepEqual(lb("Position,Const,Created,Modified,Description,Title,URL,Title Type,Year", "x.csv"), { source: "imdb", kind: "watchlist" });
  assert.equal(lb("foo,bar", "x.csv"), null);
});

test("merges files into one entry per film, converting ratings", () => {
  const entries = mergeExports([
    { source: "letterboxd", kind: "watched", rows: [{ Date: "2024-01-02", Name: "Arrival", Year: "2016", "Letterboxd URI": "lb/1" }] },
    { source: "letterboxd", kind: "ratings", rows: [{ Date: "2024-03-04", Name: "Arrival", Year: "2016", "Letterboxd URI": "lb/1", Rating: "4.5" }] },
    { source: "letterboxd", kind: "watchlist", rows: [
      { Date: "2024-05-06", Name: "Arrival", Year: "2016", "Letterboxd URI": "lb/1" },
      { Date: "2024-05-06", Name: "Sicario", Year: "2015", "Letterboxd URI": "lb/2" },
    ] },
    { source: "imdb", kind: "ratings", rows: [
      { Const: "tt1160419", "Your Rating": "8", "Date Rated": "2023-10-01", Title: "Dune", "Title Type": "Movie", Year: "2021" },
      { Const: "tt0903747", "Your Rating": "10", "Date Rated": "2023-10-01", Title: "Breaking Bad", "Title Type": "TV Series", Year: "2008" },
    ] },
  ]);
  const byTitle = Object.fromEntries(entries.map((entry) => [entry.title, entry]));
  assert.deepEqual(Object.keys(byTitle).sort(), ["Arrival", "Dune", "Sicario"]);
  assert.equal(byTitle.Arrival.rating, 9);
  assert.equal(byTitle.Arrival.watchedAt, "2024-01-02", "without a diary, the first day it was logged");
  assert.equal(byTitle.Arrival.watchlist, false, "watched films leave the watchlist");
  assert.equal(byTitle.Sicario.watchlist, true);
  assert.equal(byTitle.Dune.imdbId, "tt1160419");
  assert.equal(byTitle.Dune.rating, 8);
});
