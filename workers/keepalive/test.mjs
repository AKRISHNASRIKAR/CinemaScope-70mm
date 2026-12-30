// node --test workers/keepalive/test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import worker, { checkSupabase } from "./src/index.js";

const env = { SUPABASE_URL: "https://db.test", SUPABASE_ANON_KEY: "anon" };

test("asks the database for one row and checks auth, with the anon key", async () => {
  const asked = [];
  const result = await checkSupabase(env, async (url, init) => {
    asked.push([url, init.headers.apikey]);
    return new Response("[]", { status: 200 });
  });
  assert.equal(result.ok, true);
  assert.deepEqual(asked, [
    ["https://db.test/rest/v1/profiles?select=id&limit=1", "anon"],
    ["https://db.test/auth/v1/health", "anon"],
  ]);
});

test("a refused or unreachable service fails the check without throwing", async () => {
  const result = await checkSupabase(env, async (url) => {
    if (url.includes("/auth/")) throw new TypeError("getaddrinfo ENOTFOUND db.test");
    return new Response("paused", { status: 540 });
  });
  assert.equal(result.ok, false);
  assert.deepEqual(result.checks.map(({ name, status }) => [name, status]), [["database", 540], ["auth", 0]]);
});

test("a failed run throws, so Cloudflare marks it failed", async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response("", { status: 503 });
  const log = console.log;
  console.log = () => {};
  try {
    await assert.rejects(worker.scheduled({}, env), /database 503, auth 503.*restore it/);
  } finally {
    globalThis.fetch = real;
    console.log = log;
  }
});
