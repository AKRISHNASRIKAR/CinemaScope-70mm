import useSWR from "swr";
import FilmStillCard from "@/components/sections/FilmStillCard";
import PageSection from "@/components/ui/PageSection";
import { fetcher } from "@/lib/api/fetcher";

const COUNT = 8;

const MoreLikeThis = ({ filmId }) => {
  const { data } = useSWR(`/movie/${filmId}/recommendations`, fetcher, { suspense: true });
  const films = (data?.results ?? []).filter((film) => film.backdrop_path).slice(0, COUNT);
  if (!films.length) return null;

  return (
    <PageSection id="film-more" title="More like this">
      <div
        className="grid"
        style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 15rem), 1fr))", gap: "1.4rem 0.9rem" }}
      >
        {films.map((film) => (
          <FilmStillCard key={film.id} film={film} ratio="2.39 / 1" />
        ))}
      </div>
    </PageSection>
  );
};

export default MoreLikeThis;
