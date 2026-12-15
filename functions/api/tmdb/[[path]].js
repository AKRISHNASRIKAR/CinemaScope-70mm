// Cloudflare Pages Function: /api/tmdb/<tmdb-path>?<query>. The proxy itself
// is shared/tmdbProxy.mjs (the link previews call it directly).
//
// Example:  /api/tmdb/movie/550
//           /api/tmdb/search/movie?query=inception&page=1

import { handleTmdb, methodNotAllowed } from "../../../shared/tmdbProxy.mjs";

export function onRequestGet({ request, env, params, waitUntil }) {
  return handleTmdb({
    request,
    env,
    waitUntil,
    path: `/${[params.path].flat().filter(Boolean).join("/")}`,
    searchParams: new URL(request.url).searchParams,
  });
}

export const onRequest = methodNotAllowed;
