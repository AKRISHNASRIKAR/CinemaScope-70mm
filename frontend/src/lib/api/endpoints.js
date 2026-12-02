// TMDB paths used in more than one place. Sharing the string means SWR
// dedupes the request across sections.

const RELEASE_TYPE_THEATRICAL = "2%7C3";

const iso = (date) => date.toISOString().slice(0, 10);

const monthsAhead = (count) => {
  const date = new Date();
  date.setMonth(date.getMonth() + count);
  return iso(date);
};

/** US theatrical releases over the next eight months, most popular first. */
export const comingSoonEndpoint = () =>
  `/discover/movie?sort_by=popularity.desc&region=US&with_release_type=${RELEASE_TYPE_THEATRICAL}` +
  `&primary_release_date.gte=${iso(new Date())}&primary_release_date.lte=${monthsAhead(8)}`;
