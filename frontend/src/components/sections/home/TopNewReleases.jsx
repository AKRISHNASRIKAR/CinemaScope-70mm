import useSWR from "swr";

import FilmStillCard from "@/components/sections/FilmStillCard";
import Band from "@/components/ui/Band";
import BandLink from "@/components/ui/BandLink";
import RowArrows from "@/components/ui/RowArrows";
import { useRowScroll } from "@/hooks/useRowScroll";
import { iso, releasesBetween } from "@/lib/api/endpoints";
import { fetcher } from "@/lib/api/fetcher";

const DAYS = 7;

const opens = (date) =>
  `Opens ${new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`;

/** What opens in cinemas over the next seven days, most anticipated first, in one row. */
const TopNewReleases = () => {
  const today = new Date();
  const end = new Date(today);
  end.setDate(end.getDate() + DAYS - 1);
  const { data } = useSWR(releasesBetween(iso(today), iso(end)), fetcher, { suspense: true });
  const films = (data?.results ?? []).filter((film) => film.backdrop_path).slice(0, 12);
  const row = useRowScroll([films.length]);
  if (!films.length) return null;

  return (
    <Band
      id="coming-soon"
      tone="cream"
      title="Top new releases"
      note="Opening in cinemas over the next seven days"
      action={
        <span className="flex items-center" style={{ gap: "0.75rem" }}>
          <RowArrows row={row} label="new releases" tone="cream" />
          <BandLink to="/coming-soon" tone="cream" />
        </span>
      }
    >
      <ul ref={row.ref} className="bleed-row scrollbar-hide">
        {films.map((film) => (
          <li key={film.id}>
            <FilmStillCard film={film} tone="cream" detail={opens(film.release_date)} />
          </li>
        ))}
      </ul>
    </Band>
  );
};

export default TopNewReleases;
