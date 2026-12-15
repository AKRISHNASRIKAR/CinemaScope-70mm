// /person/:id — the person's name, best-known work and portrait in the link preview.

import { cachedMeta, clip, mayPreview, previewPage, tmdb, tmdbImage } from "../../shared/linkPreview.mjs";

export async function onRequestGet(context) {
  const { params, request, env } = context;
  const id = String(params.person_id);
  if (!/^\d+$/.test(id)) return previewPage(context, null);

  // Crawlers that aren't search engines or link previews: plain page, no lookups.
  if (!mayPreview(request)) return previewPage(context, null);

  const meta = await cachedMeta(context, async () => {
    const person = await tmdb(context, `/person/${id}`);
    if (!person?.name) return null;

    const role = person.known_for_department === "Acting" ? "Actor" : person.known_for_department;
    return {
      title: person.name,
      description: clip([role, person.biography].filter(Boolean).join(". ")) || `${person.name} on CinemaScope.`,
      image: tmdbImage("h632", person.profile_path),
      imageAlt: `Portrait of ${person.name}`,
      type: "profile",
      url: new URL(`/person/${id}`, request.url).href,
    };
  });

  return previewPage(context, meta);
}
