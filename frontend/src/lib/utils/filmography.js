/**
 * filmography.js — turning TMDB's flat credit lists into something browsable.
 *
 * TMDB counts talk shows, archive footage and making-ofs as acting credits,
 * and lists one film several times when a person did several jobs on it.
 */

const ACTING = "Acting";
const DOCUMENTARY = 99;
const MIN_VOTES_TO_RANK = 50;

const DEPARTMENT_LABELS = {
  Acting: "Films",
  Directing: "Directed",
  Writing: "Written",
  Production: "Produced",
  Camera: "Shot",
  Editing: "Edited",
  Sound: "Music and sound",
  Art: "Designed",
  "Costume & Make-Up": "Costume and make-up",
  "Visual Effects": "Visual effects",
};

/* Jobs that aren't work on the film. */
const IGNORED_JOBS = new Set(["Thanks", "In Memory Of"]);

const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const isReleased = (film) => Boolean(film.release_date) && film.release_date <= iso(new Date());

/** Playing themselves, or appearing in footage of something else. */
const isAppearance = (credit) =>
  /\b(self|himself|herself|themselves)\b|archive|archival/i.test(credit.character ?? "") ||
  (!credit.character && (credit.genre_ids ?? []).includes(DOCUMENTARY));

/** One entry per film, keeping every role played on it. */
function dedupe(credits, roleOf) {
  const byId = new Map();
  for (const credit of credits) {
    const role = roleOf(credit);
    const existing = byId.get(credit.id);
    if (!existing) byId.set(credit.id, { ...credit, roles: role ? [role] : [] });
    else if (role && !existing.roles.includes(role)) existing.roles.push(role);
  }
  return [...byId.values()];
}

/**
 * Tabs for the filmography, the person's main work first:
 *   [{ key, label, films }]
 * Upcoming gathers every unreleased film; Appearances sits last.
 */
export function buildFilmography(credits, knownFor = ACTING) {
  const cast = credits?.cast ?? [];
  const crew = (credits?.crew ?? []).filter((credit) => !IGNORED_JOBS.has(credit.job));

  const character = (credit) => credit.character;
  const job = (credit) => credit.job;

  const roles = cast.filter((credit) => !isAppearance(credit));
  const appearances = cast.filter(isAppearance);

  const departments = new Map([[ACTING, dedupe(roles, character)]]);
  for (const name of new Set(crew.map((credit) => credit.department))) {
    departments.set(name, dedupe(crew.filter((credit) => credit.department === name), job));
  }

  const tabs = [...departments]
    .map(([key, films]) => ({ key, label: DEPARTMENT_LABELS[key] ?? key, films: films.filter(isReleased) }))
    .filter((tab) => tab.films.length > 0)
    .sort((a, b) => (b.key === knownFor) - (a.key === knownFor) || b.films.length - a.films.length);

  const upcoming = dedupe(
    [...roles, ...crew].filter((credit) => !isReleased(credit)),
    (credit) => credit.character ?? credit.job
  );
  const appearanceFilms = dedupe(appearances, character).filter(isReleased);

  // Acting as a side job reads better as "Acted in" than "Films".
  const named = tabs.map((tab, index) => (tab.key === ACTING && index > 0 ? { ...tab, label: "Acted in" } : tab));

  return [
    ...named.slice(0, 1),
    ...(upcoming.length ? [{ key: "upcoming", label: "Upcoming", films: upcoming }] : []),
    ...named.slice(1),
    ...(appearanceFilms.length ? [{ key: "appearances", label: "Appearances", films: appearanceFilms }] : []),
  ];
}

const byDate = (a, b) => (a.release_date || "9999").localeCompare(b.release_date || "9999");

/* A film a handful of people gave 10/10 shouldn't lead the list. */
const rankable = (film) => film.vote_count >= MIN_VOTES_TO_RANK;

export const SORTS = {
  newest: { label: "Newest first", compare: (a, b) => byDate(b, a), byDecade: true },
  oldest: { label: "Oldest first", compare: byDate, byDecade: true },
  rating: {
    label: "Highest rated",
    title: "Highest rated",
    compare: (a, b) => rankable(b) - rankable(a) || b.vote_average - a.vote_average,
  },
  popular: {
    label: "Most popular",
    title: "Most popular",
    compare: (a, b) => (b.vote_count || 0) - (a.vote_count || 0),
  },
};

/** Sorted films as consecutive bands: one per decade, or one for a ranking. */
export function toBands(films, sortKey, fallbackTitle) {
  const sort = SORTS[sortKey];
  const sorted = [...films].sort(sort.compare);
  if (!sort.byDecade) return [{ title: sort.title, films: sorted }];

  const bands = new Map();
  for (const film of sorted) {
    const title = film.release_date ? `${film.release_date.slice(0, 3)}0s` : fallbackTitle;
    if (!bands.has(title)) bands.set(title, []);
    bands.get(title).push(film);
  }
  return [...bands].map(([title, list]) => ({ title, films: list }));
}

/** The films a person is best known for, judged by how many people rated them. */
export const bestKnown = (films, count) =>
  [...films].sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0)).slice(0, count);

/* Jobs worth counting as having worked together. */
const COLLABORATOR_JOBS = {
  Director: "Director",
  "Director of Photography": "Cinematography",
  Editor: "Editor",
  "Original Music Composer": "Music",
  Screenplay: "Writer",
  Writer: "Writer",
  Producer: "Producer",
};
const CAST_DEPTH = 15;
const MIN_FILMS_TOGETHER = 2;

/** People who recur across these films' credits, most often first. */
export function collaborators(creditsList, personId, count) {
  const people = new Map();
  for (const credits of creditsList) {
    const seen = new Map();
    for (const member of (credits?.cast ?? []).slice(0, CAST_DEPTH)) seen.set(member.id, { member, job: "Actor" });
    for (const member of credits?.crew ?? []) {
      const job = COLLABORATOR_JOBS[member.job];
      if (job && !seen.has(member.id)) seen.set(member.id, { member, job });
    }
    seen.delete(personId);
    for (const [id, { member, job }] of seen) {
      const entry = people.get(id) ?? { id, name: member.name, profile_path: member.profile_path, films: 0, jobs: new Map() };
      entry.films += 1;
      entry.jobs.set(job, (entry.jobs.get(job) ?? 0) + 1);
      people.set(id, entry);
    }
  }

  return [...people.values()]
    .filter((person) => person.films >= MIN_FILMS_TOGETHER && person.profile_path)
    .sort((a, b) => b.films - a.films)
    .slice(0, count)
    .map((person) => ({
      id: person.id,
      name: person.name,
      profile_path: person.profile_path,
      detail: `${[...person.jobs].sort((a, b) => b[1] - a[1])[0][0]}, ${person.films} films`,
    }));
}
