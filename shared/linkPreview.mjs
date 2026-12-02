// Link previews for shared pages (functions/film, person, u).
//
// WhatsApp, Discord, X, iMessage and Slack read a page's <meta> tags without
// running JavaScript, so the single-page app's own tags (set by React) never
// reach them. These functions serve the same index.html with the film's,
// person's or member's title, description and picture written in.
//
// TMDB data comes through the site's own proxy (functions/api/tmdb), which
// holds the key and caches at the edge. Set TMDB_PREVIEW_ORIGIN to borrow a
// deployed proxy in `wrangler pages dev`.

import { withSecurityHeaders } from "./securityHeaders.mjs";

const IMAGE_BASE = "https://image.tmdb.org/t/p";
const DESCRIPTION_MAX = 200;

export const tmdbImage = (size, path) => (path ? `${IMAGE_BASE}/${size}${path}` : null);

/* Sentence-aware trim for descriptions. */
export function clip(text, max = DESCRIPTION_MAX) {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const stop = cut.lastIndexOf(". ");
  return stop > max * 0.6 ? cut.slice(0, stop + 1) : `${cut.replace(/\s+\S*$/, "")}…`;
}

/* One TMDB path through the site's proxy, or null if it can't be had. */
export async function tmdb(request, env, path) {
  const origin = env.TMDB_PREVIEW_ORIGIN || new URL(request.url).origin;
  try {
    const response = await fetch(`${origin}/api/tmdb${path}`, { headers: { Accept: "application/json" } });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

const setContent = (value) => ({
  element(element) {
    if (value) element.setAttribute("content", value);
  },
});

/**
 * The app's index.html with these tags filled in:
 *   { title, description, image, imageAlt, type, url, noIndex }
 * With no meta (unknown id, TMDB down) the page is served unchanged, so the
 * app still loads and shows its own message.
 */
export async function previewPage(context, meta) {
  const { request, env } = context;
  const page = await env.ASSETS.fetch(new URL("/", request.url));
  const headers = withSecurityHeaders(new Headers(page.headers));
  if (!meta) return new Response(page.body, { status: page.status, headers });

  const fullTitle = meta.title.includes("CinemaScope") ? meta.title : `${meta.title} · CinemaScope`;
  const rewriter = new HTMLRewriter()
    .on("title", { element: (element) => element.setInnerContent(fullTitle) })
    .on('meta[name="description"]', setContent(meta.description))
    .on('meta[property="og:title"]', setContent(meta.title))
    .on('meta[property="og:description"]', setContent(meta.description))
    .on('meta[property="og:type"]', setContent(meta.type ?? "website"))
    .on('meta[property="og:image"]', setContent(meta.image))
    .on('meta[name="twitter:title"]', setContent(meta.title))
    .on('meta[name="twitter:description"]', setContent(meta.description))
    .on('meta[name="twitter:image"]', setContent(meta.image))
    .on('meta[name="robots"]', setContent(meta.noIndex ? "noindex, nofollow" : null))
    .on("head", {
      element(head) {
        const tag = (attrs) =>
          `<meta ${Object.entries(attrs)
            .map(([key, value]) => `${key}="${String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`)
            .join(" ")} />`;
        const extra = [tag({ property: "og:url", content: meta.url })];
        if (meta.imageAlt) extra.push(tag({ property: "og:image:alt", content: meta.imageAlt }));
        if (meta.imageWidth) extra.push(tag({ property: "og:image:width", content: meta.imageWidth }), tag({ property: "og:image:height", content: meta.imageHeight }));
        extra.push(`<link rel="canonical" href="${meta.url.replace(/"/g, "%22")}" />`);
        head.append(extra.join(""), { html: true });
      },
    });

  return rewriter.transform(new Response(page.body, { status: 200, headers }));
}
