import { Suspense, useMemo } from "react";
import useSWR from "swr";

import FilmStillCard from "@/components/sections/FilmStillCard";
import Band from "@/components/ui/Band";
import BandLink from "@/components/ui/BandLink";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { fetcher } from "@/lib/api/fetcher";
import { nameOf } from "@/lib/utils/region";
import { useRegion } from "@/hooks/useRegion";
import { tmdbImage } from "@/lib/utils/tmdbImage";

const SERVICES = 4;
const PER_SERVICE = 3;
const TODAY = new Date().toISOString().slice(0, 10);

const ServiceFilms = ({ service, region }) => {
  const { data } = useSWR(
    `/discover/movie?with_watch_providers=${service.provider_id}&watch_region=${region}&with_watch_monetization_types=flatrate` +
      `&sort_by=primary_release_date.desc&primary_release_date.lte=${TODAY}&vote_count.gte=5`,
    fetcher,
    { suspense: true }
  );
  const films = (data?.results ?? []).filter((film) => film.backdrop_path).slice(0, PER_SERVICE);
  if (!films.length) return <p className="font-body text-ink-muted" style={{ fontSize: "0.875rem" }}>Nothing to show here yet.</p>;
  return (
    <div className="service-films scrollbar-hide">
      {films.map((film) => (
        <FilmStillCard key={film.id} film={film} tone="cream" />
      ))}
    </div>
  );
};

const RowSkeleton = () => (
  <div className="service-films" aria-hidden>
    {Array.from({ length: PER_SERVICE }, (_, i) => (
      <div key={i} className="skeleton-cream rounded-card" style={{ aspectRatio: "16 / 9" }} />
    ))}
  </div>
);

/** What's popular on the biggest streaming services in the visitor's country, a row each. */
const StreamingByService = () => {
  const region = useRegion();
  const { data } = useSWR(`/watch/providers/movie?watch_region=${region}`, fetcher, { suspense: true });
  const services = useMemo(
    () =>
      [...(data?.results ?? [])]
        .sort((a, b) => (a.display_priorities?.[region] ?? 99) - (b.display_priorities?.[region] ?? 99))
        .slice(0, SERVICES),
    [data, region]
  );
  if (!services.length) return null;

  return (
    <Band id="streaming" tone="cream" title="New on streaming" note={`New releases on the biggest services in ${nameOf(region)}`}>
      <div className="flex flex-col" style={{ gap: "clamp(1.75rem, 3vw, 2.5rem)" }}>
        {services.map((service) => (
          <section key={service.provider_id} className="service-row" aria-label={service.provider_name}>
            <div className="service-head">
              <h3 className="flex items-center font-wordmark font-black text-ink" style={{ gap: "0.7rem", fontSize: "clamp(1.15rem, 1.8vw, 1.5rem)", letterSpacing: "-0.03em", lineHeight: 1.1 }}>
                {service.logo_path && <img src={tmdbImage("w92", service.logo_path)} alt="" className="flex-shrink-0 rounded-md" style={{ width: "2.25rem", height: "2.25rem" }} />}
                New on {service.provider_name}
              </h3>
              <p className="font-body text-ink-muted" style={{ fontSize: "0.82rem", lineHeight: 1.45 }}>The latest films to arrive on {service.provider_name}.</p>
              <BandLink to={`/streaming/${service.provider_id}?region=${region}`} tone="cream" />
            </div>
            <ErrorBoundary>
              <Suspense fallback={<RowSkeleton />}>
                <ServiceFilms service={service} region={region} />
              </Suspense>
            </ErrorBoundary>
          </section>
        ))}
      </div>
      <p className="font-body text-ink-muted" style={{ fontSize: "0.75rem", marginTop: "1.5rem" }}>Streaming data from JustWatch.</p>
    </Band>
  );
};

export default StreamingByService;
