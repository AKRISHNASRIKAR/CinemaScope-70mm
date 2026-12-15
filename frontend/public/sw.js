// CinemaScope service worker: makes the site installable, keeps the app's
// code on the device, and shows an offline page instead of the browser's.
//
//   Pages         network first; offline → /offline.html. After 6 s with no
//                 answer (a weak connection, not none) the offline page shows
//                 "still loading", the request carries on, and the page
//                 reloads itself into the real one when it arrives.
//   /assets/*     cache first (file names change with every build)
//   offline page and its icon: from the cache when the network is gone
//   everything else (TMDB data, Supabase, images) goes straight to the network
//
// Bump VERSION to clear the caches on every device.
//
// v2: v1 could keep a missing asset forever. Pages answers a file it doesn't
// have with index.html and a 200, so a page from the previous deploy asking
// for its old stylesheet got HTML, and the cache kept it as the stylesheet.

//
// v3: navigation timeout, offline.js.

const VERSION = "v3";
const SHELL_CACHE = `cs-shell-${VERSION}`;
const ASSET_CACHE = `cs-assets-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const LATE_CACHE = `cs-late-${VERSION}`;
const MAX_ASSETS = 80;
const NAV_TIMEOUT_MS = 6_000;
const SHELL_FILES = [OFFLINE_URL, "/offline.js", "/icons/icon-192.png", "/icons/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("cs-") && ![SHELL_CACHE, ASSET_CACHE, LATE_CACHE].includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

/* Keeps the asset cache from growing with every deploy. */
async function trim(cache) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ASSETS)).map((key) => cache.delete(key)));
}

/* A real build file, not the app's index.html standing in for a missing one. */
const isAsset = (response) => response.ok && !(response.headers.get("content-type") ?? "").startsWith("text/html");

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const hit = await cache.match(request);
  if (hit && isAsset(hit)) return hit;
  const response = await fetch(request);
  if (isAsset(response)) {
    await cache.put(request, response.clone());
    trim(cache);
  }
  return response;
}

const offlinePage = async () => (await caches.match(OFFLINE_URL)) ?? Response.error();

/* A page that arrived after the offline page was shown: kept for one reload. */
async function takeLatePage(request) {
  const cache = await caches.open(LATE_CACHE);
  const hit = await cache.match(request.url);
  if (hit) await cache.delete(request.url);
  return hit;
}

async function keepLatePage(request, response) {
  const cache = await caches.open(LATE_CACHE);
  await cache.put(request.url, response);
  const windows = await self.clients.matchAll({ type: "window" });
  windows.forEach((client) => client.postMessage({ type: "cs-page-ready", url: request.url }));
}

async function pageOrOffline(event) {
  const { request } = event;
  const late = await takeLatePage(request);
  if (late) return late;

  const network = fetch(request);
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), NAV_TIMEOUT_MS);
  });

  let response;
  try {
    response = await Promise.race([network, timeout]);
  } catch {
    clearTimeout(timer);
    return offlinePage();
  }
  clearTimeout(timer);
  if (response) return response;

  // Slow, not gone: show the offline page now and keep waiting for the real one.
  event.waitUntil(
    // A redirected response can't answer a navigation later, so it isn't kept.
    network.then((page) => (page.ok && !page.redirected ? keepLatePage(request, page) : undefined)).catch(() => {})
  );
  return offlinePage();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(pageOrOffline(event));
  } else if (url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(request));
  } else if (SHELL_FILES.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
  }
});
