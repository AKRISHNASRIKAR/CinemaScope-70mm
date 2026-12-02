// The Pages Functions' security headers must match frontend/public/_headers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { SECURITY_HEADERS } from "../shared/securityHeaders.mjs";

test("functions send the same security headers as static files", () => {
  const file = readFileSync(new URL("../frontend/public/_headers", import.meta.url), "utf8");
  const block = file.split("/*\n")[1].split("\n\n")[0];
  const fromFile = Object.fromEntries(
    block.trim().split("\n").map((line) => {
      const at = line.indexOf(": ");
      return [line.slice(0, at).trim(), line.slice(at + 2).trim()];
    })
  );
  assert.deepEqual(SECURITY_HEADERS, fromFile);
});
