// /film/:id — the film's title, synopsis and picture in the link preview.
// The picture is the still the site leads with (the daily AI pick, see
// workers/hero-art), else TMDB's backdrop, else the poster.

import { cachedMeta, clip, mayPreview, previewPage, tmdb, tmdbImage } from "../../shared/linkPreview.mjs";

export async function onRequestGet(context) {
  const { params, request, env } = context;
  const id = String(params.id);
  if (!/^\d+$/.test(id)) return previewPage(context, null);

  // Crawlers that aren't search engines or link previews: plain page, no lookups.
  if (!mayPreview(request)) return previewPage(context, null);

  const meta = await cachedMeta(context, async () => {
    const [film, art] = await Promise.all([
      tmdb(context, `/movie/${id}`),
      env.HERO_ART?.get("art", { type: "json", cacheTtl: 600 }).catch(() => null),
    ]);
    if (!film?.title) return null;

    const year = film.release_date?.slice(0, 4);
    const still = art?.films?.[id]?.path ?? film.backdrop_path;
    const image = tmdbImage("w1280", still) ?? tmdbImage("w780", film.poster_path);
    // The year is already in the title.
    const facts = [film.runtime ? `${Math.floor(film.runtime / 60)}h ${film.runtime % 60}m` : null, film.genres?.slice(0, 2).map((g) => g.name).join(", ")]
      .filter(Boolean)
      .join(" · ");

    return {
      title: year ? `${film.title} (${year})` : film.title,
      description: clip([facts, film.overview].filter(Boolean).join(". ")),
      image,
      imageAlt: `A still from ${film.title}`,
      ...(still ? { imageWidth: 1280, imageHeight: 720 } : {}),
      type: "video.movie",
      url: new URL(`/film/${id}`, request.url).href,
    };
  });

  return previewPage(context, meta);
}
