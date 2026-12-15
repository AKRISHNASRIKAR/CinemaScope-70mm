// /u/:username — a member's public profile in the link preview. Reads with the
// public anon key, so row-level security only returns public profiles; a
// private or unknown one gets the plain page. The details are cached for 10
// minutes (cachedMeta), so a profile made private can still preview that long.

import { cachedMeta, clip, mayPreview, previewPage, tmdb, tmdbImage } from "../../shared/linkPreview.mjs";

export async function onRequestGet(context) {
  const { params, request, env } = context;
  const username = String(params.username).toLowerCase();
  if (!/^[a-z0-9_]{3,30}$/.test(username) || !env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
    return previewPage(context, null);
  }

  // Crawlers that aren't search engines or link previews: plain page, no lookups.
  if (!mayPreview(request)) return previewPage(context, null);

  const meta = await cachedMeta(context, async () => {
    let profile = null;
    try {
      const response = await fetch(
        `${env.VITE_SUPABASE_URL}/rest/v1/profiles?username=eq.${username}&is_public=is.true&select=username,display_name,bio,avatar_url,favorite_film_ids`,
        { headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${env.VITE_SUPABASE_ANON_KEY}` } }
      );
      if (response.ok) [profile] = await response.json();
    } catch {
      profile = null;
    }
    if (!profile) return null;

    const name = profile.display_name || profile.username;
    // Their first favourite film's still makes a better picture than an avatar.
    const favourite = profile.favorite_film_ids?.[0] ? await tmdb(context, `/movie/${profile.favorite_film_ids[0]}`) : null;
    const image = tmdbImage("w1280", favourite?.backdrop_path) ?? profile.avatar_url;

    return {
      title: `${name} on CinemaScope`,
      description: clip(profile.bio) || `${name}'s favourite films, ratings and reviews.`,
      image,
      imageAlt: favourite ? `A still from ${favourite.title}, one of ${name}'s favourite films` : `${name}`,
      type: "profile",
      url: new URL(`/u/${profile.username}`, request.url).href,
    };
  });

  return previewPage(context, meta);
}
