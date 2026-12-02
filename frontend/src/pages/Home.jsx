import { Suspense, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import { comingSoonEndpoint } from "@/lib/api/endpoints";
import { fetcher } from "@/lib/api/fetcher";

import ComingSoonSection from "@/components/sections/ComingSoonSection";
import FreshTrailersSection from "@/components/sections/FreshTrailersSection";
import Hero from "@/components/sections/Hero";
import InTheatersSection from "@/components/sections/InTheatersSection";
import OpeningNightHero from "@/components/sections/OpeningNightHero";
import PeopleInFocusSection from "@/components/sections/PeopleInFocusSection";
import StreamingSection from "@/components/sections/StreamingSection";
import Footer from "@/components/layout/Footer";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import SEO from "@/components/seo/SEO";
import { HomeHeroSkeleton, TrendingRowSkeleton } from "@/components/ui/Skeletons";
import { useHeroFilms } from "@/hooks/useHeroFilms";
import { loadSharedArt } from "@/lib/heroArt";
import { useSession } from "@/hooks/useSession";

const EMPTY_MOVIES = [];

/* ── Hero: the next big releases ─────────────────────────────────── */
const HERO_FILM_COUNT = 5;
/* More than are shown, so films with weak artwork can be passed over. */
const HERO_CANDIDATES = 14;
// Ask for the daily job's choices while the film list loads.
loadSharedArt();

const OpeningNightSection = () => {
  // Same request as ComingSoonSection, so the two share one fetch.
  const { data } = useSWR(comingSoonEndpoint(), fetcher, { suspense: true });
  const films = useMemo(
    () => (data?.results ?? []).filter((film) => film.backdrop_path && film.release_date).slice(0, HERO_CANDIDATES),
    [data]
  );
  const hero = useHeroFilms(films, HERO_FILM_COUNT);

  if (!films.length) return <PopularHeroSection />;
  return hero.films.length ? <OpeningNightHero films={hero.films} pending={hero.pending} /> : <HomeHeroSkeleton />;
};

/* Only when there are no upcoming releases to show. */
const PopularHeroSection = () => {
  const { data } = useSWR("/movie/popular", fetcher, { suspense: true });
  const movies = data?.results ?? EMPTY_MOVIES;
  const featuredFilm = movies[0] ?? null;
  const carouselFilms = useMemo(() => movies.slice(1, 8), [movies]);

  return <Hero film={featuredFilm} relatedFilms={carouselFilms} />;
};

/* ── Membership CTA — only for signed-out visitors ───────────── */
const MembershipBanner = () => {
  const { isAuthenticated, isLoading } = useSession();
  const navigate = useNavigate();

  if (isAuthenticated || isLoading) return null;

  return (
    <section className="w-full bg-base" style={{ padding: "clamp(2rem, 5vw, 4rem) 0" }}>
      <div className="center-container">
        <div
          className="relative overflow-hidden rounded-card border border-white/10 flex flex-wrap items-center justify-between transition-all duration-300 hover:border-gold/30"
          style={{
            gap: "clamp(1rem, 3vw, 2.5rem)",
            padding: "clamp(1.5rem, 4vw, 2.5rem)",
            background: "rgba(255,255,255,0.04)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
          }}
        >
          <div
            aria-hidden
            className="absolute inset-0 pointer-events-none"
            style={{ background: "radial-gradient(80% 120% at 0% 0%, rgba(201,168,67,0.12) 0%, rgba(9,9,9,0) 60%)" }}
          />

          <div className="relative" style={{ flex: "1 1 clamp(240px, 45vw, 620px)", minWidth: 0 }}>
            <p
              className="font-mono text-gold uppercase"
              style={{ fontSize: "clamp(0.45rem, 0.75vw, 0.6rem)", letterSpacing: "0.32em" }}
            >
              Member pass
            </p>
            <h2
              className="font-display font-bold text-white leading-tight tracking-tight"
              style={{ fontSize: "clamp(1.2rem, 2.4vw, 2rem)", marginTop: "clamp(0.4rem, 1vh, 0.65rem)" }}
            >
              Keep your films in sync
            </h2>
            <p
              className="font-body text-white/50 leading-relaxed"
              style={{ fontSize: "clamp(0.7rem, 1.1vw, 0.88rem)", marginTop: "clamp(0.35rem, 0.8vh, 0.55rem)", maxWidth: "56ch" }}
            >
              Sign in to unlock your profile and side-by-side film comparisons. Browsing stays free and open.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/login")}
            className="relative font-body font-semibold text-black bg-gold hover:bg-gold-lt rounded-full transition-all duration-300 hover:scale-[1.04] active:scale-[0.99] cursor-pointer flex-shrink-0"
            style={{ padding: "0.8rem 2rem", fontSize: "clamp(0.7rem, 1.1vw, 0.88rem)" }}
          >
            Sign in
          </button>
        </div>
      </div>
    </section>
  );
};

const Home = () => {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const jsonLd = useMemo(() => ({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "CinemaScope",
    url: origin || undefined,
    potentialAction: {
      "@type": "SearchAction",
      target: `${origin}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  }), [origin]);

  return (
    <div className="min-h-screen bg-base">
      <SEO
        canonicalPath="/"
        jsonLd={jsonLd}
      />

      <ErrorBoundary>
        <Suspense fallback={<HomeHeroSkeleton />}>
          <OpeningNightSection />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary>
        <Suspense fallback={<TrendingRowSkeleton />}>
          <ComingSoonSection />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary>
        <Suspense fallback={<TrendingRowSkeleton count={3} />}>
          <InTheatersSection />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary>
        <Suspense fallback={<TrendingRowSkeleton />}>
          <PeopleInFocusSection />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary>
        <Suspense fallback={<TrendingRowSkeleton count={3} />}>
          <FreshTrailersSection />
        </Suspense>
      </ErrorBoundary>

      <ErrorBoundary>
        <Suspense fallback={<TrendingRowSkeleton count={3} />}>
          <StreamingSection />
        </Suspense>
      </ErrorBoundary>

      <MembershipBanner />

      <Footer />
    </div>
  );
};

export default Home;
