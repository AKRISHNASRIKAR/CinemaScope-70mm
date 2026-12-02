// /person/:id — the person's name, best-known work and portrait in the link preview.

import { clip, previewPage, tmdb, tmdbImage } from "../../shared/linkPreview.mjs";

export async function onRequestGet(context) {
  const { params, request, env } = context;
  const id = String(params.person_id);
  if (!/^\d+$/.test(id)) return previewPage(context, null);

  const person = await tmdb(request, env, `/person/${id}`);
  if (!person?.name) return previewPage(context, null);

  const role = person.known_for_department === "Acting" ? "Actor" : person.known_for_department;
  return previewPage(context, {
    title: person.name,
    description: clip([role, person.biography].filter(Boolean).join(". ")) || `${person.name} on CinemaScope.`,
    image: tmdbImage("h632", person.profile_path),
    imageAlt: `Portrait of ${person.name}`,
    type: "profile",
    url: new URL(`/person/${id}`, request.url).href,
  });
}
