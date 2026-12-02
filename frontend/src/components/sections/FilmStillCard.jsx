import { memo } from "react";
import { Link } from "react-router-dom";
import StarRoundedIcon from "@mui/icons-material/StarRounded";

import LazyImage from "@/components/ui/LazyImage";
import TitleLogo from "@/components/ui/TitleLogo";
import { useFilmImages } from "@/hooks/useFilmImages";
import { useInView } from "@/hooks/useInView";
import { backdropUrl, posterUrl } from "@/lib/utils/tmdbImage";

/**
 * FilmStillCard — a film's still with its title logo, and title, year and
 * rating underneath. The logo is only looked up as the card nears the screen.
 *
 * Props:
 *   film    — TMDB film
 *   tone    — "dark" | "cream", the surface it sits on
 *   detail  — line under the title, e.g. the role played
 *   ratio   — CSS aspect-ratio of the still
 *   watched — mark as seen
 */
const FilmStillCard = ({ film, tone = "dark", detail, ratio = "16 / 9", watched = false }) => {
  const [ref, inView] = useInView();
  const { logo, isLoading } = useFilmImages(film, { logoOnly: true, enabled: inView });
  const isCream = tone === "cream";
  const year = film.release_date?.slice(0, 4);
  const muted = isCream ? "text-ink-muted" : "text-white/70";
  const gold = isCream ? "text-gold-ink" : "text-gold";

  return (
    <Link
      ref={ref}
      to={`/film/${film.id}`}
      className="group block min-w-0 rounded-card focus-ring"
      aria-label={[film.title, year, detail, watched && "watched"].filter(Boolean).join(", ")}
    >
      <div
        className="relative overflow-hidden rounded-card bg-elevated"
        style={{ aspectRatio: ratio, boxShadow: isCream ? "0 18px 40px rgba(0,0,0,0.16)" : "0 18px 44px rgba(0,0,0,0.4)" }}
      >
        <LazyImage
          src={backdropUrl(film.backdrop_path, "w780") ?? posterUrl(film.poster_path, "w500")}
          alt=""
          fallbackType="backdrop"
          className="h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-[1.035]"
        />
        <span
          aria-hidden
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.16) 62%, rgba(0,0,0,0.04) 100%)" }}
        />
        {inView && (
          <span aria-hidden className="absolute" style={{ left: "5%", bottom: "8%", width: "68%" }}>
            <TitleLogo
              title={film.title}
              logo={logo}
              isLoading={isLoading}
              align="left"
              maxWidth="100%"
              maxHeight="clamp(2.4rem, 3.6vw, 3.1rem)"
              scale="clamp(3.6rem, 5vw, 4.5rem)"
              fallbackSize="clamp(0.95rem, 1.25vw, 1.15rem)"
            />
          </span>
        )}
      </div>

      <div className="flex items-center" style={{ gap: "0.6rem", marginTop: "0.55rem" }}>
        <h3
          className={`min-w-0 flex-1 truncate font-wordmark font-black uppercase transition-colors duration-fast ${
            isCream ? "text-ink group-hover:text-gold-ink" : "text-white group-hover:text-gold"
          }`}
          style={{ fontSize: "clamp(0.82rem, 0.95vw, 0.9rem)", letterSpacing: "-0.03em", lineHeight: 1.3 }}
        >
          {film.title}
        </h3>
        {year && <span className={`flex-shrink-0 font-body font-medium ${muted}`} style={{ fontSize: "0.8rem" }}>{year}</span>}
        {film.vote_count > 0 && film.vote_average > 0 && (
          <span className={`inline-flex flex-shrink-0 items-center font-body font-medium ${gold}`} style={{ fontSize: "0.8rem", gap: "0.1rem" }}>
            <StarRoundedIcon sx={{ fontSize: "0.95rem" }} />
            {film.vote_average.toFixed(1)}
          </span>
        )}
      </div>
      {(detail || watched) && (
        <p className={`truncate font-body ${muted}`} style={{ fontSize: "0.78rem", marginTop: "0.05rem" }}>
          {[detail, watched && "Watched"].filter(Boolean).join(", ")}
        </p>
      )}
    </Link>
  );
};

export default memo(FilmStillCard);
