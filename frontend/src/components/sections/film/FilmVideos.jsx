import { useState } from "react";
import useSWR from "swr";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";

import PageSection, { SectionAction } from "@/components/ui/PageSection";
import VideoDialog from "@/components/ui/VideoDialog";
import { fetcher } from "@/lib/api/fetcher";
import { sortVideos } from "@/lib/utils/filmArt";

const LISTED = 3;
const MAX_VIDEOS = 24;

const Thumbnail = ({ video, size, className = "" }) => (
  <img
    src={`https://i.ytimg.com/vi/${video.key}/${size}.jpg`}
    alt=""
    loading="lazy"
    decoding="async"
    className={`h-full w-full object-cover ${className}`}
  />
);

const VideoRow = ({ video, onPlay }) => (
  <button
    type="button"
    onClick={() => onPlay(video)}
    className="group grid items-center rounded-card text-left cursor-pointer focus-ring"
    style={{ gridTemplateColumns: "minmax(7rem, 11.5rem) minmax(0, 1fr)", gap: "1rem" }}
  >
    <span className="relative block overflow-hidden rounded-card bg-elevated" style={{ aspectRatio: "16 / 9" }}>
      <Thumbnail video={video} size="mqdefault" className="transition-transform duration-slow group-hover:scale-[1.04]" />
    </span>
    <span className="min-w-0 font-body" style={{ lineHeight: 1.35 }}>
      <span className="line-clamp-2 font-semibold text-white transition-colors duration-fast group-hover:text-gold" style={{ fontSize: "0.9rem" }}>
        {video.name}
      </span>
      <span className="block text-white/75" style={{ fontSize: "0.8rem", marginTop: "0.15rem" }}>{video.type}</span>
    </span>
  </button>
);

const FilmVideos = ({ filmId }) => {
  const { data } = useSWR(`/movie/${filmId}/videos`, fetcher, { suspense: true });
  const [playing, setPlaying] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const videos = sortVideos(data?.results).slice(0, MAX_VIDEOS);
  if (!videos.length) return null;

  const [featured, ...others] = videos;
  const beside = others.slice(0, LISTED);
  const rest = others.slice(LISTED);

  return (
    <PageSection
      id="film-videos"
      title="Trailers and clips"
      action={
        rest.length > 0 && (
          <SectionAction onClick={() => setShowAll((value) => !value)} aria-expanded={showAll}>
            {showAll ? "Show fewer" : "All videos"}
          </SectionAction>
        )
      }
    >
      <div className={`grid ${beside.length ? "lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" : ""}`} style={{ gap: "1.25rem" }}>
        <button
          type="button"
          onClick={() => setPlaying(featured)}
          className="group relative block overflow-hidden rounded-card bg-elevated text-left cursor-pointer focus-ring"
          style={{ aspectRatio: "16 / 9" }}
        >
          {/* hqdefault always exists; its letterbox bars are cropped by the 16:9 frame */}
          <Thumbnail video={featured} size="hqdefault" className="transition-transform duration-slow group-hover:scale-[1.02]" />
          <span aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.2) 46%, transparent)" }} />
          <span className="absolute inset-x-0 bottom-0 flex items-center" style={{ gap: "1.1rem", padding: "clamp(1rem, 1.8vw, 1.5rem)" }}>
            <span
              aria-hidden
              className="flex flex-shrink-0 items-center justify-center rounded-full bg-gold text-black transition-colors duration-fast group-hover:bg-gold-lt"
              style={{ width: "clamp(2.75rem, 3.6vw, 3.25rem)", height: "clamp(2.75rem, 3.6vw, 3.25rem)" }}
            >
              <PlayArrowRoundedIcon sx={{ fontSize: "clamp(1.6rem, 2.1vw, 1.9rem)" }} />
            </span>
            <span className="line-clamp-2 min-w-0 font-wordmark font-bold text-white" style={{ fontSize: "clamp(0.95rem, 1.25vw, 1.1rem)", lineHeight: 1.2 }}>
              {featured.name}
            </span>
          </span>
        </button>

        {beside.length > 0 && (
          <div className="grid content-between" style={{ gap: "1.1rem" }}>
            {beside.map((video) => (
              <VideoRow key={video.id} video={video} onPlay={setPlaying} />
            ))}
          </div>
        )}
      </div>

      {showAll && (
        <div
          className="grid"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 22rem), 1fr))", gap: "1.25rem 2rem", marginTop: "1.75rem" }}
        >
          {rest.map((video) => (
            <VideoRow key={video.id} video={video} onPlay={setPlaying} />
          ))}
        </div>
      )}

      {playing && <VideoDialog video={playing} onClose={() => setPlaying(null)} />}
    </PageSection>
  );
};

export default FilmVideos;
