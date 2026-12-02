import { useMemo } from "react";
import { Link } from "react-router-dom";
import { posterUrl } from "@/lib/utils/tmdbImage";

const MAX_STACK_HEIGHT = 168; // px, for the busiest year
const POSTER_HEIGHT = 39;
const GAP = 3;
const LABEL_EVERY = 4; // columns between year labels
const MIN_YEARS = 8;

/**
 * CareerStrip — every film as a small poster, stacked by year, so the shape
 * of a career shows at a glance. Wide screens only; the bands below carry the
 * same films.
 */
const CareerStrip = ({ films }) => {
  const { years, columns, busiest } = useMemo(() => {
    const byYear = new Map();
    for (const film of films) {
      if (!film.poster_path || !film.release_date) continue;
      const year = Number(film.release_date.slice(0, 4));
      byYear.set(year, [...(byYear.get(year) ?? []), film]);
    }
    const known = [...byYear.keys()];
    const first = Math.min(...known);
    const last = Math.max(...known);
    return {
      years: known.length ? Array.from({ length: last - first + 1 }, (_, i) => first + i) : [],
      columns: byYear,
      busiest: Math.max(0, ...[...byYear.values()].map((list) => list.length)),
    };
  }, [films]);

  if (years.length < MIN_YEARS) return null;

  const height = Math.max(20, Math.min(POSTER_HEIGHT, MAX_STACK_HEIGHT / busiest - GAP));

  return (
    <section className="hidden lg:block page-container" aria-labelledby="career-heading">
      <div className="flex items-baseline" style={{ gap: "1rem", marginBottom: "0.8rem" }}>
        <h2 id="career-heading" className="font-wordmark font-bold text-white" style={{ fontSize: "clamp(1.2rem, 1.6vw, 1.4rem)" }}>
          Career
        </h2>
        <p className="font-body text-white/75" style={{ fontSize: "0.85rem" }}>Every poster is a film, stacked by year.</p>
      </div>
      <ol
        className="grid items-end"
        style={{ gridTemplateColumns: `repeat(${years.length}, minmax(0, 1fr))`, listStyle: "none" }}
      >
        {years.map((year, index) => (
          <li key={year} className="flex min-w-0 flex-col items-center">
            <span className="flex flex-col-reverse items-center border-b border-white/15 w-full" style={{ gap: `${GAP}px`, paddingBottom: `${GAP}px` }}>
              {(columns.get(year) ?? []).map((film) => (
                <Link
                  key={film.id}
                  to={`/film/${film.id}`}
                  title={`${film.title}, ${year}`}
                  aria-label={`${film.title}, ${year}`}
                  className="block overflow-hidden transition-transform duration-fast hover:z-10 hover:scale-[1.6] focus-visible:z-10 focus-visible:scale-[1.6]"
                  style={{ height: `${height}px`, width: `${(height * 2) / 3}px`, maxWidth: "94%", borderRadius: "2px" }}
                >
                  <img src={posterUrl(film.poster_path, "w92")} alt="" loading="lazy" className="h-full w-full object-cover" />
                </Link>
              ))}
            </span>
            <span className="font-body text-white/75" style={{ fontSize: "0.75rem", height: "1.5rem", paddingTop: "0.4rem", whiteSpace: "nowrap" }}>
              {index % LABEL_EVERY === 0 ? year : ""}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default CareerStrip;
