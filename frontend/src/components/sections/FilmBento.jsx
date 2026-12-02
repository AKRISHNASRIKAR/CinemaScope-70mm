import { memo } from "react";
import { Link } from "react-router-dom";
import StarRoundedIcon from "@mui/icons-material/StarRounded";

import TitleLogo from "@/components/ui/TitleLogo";
import { useFilmImages } from "@/hooks/useFilmImages";
import { useInView } from "@/hooks/useInView";
import { backdropUrl } from "@/lib/utils/tmdbImage";

const Tile = memo(({ film, isLead, detail }) => {
  const [ref, inView] = useInView();
  const { logo, isLoading } = useFilmImages(film, { logoOnly: true, enabled: inView });
  const rating = film.vote_count > 0 && film.vote_average > 0 ? film.vote_average.toFixed(1) : null;

  return (
    <Link
      ref={ref}
      to={`/film/${film.id}`}
      className={`film-bento-tile group relative isolate block overflow-hidden rounded-card bg-elevated focus-ring ${isLead ? "is-lead" : ""}`}
      aria-label={[film.title, rating && `rated ${rating}`, detail].filter(Boolean).join(", ")}
    >
      {film.backdrop_path && (
        <img
          src={backdropUrl(film.backdrop_path, isLead ? "w1280" : "w780")}
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-[1.035]"
        />
      )}
      <span
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{ background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 55%, rgba(0,0,0,0) 100%)" }}
      />
      <span aria-hidden className="absolute inset-x-0 bottom-0 flex items-end justify-between" style={{ gap: "0.75rem", padding: isLead ? "clamp(1rem, 2vw, 1.6rem)" : "0.85rem 1rem" }}>
        <span className="min-w-0 flex-1">
          {inView && (
            <TitleLogo
              title={film.title}
              logo={logo}
              isLoading={isLoading}
              align="left"
              maxWidth={isLead ? "min(100%, 22rem)" : "100%"}
              maxHeight={isLead ? "clamp(3.5rem, 7vw, 6rem)" : "clamp(2.2rem, 3.2vw, 3rem)"}
              scale={isLead ? "clamp(9rem, 15vw, 15rem)" : "clamp(5rem, 7vw, 7rem)"}
              fallbackSize={isLead ? "clamp(1.5rem, 2.6vw, 2.25rem)" : "clamp(0.95rem, 1.2vw, 1.1rem)"}
            />
          )}
          {isLead && (detail || rating) && (
            <span className="mt-3 flex flex-wrap items-center font-body text-white/90" style={{ gap: "0.5rem", fontSize: "0.85rem" }}>
              {rating && (
                <span className="inline-flex items-center font-semibold text-gold" style={{ gap: "0.1rem" }}>
                  <StarRoundedIcon sx={{ fontSize: "1rem" }} />
                  {rating}
                </span>
              )}
              {detail && <span>{detail}</span>}
            </span>
          )}
        </span>
        {!isLead && rating && (
          <span className="inline-flex flex-shrink-0 items-center font-body font-semibold text-gold" style={{ gap: "0.1rem", fontSize: "0.8rem" }}>
            <StarRoundedIcon sx={{ fontSize: "0.95rem" }} />
            {rating}
          </span>
        )}
      </span>
    </Link>
  );
});
Tile.displayName = "BentoTile";

/**
 * FilmBento — one film large and four beside it, each a still with its title
 * logo and rating. `detailFor(film)` adds a line under the lead film.
 */
const FilmBento = ({ films, detailFor }) => (
  <div className="film-bento">
    {films.slice(0, 5).map((film, index) => (
      <Tile key={film.id} film={film} isLead={index === 0} detail={index === 0 ? detailFor?.(film) : undefined} />
    ))}
  </div>
);

export default FilmBento;
