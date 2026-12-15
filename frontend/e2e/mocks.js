// Network mocks for the smoke tests. Nothing leaves the machine: TMDB (through
// /api/tmdb), the hero-art list, Supabase, images and fonts are all answered
// here, and anything else outside localhost is refused.

const FILM = {
  id: 550,
  title: "Fight Club",
  original_title: "Fight Club",
  overview: "An insomniac office worker and a soap maker form an underground fight club.",
  release_date: "1999-10-15",
  runtime: 139,
  vote_average: 8.4,
  vote_count: 30000,
  popularity: 80,
  poster_path: "/poster.jpg",
  backdrop_path: "/backdrop.jpg",
  genre_ids: [18],
  genres: [{ id: 18, name: "Drama" }],
  original_language: "en",
  tagline: "Mischief. Mayhem. Soap.",
  status: "Released",
  media_type: "movie",
};

const PERSON = {
  id: 287,
  name: "Brad Pitt",
  known_for_department: "Acting",
  profile_path: "/person.jpg",
  biography: "An actor.",
  character: "Tyler Durden",
  job: "Director",
  department: "Directing",
  known_for: [FILM],
};

const page = (results) => ({ page: 1, total_pages: 1, total_results: results.length, results });

/** One answer per TMDB resource the app asks for. */
function tmdb(path) {
  if (/^\/search\/person/.test(path)) return page([PERSON]);
  if (/^\/(search|discover|trending)\//.test(path) || /^\/movie\/(popular|top_rated|upcoming|now_playing)$/.test(path)) {
    return page([FILM, { ...FILM, id: 680, title: "Pulp Fiction" }]);
  }
  if (/\/credits$/.test(path)) return { id: 550, cast: [PERSON], crew: [PERSON] };
  if (/\/movie_credits$/.test(path)) return { cast: [FILM], crew: [] };
  if (/\/release_dates$/.test(path)) {
    return { results: [{ iso_3166_1: "US", release_dates: [{ certification: "R", type: 3, release_date: "1999-10-15" }] }] };
  }
  if (/\/images$/.test(path)) return { backdrops: [], logos: [], posters: [] };
  if (/\/videos$/.test(path)) return { results: [] };
  if (/\/watch\/providers$/.test(path)) return { results: {} };
  if (/^\/watch\/providers\/movie/.test(path)) return { results: [] };
  if (/\/(similar|recommendations)$/.test(path)) return page([{ ...FILM, id: 680, title: "Pulp Fiction" }]);
  if (/^\/genre\//.test(path)) return { genres: [{ id: 18, name: "Drama" }] };
  if (/^\/person\/\d+$/.test(path)) return PERSON;
  if (/^\/movie\/\d+$/.test(path)) return FILM;
  return page([]);
}

// A 1×1 transparent PNG for every picture.
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

export async function mockNetwork(context) {
  await context.route(/^https?:\/\/(?!localhost)/, (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "image.tmdb.org" || url.hostname.endsWith("googleusercontent.com")) {
      return route.fulfill({ status: 200, contentType: "image/png", body: PIXEL });
    }
    if (url.hostname.endsWith(".supabase.co")) {
      // Signed out, with empty tables.
      return route.fulfill({ status: 200, contentType: "application/json", body: url.pathname.startsWith("/rest/") ? "[]" : "{}" });
    }
    return route.abort(); // fonts, analytics, anything else
  });

  await context.route("**/api/tmdb/**", (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api\/tmdb/, "");
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(tmdb(path)) });
  });

  await context.route("**/api/hero-art", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await context.route("**/api/client-error", (route) => route.fulfill({ status: 204 }));
}

export { FILM };
