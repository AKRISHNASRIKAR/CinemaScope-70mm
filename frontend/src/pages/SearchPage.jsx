import { Suspense, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import useSWR from "swr";
import { CloseRoundedIcon, SearchRoundedIcon, StarRoundedIcon } from "@/components/ui/icons";

import SnowCap from "@/components/festive/SnowCap";
import StringLights from "@/components/festive/StringLights";
import Footer from "@/components/layout/Footer";
import FilmStillCard from "@/components/sections/FilmStillCard";
import SEO from "@/components/seo/SEO";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import LazyImage from "@/components/ui/LazyImage";
import LiquidGlow from "@/components/ui/LiquidGlow";
import Pagination from "@/components/ui/Pagination";
import { StillGridSkeleton } from "@/components/ui/Skeletons";
import TitleLogo from "@/components/ui/TitleLogo";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useFestive } from "@/hooks/useFestive";
import { useFilmImages } from "@/hooks/useFilmImages";
import { useSession } from "@/hooks/useSession";
import { useWatchlist } from "@/hooks/useWatchlist";
import { fetcher, parallelFetcher } from "@/lib/api/fetcher";
import { forgetSearch, recentSearches, rememberSearch } from "@/lib/utils/recentSearches";
import { onFocusSearch } from "@/lib/utils/searchFocus";
import { backdropUrl, posterUrl, profileUrl } from "@/lib/utils/tmdbImage";

const TABS = [
  { key: "all", label: "All" },
  { key: "films", label: "Films" },
  { key: "people", label: "People" },
];

const q = (term) => encodeURIComponent(term);
const movieSearch = (term, page = 1) => `/search/movie?query=${q(term)}&include_adult=false&page=${page}`;
const personSearch = (term, page = 1) => `/search/person?query=${q(term)}&include_adult=false&page=${page}`;
const multiSearch = (term) => `/search/multi?query=${q(term)}&include_adult=false&page=1`;
const year = (date) => date?.slice(0, 4);
const runtime = (minutes) => (minutes ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : null);
const initials = (name) => name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("");
const count = (n) => (n ?? 0).toLocaleString("en-US");

const sectionHeading = { fontSize: "clamp(1.5rem, 2.4vw, 1.9rem)", letterSpacing: "-0.035em" };

const Pill = ({ isActive, children, ...rest }) => (
  <button
    type="button"
    className={`inline-flex items-center rounded-full font-body transition-colors duration-fast cursor-pointer focus-ring ${
      isActive ? "bg-white font-semibold text-black" : "bg-white/[0.07] font-medium text-white/90 hover:bg-white/15"
    }`}
    style={{ gap: "0.4rem", padding: "0.45rem 1rem", fontSize: "0.85rem" }}
    {...rest}
  >
    {children}
  </button>
);

/* ── Top result: a film ─────────────────────────────────────────── */
const FilmTopResult = ({ film }) => {
  const { data } = useSWR([`/movie/${film.id}`, `/movie/${film.id}/credits`], parallelFetcher);
  const [details, credits] = data ?? [];
  const { logo, isLoading } = useFilmImages(film, { logoOnly: true });
  const { isAuthenticated } = useSession();
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist({ enabled: isAuthenticated });
  const saved = isAuthenticated && isInWatchlist?.(film.id);
  const director = credits?.crew?.find((person) => person.job === "Director")?.name;
  const meta = [year(film.release_date), director, runtime(details?.runtime), details?.genres?.slice(0, 2).map((genre) => genre.name).join(", ")].filter(Boolean);
  const toggle = () =>
    saved ? removeFromWatchlist(film.id) : addToWatchlist({ tmdb_id: film.id, title: film.title, poster_path: film.poster_path });

  return (
    <article className={`search-top relative isolate overflow-hidden rounded-card bg-surface ${film.backdrop_path ? "" : "is-plain"}`}>
      {film.backdrop_path && (
        <img src={backdropUrl(film.backdrop_path, "w1280")} alt="" className="search-top-art" {...{ fetchpriority: "high" }} />
      )}
      <div className="search-top-shade" aria-hidden />
      <div className="search-top-body">
        <Link to={`/film/${film.id}`} className="block rounded-sm focus-ring" style={{ width: "min(100%, 24rem)" }} aria-label={film.title}>
          <TitleLogo key={film.id} title={film.title} logo={logo} isLoading={isLoading} align="left" maxWidth="100%" maxHeight="clamp(4rem, 8vw, 7rem)" scale="clamp(10rem, 16vw, 15rem)" fallbackSize="clamp(1.8rem, 3.4vw, 2.75rem)" />
        </Link>
        <p className="font-body text-white/90" style={{ fontSize: "0.9rem", marginTop: "1rem" }}>{meta.join("  ·  ")}</p>
        {film.vote_count > 0 && (
          <p className="inline-flex items-center font-body font-semibold text-gold" style={{ gap: "0.15rem", fontSize: "0.95rem", marginTop: "0.4rem" }}>
            <StarRoundedIcon style={{ fontSize: "1.1rem" }} />
            {film.vote_average.toFixed(1)}
          </p>
        )}
        {film.overview && (
          <p className="font-body text-white/85 line-clamp-3" style={{ fontSize: "0.95rem", lineHeight: 1.55, marginTop: "0.75rem", maxWidth: "34rem" }}>
            {film.overview}
          </p>
        )}
        <div className="flex flex-wrap" style={{ gap: "0.6rem", marginTop: "1.4rem" }}>
          <Link to={`/film/${film.id}`} className="rounded-full bg-white font-body font-semibold text-black transition-colors duration-fast hover:bg-white/85 focus-ring" style={{ padding: "0.6rem 1.25rem", fontSize: "0.875rem" }}>
            View film
          </Link>
          {isAuthenticated && (
            <button type="button" onClick={toggle} aria-pressed={saved} className="rounded-full border border-white/20 bg-black/35 font-body font-semibold text-white backdrop-blur-md transition-colors duration-fast hover:bg-black/55 cursor-pointer focus-ring" style={{ padding: "0.6rem 1.25rem", fontSize: "0.875rem" }}>
              {saved ? "✓ In your watchlist" : "+ Watchlist"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

/* ── Top result: a person ───────────────────────────────────────── */
const PersonTopResult = ({ person }) => {
  const known = (person.known_for ?? []).filter((item) => item.media_type === "movie" && item.backdrop_path).slice(0, 4);
  return (
    <article className="search-person relative isolate overflow-hidden rounded-card border border-white/10 bg-white/[0.04]">
      <Link to={`/person/${person.id}`} className="search-person-photo media-fill block rounded-card bg-white/10 focus-ring" aria-label={person.name}>
        {person.profile_path ? (
          <LazyImage src={profileUrl(person.profile_path, "h632")} alt="" fallbackType="person" eager className="h-full w-full object-cover" />
        ) : (
          <span className="flex items-center justify-center font-wordmark font-black text-white/40" style={{ fontSize: "3rem" }}>{initials(person.name)}</span>
        )}
      </Link>
      <div className="min-w-0">
        <h2 className="font-wordmark font-black uppercase text-white" style={{ fontSize: "clamp(1.9rem, 3.6vw, 2.9rem)", letterSpacing: "-0.045em", lineHeight: 0.95 }}>{person.name}</h2>
        <p className="font-body text-white/80" style={{ fontSize: "0.9rem", marginTop: "0.5rem" }}>{person.known_for_department}</p>
        {known.length > 0 && (
          <>
            <p className="font-body font-semibold text-white/65" style={{ fontSize: "0.8rem", marginTop: "1.5rem", marginBottom: "0.6rem" }}>Known for</p>
            <ul className="search-known">
              {known.map((film) => (
                <li key={film.id}>
                  <Link to={`/film/${film.id}`} className="group block rounded-card focus-ring">
                    <span className="media-fill block rounded-card bg-white/10" style={{ aspectRatio: "16 / 9" }}>
                      <LazyImage src={backdropUrl(film.backdrop_path, "w300")} alt="" fallbackType="backdrop" className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-[1.05]" />
                    </span>
                    <span className="block truncate font-body font-medium text-white/90" style={{ fontSize: "0.8rem", marginTop: "0.4rem" }}>{film.title}</span>
                    <span className="block font-body text-white/55" style={{ fontSize: "0.75rem" }}>{year(film.release_date)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <Link to={`/person/${person.id}`} className="inline-block rounded-full bg-white font-body font-semibold text-black transition-colors duration-fast hover:bg-white/85 focus-ring" style={{ padding: "0.6rem 1.25rem", fontSize: "0.875rem", marginTop: "1.5rem" }}>
          View profile
        </Link>
      </div>
    </article>
  );
};

const PersonTile = ({ person, size = "4.5rem" }) => (
  <Link to={`/person/${person.id}`} className="group flex items-center rounded-card focus-ring" style={{ gap: "0.85rem" }}>
    <span className="media-fill block flex-shrink-0 rounded-full bg-white/10" style={{ width: size, height: size }}>
      {person.profile_path ? (
        <LazyImage src={profileUrl(person.profile_path, "w185")} alt="" fallbackType="person" className="h-full w-full object-cover" />
      ) : (
        <span className="flex items-center justify-center font-wordmark font-black text-white/45" style={{ fontSize: `calc(${size} * 0.32)` }}>{initials(person.name)}</span>
      )}
    </span>
    <span className="min-w-0">
      <span className="block truncate font-body font-semibold text-white group-hover:text-gold" style={{ fontSize: "0.92rem" }}>{person.name}</span>
      <span className="block truncate font-body text-white/60" style={{ fontSize: "0.78rem" }}>{person.known_for_department}</span>
    </span>
  </Link>
);

const SectionHead = ({ title, total, onAll, allLabel }) => (
  <div className="flex items-baseline justify-between" style={{ gap: "1rem", marginBottom: "1.25rem" }}>
    <h2 className="font-wordmark font-black text-white" style={sectionHeading}>
      {title} <span className="font-body font-normal text-white/50" style={{ fontSize: "0.9rem", letterSpacing: 0 }}>{count(total)}</span>
    </h2>
    {onAll && (
      <button type="button" onClick={onAll} className="rounded-full bg-white/10 font-body font-semibold text-white transition-colors duration-fast hover:bg-white/20 cursor-pointer focus-ring" style={{ padding: "0.45rem 1rem", fontSize: "0.82rem" }}>
        {allLabel}
      </button>
    )}
  </div>
);

/* ── All: top result, then films, then people ───────────────────── */
const AllResults = ({ term, onTab }) => {
  const { data } = useSWR([multiSearch(term), movieSearch(term), personSearch(term)], parallelFetcher, { suspense: true });
  const [multi, movies, people] = data;
  const top = (multi?.results ?? []).find((item) => item.media_type === "movie" || item.media_type === "person");
  const films = (movies?.results ?? []).filter((film) => film.id !== top?.id);
  const withArt = films.filter((film) => film.backdrop_path).slice(0, 3);
  // With no stills to show, the list has the whole row, so it can run longer.
  const more = films.filter((film) => !withArt.includes(film)).slice(0, withArt.length ? 6 : 9);
  const persons = (people?.results ?? []).filter((person) => person.id !== top?.id).slice(0, 8);

  const peopleSection = persons.length > 0 && (

        <section aria-label="People">
          <SectionHead title="People" total={people.total_results} onAll={() => onTab("people")} allLabel="All people" />
          {top?.media_type === "person" ? (
            /* A person leads: the other people get the same weight, as photo cards. */
            <ul className="search-people-cards">
              {persons.filter((person) => person.profile_path).slice(0, 5).map((person) => (
                <li key={person.id} className="min-w-0">
                  <Link to={`/person/${person.id}`} className="group relative block overflow-hidden rounded-card bg-white/10 focus-ring" style={{ aspectRatio: "4 / 5" }}>
                    <LazyImage src={profileUrl(person.profile_path, "h632")} alt="" fallbackType="person" className="absolute inset-0 h-full w-full object-cover transition-transform duration-slow group-hover:scale-[1.04]" />
                    <span aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 55%, rgba(0,0,0,0.85) 100%)" }} />
                    <span className="absolute inset-x-0 bottom-0" style={{ padding: "0.85rem 0.9rem" }}>
                      <span className="block truncate font-body font-semibold text-white" style={{ fontSize: "0.95rem" }}>{person.name}</span>
                      <span className="block truncate font-body text-white/80" style={{ fontSize: "0.78rem" }}>{person.known_for_department}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="search-people">
              {persons.map((person) => (
                <li key={person.id} className="min-w-0"><PersonTile person={person} /></li>
              ))}
            </ul>
          )}
        </section>
  );

  if (!top && !films.length && !persons.length) {
    return (
      <p className="font-body text-white/75" style={{ fontSize: "1.05rem", padding: "3rem 0" }}>
        No films or people match “{term}”. Check the spelling, or try fewer words.
      </p>
    );
  }

  return (
    <div className="flex flex-col" style={{ gap: "clamp(2.5rem, 5vw, 3.75rem)" }}>
      {top && (
        <section aria-label="Top result">
          <p className="font-body font-semibold text-white/60" style={{ fontSize: "0.8rem", marginBottom: "0.75rem" }}>Top result</p>
          {top.media_type === "movie" ? <FilmTopResult film={top} /> : <PersonTopResult person={top} />}
        </section>
      )}

      {top?.media_type === "person" && peopleSection}

      {films.length > 0 && (
        <section aria-label="Films">
          <SectionHead title="Films" total={movies.total_results} onAll={() => onTab("films")} allLabel="All films" />
          <div className={`search-films ${withArt.length ? "" : "is-list-only"}`}>
            <div className="search-films-cards">
              {withArt.map((film) => (
                <FilmStillCard key={film.id} film={film} />
              ))}
            </div>
            {more.length > 0 && (
              <div>
                <p className="font-body font-semibold text-white/60" style={{ fontSize: "0.8rem", marginBottom: "0.4rem" }}>More matches</p>
                <ul>
                  {more.map((film) => (
                    <li key={film.id} className="border-b border-white/[0.07]">
                      <Link to={`/film/${film.id}`} className="flex items-baseline justify-between rounded-sm font-body hover:text-gold focus-ring" style={{ gap: "1rem", padding: "0.6rem 0", fontSize: "0.9rem" }}>
                        <span className="truncate">{film.title}</span>
                        <span className="flex-shrink-0 text-white/50" style={{ fontSize: "0.82rem" }}>{year(film.release_date)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {top?.media_type !== "person" && peopleSection}

      <p className="font-body text-white/45" style={{ fontSize: "0.78rem" }}>TV shows are left out: CinemaScope is films only.</p>
    </div>
  );
};

/* ── Films or people, a page at a time ──────────────────────────── */
const ListResults = ({ term, type, page, onPage }) => {
  const { data } = useSWR(type === "films" ? movieSearch(term, page) : personSearch(term, page), fetcher, { suspense: true });
  const results = data?.results ?? [];
  if (!results.length) return <p className="font-body text-white/75" style={{ fontSize: "1.05rem", padding: "3rem 0" }}>No {type} match “{term}”.</p>;
  return (
    <>
      {type === "films" ? (
        <div className="band-grid" style={{ padding: 0 }}>
          {results.map((film) => <FilmStillCard key={film.id} film={film} />)}
        </div>
      ) : (
        <ul className="search-people">
          {results.map((person) => <li key={person.id} className="min-w-0"><PersonTile person={person} /></li>)}
        </ul>
      )}
      <div style={{ marginTop: "clamp(2rem, 3.5vw, 2.75rem)" }}>
        <Pagination page={page} totalPages={data?.total_pages ?? 1} onChange={onPage} label={`Pages of ${type}`} />
      </div>
    </>
  );
};

/* Counts for the tabs; they appear once known. */
const TabCounts = ({ term, children }) => {
  const { data } = useSWR(term ? [movieSearch(term), personSearch(term)] : null, parallelFetcher);
  return children(data ? { films: data[0]?.total_results, people: data[1]?.total_results } : {});
};

/* ── While results load: the same shapes as the results ─────────── */
const Bar = ({ width, height = "0.8rem", style }) => (
  <span className="skeleton block rounded" style={{ width, height, ...style }} />
);

const PeopleSkeleton = ({ count }) => (
  <div className="search-people">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex items-center" style={{ gap: "0.85rem" }}>
        <span className="skeleton block flex-shrink-0 rounded-full" style={{ width: "4.5rem", height: "4.5rem" }} />
        <span className="flex-1">
          <Bar width="70%" />
          <Bar width="40%" height="0.7rem" style={{ marginTop: "0.45rem" }} />
        </span>
      </div>
    ))}
  </div>
);

const AllResultsSkeleton = () => (
  <div className="flex flex-col" style={{ gap: "clamp(2.5rem, 5vw, 3.75rem)" }} aria-hidden>
    <section>
      <Bar width="4.5rem" style={{ marginBottom: "0.75rem" }} />
      <div className="skeleton rounded-card" style={{ minHeight: "clamp(16rem, 36vw, 30rem)" }} />
    </section>
    <section>
      <Bar width="7rem" height="1.6rem" style={{ marginBottom: "1.25rem" }} />
      <div className="search-films">
        <div className="search-films-cards">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i}>
              <span className="skeleton block rounded-card" style={{ aspectRatio: "16 / 9" }} />
              <Bar width="65%" style={{ marginTop: "0.75rem" }} />
              <Bar width="40%" height="0.7rem" style={{ marginTop: "0.45rem" }} />
            </div>
          ))}
        </div>
        <div>
          <Bar width="6rem" style={{ marginBottom: "0.9rem" }} />
          {Array.from({ length: 6 }, (_, i) => (
            <Bar key={i} width={`${85 - (i % 3) * 15}%`} style={{ margin: "0 0 1.15rem" }} />
          ))}
        </div>
      </div>
    </section>
    <section>
      <Bar width="7rem" height="1.6rem" style={{ marginBottom: "1.25rem" }} />
      <PeopleSkeleton count={4} />
    </section>
  </div>
);

const resultsSkeleton = (type) =>
  type === "all" ? <AllResultsSkeleton /> : type === "people" ? <div aria-hidden><PeopleSkeleton count={12} /></div> : <StillGridSkeleton count={20} />;

/* ── Before searching: recent searches, then what's trending ────── */
const RecentSearches = ({ terms, onPick, onForget }) =>
  terms.length > 0 && (
    <section aria-label="Recent searches" className="search-recent">
      <ul className="flex flex-wrap justify-center" style={{ gap: "0.5rem" }}>
        {terms.map((term) => (
          <li key={term} className="search-chip flex items-center rounded-full">
            <button type="button" onClick={() => onPick(term)} className="truncate rounded-full font-body font-medium text-white/90 hover:text-white cursor-pointer focus-ring" style={{ padding: "0.4rem 0.2rem 0.4rem 0.9rem", fontSize: "0.82rem", maxWidth: "16rem" }}>
              {term}
            </button>
            <button type="button" onClick={() => onForget(term)} aria-label={`Remove ${term} from recent searches`} className="flex items-center justify-center rounded-full text-white/50 hover:text-white cursor-pointer focus-ring" style={{ width: "1.9rem", height: "1.9rem" }}>
              <CloseRoundedIcon style={{ fontSize: "0.95rem" }} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

const TrendingToday = () => {
  const { data } = useSWR("/trending/movie/day", fetcher, { suspense: true });
  const films = (data?.results ?? []).filter((film) => film.poster_path).slice(0, 15);
  if (!films.length) return null;
  return (
    <section aria-labelledby="trending-today">
      <h2 id="trending-today" className="text-center font-wordmark font-black text-white" style={{ ...sectionHeading, marginBottom: "clamp(1.25rem, 2.5vw, 1.75rem)" }}>
        Trending today
      </h2>
      <ul className="search-trending">
        {films.map((film) => (
          <li key={film.id} className="min-w-0">
            <Link to={`/film/${film.id}`} className="group block rounded-card focus-ring">
              <span className="media-fill block overflow-hidden rounded-card bg-white/10" style={{ aspectRatio: "2 / 3" }}>
                <LazyImage src={posterUrl(film.poster_path, "w342")} alt="" fallbackType="poster" className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-[1.04]" />
              </span>
              <span className="block truncate font-body font-semibold text-white/90 group-hover:text-white" style={{ fontSize: "0.88rem", marginTop: "0.6rem" }}>{film.title}</span>
              <span className="block font-body text-white/55" style={{ fontSize: "0.78rem" }}>{year(film.release_date)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

/* ── Page ───────────────────────────────────────────────────────── */
const SearchPage = () => {
  const { query: routeQuery } = useParams();
  const [params, setParams] = useSearchParams();
  const inputRef = useRef(null);
  const term = (routeQuery?.replace(/-/g, " ") || params.get("q") || "").trim();
  const type = TABS.some((tab) => tab.key === params.get("type")) ? params.get("type") : "all";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [input, setInput] = useState(term);
  const debounced = useDebouncedValue(input, 400);
  const festive = useFestive();
  const [recent, setRecent] = useState(recentSearches);

  // The navbar's search icon, pressed on this page: back to the bar, cursor at the end.
  useEffect(
    () =>
      onFocusSearch(() => {
        const field = inputRef.current;
        if (!field) return;
        window.scrollTo({ top: 0, behavior: "smooth" });
        field.focus({ preventScroll: true });
        field.setSelectionRange(field.value.length, field.value.length);
      }),
    []
  );

  // A search arriving from elsewhere (the navbar, a link) counts as made.
  useEffect(() => {
    if (term) setRecent(rememberSearch(term));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (changes, { replace = false } = {}) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value && !(key === "type" && value === "all") && !(key === "page" && value === 1)) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace });
  };

  // Typing searches as you go; each pause replaces the URL rather than adding history.
  useEffect(() => {
    const next = debounced.trim();
    if (next !== term) update({ q: next, page: 1 }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const submit = (event) => {
    event.preventDefault();
    update({ q: input.trim(), page: 1 });
    setRecent(rememberSearch(input));
  };
  const pickRecent = (recentTerm) => {
    setInput(recentTerm);
    update({ q: recentTerm, page: 1, type: "all" });
    setRecent(rememberSearch(recentTerm));
  };
  // Typing alone doesn't remember a search; opening one of its results does.
  const onResultClick = (event) => {
    if (event.target.closest("a")) setRecent(rememberSearch(term));
  };
  const clear = () => {
    setInput("");
    update({ q: "", page: 1, type: "all" }, { replace: true });
    inputRef.current?.focus();
  };
  const onTab = (key) => {
    update({ type: key, page: 1 });
    window.scrollTo({ top: 0 });
  };
  const onPage = (next) => {
    update({ page: next });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-base text-white">
      <SEO
        title={term ? `“${term}”` : "Search"}
        description={term ? `Films and people matching ${term} on CinemaScope.` : "Search CinemaScope for films and the people who make them."}
        canonicalPath={term ? `/search?q=${q(term)}` : "/search"}
        noIndex={Boolean(term)}
      />
      <LiquidGlow festive={festive} />
      <div className="page-container relative" style={{ paddingTop: "calc(var(--navbar-height, 4rem) + clamp(0.5rem, 1.5vw, 1.25rem))", paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
        <div className="search-head">
          {/* Only before a search: once there are results, they get the room. */}
          <h1 className={term ? "sr-only" : "text-center font-wordmark font-black text-white"} style={term ? undefined : { fontSize: "clamp(1.5rem, 2.8vw, 2.15rem)", letterSpacing: "-0.04em", lineHeight: 1.05 }}>
            {festive ? "Find a film for the holidays" : "Find tonight’s film"}
          </h1>
          <form role="search" onSubmit={submit} className="search-bar relative flex items-center">
            {festive && (
              <>
                <SnowCap />
                <StringLights />
              </>
            )}
            <SearchRoundedIcon className="pointer-events-none absolute z-[2] text-white/60" style={{ left: "1.3rem", fontSize: "1.4rem" }} />
            <input
              ref={inputRef}
              type="search"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => event.key === "Escape" && clear()}
              placeholder="Films, actors, directors"
              aria-label="Search films and people"
              autoFocus={!term}
              className="search-input w-full rounded-full font-body font-medium text-white outline-none placeholder:text-white/45"
            />
            {input && (
              <button type="button" onClick={clear} className="absolute z-[2] flex items-center rounded-full font-body font-semibold text-white/70 hover:text-white cursor-pointer focus-ring" style={{ right: "0.9rem", gap: "0.25rem", padding: "0.4rem 0.6rem", fontSize: "0.82rem" }}>
                <CloseRoundedIcon style={{ fontSize: "1.1rem" }} />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </form>
          {!term && <RecentSearches terms={recent} onPick={pickRecent} onForget={(item) => setRecent(forgetSearch(item))} />}
        </div>

        {term ? (
          <>
            <TabCounts term={term}>
              {(counts) => (
                <div role="tablist" aria-label="Show" className="flex flex-wrap" style={{ gap: "0.5rem", margin: "clamp(2rem, 4vw, 3rem) 0 clamp(1.75rem, 3vw, 2.5rem)" }}>
                  {TABS.map((tab) => {
                    const total = tab.key === "all" ? (counts.films != null ? counts.films + counts.people : null) : counts[tab.key];
                    return (
                      <Pill key={tab.key} role="tab" aria-selected={type === tab.key} isActive={type === tab.key} onClick={() => onTab(tab.key)}>
                        {tab.label}
                        {total != null && <span className={type === tab.key ? "text-black/55" : "text-white/50"}>{count(total)}</span>}
                      </Pill>
                    );
                  })}
                </div>
              )}
            </TabCounts>
            <ErrorBoundary key={`${term}-${type}-${page}`}>
              <Suspense fallback={resultsSkeleton(type)}>
                <div onClickCapture={onResultClick}>
                  {type === "all" ? <AllResults term={term} onTab={onTab} /> : <ListResults term={term} type={type} page={page} onPage={onPage} />}
                </div>
              </Suspense>
            </ErrorBoundary>
          </>
        ) : (
          <div style={{ marginTop: "clamp(2rem, 4vw, 3rem)" }}>
            <ErrorBoundary>
              <Suspense fallback={<div className="search-trending" aria-hidden>{Array.from({ length: 10 }, (_, i) => <span key={i} className="skeleton block rounded-card" style={{ aspectRatio: "2 / 3" }} />)}</div>}>
                <TrendingToday />
              </Suspense>
            </ErrorBoundary>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default SearchPage;
