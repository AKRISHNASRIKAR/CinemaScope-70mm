// The parts of judging that don't touch the network.

const DAY = 86_400_000;

const MAX_CANDIDATES = 10;
const MIN_WIDTH = 1280;

/* Art keeps being added as a release nears, so look again now and then. */
const REJUDGE_AFTER = 7 * DAY;
const RETRY_AFTER = DAY;
const FORGET_AFTER = 30 * DAY;

/* Votes settle near-ties; they're worth this many points at most. */
const VOTE_WEIGHT = 1.7;
const VOTES_FOR_FULL_WEIGHT = 6;

/** Textless stills big enough for a full-width hero, best-voted first. */
export function selectCandidates(images) {
  return (images?.backdrops ?? [])
    .filter((image) => image.iso_639_1 === null && image.width >= MIN_WIDTH && image.file_path?.endsWith(".jpg"))
    .slice(0, MAX_CANDIDATES);
}

/** Scores out of a model's answer, or null unless there's one per picture. */
export function parseScores(answer, count) {
  let parsed = answer;
  if (typeof answer === "string") {
    const json = answer.match(/\{[\s\S]*\}/)?.[0];
    if (!json) return null;
    try {
      parsed = JSON.parse(json);
    } catch {
      return null;
    }
  }
  const scores = parsed?.scores;
  if (!Array.isArray(scores) || scores.length !== count) return null;
  const numbers = scores.map(Number);
  return numbers.every((score) => Number.isFinite(score) && score >= 0 && score <= 10) ? numbers : null;
}

/** The winning still, from every judge's scores and TMDB's votes. */
export function combineScores(candidates, verdicts) {
  const totalWeight = verdicts.reduce((total, verdict) => total + verdict.weight, 0);
  const scored = candidates.map((image, index) => {
    const judged = verdicts.reduce((total, verdict) => total + verdict.scores[index] * verdict.weight, 0) / totalWeight;
    const votes = (image.vote_average / 10) * Math.min(1, image.vote_count / VOTES_FOR_FULL_WEIGHT);
    return { path: image.file_path, score: judged + VOTE_WEIGHT * votes };
  });
  const best = scored.reduce((a, b) => (b.score > a.score ? b : a));
  return { path: best.path, score: Math.round(best.score * 100) / 100 };
}

const isDue = (entry, now) => {
  if (!entry) return true;
  if (entry.failedAt && now - entry.failedAt < RETRY_AFTER) return false;
  return !entry.judgedAt || now - entry.judgedAt > REJUDGE_AFTER;
};

/** The film to judge this run: never-judged first, in list order, then the stalest. */
export function nextFilm(films, known, now) {
  const due = films.filter((film) => isDue(known[film.id], now));
  return (
    due.find((film) => !known[film.id]?.judgedAt) ??
    due.sort((a, b) => known[a.id].judgedAt - known[b.id].judgedAt)[0] ??
    null
  );
}

/** Drop films that left the list a while ago, so the record stays small. */
export function prune(known, films, now) {
  const listed = new Set(films.map((film) => String(film.id)));
  return Object.fromEntries(
    Object.entries(known).filter(
      ([id, entry]) => listed.has(id) || now - Math.max(entry.judgedAt ?? 0, entry.failedAt ?? 0) < FORGET_AFTER
    )
  );
}
