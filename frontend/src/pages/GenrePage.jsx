import { Suspense, useCallback, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import useSWR from "swr";
import StarRoundedIcon from "@mui/icons-material/StarRounded";

import Footer from "@/components/layout/Footer";
import FilmBento from "@/components/sections/FilmBento";
import FilmStillCard from "@/components/sections/FilmStillCard";
import SEO from "@/components/seo/SEO";
import BackButton from "@/components/ui/BackButton";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { useSession } from "@/hooks/useSession";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { fetcher } from "@/lib/api/fetcher";
import { GENRE_MAP } from "@/lib/constants";
import { monthDay } from "@/lib/utils/formatDate";
import { backdropUrl } from "@/lib/utils/tmdbImage";

/* Every list goes through /discover/movie: TMDB's curated lists
   (/movie/now_playing, /movie/top_rated) ignore `with_genres`. */

const GENRES = Object.entries(GENRE_MAP)
  .filter(([id]) => id !== "10770") // TV Movie
  .map(([id, name]) => ({ id: Number(id), name }));

/* One line about each genre, under its name. */
const BLURBS = {
  28: "Chases, fights and the people who run toward trouble.",
  12: "Long journeys, strange places and what people find there.",
  16: "Drawn, modelled and moved one frame at a time.",
  35: "Films made to make you laugh.",
  80: "Crimes, the people who commit them and the people who chase them.",
  99: "Real people, real events, as they happened.",
  18: "People under pressure, choices that cost something.",
  10751: "Films the whole family can watch together.",
  14: "Magic, myths and worlds that never were.",
  36: "The past, told through the people who lived it.",
  27: "Films made to frighten you.",
  10402: "Stories told through music and the people who make it.",
  9648: "Puzzles, secrets and somebody who wants the truth.",
  10749: "Falling in love, and everything that gets in the way.",
  878: "Science, the future and what they do to us.",
  53: "Suspense that keeps tightening until the end.",
  10752: "Soldiers, civilians and the wars that changed them.",
  37: "The frontier, the law and those who live outside it.",
};

const iso = (date) => date.toISOString().slice(0, 10);
const today = () => iso(new Date());
const monthsAgo = (count) => {
  const date = new Date();
  date.setMonth(date.getMonth() - count);
  return iso(date);
};

/* Theatrical (2) or digital (3) release; %7C is an encoded `|`, TMDB's OR. */
const IN_THEATERS = `&with_release_type=2%7C3&primary_release_date.gte=${monthsAgo(1)}&primary_release_date.lte=${today()}`;
const RANKING_MIN_VOTES = 1000;
const RATED_MIN_VOTES = 300;

const SORTS = [
  { label: "Most watched", query: "sort_by=popularity.desc" },
  { label: "Highest rated", query: `sort_by=vote_average.desc&vote_count.gte=${RATED_MIN_VOTES}` },
  { label: "Newest", query: `sort_by=primary_release_date.desc&primary_release_date.lte=${today()}&vote_count.gte=20` },
  { label: "Oldest", query: "sort_by=primary_release_date.asc&vote_count.gte=20" },
];

const DECADES = [
  { label: "Any", query: "" },
  ...[2020, 2010, 2000, 1990, 1980, 1970, 1960].map((start) => ({
    label: `${start}s`,
    query: `&primary_release_date.gte=${start}-01-01&primary_release_date.lte=${start + 9}-12-31`,
  })),
  { label: "Before 1960", query: "&primary_release_date.lte=1959-12-31" },
];

const discover = (genreId, query) => `/discover/movie?with_genres=${genreId}&include_adult=false&${query}`;

const bandHeading = { fontSize: "clamp(1.9rem, 4vw, 3.4rem)", lineHeight: 0.95, letterSpacing: "-0.04em" };

/* ── Hero: four stills, the genre's name, and every other genre ─── */
const GenreHero = ({ genreId, name }) => {
  const { data } = useSWR(discover(genreId, "sort_by=popularity.desc"), fetcher, { suspense: true });
  const stills = (data?.results ?? []).filter((film) => film.backdrop_path).slice(0, 4);

  return (
    <header className="relative isolate overflow-hidden bg-base" style={{ minHeight: "clamp(26rem, 62svh, 38rem)" }}>
      <div className="absolute inset-0 -z-10 grid grid-cols-2 md:grid-cols-4" style={{ gap: "2px" }} aria-hidden>
        {stills.map((film, index) => (
          <img
            key={film.id}
            src={backdropUrl(film.backdrop_path, "w780")}
            alt=""
            className={`h-full w-full object-cover ${index > 1 ? "hidden md:block" : ""}`}
            {...(index < 2 ? { fetchpriority: "high" } : { loading: "lazy" })}
          />
        ))}
      </div>
      <div
        className="absolute inset-0 -z-10"
        style={{ background: "linear-gradient(to bottom, rgba(9,9,9,0.6) 0%, rgba(9,9,9,0.1) 25%, rgba(9,9,9,0.55) 62%, var(--color-base) 100%)" }}
        aria-hidden
      />
      <div
        className="page-container flex flex-col items-center justify-end text-center"
        style={{ minHeight: "inherit", paddingTop: "calc(var(--navbar-height, 4rem) + 2rem)", paddingBottom: "clamp(1.5rem, 3vw, 2.25rem)" }}
      >
        <h1 className="font-wordmark font-black uppercase text-white" style={{ fontSize: "clamp(3.25rem, 11vw, 10.5rem)", lineHeight: 0.85, letterSpacing: "-0.045em" }}>
          {name}
        </h1>
        {BLURBS[genreId] && (
          <p className="font-body text-white/85" style={{ fontSize: "clamp(0.95rem, 1.3vw, 1.125rem)", marginTop: "clamp(0.9rem, 1.6vw, 1.25rem)" }}>
            {BLURBS[genreId]}
          </p>
        )}
        <nav aria-label="Genres" className="w-full" style={{ marginTop: "clamp(1.25rem, 2.2vw, 1.75rem)" }}>
          <ul className="flex overflow-x-auto scrollbar-hide md:flex-wrap md:justify-center" style={{ gap: "0.5rem", paddingBottom: "0.25rem" }}>
            {GENRES.map((genre) => {
              const isActive = genre.id === genreId;
              return (
                <li key={genre.id} className="flex-shrink-0">
                  <Link
                    to={`/genre/${genre.id}`}
                    aria-current={isActive ? "page" : undefined}
                    className={`block rounded-full font-body transition-colors duration-fast focus-ring ${
                      isActive ? "bg-white font-semibold text-black" : "bg-white/[0.08] font-medium text-white/85 hover:bg-white/15 hover:text-white"
                    }`}
                    style={{ padding: "0.4rem 0.9rem", fontSize: "0.82rem", backdropFilter: "blur(12px)" }}
                  >
                    {genre.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
};

const HeroSkeleton = () => <div className="bg-base" style={{ minHeight: "clamp(26rem, 62svh, 38rem)" }} aria-hidden />;

/* ── In theaters now (cream): one film large, four beside it ──── */
const InTheaters = ({ genreId }) => {
  const { data } = useSWR(discover(genreId, `sort_by=popularity.desc${IN_THEATERS}`), fetcher, { suspense: true });
  const films = (data?.results ?? []).filter((film) => film.backdrop_path).slice(0, 5);
  if (!films.length) return null;

  return (
    <section aria-labelledby="genre-in-theaters-heading" className="band w-full bg-section-light text-ink" style={{ padding: "clamp(2.25rem, 4vw, 3.5rem) 0" }}>
      <div style={{ padding: "0 var(--band-gutter)" }}>
        <h2 id="genre-in-theaters-heading" className="font-wordmark font-black uppercase" style={bandHeading}>
          In theaters now
        </h2>
        <p className="font-body text-ink-muted" style={{ fontSize: "0.875rem", marginTop: "0.6rem", marginBottom: "clamp(1.5rem, 2.5vw, 2rem)" }}>
          Playing this month, most watched first
        </p>
        <FilmBento films={films} detailFor={(film) => `In cinemas since ${monthDay(film.release_date)}`} />
      </div>
    </section>
  );
};

/* ── Highest rated, a numbered top ten (dark) ──────────────────── */
const HighestRated = ({ genreId }) => {
  const { data } = useSWR(discover(genreId, `sort_by=vote_average.desc&vote_count.gte=${RANKING_MIN_VOTES}`), fetcher, { suspense: true });
  const films = (data?.results ?? []).slice(0, 10);
  if (!films.length) return null;

  return (
    <section aria-labelledby="genre-top-heading" className="band w-full bg-section-dark text-white" style={{ padding: "clamp(2.25rem, 4vw, 3.5rem) 0" }}>
      <div style={{ padding: "0 var(--band-gutter)" }}>
        <h2 id="genre-top-heading" className="font-wordmark font-black uppercase" style={bandHeading}>
          Highest rated
        </h2>
        <p className="font-body text-white/70" style={{ fontSize: "0.875rem", marginTop: "0.6rem" }}>
          By TMDB members’ average, among films with at least {RANKING_MIN_VOTES.toLocaleString("en-US")} ratings
        </p>
        <ol className="genre-ranking" style={{ marginTop: "clamp(1.5rem, 2.5vw, 2rem)" }}>
          {films.map((film, index) => (
            <li key={film.id}>
              <Link to={`/film/${film.id}`} className="group flex items-center rounded-card focus-ring" style={{ gap: "clamp(0.8rem, 1.5vw, 1.25rem)", padding: "0.6rem 0" }}>
                <span className="flex-shrink-0 text-right font-wordmark font-black text-white/25" style={{ width: "3.2rem", fontSize: "clamp(2rem, 3.2vw, 3rem)", letterSpacing: "-0.05em", lineHeight: 1 }} aria-hidden>
                  {index + 1}
                </span>
                <span className="block flex-shrink-0 overflow-hidden rounded-card bg-white/10" style={{ width: "clamp(6.5rem, 11vw, 9.5rem)", aspectRatio: "16 / 9" }}>
                  {film.backdrop_path && (
                    <img src={backdropUrl(film.backdrop_path, "w300")} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-[1.05]" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-body font-semibold group-hover:text-gold" style={{ fontSize: "clamp(0.95rem, 1.2vw, 1.05rem)" }}>
                    {film.title}
                  </span>
                  <span className="block font-body text-white/65" style={{ fontSize: "0.8rem", marginTop: "0.15rem" }}>
                    {film.release_date?.slice(0, 4)}
                  </span>
                </span>
                <span className="inline-flex flex-shrink-0 items-center font-body font-semibold text-gold" style={{ fontSize: "0.95rem", gap: "0.15rem" }}>
                  <StarRoundedIcon sx={{ fontSize: "1.1rem" }} />
                  {film.vote_average.toFixed(1)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

/* ── Every film in the genre (cream grid) ──────────────────────── */
const AllFilmsGrid = ({ genreId, sort, decade, isWatched }) => {
  const url = discover(genreId, `${sort.query}${decade.query}`);
  const { data } = useSWR(`${url}&page=1`, fetcher, { suspense: true });
  const [extra, setExtra] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const loadMore = useCallback(async () => {
    setLoading(true);
    try {
      const next = await fetcher(`${url}&page=${page + 1}`);
      setExtra((current) => [...current, ...(next?.results ?? [])]);
      setPage(page + 1);
    } finally {
      setLoading(false);
    }
  }, [page, url]);

  const films = useMemo(() => {
    const seen = new Set();
    return [...(data?.results ?? []), ...extra].filter((film) => !seen.has(film.id) && seen.add(film.id));
  }, [data, extra]);

  if (!films.length) {
    return <p className="font-body text-ink-muted" style={{ fontSize: "0.95rem" }}>No films match. Try another decade.</p>;
  }

  return (
    <>
      <div className="band-grid" style={{ padding: 0 }}>
        {films.map((film) => (
          <FilmStillCard key={film.id} film={film} tone="cream" watched={isWatched(film.id)} />
        ))}
      </div>
      {page < (data?.total_pages ?? 1) && (
        <div className="flex justify-center" style={{ marginTop: "clamp(1.75rem, 3vw, 2.5rem)" }}>
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            aria-busy={loading}
            className="rounded-full bg-ink font-body font-semibold text-white transition-opacity duration-fast hover:opacity-85 disabled:opacity-50 cursor-pointer focus-ring"
            style={{ padding: "0.75rem 1.75rem", fontSize: "0.875rem" }}
          >
            {loading ? "Loading…" : "Show 20 more"}
          </button>
        </div>
      )}
    </>
  );
};

const GridSkeleton = () => (
  <div className="band-grid" style={{ padding: 0 }} aria-hidden>
    {Array.from({ length: 8 }, (_, index) => (
      <div key={index} className="skeleton rounded-card" style={{ aspectRatio: "16 / 9", opacity: 0.5 }} />
    ))}
  </div>
);

const AllFilms = ({ genreId, name, isWatched }) => {
  const [sort, setSort] = useState(SORTS[0]);
  const [decade, setDecade] = useState(DECADES[0]);

  return (
    <section aria-labelledby="genre-all-heading" className="band w-full bg-section-light text-ink" style={{ padding: "clamp(2.25rem, 4vw, 3.5rem) 0" }}>
      <div style={{ padding: "0 var(--band-gutter)" }}>
        <h2 id="genre-all-heading" className="font-wordmark font-black uppercase" style={bandHeading}>
          Every {name.toLowerCase()} film
        </h2>
        <div className="flex flex-wrap items-center justify-between" style={{ gap: "0.75rem", margin: "clamp(1.1rem, 2vw, 1.5rem) 0 clamp(1.25rem, 2.2vw, 1.75rem)" }}>
          <div role="radiogroup" aria-label="Sort" className="flex flex-wrap rounded-full bg-black/[0.06]" style={{ padding: "0.25rem", gap: "0.2rem" }}>
            {SORTS.map((option) => {
              const isActive = option === sort;
              return (
                <button
                  key={option.label}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => setSort(option)}
                  className={`rounded-full font-body transition-colors duration-fast cursor-pointer focus-ring ${
                    isActive ? "bg-ink font-semibold text-white" : "font-medium text-ink/75 hover:text-ink"
                  }`}
                  style={{ padding: "0.45rem 1rem", fontSize: "0.82rem" }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <label className="flex items-center rounded-full border border-black/15 font-body" style={{ gap: "0.4rem", padding: "0.45rem 0.9rem", fontSize: "0.82rem" }}>
            <span className="text-ink-muted">Decade</span>
            <select
              value={decade.label}
              onChange={(event) => setDecade(DECADES.find((option) => option.label === event.target.value))}
              className="bg-transparent font-semibold text-ink outline-none cursor-pointer"
            >
              {DECADES.map((option) => (
                <option key={option.label}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>
        <ErrorBoundary>
          <Suspense fallback={<GridSkeleton />}>
            <AllFilmsGrid key={`${genreId}${sort.label}${decade.label}`} genreId={genreId} sort={sort} decade={decade} isWatched={isWatched} />
          </Suspense>
        </ErrorBoundary>
      </div>
    </section>
  );
};

/* ── Page ──────────────────────────────────────────────────────── */
const GenrePage = () => {
  const { id } = useParams();
  const genreId = Number.parseInt(id, 10);
  const name = GENRE_MAP[genreId] ?? "Genre";
  const { isAuthenticated } = useSession();
  const { history } = useWatchHistory({ enabled: isAuthenticated, limit: 100 });
  const watched = useMemo(() => new Set(history.map((item) => item.tmdb_id)), [history]);
  const isWatched = useCallback((filmId) => watched.has(filmId), [watched]);

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO
        title={`${name} Movies`}
        description={`Browse ${name.toLowerCase()} films on CinemaScope: what is in theaters now, the highest rated, and every ${name.toLowerCase()} film by popularity, rating or date.`}
        canonicalPath={`/genre/${genreId}`}
      />
      <BackButton fallbackRoute="/" />

      <ErrorBoundary>
        <Suspense fallback={<HeroSkeleton />}>
          <GenreHero key={genreId} genreId={genreId} name={name} />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary>
        <Suspense fallback={null}>
          <InTheaters genreId={genreId} />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary>
        <Suspense fallback={null}>
          <HighestRated genreId={genreId} />
        </Suspense>
      </ErrorBoundary>

      <AllFilms key={genreId} genreId={genreId} name={name} isWatched={isWatched} />

      <Footer />
    </div>
  );
};

export default GenrePage;
