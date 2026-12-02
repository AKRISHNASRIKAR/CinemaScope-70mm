import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useSWR from "swr";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";

import Footer from "@/components/layout/Footer";
import SEO from "@/components/seo/SEO";
import BackButton from "@/components/ui/BackButton";
import TitleLogo from "@/components/ui/TitleLogo";
import { useFilmImages } from "@/hooks/useFilmImages";
import { useMovieSearch } from "@/hooks/useMovieSearch";
import { fetcher } from "@/lib/api/fetcher";
import { backdropUrl, posterUrl, profileUrl } from "@/lib/utils/tmdbImage";

const SHARED_SHOWN = 4;

const formatNumber = (value) => (value > 0 ? value.toLocaleString("en-US") : "—");
const formatMoney = (value) =>
  value > 0 ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumSignificantDigits: 3 }).format(value) : "—";
const formatRuntime = (minutes) => (minutes ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : "—");
const formatDate = (date) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
const formatYear = (date) => (date ? date.slice(0, 4) : "—");
const getTitle = (film) => film?.title || film?.name || "Untitled";
const directorsOf = (credits) => (credits?.crew ?? []).filter((person) => person.job === "Director");

/** "left", "right" or null when the larger number wins. */
const larger = (left, right) => (!(left > 0) || !(right > 0) || left === right ? null : left > right ? "left" : "right");

/* ── Verdict: one headline and a sentence, from the numbers ─────── */
const NUMBER_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const spell = (n) => NUMBER_WORDS[n] ?? String(n);

function verdict(a, b, creditsA, creditsB, shared) {
  const yearA = Number(a.release_date?.slice(0, 4));
  const yearB = Number(b.release_date?.slice(0, 4));
  const gap = Math.abs(yearA - yearB);
  const apart = !yearA || !yearB ? "" : gap === 0 ? `, both from ${yearA}` : `, ${spell(gap)} ${gap === 1 ? "year" : "years"} apart`;

  const directorsB = new Set(directorsOf(creditsB).map((person) => person.id));
  const sameDirector = directorsOf(creditsA).find((person) => directorsB.has(person.id));
  let headline;
  if (sameDirector) headline = `Same director${apart}.`;
  else if (shared.length) headline = `${shared[0].name} is in both${apart}.`;
  else if (yearA && yearB) headline = gap === 0 ? `Both from ${yearA}.` : `${gap} ${gap === 1 ? "year" : "years"} apart.`;
  else headline = `${getTitle(a)} and ${getTitle(b)}.`;

  /* Facts as [subject, clause], then clauses about the same film joined. */
  const facts = [];
  const runtimeGap = Math.abs((a.runtime ?? 0) - (b.runtime ?? 0));
  if (a.runtime && b.runtime && runtimeGap >= 5) facts.push([a.runtime > b.runtime ? a : b, `runs ${runtimeGap} minutes longer`]);
  if (a.revenue > 0 && b.revenue > 0) {
    const [more, less] = a.revenue > b.revenue ? [a, b] : [b, a];
    const ratio = more.revenue / less.revenue;
    if (ratio >= 2.5) facts.push([more, `has earned ${Math.round(ratio)} times as much`]);
    else if (ratio >= 1.8) facts.push([more, "has earned twice as much"]);
    else if (ratio >= 1.15) facts.push([more, "has earned more"]);
  }
  if (a.vote_count > 0 && b.vote_count > 0 && Math.abs(a.vote_average - b.vote_average) >= 0.1) {
    facts.push([a.vote_average > b.vote_average ? a : b, "rates higher"]);
  }

  const sentences = [];
  for (const [film, clause] of facts) {
    const last = sentences.at(-1);
    if (last?.film === film) last.clauses.push(clause);
    else sentences.push({ film, clauses: [clause] });
  }
  const detail = sentences.map(({ film, clauses }) => `${getTitle(film)} ${clauses.join(" and ")}.`).join(" ");
  return { headline, detail };
}

/* ── People who worked on both ─────────────────────────────────── */
function sharedPeople(creditsA, creditsB) {
  const collect = (credits) => {
    const people = new Map();
    for (const person of credits?.cast ?? []) {
      const entry = people.get(person.id) ?? { person, roles: [], order: Infinity, directs: false };
      entry.roles.push(person.character || "Cast");
      entry.order = Math.min(entry.order, person.order ?? 99);
      people.set(person.id, entry);
    }
    for (const person of credits?.crew ?? []) {
      const entry = people.get(person.id) ?? { person, roles: [], order: Infinity, directs: false };
      if (!entry.roles.includes(person.job)) entry.roles.push(person.job);
      entry.directs ||= person.job === "Director";
      people.set(person.id, entry);
    }
    return people;
  };
  /* Directing leads, so "Director, Writer" rather than "Producer, Writer". */
  const lead = (roles) => [...roles].sort((x, y) => (y === "Director") - (x === "Director"));
  const a = collect(creditsA);
  const b = collect(creditsB);
  const rank = (x, y) => (x.directs ? 0 : x.order < Infinity && y.order < Infinity ? 1 : 2);

  return [...a.entries()]
    .filter(([id]) => b.has(id))
    .map(([id, x]) => {
      const y = b.get(id);
      return {
        id,
        name: x.person.name,
        profile_path: x.person.profile_path ?? y.person.profile_path,
        rolesA: lead(x.roles).slice(0, 2).join(", "),
        rolesB: lead(y.roles).slice(0, 2).join(", "),
        rank: Math.min(rank(x, y), rank(y, x)),
        order: Math.min(x.order, y.order),
      };
    })
    .sort((x, y) => x.rank - y.rank || x.order - y.order || Boolean(y.profile_path) - Boolean(x.profile_path));
}
const FilmSearch = ({ onSelect, onCancel, placeholder = "Search for a film", autoFocus = false }) => {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const listboxId = useId();
  const { results, isLoading } = useMovieSearch(query, { limit: 7, delay: 280 });

  useEffect(() => {
    setActiveIndex(results.length ? 0 : -1);
  }, [results]);

  const pick = useCallback(
    (film) => {
      onSelect(film);
      setQuery("");
      setActiveIndex(-1);
    },
    [onSelect]
  );

  const clear = useCallback(() => {
    setQuery("");
    setActiveIndex(-1);
  }, []);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Escape") {
        if (query) clear();
        else onCancel?.();
        return;
      }
      if (!results.length) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % results.length);
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((index) => (index <= 0 ? results.length - 1 : index - 1));
      }
      if (event.key === "Enter" && activeIndex >= 0) {
        event.preventDefault();
        pick(results[activeIndex]);
      }
    },
    [activeIndex, clear, onCancel, pick, query, results]
  );

  return (
    <div className="relative w-full">
      <div className="relative flex items-center">
        <SearchIcon
          sx={{ fontSize: "clamp(0.9rem,1.4vw,1.08rem)" }}
          className="pointer-events-none absolute left-3.5 text-white/60"
        />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="w-full rounded-full border border-white/15 bg-black/45 font-body text-white outline-none backdrop-blur-md transition-colors duration-normal placeholder:text-white/55 focus:border-white/40"
          style={{ padding: "0.7rem 2.65rem 0.7rem 2.4rem", fontSize: "0.9rem" }}
          aria-label={placeholder}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={results.length > 0}
          aria-controls={results.length > 0 ? listboxId : undefined}
          aria-activedescendant={activeIndex >= 0 ? `${listboxId}-${results[activeIndex]?.id}` : undefined}
          aria-busy={isLoading}
        />
        {query && (
          <button
            type="button"
            onClick={clear}
            className="absolute right-3 rounded-full text-white/34 transition-colors duration-fast hover:text-white focus-ring cursor-pointer"
            aria-label="Clear search"
          >
            <CloseIcon sx={{ fontSize: "1rem" }} />
          </button>
        )}
      </div>

      {results.length > 0 && (
        <div
          id={listboxId}
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-card border border-white/10 bg-elevated text-left shadow-card-hover"
          role="listbox"
          aria-label="Search results"
        >
          {results.map((film, index) => (
            <button
              type="button"
              key={film.id}
              id={`${listboxId}-${film.id}`}
              onClick={() => pick(film)}
              role="option"
              aria-selected={index === activeIndex}
              className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors duration-fast hover:bg-white/[0.06] focus-ring cursor-pointer ${
                index === activeIndex ? "bg-white/[0.07]" : ""
              }`}
            >
              <div className="h-12 w-8 flex-shrink-0 overflow-hidden rounded bg-surface">
                {film.poster_path ? (
                  <img
                    src={posterUrl(film.poster_path, "w92")}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-full w-full bg-white/5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 font-body font-medium text-white" style={{ fontSize: "clamp(0.76rem,1vw,0.88rem)" }}>
                  {getTitle(film)}
                </p>
                <p className="mt-0.5 font-body text-white/60" style={{ fontSize: "0.75rem" }}>
                  {formatYear(film.release_date)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {isLoading && query.trim() && (
        <p className="absolute left-0 top-full mt-2 font-body text-muted" style={{ fontSize: "0.75rem" }}>
          Searching...
        </p>
      )}
    </div>
  );
};

/* ── One half of the face-off ──────────────────────────────────── */
const Side = ({ film, credits, isLoading, error, side, onSelect, onClear }) => {
  const [changing, setChanging] = useState(false);
  const { logo, isLoading: logoLoading } = useFilmImages(film, { logoOnly: true, enabled: Boolean(film) });
  const directors = directorsOf(credits).map((person) => person.name).slice(0, 2).join(" & ");

  const pick = (next) => {
    setChanging(false);
    onSelect(next.id);
  };

  if (isLoading) return <div className="compare-side skeleton" aria-busy="true" />;

  if (!film) {
    return (
      <div className="compare-side flex flex-col items-center justify-center bg-surface text-center" style={{ gap: "1rem", padding: "clamp(1.5rem, 4vw, 3rem)" }}>
        <p className="font-wordmark font-black uppercase text-white" style={{ fontSize: "clamp(1.6rem, 3vw, 2.4rem)", letterSpacing: "-0.04em", lineHeight: 0.95 }}>
          {side === "a" ? "First film" : "Second film"}
        </p>
        {error && <p className="font-body text-white/70" style={{ fontSize: "0.85rem" }}>That film could not be loaded. Choose another.</p>}
        <div className="w-full" style={{ maxWidth: "22rem" }}>
          <FilmSearch onSelect={pick} placeholder="Search for a film" />
        </div>
      </div>
    );
  }

  return (
    <div className="compare-side relative isolate flex flex-col items-center justify-end overflow-hidden text-center">
      {film.backdrop_path && (
        <img src={backdropUrl(film.backdrop_path, "w1280")} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" {...{ fetchpriority: "high" }} />
      )}
      <div
        className="absolute inset-0 -z-10"
        style={{ background: "linear-gradient(to bottom, rgba(9,9,9,0.65) 0%, rgba(9,9,9,0.05) 22%, rgba(9,9,9,0.35) 55%, var(--color-base) 100%)" }}
        aria-hidden
      />
      <div className="flex w-full flex-col items-center" style={{ gap: "0.8rem", padding: "0 clamp(1.25rem, 3vw, 2.5rem) clamp(1.5rem, 3vw, 2.25rem)" }}>
        <Link to={`/film/${film.id}`} className="block w-full rounded-sm focus-ring" aria-label={getTitle(film)}>
          <TitleLogo
            key={film.id}
            title={getTitle(film)}
            logo={logo}
            isLoading={logoLoading}
            align="center"
            maxWidth="min(100%, 26rem)"
            maxHeight="clamp(4rem, 9vw, 7rem)"
            scale="clamp(9rem, 15vw, 15rem)"
            fallbackSize="clamp(1.8rem, 3.4vw, 3rem)"
          />
        </Link>
        <p className="font-body text-white/85" style={{ fontSize: "0.95rem" }}>
          {[formatYear(film.release_date), directors].filter(Boolean).join(" · ")}
        </p>
        {changing ? (
          <div className="w-full" style={{ maxWidth: "22rem" }}>
            <FilmSearch onSelect={pick} onCancel={() => setChanging(false)} placeholder={`Replace ${getTitle(film)}`} autoFocus />
          </div>
        ) : (
          <div className="flex" style={{ gap: "0.5rem" }}>
            <button
              type="button"
              onClick={() => setChanging(true)}
              className="rounded-full border border-white/15 bg-black/40 font-body font-semibold text-white backdrop-blur-md transition-colors duration-fast hover:bg-black/60 cursor-pointer focus-ring"
              style={{ padding: "0.5rem 1.1rem", fontSize: "0.82rem" }}
            >
              Change film
            </button>
            <button
              type="button"
              onClick={onClear}
              aria-label={`Remove ${getTitle(film)}`}
              className="flex items-center justify-center rounded-full border border-white/15 bg-black/40 text-white/80 backdrop-blur-md transition-colors duration-fast hover:bg-black/60 hover:text-white cursor-pointer focus-ring"
              style={{ width: "2.2rem", height: "2.2rem" }}
            >
              <CloseIcon sx={{ fontSize: "1rem" }} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ── Side by side ──────────────────────────────────────────────── */
const Row = ({ label, left, right, winner, isRating, small }) => {
  const tone = (side) =>
    isRating ? (winner && winner !== side ? "text-gold/55" : "text-gold") : winner && winner !== side ? "text-white/50" : "text-white";
  const value = (side, text) => (
    <span
      className={`font-body ${winner === side ? "font-semibold" : "font-medium"} ${tone(side)}`}
      style={{
        fontSize: small ? "0.9rem" : "clamp(1.1rem, 1.6vw, 1.35rem)",
        paddingBottom: "0.2rem",
        borderBottom: `2px solid ${winner === side && !isRating ? "currentColor" : "transparent"}`,
      }}
    >
      {isRating && text !== "—" ? `★ ${text}` : text}
    </span>
  );
  return (
    <div className="compare-row border-b border-white/10">
      <dd className="text-right">{value("left", left)}</dd>
      <dt className="text-center font-body font-medium text-white/65" style={{ fontSize: "0.8rem" }}>{label}</dt>
      <dd>{value("right", right)}</dd>
    </div>
  );
};

const Breakdown = ({ a, b }) => {
  const genres = (film) => film.genres?.map((genre) => genre.name).join(", ") || "—";
  return (
    <dl className="border-t border-white/10" aria-label="Side by side">
      <Row label="TMDB rating" left={a.vote_count ? a.vote_average.toFixed(1) : "—"} right={b.vote_count ? b.vote_average.toFixed(1) : "—"} winner={a.vote_count && b.vote_count ? larger(a.vote_average, b.vote_average) : null} isRating />
      <Row label="Ratings" left={formatNumber(a.vote_count)} right={formatNumber(b.vote_count)} winner={larger(a.vote_count, b.vote_count)} />
      <Row label="Runtime" left={formatRuntime(a.runtime)} right={formatRuntime(b.runtime)} />
      <Row label="Released" left={formatDate(a.release_date)} right={formatDate(b.release_date)} />
      <Row label="Budget" left={formatMoney(a.budget)} right={formatMoney(b.budget)} />
      <Row label="Box office" left={formatMoney(a.revenue)} right={formatMoney(b.revenue)} winner={larger(a.revenue, b.revenue)} />
      <Row label="Genres" left={genres(a)} right={genres(b)} small />
    </dl>
  );
};

const InBoth = ({ people, a, b }) => {
  const shown = people.filter((person) => person.profile_path).slice(0, SHARED_SHOWN);
  const rest = people.length - shown.length;
  return (
    <section aria-labelledby="in-both-heading" style={{ marginTop: "clamp(3rem, 6vw, 4.5rem)" }}>
      <h2 id="in-both-heading" className="font-wordmark font-black text-white" style={{ fontSize: "clamp(1.6rem, 2.6vw, 2rem)", letterSpacing: "-0.035em" }}>
        In both films
      </h2>
      <p className="font-body text-white/65" style={{ fontSize: "0.875rem", marginTop: "0.4rem" }}>
        {shown.length} {shown.length === 1 ? "person" : "people"}
        {rest > 0 && `, plus ${rest} more in the crew`}
      </p>
      <ul className="grid grid-cols-2 md:grid-cols-4" style={{ gap: "clamp(0.75rem, 1.5vw, 1.25rem)", marginTop: "clamp(1.25rem, 2vw, 1.5rem)" }}>
        {shown.map((person) => (
          <li key={person.id}>
            <Link to={`/person/${person.id}`} className="group relative block overflow-hidden rounded-card bg-surface focus-ring" style={{ aspectRatio: "4 / 5" }}>
              <img src={profileUrl(person.profile_path, "h632")} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-slow group-hover:scale-[1.04]" />
              <span className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.88) 100%)" }} aria-hidden />
              <span className="absolute inset-x-0 bottom-0 text-left" style={{ padding: "0.9rem 1rem" }}>
                <span className="block font-body font-semibold text-white" style={{ fontSize: "1rem" }}>{person.name}</span>
                <span className="block font-body text-white/80" style={{ fontSize: "0.78rem", lineHeight: 1.45, marginTop: "0.2rem" }}>
                  {person.rolesA} in {getTitle(a)}
                  <br />
                  {person.rolesB} in {getTitle(b)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

/* ── Page ──────────────────────────────────────────────────────── */
const ComparePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const idA = searchParams.get("a") || "";
  const idB = searchParams.get("b") || "";

  const { data: filmA, error: errorA, isLoading: loadingA } = useSWR(idA ? `/movie/${idA}` : null, fetcher);
  const { data: filmB, error: errorB, isLoading: loadingB } = useSWR(idB ? `/movie/${idB}` : null, fetcher);
  const { data: creditsA } = useSWR(idA ? `/movie/${idA}/credits` : null, fetcher);
  const { data: creditsB } = useSWR(idB ? `/movie/${idB}/credits` : null, fetcher);

  const setId = useCallback(
    (key, id) => {
      const next = new URLSearchParams(searchParams);
      if (id) next.set(key, id);
      else next.delete(key);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const swap = useCallback(() => {
    const next = new URLSearchParams();
    if (idB) next.set("a", idB);
    if (idA) next.set("b", idA);
    setSearchParams(next, { replace: true });
  }, [idA, idB, setSearchParams]);

  const both = filmA && filmB;
  const shared = useMemo(() => (creditsA && creditsB ? sharedPeople(creditsA, creditsB) : []), [creditsA, creditsB]);
  const summary = useMemo(() => (both ? verdict(filmA, filmB, creditsA, creditsB, shared) : null), [both, filmA, filmB, creditsA, creditsB, shared]);
  const pageTitle = both ? `${getTitle(filmA)} vs ${getTitle(filmB)}` : "Compare films";

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO
        title={pageTitle}
        description="Compare two films side by side: ratings, runtime, release, budget, box office, and the people who worked on both."
        canonicalPath={`/compare${searchParams.toString() ? `?${searchParams.toString()}` : ""}`}
      />
      <BackButton fallbackRoute="/" />

      <h1 className="sr-only">{pageTitle}</h1>
      <section className="compare-hero relative" aria-label="The two films">
        <Side side="a" film={filmA} credits={creditsA} isLoading={loadingA} error={errorA} onSelect={(id) => setId("a", id)} onClear={() => setId("a", "")} />
        <Side side="b" film={filmB} credits={creditsB} isLoading={loadingB} error={errorB} onSelect={(id) => setId("b", id)} onClear={() => setId("b", "")} />
        <button
          type="button"
          onClick={swap}
          disabled={!idA && !idB}
          aria-label="Swap the two films"
          className="compare-vs flex items-center justify-center rounded-full border border-white/20 bg-base font-wordmark font-black text-white transition-colors duration-fast hover:border-white/50 cursor-pointer disabled:cursor-default focus-ring"
        >
          <span className="compare-vs-text" style={{ fontSize: "1.05rem", letterSpacing: "-0.04em" }} aria-hidden>VS</span>
          <SwapHorizRoundedIcon className="compare-vs-icon" sx={{ fontSize: "1.5rem" }} />
        </button>
      </section>

      {both ? (
        <div className="page-container" style={{ maxWidth: "62rem", paddingTop: "clamp(2rem, 4vw, 3rem)", paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
          <div className="text-center" style={{ marginBottom: "clamp(1.75rem, 3.5vw, 2.75rem)" }}>
            <p className="font-wordmark font-black text-white" style={{ fontSize: "clamp(1.75rem, 3.4vw, 2.75rem)", letterSpacing: "-0.035em", lineHeight: 1.05 }}>
              {summary.headline}
            </p>
            {summary.detail && (
              <p className="font-body text-white/70" style={{ fontSize: "clamp(0.95rem, 1.2vw, 1.05rem)", marginTop: "0.75rem" }}>
                {summary.detail}
              </p>
            )}
          </div>
          <Breakdown a={filmA} b={filmB} />
          {shared.some((person) => person.profile_path) && <InBoth people={shared} a={filmA} b={filmB} />}
        </div>
      ) : (
        <p className="page-container text-center font-body text-white/70" style={{ padding: "clamp(2rem, 4vw, 3rem) 0 clamp(4rem, 8vw, 6rem)", fontSize: "1rem" }}>
          Choose two films to see how they compare. The link updates as you go, so you can share it.
        </p>
      )}

      <Footer />
    </div>
  );
};

export default ComparePage;
