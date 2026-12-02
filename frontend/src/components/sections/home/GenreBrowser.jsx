import { useState } from "react";
import { Link } from "react-router-dom";
import useSWR, { preload } from "swr";

import Band from "@/components/ui/Band";
import LazyImage from "@/components/ui/LazyImage";
import { genrePopularEndpoint } from "@/lib/api/endpoints";
import { fetcher } from "@/lib/api/fetcher";
import { GENRES, GENRE_BLURBS } from "@/lib/constants/genres";
import { backdropUrl, posterUrl } from "@/lib/utils/tmdbImage";

const FIRST = 28; // Action

/** The chosen genre: its name, a line about it and its three most watched films. */
const GenreCard = ({ genre }) => {
  // Keep showing the last genre until the next one arrives, so the card never blanks.
  const { data, isLoading } = useSWR(genrePopularEndpoint(genre.id), fetcher, { keepPreviousData: true });
  const films = (data?.results ?? []).filter((film) => film.poster_path).slice(0, 3);
  const still = data?.results?.find((film) => film.backdrop_path);

  if (!data) return <div className="genre-card skeleton" aria-hidden />;

  return (
    <article className={`genre-card relative isolate overflow-hidden transition-opacity duration-normal ${isLoading ? "opacity-70" : ""}`} aria-live="polite">
      {still && <img src={backdropUrl(still.backdrop_path, "w1280")} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />}
      <div className="absolute inset-0 -z-10" style={{ background: "linear-gradient(to right, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0.25) 100%)" }} aria-hidden />
      <div className="flex h-full flex-col" style={{ padding: "clamp(1.25rem, 2.6vw, 2rem)" }}>
        <h3 className="font-wordmark font-black uppercase text-white" style={{ fontSize: "clamp(2rem, 3.4vw, 2.75rem)", letterSpacing: "-0.04em", lineHeight: 0.95 }}>
          {genre.name}
        </h3>
        <p className="font-body text-white/85" style={{ fontSize: "0.9rem", marginTop: "0.6rem", maxWidth: "22rem" }}>{GENRE_BLURBS[genre.id]}</p>
        <p className="font-body font-semibold text-white/70" style={{ fontSize: "0.78rem", marginTop: "auto", paddingTop: "1.25rem", marginBottom: "0.7rem" }}>
          Most watched right now
        </p>
        <div className="flex flex-wrap items-end justify-between" style={{ gap: "1rem" }}>
          <ol className="flex" style={{ gap: "clamp(0.6rem, 1.2vw, 0.9rem)" }}>
            {films.map((film, index) => (
              <li key={film.id}>
                <Link to={`/film/${film.id}`} className="media-fill group block rounded-card bg-white/10 focus-ring" style={{ width: "clamp(5.5rem, 8.5vw, 7.5rem)", aspectRatio: "2 / 3", boxShadow: "0 12px 28px rgba(0,0,0,0.45)" }} aria-label={`${index + 1}. ${film.title}`}>
                  <LazyImage src={posterUrl(film.poster_path, "w185")} alt="" className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-[1.05]" />
                  <span aria-hidden className="font-wordmark font-black text-white" style={{ fontSize: "1.2rem", padding: "0.25rem 0.5rem", textShadow: "0 1px 8px rgba(0,0,0,0.8)", width: "auto", height: "auto", inset: "0 auto auto 0" }}>
                    {index + 1}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <Link to={`/genre/${genre.id}`} className="rounded-full bg-white font-body font-semibold text-black transition-colors duration-fast hover:bg-white/85 focus-ring" style={{ padding: "0.65rem 1.25rem", fontSize: "0.85rem" }}>
            Browse all {genre.name.toLowerCase()}
          </Link>
        </div>
      </div>
    </article>
  );
};

/**
 * Browse by genre: point at, focus or tap a genre to see its card. Wide
 * screens list the genres beside the card; phones get a row of chips above it.
 */
const GenreBrowser = () => {
  const [chosen, setChosen] = useState(FIRST);
  const genre = GENRES.find((item) => item.id === chosen) ?? GENRES[0];
  const warm = (id) => preload(genrePopularEndpoint(id), fetcher);
  const pick = (id) => () => setChosen(id);

  return (
    <Band
      id="genres"
      title="Browse by genre"
      note="Point at a genre to see what is popular in it"
      action={
        <Link to={`/genre/${genre.id}`} className="hidden rounded-sm font-body font-semibold text-white hover:text-gold focus-ring sm:block" style={{ fontSize: "0.9rem" }}>
          All {genre.name.toLowerCase()}
        </Link>
      }
    >
      <div className="genre-browser">
        {/* Phones: chips */}
        <ul className="genre-chips flex overflow-x-auto scrollbar-hide" style={{ gap: "0.5rem", paddingBottom: "0.25rem" }}>
          {GENRES.map((item) => (
            <li key={item.id} className="flex-shrink-0">
              <button
                type="button"
                onClick={pick(item.id)}
                aria-pressed={item.id === chosen}
                className={`rounded-full font-body transition-colors duration-fast cursor-pointer focus-ring ${item.id === chosen ? "bg-white font-semibold text-black" : "bg-white/[0.08] font-medium text-white/85"}`}
                style={{ padding: "0.4rem 0.9rem", fontSize: "0.82rem" }}
              >
                {item.name}
              </button>
            </li>
          ))}
        </ul>

        {/* Wide screens: the list */}
        <ul className="genre-list scrollbar-hide">
          {GENRES.map((item) => {
            const isActive = item.id === chosen;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onMouseEnter={() => {
                    warm(item.id);
                    setChosen(item.id);
                  }}
                  onFocus={pick(item.id)}
                  onClick={pick(item.id)}
                  aria-pressed={isActive}
                  className={`genre-list-item block w-full rounded-sm text-left font-wordmark font-black uppercase cursor-pointer focus-ring ${isActive ? "is-active" : ""}`}
                >
                  {item.name}
                </button>
              </li>
            );
          })}
        </ul>

        <GenreCard genre={genre} />
      </div>
    </Band>
  );
};

export default GenreBrowser;
