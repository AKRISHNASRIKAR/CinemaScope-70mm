import useSWR from "swr";
import FilmBand from "@/components/sections/person/FilmBand";
import { fetcher } from "@/lib/api/fetcher";

const COUNT = 12;

/** Films TMDB recommends alongside this one, as a cream band like the home page. */
const MoreLikeThis = ({ filmId }) => {
  const { data } = useSWR(`/movie/${filmId}/recommendations`, fetcher, { suspense: true });
  const films = (data?.results ?? []).filter((film) => film.backdrop_path).slice(0, COUNT);
  if (!films.length) return null;
  return <FilmBand id="film-more" title="More like this" films={films} tone="cream" showRoles={false} />;
};

export default MoreLikeThis;
