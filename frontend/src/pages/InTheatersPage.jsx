import { Suspense } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useSWR from "swr";

import Footer from "@/components/layout/Footer";
import FilmStillCard from "@/components/sections/FilmStillCard";
import SEO from "@/components/seo/SEO";
import BackButton from "@/components/ui/BackButton";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import Pagination from "@/components/ui/Pagination";
import { StillGridSkeleton } from "@/components/ui/Skeletons";
import { useSession } from "@/hooks/useSession";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { inTheatersEndpoint } from "@/lib/api/endpoints";
import { fetcher } from "@/lib/api/fetcher";
import { GENRES } from "@/lib/constants/genres";
import { monthDay } from "@/lib/utils/formatDate";

const Films = ({ genreId, page, onPage, watched }) => {
  const { data } = useSWR(inTheatersEndpoint(genreId, page), fetcher, { suspense: true });
  const films = (data?.results ?? []).filter((film) => film.backdrop_path || film.poster_path);

  if (!films.length) {
    return (
      <p className="font-body text-white/70" style={{ fontSize: "1rem" }}>
        Nothing in this genre opened in the last month. <Link to="/in-theaters" className="underline underline-offset-2 hover:text-white">See every film in theaters</Link>.
      </p>
    );
  }

  return (
    <>
      <p className="font-body text-white/70" style={{ fontSize: "0.875rem", marginBottom: "1.25rem" }}>
        {data.total_results.toLocaleString("en-US")} {data.total_results === 1 ? "film" : "films"}
      </p>
      <div className="band-grid" style={{ padding: 0 }}>
        {films.map((film) => (
          <FilmStillCard key={film.id} film={film} detail={`In cinemas since ${monthDay(film.release_date)}`} watched={watched.has(film.id)} />
        ))}
      </div>
      <div style={{ marginTop: "clamp(2rem, 3.5vw, 2.75rem)" }}>
        <Pagination page={page} totalPages={data.total_pages} onChange={onPage} label="Pages of films in theaters" />
      </div>
    </>
  );
};

/** Every film that opened in the last month, most watched first; ?genre= narrows it. */
const InTheatersPage = () => {
  const [params, setParams] = useSearchParams();
  const genreId = Number(params.get("genre")) || null;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const genre = GENRES.find((item) => item.id === genreId);
  const { isAuthenticated } = useSession();
  const { history } = useWatchHistory({ enabled: isAuthenticated, limit: 100 });
  const watched = new Set(history.map((item) => item.tmdb_id));

  const go = (next) => {
    const query = new URLSearchParams();
    if (next.genre) query.set("genre", next.genre);
    if (next.page > 1) query.set("page", next.page);
    setParams(query);
    window.scrollTo({ top: 0 });
  };

  const chip = (active) =>
    `block rounded-full font-body transition-colors duration-fast focus-ring ${
      active ? "bg-white font-semibold text-black" : "bg-white/[0.08] font-medium text-white/85 hover:bg-white/15 hover:text-white"
    }`;

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO
        title={genre ? `${genre.name} films in theaters` : "In theaters now"}
        description="Every film that opened in cinemas in the last month, most watched first."
        canonicalPath={`/in-theaters${genre ? `?genre=${genre.id}` : ""}`}
      />
      <BackButton fallbackRoute="/" />

      <div className="page-container" style={{ paddingTop: "calc(var(--navbar-height, 4rem) + clamp(2rem, 4vw, 3.5rem))", paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
        <h1 className="font-wordmark font-black uppercase" style={{ fontSize: "clamp(2.4rem, 6vw, 5rem)", lineHeight: 0.9, letterSpacing: "-0.045em" }}>
          {genre ? `${genre.name} in theaters` : "In theaters now"}
        </h1>
        <p className="font-body text-white/75" style={{ fontSize: "1rem", marginTop: "0.8rem" }}>
          Films that opened in cinemas in the last month, most watched first.
        </p>

        <nav aria-label="Genres" style={{ margin: "clamp(1.5rem, 2.5vw, 2rem) 0" }}>
          <ul className="flex overflow-x-auto scrollbar-hide md:flex-wrap" style={{ gap: "0.5rem", paddingBottom: "0.25rem" }}>
            <li className="flex-shrink-0">
              <button type="button" onClick={() => go({ page: 1 })} aria-pressed={!genre} className={`${chip(!genre)} cursor-pointer`} style={{ padding: "0.4rem 0.9rem", fontSize: "0.82rem" }}>
                All genres
              </button>
            </li>
            {GENRES.map((item) => (
              <li key={item.id} className="flex-shrink-0">
                <button
                  type="button"
                  onClick={() => go({ genre: item.id, page: 1 })}
                  aria-pressed={item.id === genreId}
                  className={`${chip(item.id === genreId)} cursor-pointer`}
                  style={{ padding: "0.4rem 0.9rem", fontSize: "0.82rem" }}
                >
                  {item.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <ErrorBoundary>
          <Suspense fallback={<StillGridSkeleton count={20} />}>
            <Films genreId={genreId} page={page} onPage={(next) => go({ genre: genreId, page: next })} watched={watched} />
          </Suspense>
        </ErrorBoundary>
      </div>

      <Footer />
    </div>
  );
};

export default InTheatersPage;
