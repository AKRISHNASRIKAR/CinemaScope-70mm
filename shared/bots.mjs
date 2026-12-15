// Who is asking, by User-Agent, for the functions that cost money to answer.
//
// December 2026: an AI crawler (Reflectionbot, ReflectionAI, ~15 AWS addresses)
// rendered the site like a browser and made ~34,000 function requests a day,
// almost all of them TMDB lookups for films nobody else had opened, so nothing
// was cached. Spread over many IPs, it stayed under the per-IP budget.
//
//   search   search engines: may render pages (and call the proxy) for indexing
//   preview  link-preview fetchers (chat apps, social sites): get film/profile
//            previews, never run the app
//   bot      any other crawler, scraper or HTTP library: refused by the TMDB
//            proxy, and served the plain page with no lookups
//   browser  everything else
//
// User-Agents can be faked; this stops crawlers that say what they are, which
// is nearly all of the volume. Scripts that pretend to be browsers still meet
// the per-IP budget (rateLimit.mjs).

const SEARCH = /Googlebot|Google-InspectionTool|bingbot|DuckDuckBot|Applebot(?!-Extended)|YandexBot|Baiduspider/i;

// Only fetchers, never an app's in-app browser (those say "Line/", "KAKAOTALK",
// "Snapchat", "FBAN" and must stay browsers).
const PREVIEW =
  /facebookexternalhit|Facebot|Twitterbot|Slackbot|Slack-ImgProxy|Discordbot|WhatsApp\/|TelegramBot|LinkedInBot|SkypeUriPreview|redditbot|Pinterestbot|Embedly|Iframely|Mastodon\/|Bluesky Cardyb|vkShare|Google-PageRenderer/i;

// Crawlers, AI fetchers and HTTP libraries. "bot", "crawl", "spider" and
// "scrape" catch most of them; the rest are named.
const BOT =
  /bot[/;)]|\bbot\b|crawl|spider|scrape|GPT|Claude|anthropic|CCBot|Bytespider|PerplexityBot|Perplexity-User|cohere|Diffbot|Amazonbot|meta-external|ImagesiftBot|Omgili|Timpibot|PetalBot|SemrushBot|AhrefsBot|MJ12bot|DotBot|DataForSeo|Headless|PhantomJS|python-requests|python-urllib|aiohttp|httpx|Go-http-client|curl\/|Wget|okhttp|axios|node-fetch|undici|libwww|Java\/|Scrapy/i;

export function classify(request) {
  const ua = request.headers.get("User-Agent") ?? "";
  if (!ua) return "bot";
  if (SEARCH.test(ua)) return "search";
  if (PREVIEW.test(ua)) return "preview";
  if (BOT.test(ua)) return "bot";
  return "browser";
}

/** May this caller make the proxy look things up on TMDB? (Preview fetchers
 *  don't run the app, so they never ask; letting them costs nothing.) */
export const mayUseTmdb = (request) => classify(request) !== "bot";

/** Should a link preview look the film/person/profile up for this caller? */
export const mayPreview = (request) => classify(request) !== "bot";
