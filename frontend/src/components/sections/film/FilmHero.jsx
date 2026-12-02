import { useState } from "react";
import { Link } from "react-router-dom";
import useSWR from "swr";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";

import BillingBlock from "@/components/ui/BillingBlock";
import FittedArt from "@/components/ui/FittedArt";
import TitleLogo from "@/components/ui/TitleLogo";
import VideoDialog from "@/components/ui/VideoDialog";
import { useBestStill } from "@/hooks/useBestStill";
import { useFilmImages } from "@/hooks/useFilmImages";
import { fetcher } from "@/lib/api/fetcher";
import { filmBillingLines, sortVideos } from "@/lib/utils/filmArt";

const BILLING_SIZE = "clamp(1.1rem, 1.75vw, 1.5rem)";

const formatRuntime = (minutes) => {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return [hours ? `${hours}h` : null, mins ? `${mins}m` : null].filter(Boolean).join(" ");
};

/* Space is held for the credits so the page below doesn't jump. */
const Billing = ({ filmId }) => {
  const { data, error } = useSWR(`/movie/${filmId}/credits`, fetcher);
  if (error) return null;

  return (
    <div style={{ minHeight: data ? undefined : `calc(${BILLING_SIZE} * 3.66)`, maxWidth: "62rem" }}>
      {data && <BillingBlock lines={filmBillingLines(data)} size={BILLING_SIZE} />}
    </div>
  );
};

const TrailerButton = ({ filmId }) => {
  const { data } = useSWR(`/movie/${filmId}/videos`, fetcher);
  const [open, setOpen] = useState(false);
  const trailer = sortVideos(data?.results).find((video) => video.type === "Trailer" || video.type === "Teaser");

  if (data && !trailer) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!trailer}
        className="inline-flex items-center justify-center rounded-full bg-gold font-body font-semibold text-black transition-colors duration-normal hover:bg-gold-lt cursor-pointer focus-ring disabled:cursor-wait"
        style={{ gap: "0.45rem", minHeight: "2.6rem", padding: "0.55rem 1.2rem 0.55rem 0.95rem", fontSize: "0.92rem" }}
      >
        <PlayArrowRoundedIcon sx={{ fontSize: "1.3rem" }} />
        Watch trailer
      </button>
      {open && trailer && <VideoDialog video={trailer} onClose={() => setOpen(false)} />}
    </>
  );
};

/**
 * FilmHero — the film's art fading into the page, with title logo, facts and
 * poster credits set below it.
 */
const FilmHero = ({ film, certification }) => {
  const { logo, poster, isLoading } = useFilmImages(film);
  const still = useBestStill(film);
  const facts = [film.release_date?.slice(0, 4), formatRuntime(film.runtime), certification].filter(Boolean);
  const genres = (film.genres ?? []).slice(0, 3);

  return (
    <section className="art-frame film-hero relative isolate w-full overflow-hidden text-white">
      <div className="absolute inset-0 -z-10" aria-hidden>
        <div className="transition-opacity duration-slow" style={{ opacity: still || !film.backdrop_path ? 1 : 0 }}>
          <FittedArt still={still} poster={poster} posterPending={isLoading} />
        </div>
        <div
          className="absolute inset-x-0 top-0"
          style={{ height: "9rem", background: "linear-gradient(to bottom, rgba(9,9,9,0.6), transparent)" }}
        />
      </div>

      <div className="page-container film-hero-content">
        <TitleLogo
          key={film.id}
          as="h1"
          title={film.title}
          logo={logo}
          isLoading={isLoading}
          maxWidth="min(82vw, 36rem)"
          maxHeight="clamp(3.75rem, 12svh, 6.75rem)"
          scale="clamp(6rem, 9.5vw, 9rem)"
          fallbackSize="clamp(2.2rem, 4.4vw, 3.75rem)"
        />

        <div
          className="flex flex-wrap items-center justify-center font-body font-medium text-white"
          style={{ gap: "0.35rem 1.15rem", fontSize: "0.88rem" }}
        >
          {film.vote_count > 0 && film.vote_average > 0 && (
            <span className="inline-flex items-center font-semibold text-gold" style={{ gap: "0.2rem" }}>
              <StarRoundedIcon sx={{ fontSize: "1.15rem" }} />
              <span className="sr-only">TMDB rating </span>
              {film.vote_average.toFixed(1)}
            </span>
          )}
          {facts.map((fact) => (
            <span key={fact}>{fact}</span>
          ))}
          {genres.length > 0 && (
            <span>
              {genres.map((genre, index) => (
                <span key={genre.id}>
                  {index > 0 && ", "}
                  <Link to={`/genre/${genre.id}`} className="rounded-sm transition-colors duration-fast hover:text-gold">
                    {genre.name}
                  </Link>
                </span>
              ))}
            </span>
          )}
        </div>

        <Billing filmId={film.id} />
        <TrailerButton filmId={film.id} />
      </div>
    </section>
  );
};

export default FilmHero;
