import { test } from "node:test";
import assert from "node:assert/strict";

import { inFestiveSeason } from "../frontend/src/lib/utils/festive.js";

const on = (y, m, d, h = 12) => inFestiveSeason(new Date(y, m - 1, d, h));

test("the holiday dressing runs 1 December to 2 January, every year", () => {
  assert.equal(on(2026, 11, 30, 23), false);
  assert.equal(on(2026, 12, 1, 0), true);
  assert.equal(on(2026, 12, 25), true);
  assert.equal(on(2027, 1, 1), true);
  assert.equal(on(2027, 1, 2, 23), true);
  assert.equal(on(2027, 1, 3, 0), false);
  assert.equal(on(2027, 6, 15), false);
  assert.equal(on(2027, 12, 1), true);
});
