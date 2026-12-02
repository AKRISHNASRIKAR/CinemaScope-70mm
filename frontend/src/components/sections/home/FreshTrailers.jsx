import { useMemo, useState } from "react";
import useSWR from "swr";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";

import Band from "@/components/ui/Band";
import LazyImage from "@/components/ui/LazyImage";
import TitleLogo from "@/components/ui/TitleLogo";
import VideoDialog from "@/components/ui/VideoDialog";
import { useFilmImages } from "@/hooks/useFilmImages";
import { comingSoonEndpoint } from "@/lib/api/endpoints";
import { fetcher, parallelFetcher } from "@/lib/api/fetcher";
import { monthDay } from "@/lib/utils/formatDate";
import { backdropUrl } from "@/lib/utils/tmdbImage";

const CANDIDATES = 10;
const SHOWN = 5;

const pickTrailer = (videos = []) =>
  videos.find((video) => video.site === "YouTube" && video.type === "Trailer" && video.official) ??
  videos.find((video) => video.site === "YouTube" && video.type === "Trailer") ??
  videos.find((video) => video.site === "YouTube");

const PlayMark = ({ size }) => (
  <span
    aria-hidden
    className="flex items-center justify-center rounded-full border border-white/60 bg-black/45 text-white backdrop-blur-sm transition-transform duration-normal group-hover:scale-110"
    style={{ width: size, height: size }}
  >
    <PlayArrowRoundedIcon sx={{ fontSize: `calc(${size} * 0.55)` }} />
  </span>
);

const Featured = ({ film, onPlay }) => {
  const { logo, isLoading } = useFilmImages(film, { logoOnly: true });
  return (
    <button type="button" onClick={onPlay} className="trailer-featured group relative isolate block w-full overflow-hidden rounded-card text-left cursor-pointer focus-ring" aria-label={`Play ${film.trailer.name} for ${film.title}`}>
      <img src={backdropUrl(film.backdrop_path, "w1280")} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-[1.03]" />
      <span aria-hidden className="absolute inset-0 -z-10" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.1) 50%)" }} />
      <span className="absolute inset-0 flex items-center justify-center">
        <PlayMark size="clamp(3.5rem, 6vw, 4.75rem)" />
      </span>
      <span className="absolute inset-x-0 bottom-0" style={{ padding: "clamp(1rem, 2vw, 1.75rem)" }}>
        <span className="block" style={{ width: "min(60%, 20rem)" }}>
          <TitleLogo key={film.id} title={film.title} logo={logo} isLoading={isLoading} align="left" maxWidth="100%" maxHeight="clamp(3rem, 5vw, 4.5rem)" scale="clamp(8rem, 12vw, 12rem)" fallbackSize="clamp(1.4rem, 2.4vw, 2rem)" />
        </span>
        <span className="mt-2 block font-body text-white/85" style={{ fontSize: "0.85rem" }}>
          {film.trailer.name} · Opens {monthDay(film.release_date)}
        </span>
      </span>
    </button>
  );
};

/** Trailers for the next big releases: one large, the rest beside it. They play here. */
const FreshTrailers = () => {
  const { data } = useSWR(comingSoonEndpoint(), fetcher, { suspense: true });
  const candidates = useMemo(() => (data?.results ?? []).filter((film) => film.backdrop_path).slice(0, CANDIDATES), [data]);
  const { data: videos = [] } = useSWR(
    candidates.length ? candidates.map((film) => `/movie/${film.id}/videos`) : null,
    parallelFetcher,
    { suspense: true }
  );
  const films = useMemo(
    () =>
      candidates
        .map((film, index) => ({ ...film, trailer: pickTrailer(videos[index]?.results) }))
        .filter((film) => film.trailer)
        .slice(0, SHOWN),
    [candidates, videos]
  );
  const [playing, setPlaying] = useState(null);
  if (!films.length) return null;

  const [lead, ...rest] = films;
  return (
    <Band id="trailers" title="Fresh trailers" note="From the films opening next">
      <div className="trailers">
        <Featured film={lead} onPlay={() => setPlaying(lead.trailer)} />
        <ul className="flex flex-col" style={{ gap: "clamp(0.75rem, 1.2vw, 1rem)" }}>
          {rest.map((film) => (
            <li key={film.id}>
              <button type="button" onClick={() => setPlaying(film.trailer)} className="group flex w-full items-center rounded-card text-left cursor-pointer focus-ring" style={{ gap: "1rem" }}>
                <span className="media-fill block flex-shrink-0 rounded-card bg-elevated" style={{ width: "clamp(8rem, 12vw, 11rem)", aspectRatio: "16 / 9" }}>
                  <LazyImage src={backdropUrl(film.backdrop_path, "w300")} alt="" fallbackType="backdrop" className="h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <PlayMark size="2rem" />
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="block font-body font-semibold text-white line-clamp-2 group-hover:text-gold" style={{ fontSize: "0.92rem" }}>{film.title}</span>
                  <span className="block truncate font-body text-white/65" style={{ fontSize: "0.78rem", marginTop: "0.2rem" }}>{film.trailer.name}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {playing && <VideoDialog video={playing} onClose={() => setPlaying(null)} />}
    </Band>
  );
};

export default FreshTrailers;
