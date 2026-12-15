// node --test tests/
// The TMDB proxy end to end, with the edge cache and TMDB faked: fresh hits,
// stale-while-revalidate, shared misses and the per-visitor budget.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { cacheDecision } from "../shared/tmdbCache.mjs";
import { UPSTREAM_CALLS_PER_MINUTE } from "../shared/rateLimit.mjs";
import { handleTmdb } from "../shared/tmdbProxy.mjs";

const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
const REFLECTIONBOT = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Reflectionbot/1.0; +https://reflection.ai/bot)";

// ── Fakes ────────────────────────────────────────────────────────────────
let store;
let upstreamCalls;
let upstream; // (url) => Response | Promise<Response>

const fakeCache = {
  async match(request) {
    const hit = store.get(request.url);
    return hit ? hit.clone() : undefined;
  },
  async put(request, response) {
    store.set(request.url, response.clone());
  },
};

globalThis.caches = { default: fakeCache };
globalThis.fetch = async (url) => {
  upstreamCalls.push(String(url));
  return upstream(String(url));
};

beforeEach(() => {
  store = new Map();
  upstreamCalls = [];
  upstream = () => new Response(JSON.stringify({ ok: true }), { status: 200 });
});

async function call(path, { ip = "1.2.3.4", headers = {}, internal = false } = {}) {
  const pending = [];
  const request = new Request(`https://cscope.test/api/tmdb${path}`, {
    headers: { "CF-Connecting-IP": ip, "User-Agent": BROWSER, ...headers },
  });
  const url = new URL(request.url);
  const response = await handleTmdb({
    request,
    env: { TMDB_API_KEY: "test-key" },
    waitUntil: (promise) => pending.push(promise),
    path: url.pathname.replace(/^\/api\/tmdb/, ""),
    searchParams: url.searchParams,
    internal,
  });
  await Promise.all(pending);
  return response;
}

/** Puts a copy fetched `ageSeconds` ago into the fake cache. */
function seed(path, body, ageSeconds) {
  store.set(`https://cscope.test/api/tmdb${path}?language=en-US`, new Response(body, {
    headers: { "X-Fetched-At": String(Date.now() - ageSeconds * 1_000) },
  }));
}

// ── Decisions ────────────────────────────────────────────────────────────
test("cache decisions by age", () => {
  assert.equal(cacheDecision(undefined, 3600), "refetch");
  assert.equal(cacheDecision(10, 3600), "fresh");
  assert.equal(cacheDecision(3600, 3600), "revalidate");
  assert.equal(cacheDecision(7199, 3600), "revalidate");
  assert.equal(cacheDecision(7200, 3600), "refetch");
  assert.equal(cacheDecision(Number.NaN, 3600), "refetch");
});

// ── Proxy ────────────────────────────────────────────────────────────────
test("a miss calls TMDB once, caches, and the next request is a hit", async () => {
  const first = await call("/movie/popular");
  assert.equal(first.headers.get("X-Cache"), "MISS");
  assert.equal(upstreamCalls.length, 1);
  assert.match(upstreamCalls[0], /api_key=test-key/);

  const second = await call("/movie/popular");
  assert.equal(second.headers.get("X-Cache"), "HIT");
  assert.equal(upstreamCalls.length, 1);
});

test("a recently expired copy is served at once and refreshed in the background", async () => {
  seed("/movie/popular", '"old"', 3_600 + 60); // TTL is 1 h
  upstream = () => new Response('"new"', { status: 200 });

  const response = await call("/movie/popular");
  assert.equal(response.headers.get("X-Cache"), "STALE");
  assert.equal(await response.text(), '"old"');
  assert.equal(upstreamCalls.length, 1, "refreshed after answering");

  const next = await call("/movie/popular");
  assert.equal(next.headers.get("X-Cache"), "HIT");
  assert.equal(await next.text(), '"new"');
});

test("a very old copy waits for TMDB, and is the fallback when TMDB fails", async () => {
  seed("/movie/popular", '"old"', 3 * 3_600);
  upstream = () => new Response("down", { status: 502 });

  const response = await call("/movie/popular");
  assert.equal(response.headers.get("X-Cache"), "STALE");
  assert.equal(await response.text(), '"old"');
  assert.equal(upstreamCalls.length, 1);
});

test("concurrent misses for the same key share one TMDB call", async () => {
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  upstream = async () => {
    await gate;
    return new Response('"once"', { status: 200 });
  };

  const requests = Array.from({ length: 5 }, () => call("/movie/550"));
  await new Promise((resolve) => setTimeout(resolve, 10));
  release();
  const responses = await Promise.all(requests);

  assert.equal(upstreamCalls.length, 1);
  for (const response of responses) assert.equal(await response.text(), '"once"');
});

test("a TMDB 404 is passed on and not cached", async () => {
  upstream = () => new Response("{}", { status: 404 });
  assert.equal((await call("/movie/999999999")).status, 404);
  assert.equal(store.size, 1, "only the rate counter is stored");
});

test("over budget: new TMDB calls are refused with 429, cached ones still served", async () => {
  for (let page = 2; page < 2 + UPSTREAM_CALLS_PER_MINUTE; page += 1) {
    assert.equal((await call(`/movie/popular?page=${page}`)).status, 200);
  }
  const refused = await call("/movie/popular?page=999");
  assert.equal(refused.status, 429);
  assert.equal(upstreamCalls.length, UPSTREAM_CALLS_PER_MINUTE);

  // Already cached: free.
  assert.equal((await call("/movie/popular?page=2")).headers.get("X-Cache"), "HIT");
  // Someone else has their own budget.
  assert.equal((await call("/movie/popular?page=999", { ip: "5.6.7.8" })).status, 200);
});

test("still refuses other sites and unknown resources", async () => {
  assert.equal((await call("/movie/550", { headers: { "Sec-Fetch-Site": "cross-site" } })).status, 403);
  assert.equal((await call("/account")).status, 404);
  assert.equal(upstreamCalls.length, 0);
});

test("crawlers are refused before any TMDB call; in-process previews aren't", async () => {
  assert.equal((await call("/movie/224127", { headers: { "User-Agent": REFLECTIONBOT } })).status, 403);
  assert.equal((await call("/movie/224127", { headers: { "User-Agent": "" } })).status, 403);
  assert.equal(upstreamCalls.length, 0);

  // The preview functions check the caller themselves, then call in-process.
  assert.equal((await call("/movie/224127", { headers: { "User-Agent": "" }, internal: true })).status, 200);
  assert.equal(upstreamCalls.length, 1);
});
