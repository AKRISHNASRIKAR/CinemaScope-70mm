// CinemaScope service worker: makes the site installable, keeps the app's
// code on the device, and shows an offline page instead of the browser's.
//
//   Pages         network first; offline → /offline.html
//   /assets/*     cache first (file names change with every build)
//   offline page and its icon: from the cache when the network is gone
//   everything else (TMDB data, Supabase, images) goes straight to the network
//
// Bump VERSION to clear the caches on every device.
//
// v2: v1 could keep a missing asset forever. Pages answers a file it doesn't
// have with index.html and a 200, so a page from the previous deploy asking
// for its old stylesheet got HTML, and the cache kept it as the stylesheet.

const VERSION = "v2";
const SHELL_CACHE = `cs-shell-${VERSION}`;
const ASSET_CACHE = `cs-assets-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const MAX_ASSETS = 80;
const SHELL_FILES = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon.svg"];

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
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("cs-") && ![SHELL_CACHE, ASSET_CACHE].includes(key)).map((key) => caches.delete(key))))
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

async function pageOrOffline(request) {
  try {
    return await fetch(request);
  } catch {
    return (await caches.match(OFFLINE_URL)) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(pageOrOffline(request));
  } else if (url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(request));
  } else if (SHELL_FILES.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
  }
});
