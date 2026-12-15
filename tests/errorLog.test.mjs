// node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";

import { cleanReport } from "../shared/errorLog.mjs";

test("keeps known fields, drops the rest", () => {
  const report = cleanReport({ message: "x is undefined", kind: "error", line: 3, cookie: "secret", email: "a@b.c" });
  assert.deepEqual(report, { message: "x is undefined", kind: "error", line: 3 });
});

test("strips query strings from addresses", () => {
  const report = cleanReport({ message: "boom", path: "/search?q=private#x", source: "https://cscope.test/assets/a.js?v=1" });
  assert.equal(report.path, "/search");
  assert.equal(report.source, "https://cscope.test/assets/a.js");
});

test("caps lengths and needs a message", () => {
  assert.equal(cleanReport({ message: "m".repeat(5_000) }).message.length, 500);
  assert.equal(cleanReport({ kind: "error" }), null);
  assert.equal(cleanReport("nope"), null);
  assert.equal(cleanReport({ message: "m", line: "3" }).line, undefined);
});
