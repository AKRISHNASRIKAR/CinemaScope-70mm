/**
 * filmArt.js — choosing artwork and credits out of raw TMDB responses.
 *
 * TMDB returns images best-voted first, so "first match" is the pick.
 */

export const TITLE_LOGO_WIDTH = "w500";

/**
 * The film's title treatment: English first, then the film's own language.
 * SVG logos are skipped — the TMDB CDN doesn't resize them.
 */
export function pickTitleLogo(images, originalLanguage) {
  const logos = (images?.logos ?? []).filter(
    (logo) => logo.file_path?.endsWith(".png") && logo.aspect_ratio > 0
  );
  return (
    logos.find((logo) => logo.iso_639_1 === "en") ??
    logos.find((logo) => logo.iso_639_1 === originalLanguage) ??
    null
  );
}

/** A poster with no title printed on it, so a title logo can sit on top. */
export const pickTextlessPoster = (images) =>
  (images?.posters ?? []).find((poster) => poster.iso_639_1 === null)?.file_path ?? null;

/** Wide stills with no title printed on them, large enough for a full-width hero. */
export const textlessBackdrops = (images) =>
  (images?.backdrops ?? [])
    .filter((backdrop) => backdrop.iso_639_1 === null && backdrop.width >= 1280)
    .map((backdrop) => backdrop.file_path);

/**
 * Poster-style credit lines: the leads, then the director(s).
 * Each line is a list of { label, people } segments; `label` is the small
 * lowercase text printed before the names.
 */
export function billingLines(credits, leadCount = 3) {
  const leads = (credits?.cast ?? []).slice(0, leadCount);
  const directors = (credits?.crew ?? []).filter((member) => member.job === "Director").slice(0, 2);

  return [
    leads.length ? [{ label: null, people: leads }] : null,
    directors.length ? [{ label: "directed by", people: directors }] : null,
  ].filter(Boolean);
}

/* Poster order, as printed. `jobs` lists TMDB's spellings of the role. */
const BILLED_CREW = [
  { label: "costume designer", jobs: ["Costume Design", "Costume Designer"] },
  { label: "music by", jobs: ["Original Music Composer"] },
  { label: "edited by", jobs: ["Editor"] },
  { label: "production designer", jobs: ["Production Design", "Production Designer"] },
  { label: "director of photography", jobs: ["Director of Photography"] },
];
const WRITING_JOBS = ["Writer", "Screenplay"];
const MAX_PER_ROLE = 2;

const peopleWithJob = (crew, jobs) =>
  [...new Map(crew.filter((member) => jobs.includes(member.job)).map((member) => [member.id, member])).values()];

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.some((y) => y.id === x.id));

/** The full block for the film page: leads, then crew over two lines. */
export function filmBillingLines(credits, leadCount = 6) {
  const crew = credits?.crew ?? [];
  const leads = (credits?.cast ?? []).slice(0, leadCount);
  const directors = peopleWithJob(crew, ["Director"]);
  const writers = peopleWithJob(crew, WRITING_JOBS);

  const roles = BILLED_CREW.map(({ label, jobs }) => ({
    label,
    people: peopleWithJob(crew, jobs).slice(0, MAX_PER_ROLE),
  }));

  if (directors.length && sameSet(directors, writers)) {
    roles.push({ label: "written and directed by", people: directors });
  } else {
    roles.push({ label: "written by", people: writers.slice(0, MAX_PER_ROLE) });
    roles.push({ label: "directed by", people: directors.slice(0, MAX_PER_ROLE) });
  }

  const billed = roles.filter(({ people }) => people.length > 0);
  const split = billed.length > 3 ? billed.length - 2 : billed.length;

  return [
    leads.length ? [{ label: null, people: leads }] : [],
    billed.slice(0, split),
    billed.slice(split),
  ].filter((line) => line.length > 0);
}

const VIDEO_ORDER = ["Trailer", "Teaser", "Clip", "Featurette", "Behind the Scenes", "Bloopers"];

/** YouTube videos, trailers first, official before not, oldest first within a kind. */
export function sortVideos(videos = []) {
  const rank = (video) => {
    const kind = VIDEO_ORDER.indexOf(video.type);
    return (kind < 0 ? VIDEO_ORDER.length : kind) * 2 + (video.official ? 0 : 1);
  };
  return videos
    .filter((video) => video.site === "YouTube")
    .sort((a, b) => rank(a) - rank(b) || (a.published_at ?? "").localeCompare(b.published_at ?? ""));
}
