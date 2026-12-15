// POST /api/client-error — errors from visitors' browsers, written to the
// Pages logs (see shared/errorLog.mjs). Sent by frontend/src/lib/errorReporter.js
// with navigator.sendBeacon, so nobody waits for the answer.
//
// Small and limited: 8 KB a report, 20 reports a minute per visitor, and only
// known fields are kept.

import { cleanReport, logError } from "../../shared/errorLog.mjs";
import { takeBudget } from "../../shared/rateLimit.mjs";
import { isCrossSite } from "../../shared/tmdbRequest.mjs";

const MAX_BYTES = 8_192;
const REPORTS_PER_MINUTE = 20;
const accepted = () => new Response(null, { status: 204 });

export async function onRequestPost({ request, waitUntil }) {
  if (isCrossSite(request)) return new Response(null, { status: 403 });
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BYTES) return new Response(null, { status: 413 });

  const ok = await takeBudget({ request, cache: caches.default, waitUntil, name: "client-error", limit: REPORTS_PER_MINUTE });
  if (!ok) return accepted(); // quietly dropped: a page in an error loop

  const text = await request.text();
  if (text.length > MAX_BYTES) return new Response(null, { status: 413 });

  let report;
  try {
    report = cleanReport(JSON.parse(text));
  } catch {
    report = null;
  }
  if (!report) return new Response(null, { status: 400 });

  logError("browser", {
    ...report,
    userAgent: (request.headers.get("User-Agent") ?? "").slice(0, 200),
    country: request.cf?.country,
  });
  return accepted();
}

export const onRequest = () => new Response(null, { status: 405, headers: { Allow: "POST" } });
