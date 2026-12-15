// Sends uncaught errors from the browser to /api/client-error, where they are
// written to the Cloudflare Pages logs (see shared/errorLog.mjs).
//
// Production only. At most MAX_REPORTS a page load and each error once, so a
// render loop can't flood the logs. The page address is sent without its
// query string, which can hold searches.

const ENDPOINT = "/api/client-error";
const MAX_REPORTS = 5;
const sent = new Set();
let count = 0;

/** Errors that are about the network or a missing film, not a bug. */
const isExpected = (error) =>
  error?.name === "AbortError" ||
  error?.name === "TimeoutError" ||
  typeof error?.status === "number" || // fetcher.js: TMDB or proxy answered with an error
  /Failed to fetch|NetworkError|Load failed|ChunkLoadError|Loading chunk|dynamically imported module/i.test(
    String(error?.message ?? "")
  );

export function reportError(error, extra = {}) {
  if (!import.meta.env.PROD || count >= MAX_REPORTS || isExpected(error)) return;
  const message = String(error?.message ?? error ?? "Unknown error");
  const fingerprint = `${message}|${extra.source ?? ""}|${extra.line ?? ""}`;
  if (sent.has(fingerprint)) return;
  sent.add(fingerprint);
  count += 1;

  const body = JSON.stringify({
    kind: extra.kind ?? "error",
    message,
    stack: String(error?.stack ?? extra.componentStack ?? ""),
    source: extra.source,
    line: extra.line,
    column: extra.column,
    path: window.location.pathname,
    release: import.meta.env.VITE_RELEASE,
  });
  try {
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.(ENDPOINT, blob)) {
      fetch(ENDPOINT, { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  } catch {
    /* reporting must never cause an error of its own */
  }
}

export function installErrorReporter() {
  window.addEventListener("error", (event) => {
    // Failed images and scripts fire "error" too, with no error object; skip them.
    if (!event.error && !event.message) return;
    reportError(event.error ?? new Error(event.message), {
      kind: "error",
      source: event.filename,
      line: event.lineno,
      column: event.colno,
    });
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason instanceof Error ? event.reason : new Error(String(event.reason));
    reportError(reason, { kind: "unhandledrejection" });
  });
}
