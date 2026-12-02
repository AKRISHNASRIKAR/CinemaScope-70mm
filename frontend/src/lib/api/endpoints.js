// TMDB paths used in more than one place. Sharing the string means SWR
// dedupes the request across sections.

const RELEASE_TYPE_THEATRICAL = "2%7C3"; // theatrical or digital; %7C is `|`, TMDB's OR

export const iso = (date) => date.toISOString().slice(0, 10);

const shift = (days = 0, months = 0) => {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  date.setDate(date.getDate() + days);
  return iso(date);
};

/** US theatrical releases over the next eight months, most popular first. */
export const comingSoonEndpoint = () =>
  `/discover/movie?sort_by=popularity.desc&region=US&with_release_type=${RELEASE_TYPE_THEATRICAL}` +
  `&primary_release_date.gte=${iso(new Date())}&primary_release_date.lte=${shift(0, 8)}`;

/** Releases between two dates (inclusive), most popular first. */
export const releasesBetween = (from, to, page = 1) =>
  `/discover/movie?sort_by=popularity.desc&region=US&with_release_type=${RELEASE_TYPE_THEATRICAL}` +
  `&primary_release_date.gte=${from}&primary_release_date.lte=${to}&page=${page}`;

/** Films that opened in the last month, optionally in one genre, most watched first. */
export const inTheatersEndpoint = (genreId, page = 1) =>
  `/discover/movie?sort_by=popularity.desc&include_adult=false&with_release_type=${RELEASE_TYPE_THEATRICAL}` +
  `&primary_release_date.gte=${shift(0, -1)}&primary_release_date.lte=${iso(new Date())}` +
  `${genreId ? `&with_genres=${genreId}` : ""}&page=${page}`;

/** A genre's most watched films right now. */
export const genrePopularEndpoint = (genreId) => `/discover/movie?with_genres=${genreId}&include_adult=false&sort_by=popularity.desc`;
