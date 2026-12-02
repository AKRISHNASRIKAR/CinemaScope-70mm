import { Suspense } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useSWR from "swr";

import Footer from "@/components/layout/Footer";
import SEO from "@/components/seo/SEO";
import BackButton from "@/components/ui/BackButton";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import LazyImage from "@/components/ui/LazyImage";
import Pagination from "@/components/ui/Pagination";
import { PosterRowSkeleton } from "@/components/ui/Skeletons";
import { fetcher } from "@/lib/api/fetcher";
import { profileUrl } from "@/lib/utils/tmdbImage";

const knownFor = (person) => (person.known_for ?? []).map((item) => item.title || item.name).find(Boolean);

const People = ({ page, onPage }) => {
  const { data } = useSWR(`/person/popular?page=${page}`, fetcher, { suspense: true });
  const people = (data?.results ?? []).filter((person) => person.profile_path);
  return (
    <>
      <ul className="people-grid">
        {people.map((person) => (
          <li key={person.id}>
            <Link to={`/person/${person.id}`} className="group block rounded-card focus-ring">
              <span className="media-fill block rounded-card bg-white/10" style={{ aspectRatio: "39 / 50" }}>
                <LazyImage src={profileUrl(person.profile_path, "h632")} alt="" fallbackType="person" className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-[1.04]" />
              </span>
              <span className="block truncate font-body font-semibold text-white group-hover:text-gold" style={{ fontSize: "0.95rem", marginTop: "0.65rem" }}>{person.name}</span>
              {knownFor(person) && <span className="block truncate font-body text-white/65" style={{ fontSize: "0.8rem", marginTop: "0.1rem" }}>{knownFor(person)}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <div style={{ marginTop: "clamp(2rem, 3.5vw, 2.75rem)" }}>
        <Pagination page={page} totalPages={data?.total_pages ?? 1} onChange={onPage} label="Pages of people" />
      </div>
    </>
  );
};

/** The people most looked up on TMDB this week, a page at a time. */
const PeoplePage = () => {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const goTo = (next) => {
    setParams(next > 1 ? { page: String(next) } : {});
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO title="People in focus" description="The people most looked up on CinemaScope this week." canonicalPath="/people" />
      <BackButton fallbackRoute="/" />
      <div className="page-container" style={{ paddingTop: "calc(var(--navbar-height, 4rem) + clamp(2rem, 4vw, 3.5rem))", paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
        <h1 className="font-wordmark font-black uppercase" style={{ fontSize: "clamp(2.4rem, 6vw, 5rem)", lineHeight: 0.9, letterSpacing: "-0.045em" }}>People in focus</h1>
        <p className="font-body text-white/75" style={{ fontSize: "1rem", marginTop: "0.8rem", marginBottom: "clamp(1.5rem, 2.5vw, 2rem)" }}>The people most looked up this week.</p>
        <ErrorBoundary>
          <Suspense fallback={<PosterRowSkeleton count={8} width="clamp(9.5rem, 14vw, 12.5rem)" />}>
            <People page={page} onPage={goTo} />
          </Suspense>
        </ErrorBoundary>
      </div>
      <Footer />
    </div>
  );
};

export default PeoplePage;
