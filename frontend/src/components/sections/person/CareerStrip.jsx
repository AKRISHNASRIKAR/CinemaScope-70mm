import { useMemo } from "react";

import FilmTimeline from "@/components/ui/FilmTimeline";

const MIN_YEARS = 8;
const LABEL_EVERY = 5; // years between axis labels

/**
 * CareerStrip — the person's films counted by year, so the shape of a career
 * shows at a glance; choosing a year lists its films. Wide screens only: the
 * bands below carry the same films.
 */
const CareerStrip = ({ films }) => {
  const periods = useMemo(() => {
    const byYear = new Map();
    for (const film of films) {
      if (!film.release_date) continue;
      const year = Number(film.release_date.slice(0, 4));
      byYear.set(year, [...(byYear.get(year) ?? []), { ...film, detail: film.roles?.[0] }]);
    }
    const known = [...byYear.keys()];
    if (!known.length) return [];
    const first = Math.min(...known);
    const last = Math.max(...known);
    return Array.from({ length: last - first + 1 }, (_, i) => {
      const year = first + i;
      return { key: year, label: String(year), films: byYear.get(year) ?? [] };
    });
  }, [films]);

  if (periods.length < MIN_YEARS) return null;

  return (
    <section className="hidden md:block page-container" aria-labelledby="career-heading">
      <div className="flex items-baseline" style={{ gap: "1rem", marginBottom: "1rem" }}>
        <h2 id="career-heading" className="font-wordmark font-bold text-white" style={{ fontSize: "clamp(1.2rem, 1.6vw, 1.4rem)" }}>
          Career
        </h2>
        <p className="font-body text-white/75" style={{ fontSize: "0.85rem" }}>
          Films by year. Choose a year to see them.
        </p>
      </div>
      <FilmTimeline
        periods={periods}
        label="Films by year"
        axisLabel={(period) => (period.key % LABEL_EVERY === 0 ? period.label : "")}
      />
    </section>
  );
};

export default CareerStrip;
