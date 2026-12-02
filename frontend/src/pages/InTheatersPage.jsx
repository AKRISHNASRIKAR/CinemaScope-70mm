import { useSearchParams } from "react-router-dom";

import FilmListLayout from "@/components/layout/FilmListLayout";
import { inTheatersEndpoint } from "@/lib/api/endpoints";
import { GENRES } from "@/lib/constants/genres";
import { monthDay } from "@/lib/utils/formatDate";

/** Every film that opened in the last month, most watched first; ?genre= narrows it. */
const InTheatersPage = () => {
  const [params, setParams] = useSearchParams();
  const genreId = Number(params.get("genre")) || null;
  const genre = GENRES.find((item) => item.id === genreId);

  const choose = (id) => {
    setParams(id ? { genre: String(id) } : {});
    window.scrollTo({ top: 0 });
  };

  const chip = (active) =>
    `block rounded-full font-body transition-colors duration-fast cursor-pointer focus-ring ${
      active ? "bg-white font-semibold text-black" : "bg-white/[0.08] font-medium text-white/85 hover:bg-white/15 hover:text-white"
    }`;

  return (
    <FilmListLayout
      key={genreId ?? "all"}
      title={genre ? `${genre.name} in theaters` : "In theaters now"}
      note="Films that opened in cinemas in the last month, most watched first."
      seo={{
        title: genre ? `${genre.name} films in theaters` : "In theaters now",
        path: `/in-theaters${genre ? `?genre=${genre.id}` : ""}`,
      }}
      endpoint={(page) => inTheatersEndpoint(genreId, page)}
      detailFor={(film) => `In cinemas since ${monthDay(film.release_date)}`}
      empty="Nothing in this genre opened in the last month."
      heroExtra={
        <nav aria-label="Genres" className="w-full" style={{ marginTop: "clamp(1.25rem, 2.2vw, 1.75rem)" }}>
          <ul className="flex overflow-x-auto scrollbar-hide md:flex-wrap md:justify-center" style={{ gap: "0.5rem", paddingBottom: "0.25rem" }}>
            <li className="flex-shrink-0">
              <button type="button" onClick={() => choose(null)} aria-pressed={!genre} className={chip(!genre)} style={{ padding: "0.4rem 0.9rem", fontSize: "0.82rem", backdropFilter: "blur(12px)" }}>
                All genres
              </button>
            </li>
            {GENRES.map((item) => (
              <li key={item.id} className="flex-shrink-0">
                <button
                  type="button"
                  onClick={() => choose(item.id)}
                  aria-pressed={item.id === genreId}
                  className={chip(item.id === genreId)}
                  style={{ padding: "0.4rem 0.9rem", fontSize: "0.82rem", backdropFilter: "blur(12px)" }}
                >
                  {item.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      }
    />
  );
};

export default InTheatersPage;
