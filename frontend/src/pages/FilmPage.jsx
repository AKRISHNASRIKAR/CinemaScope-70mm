import { Suspense, useEffect } from "react";
import { useParams } from "react-router-dom";
import useSWR from "swr";

import Footer from "@/components/layout/Footer";
import CastWall from "@/components/sections/film/CastWall";
import FilmHero from "@/components/sections/film/FilmHero";
import FilmReviews from "@/components/sections/film/FilmReviews";
import FilmStills from "@/components/sections/film/FilmStills";
import FilmVideos from "@/components/sections/film/FilmVideos";
import MoreLikeThis from "@/components/sections/film/MoreLikeThis";
import WhereToWatch from "@/components/sections/film/WhereToWatch";
import FilmActionCard from "@/components/sections/FilmActionCard";
import SEO from "@/components/seo/SEO";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import PageAmbient from "@/components/ui/PageAmbient";
import { BandSkeleton, FilmDetailHeroSkeleton, PeopleWallSkeleton, StillGridSkeleton } from "@/components/ui/Skeletons";
import { useRegion } from "@/hooks/useRegion";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import { parallelFetcher } from "@/lib/api/fetcher";
import { backdropUrl, posterUrl } from "@/lib/utils/tmdbImage";
import Pinned from "@/components/ui/Pinned";

const toIsoDuration = (minutes) => {
  if (!minutes) return undefined;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `PT${hours ? `${hours}H` : ""}${mins ? `${mins}M` : ""}`;
};

const toDescription = (film) =>
  film.overview ||
  `${film.title} film details, cast, watch providers, similar movies, and ratings on CinemaScope.`;

const FilmSEO = ({ film }) => {
  const description = toDescription(film);
  const poster = posterUrl(film.poster_path, "w500") ?? "/fallback-image-film.jpg";

  return (
    <SEO
      title={film.title}
      description={description}
      image={backdropUrl(film.backdrop_path) || poster}
      type="video.movie"
      canonicalPath={`/film/${film.id}`}
      jsonLd={{
        "@context": "https://schema.org",
        "@type": "Movie",
        name: film.title,
        description,
        image: poster,
        datePublished: film.release_date || undefined,
        genre: film.genres?.map((genre) => genre.name),
        duration: toIsoDuration(film.runtime),
        aggregateRating: film.vote_average
          ? {
              "@type": "AggregateRating",
              ratingValue: film.vote_average.toFixed(1),
              ratingCount: film.vote_count || undefined,
              bestRating: 10,
              worstRating: 0,
            }
          : undefined,
      }}
    />
  );
};

/* One failing section never takes the others down with it. */
const Section = ({ fallback = null, children }) => (
  <ErrorBoundary>
    <Suspense fallback={fallback}>{children}</Suspense>
  </ErrorBoundary>
);

const FilmContent = ({ id }) => {
  const { data } = useSWR([`/movie/${id}`, `/movie/${id}/release_dates`], parallelFetcher, { suspense: true });
  const [film, releaseDates] = data;
  const { addFilm } = useRecentlyViewed();
  const region = useRegion();

  useEffect(() => { addFilm(film); }, [film, addFilm]);

  // The certificate where the visitor is (U/A in India, 15 in the UK…), else the US one.
  const certificationIn = (code) =>
    releaseDates?.results
      ?.find((entry) => entry.iso_3166_1 === code)
      ?.release_dates?.find((entry) => entry.certification)?.certification || null;
  const certification = certificationIn(region) ?? certificationIn("US");

  return (
    <>
      <FilmSEO film={film} />
      <PageAmbient src={posterUrl(film.poster_path, "w154")} />

      <Pinned>
        <FilmHero film={film} certification={certification} />
      </Pinned>

      <div className="page-container" style={{ paddingTop: "clamp(1.5rem, 2.6vw, 2.25rem)", paddingBottom: "clamp(1.75rem, 3vw, 2.75rem)" }}>
        <div className="film-story">
          <div>
            {film.tagline && (
              <p className="font-wordmark font-bold text-white" style={{ fontSize: "clamp(1.2rem, 1.6vw, 1.4rem)", lineHeight: 1.2, marginBottom: "0.75rem" }}>
                {film.tagline}
              </p>
            )}
            {film.overview && (
              <>
                <h2 className="sr-only">Story</h2>
                <p className="font-body text-white/90" style={{ fontSize: "clamp(0.95rem, 1.1vw, 1rem)", lineHeight: 1.6, maxWidth: "62ch" }}>
                  {film.overview}
                </p>
              </>
            )}
          </div>
          <Section>
            <WhereToWatch filmId={film.id} />
          </Section>
          <div className="film-story-card">
            <FilmActionCard film={film} />
          </div>
        </div>
      </div>

      <Section fallback={<PeopleWallSkeleton />}>
        <CastWall filmId={film.id} />
      </Section>

      <div
        className="grid"
        style={{ gap: "clamp(2rem, 3.2vw, 3rem)", paddingTop: "clamp(1.75rem, 2.8vw, 2.5rem)", paddingBottom: "clamp(2.25rem, 4vw, 3.5rem)" }}
      >
        <Section><FilmVideos filmId={film.id} /></Section>
        <Section><FilmStills film={film} /></Section>
        <Section><FilmReviews film={film} /></Section>
      </div>

      <Section fallback={<BandSkeleton tone="cream"><StillGridSkeleton tone="cream" count={4} /></BandSkeleton>}>
        <MoreLikeThis filmId={film.id} />
      </Section>
    </>
  );
};

const FilmPage = () => {
  const { id } = useParams();

  return (
    <div className="relative isolate min-h-screen overflow-x-clip text-white">
      {/* Keyed so moving between films resets every section's own state */}
      <Section key={id} fallback={<FilmDetailHeroSkeleton />}>
        <FilmContent id={id} />
      </Section>
      <Footer />
    </div>
  );
};

export default FilmPage;
