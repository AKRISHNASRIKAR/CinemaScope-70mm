import { Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import useSWR from "swr";

import Footer from "@/components/layout/Footer";
import CollageHero, { CollageHeroSkeleton } from "@/components/sections/CollageHero";
import FilmStillCard from "@/components/sections/FilmStillCard";
import SEO from "@/components/seo/SEO";
import BackButton from "@/components/ui/BackButton";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import Pagination from "@/components/ui/Pagination";
import { StillGridSkeleton } from "@/components/ui/Skeletons";
import { useSession } from "@/hooks/useSession";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { fetcher } from "@/lib/api/fetcher";
import { backdropUrl } from "@/lib/utils/tmdbImage";

const Films = ({ endpoint, page, onPage, detailFor, empty }) => {
  const { data } = useSWR(endpoint(page), fetcher, { suspense: true });
  const { isAuthenticated } = useSession();
  const { history } = useWatchHistory({ enabled: isAuthenticated, limit: 100 });
  const watched = new Set(history.map((item) => item.tmdb_id));
  const films = (data?.results ?? []).filter((film) => film.backdrop_path || film.poster_path);

  if (!films.length) return <p className="font-body text-white/70" style={{ fontSize: "1rem" }}>{empty}</p>;

  return (
    <>
      <div className="band-grid" style={{ padding: 0 }}>
        {films.map((film) => (
          <FilmStillCard key={film.id} film={film} detail={detailFor?.(film)} watched={watched.has(film.id)} />
        ))}
      </div>
      <div style={{ marginTop: "clamp(2rem, 3.5vw, 2.75rem)" }}>
        <Pagination page={page} totalPages={data?.total_pages ?? 1} onChange={onPage} label="Pages of films" />
      </div>
    </>
  );
};

/* The header: four stills from the list's first page (the same request as page one). */
const ListHero = ({ endpoint, title, note, eyebrow, children }) => {
  const { data } = useSWR(endpoint(1), fetcher, { suspense: true });
  const images = (data?.results ?? []).filter((film) => film.backdrop_path).slice(0, 4).map((film) => backdropUrl(film.backdrop_path, "w780"));
  return (
    <CollageHero images={images} title={title} note={note} eyebrow={eyebrow}>
      {children}
    </CollageHero>
  );
};

/**
 * FilmListLayout — a titled page of films, a page of TMDB results at a time,
 * with the page number in the URL (?page=). Used by the "View all" pages.
 */
const FilmListLayout = ({ title, note, seo, endpoint, detailFor, before, heroExtra, empty = "Nothing to show here yet." }) => {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);

  const goTo = (next) => {
    const query = new URLSearchParams(params);
    if (next > 1) query.set("page", next);
    else query.delete("page");
    setParams(query);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO title={seo?.title ?? title} description={seo?.description ?? note} canonicalPath={seo?.path} />
      <BackButton fallbackRoute="/" />
      <ErrorBoundary>
        <Suspense fallback={<CollageHeroSkeleton />}>
          <ListHero endpoint={endpoint} title={title} note={note} eyebrow={before}>
            {heroExtra}
          </ListHero>
        </Suspense>
      </ErrorBoundary>
      <div className="page-container" style={{ paddingTop: "clamp(1.5rem, 3vw, 2.5rem)", paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
        <ErrorBoundary>
          <Suspense fallback={<StillGridSkeleton count={20} />}>
            <Films endpoint={endpoint} page={page} onPage={goTo} detailFor={detailFor} empty={empty} />
          </Suspense>
        </ErrorBoundary>
      </div>
      <Footer />
    </div>
  );
};

export default FilmListLayout;
