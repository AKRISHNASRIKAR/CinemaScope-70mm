/**
 * heroArt.js — choosing the still a film leads with, and whether its art is
 * good enough to lead at all.
 *
 *   1. A hand-picked still (HERO_ART) always wins.
 *   2. Then the one vision models chose (workers/hero-art, once a day, served
 *      at /api/hero-art).
 *   3. Then a check on the visitor's device, for films the daily job hasn't
 *      reached yet: TMDB's top-voted still, unless another that voters like
 *      nearly as much composes clearly better behind a centred title.
 *   Films whose best still isn't strong are passed over.
 *
 * The device check measures a thumbnail, so it costs a few KB per film. Every
 * result is remembered in localStorage.
 */

import { fetcher } from "@/lib/api/fetcher";
import { HERO_ART } from "@/lib/constants";
import { backdropUrl } from "@/lib/utils/tmdbImage";

const WIDTH = 64;
const HEIGHT = 36;

const MIN_IMAGE_WIDTH = 1280;
const MAX_CANDIDATES = 6;

/* An alternative must be voted on, and not much less liked than the default. */
const MIN_VOTES = 3;
const MAX_VOTE_DEFICIT = 0.8;
/* …and must beat the default's composition by this much. */
const CLEAR_WIN = 0.15;

const GOOD_ENOUGH = 0.6;
/* The daily job scores out of 10. */
const AI_GOOD_ENOUGH = 8;

const CACHE_KEY = "cs_hero_art_v4";
const CACHE_MS = 3 * 86_400_000;

/* ── Composition ───────────────────────────────────────────────── */

/* A size nothing else on the site requests: if the page had already loaded the
   same URL without CORS, the browser would reuse that copy and refuse to let
   the canvas read it. */
const ANALYSIS_SIZE = "w185";

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

async function readPixels(path) {
  const img = await loadImage(backdropUrl(path, ANALYSIS_SIZE));
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  context.drawImage(img, 0, 0, WIDTH, HEIGHT);
  return context.getImageData(0, 0, WIDTH, HEIGHT).data;
}

/** Scores for what makes a still work under a centred title. */
function measure(data) {
  const light = new Float32Array(WIDTH * HEIGHT);
  let sum = 0;
  let colour = 0;
  for (let i = 0; i < light.length; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    light[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    sum += light[i];
    colour += Math.abs(r - g) + Math.abs((r + g) / 2 - b);
  }
  const mean = sum / light.length;
  const contrast = Math.sqrt(light.reduce((total, v) => total + (v - mean) ** 2, 0) / light.length);
  const colourfulness = colour / (2 * light.length) / 255;

  const at = (x, y) => light[Math.max(0, Math.min(HEIGHT - 1, y)) * WIDTH + Math.max(0, Math.min(WIDTH - 1, x))];
  const detail = (x, y) => Math.abs(at(x + 1, y) - at(x - 1, y)) + Math.abs(at(x, y + 1) - at(x, y - 1));

  let allDetail = 1e-6;
  let centreDetail = 0;
  let upperDetail = 1e-6;
  let upperX = 0;
  let titleLight = 0;
  let titleDetail = 0;
  let titleCount = 0;
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const d = detail(x, y);
      allDetail += d;
      if (y >= HEIGHT * 0.1 && y < HEIGHT * 0.68 && x >= WIDTH / 4 && x < (WIDTH * 3) / 4) centreDetail += d;
      if (y < HEIGHT * 0.72) {
        upperDetail += d;
        upperX += d * x;
      }
      if (y >= HEIGHT * 0.7 && x >= WIDTH / 5 && x < (WIDTH * 4) / 5) {
        titleLight += at(x, y);
        titleDetail += d;
        titleCount += 1;
      }
    }
  }

  // Mirror symmetry, on 4×4 blocks so it reads as composition, not texture.
  const block = (bx, by) => {
    let total = 0;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) total += at(bx * 4 + x, by * 4 + y);
    return total / 16 - mean;
  };
  let mirrored = 0;
  let own = 1e-6;
  for (let by = 0; by < HEIGHT / 4; by++) {
    for (let bx = 0; bx < WIDTH / 4; bx++) {
      const value = block(bx, by);
      mirrored += value * block(WIDTH / 4 - 1 - bx, by);
      own += value * value;
    }
  }

  return {
    contrast,
    colourfulness,
    symmetry: mirrored / own,
    centreShare: centreDetail / allDetail,
    balance: upperX / upperDetail / (WIDTH - 1),
    titleLight: titleLight / titleCount,
    titleDetail: titleDetail / titleCount,
  };
}

const compositionScore = (m) =>
  0.5 * Math.max(-0.3, m.symmetry) + // composed around the centre line
  1.2 * (m.centreShare - 0.3) + // something to look at in the middle
  -1.6 * Math.abs(m.balance - 0.5) + // not weighted to one side
  -0.55 * Math.max(0, m.titleLight - 0.18) + // dark…
  -1.2 * m.titleDetail + // …and calm where the title sits
  1.6 * Math.min(m.contrast, 0.22) +
  0.9 * Math.min(m.colourfulness, 0.2);

/* Votes count for more once several people have cast them. */
const voteScore = (image) => 1.1 * (image.vote_average / 10) * Math.min(1, image.vote_count / 6);

/* ── Choosing ──────────────────────────────────────────────────── */

function candidatesFrom(images) {
  const stills = (images?.backdrops ?? []).filter((image) => image.iso_639_1 === null && image.width >= MIN_IMAGE_WIDTH);
  const [first, ...rest] = stills;
  if (!first) return [];
  return [
    first,
    ...rest.filter((image) => image.vote_count >= MIN_VOTES && image.vote_average >= first.vote_average - MAX_VOTE_DEFICIT),
  ].slice(0, MAX_CANDIDATES);
}

/* Same request useFilmImages makes, so the browser and edge caches share it. */
const imagesPath = (film) =>
  `/movie/${film.id}/images?include_image_language=${[...new Set(["en", film.original_language].filter(Boolean)), "null"].join(",")}`;

async function evaluate(film) {
  const candidates = candidatesFrom(await fetcher(imagesPath(film)));
  if (!candidates.length) return { path: film.backdrop_path, score: 0 };

  const results = await Promise.allSettled(
    candidates.map(async (image, index) => {
      const composition = compositionScore(measure(await readPixels(image.file_path)));
      return { path: image.file_path, score: composition + voteScore(image) + (index === 0 ? 0.12 : 0) };
    })
  );
  const scored = results.filter((result) => result.status === "fulfilled").map((result) => result.value);
  if (!scored.length) throw new Error("No still could be read");

  const best = scored.reduce((a, b) => (b.score > a.score ? b : a));
  return best.score >= scored[0].score + CLEAR_WIN ? best : scored[0];
}

/* ── Remembering ───────────────────────────────────────────────── */

const isFresh = (entry) => Boolean(entry) && Date.now() - entry.at < CACHE_MS;

const readCache = () => {
  try {
    const entries = Object.entries(JSON.parse(localStorage.getItem(CACHE_KEY)) ?? {});
    return Object.fromEntries(entries.filter(([, entry]) => isFresh(entry)));
  } catch {
    return {};
  }
};

const writeCache = (cache) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* storage unavailable: it's worked out again next visit */
  }
};

/* A device result never replaces the daily job's. */
const remember = (filmId, entry) => {
  const cache = readCache();
  if (cache[filmId]?.source !== "ai") writeCache({ ...cache, [filmId]: { ...entry, at: Date.now() } });
};

/* Two parts of a page asking about one film share the work. */
const inFlight = new Map();

/** What's already known about a film's art: { path, score }, or undefined. */
export function knownArt(film, cache = readCache()) {
  if (HERO_ART[film.id]) return { path: HERO_ART[film.id], strong: true };
  return cache[film.id];
}

/* ── The daily job's choices ───────────────────────────────────── */

const SHARED_TIMEOUT_MS = 1500;
let sharedArt = null;

/**
 * Fetch /api/hero-art once per page load and remember its choices. Resolves
 * either way; the device check covers anything it doesn't.
 */
export function loadSharedArt() {
  sharedArt ??= (async () => {
    try {
      const response = await fetch("/api/hero-art", { signal: AbortSignal.timeout(SHARED_TIMEOUT_MS) });
      // Without the function (e.g. a local dev server) the SPA answers with HTML.
      if (!response.ok || !response.headers.get("content-type")?.includes("json")) return;
      const films = await response.json();
      const cache = readCache();
      const at = Date.now();
      for (const [id, { path, score, title }] of Object.entries(films ?? {})) {
        if (typeof path === "string" && path.startsWith("/")) {
          cache[id] = { path, score, title: typeof title === "string" ? title : undefined, strong: score >= AI_GOOD_ENOUGH, source: "ai", at };
        }
      }
      writeCache(cache);
    } catch {
      /* offline or slow: fall back to the device check */
    }
  })();
  return sharedArt;
}

/** Work out a film's art. Rejects if its images can't be read. */
export function judgeArt(film) {
  if (!inFlight.has(film.id)) {
    const work = loadSharedArt()
      .then(() => knownArt(film) ?? evaluate(film))
      .then((entry) => {
        if (!entry.at && !entry.strong) remember(film.id, entry);
        return entry;
      })
      .finally(() => inFlight.delete(film.id));
    inFlight.set(film.id, work);
  }
  return inFlight.get(film.id);
}

/* ── Choosing which films lead ─────────────────────────────────── */

const withArt = (film, entry) => ({ ...film, still: entry?.path ?? film.backdrop_path, artScore: entry?.score });

const isStrong = (entry) => Boolean(entry) && (entry.strong ?? entry.score >= GOOD_ENOUGH);

/* For ordering weak films: the daily job's 0–10 and the device's scores
   aren't on one scale, so only compare like with like. */
const rank = (entry) => (entry.source === "ai" ? entry.score / 10 : entry.score);

/**
 * The films to lead with, popularity order kept within each group: strong art
 * first, then films not judged (nothing known against them), then weak.
 */
function select(films, art, count) {
  const strong = films.filter((film) => isStrong(art[film.id]));
  const unknown = films.filter((film) => !art[film.id]);
  const weak = films
    .filter((film) => art[film.id] && !isStrong(art[film.id]))
    .sort((a, b) => rank(art[b.id]) - rank(art[a.id]));
  return [...strong, ...unknown, ...weak].slice(0, count).map((film) => withArt(film, art[film.id]));
}

const knownFor = (films) => {
  const cache = readCache();
  return Object.fromEntries(films.map((film) => [film.id, knownArt(film, cache)]).filter(([, entry]) => entry));
};

const strongCount = (films, art) => films.filter((film) => isStrong(art[film.id])).length;

/** The choice as it stands, from whatever is known now. */
export const chooseNow = (films, count) => select(films, knownFor(films), count);

/** Immediately, when enough is remembered to choose well; otherwise null. */
export function chooseFromMemory(films, count) {
  const art = knownFor(films);
  const enough = strongCount(films, art) >= count && art[films[0]?.id];
  return enough || films.every((film) => art[film.id]) ? select(films, art, count) : null;
}

/**
 * The film that will lead, as soon as that's certain: the most popular one
 * with strong art, once everything more popular has been judged.
 */
export function leadFilm(films) {
  const art = knownFor(films);
  for (const film of films) {
    if (!art[film.id]) return null;
    if (isStrong(art[film.id])) return withArt(film, art[film.id]);
  }
  return null;
}

/**
 * Judge films a batch at a time, most popular first, stopping once there are
 * enough with strong art.
 */
export async function chooseFilms(films, count, onProgress, batchSize = count + 1) {
  await loadSharedArt();
  for (let start = 0; start < films.length; start += batchSize) {
    await Promise.allSettled(
      films.slice(start, start + batchSize).map((film) => judgeArt(film).then(onProgress))
    );
    if (strongCount(films.slice(0, start + batchSize), knownFor(films)) >= count) break;
  }
  return chooseNow(films, count);
}

/* ── The sign-in page's still ──────────────────────────────────── */

/* The login shows one of the daily job's best-scored stills, a different one
   each day. Its criteria (subject centred and whole, nothing important at the
   bottom) also suit the login's panel, which crops to the centre and puts
   text over the bottom left. */
const LOBBY_CHOICES = 5;
const DAY_MS = 86_400_000;

function pickLobby(cache, now) {
  const day = Math.floor(now / DAY_MS);
  const judged = Object.values(cache)
    .filter((entry) => entry.source === "ai" && entry.strong)
    .sort((a, b) => b.score - a.score)
    .slice(0, LOBBY_CHOICES);
  if (judged.length) {
    const { path, title } = judged[day % judged.length];
    return { path, title };
  }
  // Nothing judged (first visit offline, or a local dev server): a hand pick.
  const picks = Object.values(HERO_ART);
  return picks.length ? { path: picks[day % picks.length] } : null;
}

/** The login still from what's already remembered: { path, title? } or null. */
export const lobbyStillNow = (now = Date.now()) => pickLobby(readCache(), now);

/** The login still once the daily job's choices have been fetched. */
export async function lobbyStill(now = Date.now()) {
  await loadSharedArt();
  return lobbyStillNow(now);
}
