import { Link } from "react-router-dom";
import useSWR from "swr";

import Band from "@/components/ui/Band";
import LazyImage from "@/components/ui/LazyImage";
import BandLink from "@/components/ui/BandLink";
import RowArrows from "@/components/ui/RowArrows";
import { useRowScroll } from "@/hooks/useRowScroll";
import { fetcher } from "@/lib/api/fetcher";
import { posterUrl } from "@/lib/utils/tmdbImage";

/** The ten films most people are looking at this week, by TMDB's weekly trending list. */
const TopTen = () => {
  const { data } = useSWR("/trending/movie/week", fetcher, { suspense: true });
  const films = (data?.results ?? []).filter((film) => film.poster_path).slice(0, 10);
  const row = useRowScroll([films.length]);
  if (!films.length) return null;

  return (
    <Band id="top-ten" title="Top 10 this week" note="The films most people are looking up this week" action={<span className="flex items-center" style={{ gap: "0.75rem" }}><RowArrows row={row} label="the top ten" /><BandLink to="/trending" /></span>}>
      <ol ref={row.ref} className="top-ten scrollbar-hide">
        {films.map((film, index) => (
          <li key={film.id}>
            <Link to={`/film/${film.id}`} className="group flex items-end rounded-card focus-ring" aria-label={`${index + 1}. ${film.title}`}>
              <span aria-hidden className="top-ten-number">{index + 1}</span>
              <span className="top-ten-poster media-fill block rounded-card bg-elevated">
                <LazyImage
                  src={posterUrl(film.poster_path, "w342")}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-[1.04]"
                />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Band>
  );
};

export default TopTen;
