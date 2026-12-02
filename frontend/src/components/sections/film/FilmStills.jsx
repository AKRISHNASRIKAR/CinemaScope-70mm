import { useState } from "react";
import PageSection, { SectionAction } from "@/components/ui/PageSection";
import { useBestStill } from "@/hooks/useBestStill";
import { useFilmImages } from "@/hooks/useFilmImages";
import { backdropUrl } from "@/lib/utils/tmdbImage";

const MAX_STILLS = 24;

const Still = ({ path, className = "" }) => (
  <a
    href={backdropUrl(path, "original")}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Open full-size still"
    className={`group block overflow-hidden rounded-card bg-elevated focus-ring ${className}`}
    style={{ aspectRatio: "2.39 / 1" }}
  >
    <img
      src={backdropUrl(path, "w780")}
      alt=""
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-[1.02]"
    />
  </a>
);

const FilmStills = ({ film }) => {
  const { backdrops } = useFilmImages(film);
  const [showAll, setShowAll] = useState(false);
  const heroStill = useBestStill(film);
  const stills = backdrops.filter((path) => path !== heroStill).slice(0, MAX_STILLS);
  if (stills.length < 3) return null;

  const [first, second, third, ...rest] = stills;

  return (
    <PageSection
      id="film-stills"
      title="Stills"
      action={
        rest.length > 0 && (
          <SectionAction onClick={() => setShowAll((value) => !value)} aria-expanded={showAll}>
            {showAll ? "Show fewer" : `All ${stills.length} stills`}
          </SectionAction>
        )
      }
    >
      {/* 2:1 column split, so the two small stills stack to the big one's height */}
      <div className="grid grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" style={{ gap: "0.75rem" }}>
        <Still path={first} className="col-span-2 lg:col-span-1 lg:row-span-2 lg:h-full lg:w-full" />
        <Still path={second} />
        <Still path={third} />
      </div>
      {showAll && (
        <div
          className="grid"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 15rem), 1fr))", gap: "0.75rem", marginTop: "0.75rem" }}
        >
          {rest.map((path) => (
            <Still key={path} path={path} />
          ))}
        </div>
      )}
    </PageSection>
  );
};

export default FilmStills;
