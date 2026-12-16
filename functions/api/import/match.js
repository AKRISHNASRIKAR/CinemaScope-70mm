// Cloudflare Pages Function: POST /api/import/match
//
//   body    { "films": [{ "title": "Arrival", "year": 2016, "imdbId": null }, …] }  (at most 5)
//   answer  { "results": [{ "id": 329865, "title": "Arrival", "poster_path": "/x.jpg", "release_date": "2016-11-10" } | null, …],
//             "retry": [2] }   films (by index) not looked up this time: send them again
//
// A Function may make 50 subrequests on the free plan (cache reads and writes
// count). Lookups stop before that, and any film left over is in "retry"
// rather than failing the whole request.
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
import { takeBudget } from "../../../shared/rateLimit.mjs";
import { MAX_BATCH, findFilm } from "../../../frontend/src/lib/import/match.js";

/* Films a minute one member may match: about 2,700 films in five minutes. */
export const IMPORT_FILMS_PER_MINUTE = 600;

/* Subrequests one request may use on lookups: 50, less the sign-in check, the
   budget's two cache operations and a spare. Each lookup can take three. */
const LOOKUP_SUBREQUESTS = 45;
const PER_LOOKUP = 3;

/* Fifteen titles of up to 300 characters, with room to spare. */
const MAX_BYTES = 16_384;

const json = (status, body) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

class OutOfRoom extends Error {}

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

  const allowed = await takeBudget({ request, cache: caches.default, waitUntil, name: `import-${userId}`, limit: IMPORT_FILMS_PER_MINUTE, cost: films.length });
  if (!allowed) return json(429, { error: "rate_limited", message: "Too many films at once. Try again in a minute." });

  let used = 0;
  const lookup = async (path, params) => {
    if (used + PER_LOOKUP > LOOKUP_SUBREQUESTS) throw new OutOfRoom();
    used += PER_LOOKUP;
    const response = await handleTmdb({ request, env, waitUntil, path, searchParams: new URLSearchParams(params), internal: true, metered: false });
    return response.ok ? response.json() : null;
  };

  const retry = [];
  const results = await Promise.all(
    films.map((film, index) =>
      findFilm(film, lookup).catch((error) => {
        if (!(error instanceof OutOfRoom)) throw error;
        retry.push(index);
        return null;
      })
    )
  );
  return json(200, { results, retry: retry.sort((a, b) => a - b) });
}

export const onRequest = methodNotAllowed;
