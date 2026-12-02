import { useMemo } from "react";
import useSWR from "swr";

import FilmStillCard from "@/components/sections/FilmStillCard";
import Band from "@/components/ui/Band";
import { iso, releasesBetween } from "@/lib/api/endpoints";
import { parallelFetcher } from "@/lib/api/fetcher";

const WEEKS = 4;
const PER_WEEK = 8; // two rows of four at most
const PAGES = 2; // TMDB pages of releases to sort into weeks

const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};
const shortDate = (date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
const range = (start) => {
  const end = addDays(start, 6);
  return start.getMonth() === end.getMonth() ? `${shortDate(start)} – ${end.getDate()}` : `${shortDate(start)} – ${shortDate(end)}`;
};

/** Mondays from this week on. */
function weekStarts() {
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: WEEKS }, (_, i) => addDays(monday, i * 7));
}

/**
 * Coming soon, week by week. A week with more openings grows sideways, two
 * rows at most, so the section keeps its height until a week fills the width.
 */
const ComingSoonWeeks = () => {
  const starts = useMemo(weekStarts, []);
  const from = iso(new Date());
  const to = iso(addDays(starts.at(-1), 6));
  const { data } = useSWR(
    Array.from({ length: PAGES }, (_, i) => releasesBetween(from, to, i + 1)),
    parallelFetcher,
    { suspense: true }
  );

  const weeks = useMemo(() => {
    const seen = new Set();
    const films = (data ?? [])
      .flatMap((page) => page?.results ?? [])
      .filter((film) => film.backdrop_path && film.release_date && !seen.has(film.id) && seen.add(film.id));
    return starts.map((start, index) => {
      const end = iso(addDays(start, 6));
      const inWeek = films
        .filter((film) => film.release_date >= iso(start) && film.release_date <= end && film.release_date >= from)
        .slice(0, PER_WEEK) // most popular first
        .sort((a, b) => a.release_date.localeCompare(b.release_date));
      return {
        key: iso(start),
        label: index === 0 ? "This week" : index === 1 ? "Next week" : range(start),
        range: index < 2 ? range(start) : null,
        films: inWeek,
      };
    });
  }, [data, starts, from]);

  if (!weeks.some((week) => week.films.length)) return null;

  return (
    <Band id="coming-soon" tone="cream" title="Coming soon" note={`Week by week, through ${shortDate(addDays(starts.at(-1), 6))}`}>
      <div className="weeks">
        {weeks.map((week, index) => {
          const count = week.films.length;
          const span = Math.max(1, Math.ceil(count / 2));
          return (
            <section key={week.key} className="week" style={{ "--span": span, "--rows": count > 1 ? 2 : 1 }} aria-label={`${week.label}${week.range ? `, ${week.range}` : ""}`}>
              <header style={{ marginBottom: "0.9rem" }}>
                <h3 className="font-body font-semibold text-ink" style={{ fontSize: "0.95rem" }}>{week.label}</h3>
                <p className="font-body text-ink-muted" style={{ fontSize: "0.8rem", minHeight: "1.2em", marginTop: "0.1rem" }}>{week.range}</p>
                <div style={{ height: "2px", marginTop: "0.65rem", background: index === 0 ? "var(--color-gold-ink)" : "rgb(17 17 17 / 0.15)" }} />
              </header>
              {count ? (
                <div className="week-films">
                  {week.films.map((film) => (
                    <FilmStillCard
                      key={film.id}
                      film={film}
                      tone="cream"
                      detail={`Opens ${new Date(`${film.release_date}T00:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`}
                    />
                  ))}
                </div>
              ) : (
                <p className="font-body text-ink-muted" style={{ fontSize: "0.875rem" }}>No wide releases this week.</p>
              )}
            </section>
          );
        })}
      </div>
    </Band>
  );
};

export default ComingSoonWeeks;
