// Cloudflare Pages Function: POST /api/import/match
//
//   body    { "films": [{ "title": "Arrival", "year": 2016, "imdbId": null }, …] }  (at most 15)
//   answer  { "results": [{ "id": 329865, "title": "Arrival", "poster_path": "/x.jpg", "release_date": "2016-11-10" } | null, …] }
//
// Finds the TMDB film for each title of a Letterboxd or IMDb import. A big
// export is thousands of films, far past the public proxy's 60 TMDB calls a
// minute per visitor, so signed-in members get a budget of their own here.
// Lookups go through the proxy (shared/tmdbProxy.mjs), so they are cached and
// shared like any other: a film someone else imported costs nothing.
//
// Signed in means a valid Supabase access token in Authorization: Bearer …,
// checked with Supabase's /auth/v1/user.

import { handleTmdb, methodNotAllowed } from "../../../shared/tmdbProxy.mjs";
import { isCrossSite } from "../../../shared/tmdbRequest.mjs";
import { MAX_BATCH, matchBatch } from "../../../frontend/src/lib/import/match.js";

/* TMDB calls a minute for one member's import: about 2,700 films in three
   minutes. Cached answers don't count. */
export const IMPORT_CALLS_PER_MINUTE = 1500;

/* Fifteen titles of up to 300 characters, with room to spare. */
const MAX_BYTES = 16_384;

const json = (status, body) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

class OverBudget extends Error {}

/** The signed-in member's id, or null. Exported for the tests. */
export async function memberId(request, env) {
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1];
  const base = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!token || !base || !key) return null;
  const response = await fetch(`${base}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
  if (!response.ok) return null;
  const user = await response.json().catch(() => null);
  return typeof user?.id === "string" ? user.id : null;
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (isCrossSite(request)) return json(403, { error: "forbidden" });
  const userId = await memberId(request, env);
  if (!userId) return json(401, { error: "sign_in", message: "Sign in to import." });

  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BYTES) return json(413, { error: "too_large" });
  const text = await request.text();
  if (text.length > MAX_BYTES) return json(413, { error: "too_large" });
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    /* answered below */
  }
  const films = Array.isArray(body?.films) ? body.films : null;
  if (!films?.length || films.length > MAX_BATCH) {
    return json(400, { error: "bad_request", message: `Send 1 to ${MAX_BATCH} films.` });
  }

  const budget = { name: `import-${userId}`, limit: IMPORT_CALLS_PER_MINUTE };
  const lookup = async (path, params) => {
    const response = await handleTmdb({ request, env, waitUntil, path, searchParams: new URLSearchParams(params), internal: true, budget });
    if (response.status === 429) throw new OverBudget();
    return response.ok ? response.json() : null;
  };

  try {
    return json(200, { results: await matchBatch(films, lookup) });
  } catch (error) {
    if (error instanceof OverBudget) return json(429, { error: "rate_limited", message: "Too many films at once. Try again in a minute." });
    throw error;
  }
}

export const onRequest = methodNotAllowed;
