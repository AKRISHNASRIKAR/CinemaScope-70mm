import { Link } from "react-router-dom";
import useSWR from "swr";

import FilmBento from "@/components/sections/FilmBento";
import Band from "@/components/ui/Band";
import { inTheatersEndpoint } from "@/lib/api/endpoints";
import { fetcher } from "@/lib/api/fetcher";
import { monthDay } from "@/lib/utils/formatDate";

/** In theaters: five films, the full list a click away. */
const HomeInTheaters = () => {
  const { data } = useSWR(inTheatersEndpoint(), fetcher, { suspense: true });
  const films = (data?.results ?? []).filter((film) => film.backdrop_path);
  if (!films.length) return null;

  return (
    <Band
      id="in-theaters"
      tone="cream"
      title="In theaters"
      note="Playing now, most watched first"
      action={
        <Link to="/in-theaters" className="rounded-sm font-body font-semibold text-ink hover:text-gold-ink focus-ring" style={{ fontSize: "0.9rem" }}>
          See all
        </Link>
      }
    >
      <FilmBento films={films} detailFor={(film) => `In cinemas since ${monthDay(film.release_date)}`} />
    </Band>
  );
};

export default HomeInTheaters;
