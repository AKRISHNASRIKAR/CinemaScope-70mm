// One place where errors land: Cloudflare's logs for the Pages project, as one
// JSON object per line so they can be filtered.
//
//   Live:    npx wrangler pages deployment tail --project-name cinemascope
//   Stored:  dashboard → Workers & Pages → cinemascope → (deployment) → Logs
//
// Two sources: the browser (functions/api/client-error.js, sent by
// frontend/src/lib/errorReporter.js) and exceptions thrown by the Pages
// Functions themselves (errorMiddleware, used by each folder's _middleware.js).

export function logError(source, fields) {
  console.error(JSON.stringify({ level: "error", source, at: new Date().toISOString(), ...fields }));
}

const MAX_STACK = 2_000;

/** Pages middleware: logs an exception from the function below, then answers 500. */
export async function errorMiddleware({ request, next }) {
  try {
    return await next();
  } catch (error) {
    const url = new URL(request.url);
    logError("function", {
      method: request.method,
      path: url.pathname,
      message: String(error?.message ?? error),
      stack: String(error?.stack ?? "").slice(0, MAX_STACK),
      colo: request.cf?.colo,
    });
    return new Response(JSON.stringify({ error: "internal_error", message: "Something went wrong." }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
}

// What a browser report may contain. Everything else is dropped, and the page
// address keeps its path only: query strings can hold searches and tokens.
const FIELDS = { kind: 40, message: 500, stack: MAX_STACK, source: 300, path: 300, release: 80 };

export function cleanReport(raw) {
  if (!raw || typeof raw !== "object") return null;
  const report = {};
  for (const [field, max] of Object.entries(FIELDS)) {
    if (typeof raw[field] === "string" && raw[field]) report[field] = raw[field].slice(0, max);
  }
  if (Number.isInteger(raw.line)) report.line = raw.line;
  if (Number.isInteger(raw.column)) report.column = raw.column;
  if (report.path) report.path = report.path.split(/[?#]/)[0];
  if (report.source) report.source = report.source.split(/[?#]/)[0];
  return report.message ? report : null;
}
