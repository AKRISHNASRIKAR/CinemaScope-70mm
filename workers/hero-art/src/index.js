// Scheduled Worker: picks the best hero still for each upcoming film.
//
// Vision models on Workers AI look at a film's textless stills and score each
// one for the site's hero (centred, whole, clean, calm at the bottom). Scores
// are combined with TMDB's community votes and the winner goes into KV, where
// the Pages Function at /api/hero-art serves it to the site.
//
// Cost: about 70 neurons a film. Workers AI gives every account 10,000 a day
// free; on the free plan going over returns an error rather than a bill.
//
// TMDB is called directly with the Worker's own key (secret TMDB_API_KEY), not
// through the site's public proxy: the job then doesn't break when the site
// does, and doesn't share the proxy's cache, quota or per-visitor limit.
//   npx wrangler secret put TMDB_API_KEY
//
// Run one by hand:
//   npx wrangler dev --test-scheduled   then open /__scheduled
// Deploy:
//   npx wrangler deploy

import { selectCandidates, combineScores, parseScores, nextFilm, prune } from "./judge.js";

const TMDB = "https://api.themoviedb.org/3";
const THUMBNAIL = "https://image.tmdb.org/t/p/w300";
const KV_KEY = "art";

/* How far down the upcoming list to keep judged. The site looks at 14. */
const FILMS = 16;

/* Weighted by how well each matched hand-picked stills when this was set up.
   Encoding the pictures for each judge is most of the CPU time, so a third
   judge would push runs against the free plan's 10 ms. */
const JUDGES = [
  { model: "@cf/google/gemma-4-26b-a4b-it", weight: 1, options: { chat_template_kwargs: { enable_thinking: false } } },
  { model: "@cf/mistralai/mistral-small-3.1-24b-instruct", weight: 0.5 },
];

const PROMPT = `You choose the background picture for a film website's main banner.
The banner is wide (16:9). The film's title and cast are printed in white over the bottom centre, and the page fades to black at the bottom.

The best picture:
- is centred and balanced: the lead character (or the group) stands in the middle, or the scene is symmetrical around them
- shows its subject whole, with space around it; no heads or faces cut off at the edges, not an extreme close-up
- is clean and striking, like official key art, rather than an ordinary shot from a scene
- has people or a clear subject in it; empty scenery is second best
- has its interest in the upper two thirds, so text over the bottom centre hides nothing important
- has no text, logos or watermarks in it, and is not a behind-the-scenes photo

The pictures are numbered in order from 1. Score every picture from 0 to 10, using the whole range and decimals so that no two are equal. Answer with JSON only:
{"scores": [<score of picture 1>, <score of picture 2>, ...]}`;

const iso = (date) => date.toISOString().slice(0, 10);

/** A TMDB URL with the key added. Exported for the tests. */
export function tmdbUrl(path, apiKey) {
  const url = new URL(`${TMDB}${path}`);
  url.searchParams.set("api_key", apiKey);
  if (!url.searchParams.has("language")) url.searchParams.set("language", "en-US");
  return url;
}

async function getJson(env, path) {
  if (!env.TMDB_API_KEY) throw new Error("TMDB_API_KEY is not set: npx wrangler secret put TMDB_API_KEY");
  const response = await fetch(tmdbUrl(path, env.TMDB_API_KEY), { headers: { Accept: "application/json" } });
  // The path only: the URL carries the key, which must never reach the logs.
  if (!response.ok) throw new Error(`TMDB ${path} returned ${response.status}`);
  return response.json();
}

/** The same list the home page draws its hero from. */
async function upcomingFilms(env) {
  const until = new Date();
  until.setMonth(until.getMonth() + 8);
  const { results = [] } = await getJson(
    env,
    "/discover/movie?sort_by=popularity.desc&region=US&with_release_type=2%7C3" +
      `&primary_release_date.gte=${iso(new Date())}&primary_release_date.lte=${iso(until)}`
  );
  return results.filter((film) => film.backdrop_path && film.release_date).slice(0, FILMS);
}

async function thumbnail(path) {
  const response = await fetch(`${THUMBNAIL}${path}`);
  if (!response.ok) throw new Error(`Image ${path} returned ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.toBase64) return bytes.toBase64();
  // Older runtimes: btoa over chunks small enough to spread into arguments.
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

async function scoresFrom(env, judge, content, count) {
  const result = await env.AI.run(judge.model, {
    messages: [{ role: "user", content }],
    max_tokens: 400,
    temperature: 0,
    ...judge.options,
  });
  const scores = parseScores(result.response ?? result.choices?.[0]?.message?.content, count);
  if (!scores) throw new Error("no usable scores");
  return { scores, weight: judge.weight, neurons: result.usage?.neurons ?? 0 };
}

async function judgeFilm(env, film) {
  const images = await getJson(env, `/movie/${film.id}/images?include_image_language=null`);
  const candidates = selectCandidates(images);
  if (!candidates.length) return { path: film.backdrop_path, score: 0, neurons: 0 };

  const thumbnails = await Promise.all(candidates.map((image) => thumbnail(image.file_path)));
  const content = [{ type: "text", text: PROMPT }];
  thumbnails.forEach((data, index) => {
    content.push({ type: "text", text: `Picture ${index + 1}:` });
    content.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${data}` } });
  });

  const results = await Promise.allSettled(JUDGES.map((judge) => scoresFrom(env, judge, content, candidates.length)));
  results.forEach((result, index) => {
    if (result.status === "rejected") console.warn(`${JUDGES[index].model}: ${result.reason}`);
  });
  const verdicts = results.filter((result) => result.status === "fulfilled").map((result) => result.value);
  if (!verdicts.length) throw new Error("every judge failed");

  return {
    ...combineScores(candidates, verdicts),
    neurons: verdicts.reduce((total, verdict) => total + verdict.neurons, 0),
  };
}

export default {
  async scheduled(_controller, env) {
    const now = Date.now();
    const [films, stored] = await Promise.all([upcomingFilms(env), env.HERO_ART.get(KV_KEY, "json")]);
    const known = stored?.films ?? {};

    const film = nextFilm(films, known, now);
    if (!film) {
      console.log("Nothing to judge");
      return;
    }

    // Mark the attempt first: if the run is cut short (say, over the free
    // plan's CPU limit) this film waits a day instead of blocking every run.
    await env.HERO_ART.put(KV_KEY, JSON.stringify({ updatedAt: now, films: { ...known, [film.id]: { ...known[film.id], title: film.title, failedAt: now } } }));

    let entry;
    try {
      const { path, score, neurons } = await judgeFilm(env, film);
      entry = { title: film.title, path, score, judgedAt: now }; // clears the attempt mark
      console.log(`${film.title}: ${path} scored ${score} using ${Math.round(neurons)} neurons`);
    } catch (error) {
      // Keep any earlier verdict; note the failure so other films get a turn.
      entry = { ...known[film.id], title: film.title, failedAt: now };
      console.error(`${film.title}: ${error}`);
    }

    await env.HERO_ART.put(KV_KEY, JSON.stringify({ updatedAt: now, films: prune({ ...known, [film.id]: entry }, films, now) }));
  },
};
