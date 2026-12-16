// Cloudflare Pages Function: the hero stills chosen by workers/hero-art.
//
//   GET /api/hero-art → { "<film id>": { "path": "/x.jpg", "score": 8.3, "title": "…" }, … }
//
// Empty when nothing has been judged; the site then picks stills itself.

const KV_KEY = "art";

export async function onRequestGet({ env }) {
  const stored = await env.HERO_ART?.get(KV_KEY, { type: "json", cacheTtl: 600 });
  const films = Object.fromEntries(
    Object.entries(stored?.films ?? {})
      .filter(([, film]) => film.path && film.judgedAt)
      .map(([id, { path, score, title }]) => [id, { path, score, ...(title && { title }) }])
  );

  return Response.json(films, { headers: { "Cache-Control": "public, max-age=600" } });
}
