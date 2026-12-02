import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { posterUrl } from "@/lib/utils/tmdbImage";

const BAR_HEIGHT = 128; // px, for the busiest period
const BLOCK = 14; // px per film, at most
const GAP = 2; // px between blocks

/**
 * FilmTimeline — films counted by period (years of a career, months of a
 * year) as bars of one block per film. Choosing a bar lists its films below.
 *
 * Props:
 *   periods   — [{ key, label, films: [{ id, title, poster_path, detail }] }], in order
 *   label     — accessible name for the chart
 *   tone      — "dark" | "cream", the surface it sits on
 *   axisLabel — (period, index) => text under the bar, or "" for none
 *   initialKey — period chosen first; defaults to the latest with films
 */
const FilmTimeline = ({ periods, label, tone = "dark", axisLabel = (period) => period.label, initialKey }) => {
  const isCream = tone === "cream";
  const buttons = useRef([]);
  const latestWithFilms = useMemo(() => [...periods].reverse().find((period) => period.films.length)?.key, [periods]);
  const [chosen, setChosen] = useState(initialKey ?? latestWithFilms);
  const active = periods.find((period) => period.key === chosen) ?? periods.find((period) => period.key === latestWithFilms);

  const busiest = Math.max(1, ...periods.map((period) => period.films.length));
  const step = Math.min(BLOCK + GAP, BAR_HEIGHT / busiest);
  const blocks = step >= 5; // with many films a block would be a sliver: draw one bar
  const chartHeight = Math.ceil(busiest * step); // a quiet year gets a short chart, not empty space

  const choose = (index) => {
    const period = periods[Math.max(0, Math.min(periods.length - 1, index))];
    setChosen(period.key);
    buttons.current[periods.indexOf(period)]?.focus();
  };

  const onKeyDown = (event) => {
    const index = periods.indexOf(active);
    const moves = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: periods.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    choose(moves[event.key]);
  };

  const ink = isCream ? "var(--color-ink)" : "#fff";
  const muted = isCream ? "text-ink-muted" : "text-white/70";

  return (
    <div className="film-timeline">
      <div
        role="radiogroup"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="grid items-end"
        style={{ gridTemplateColumns: `repeat(${periods.length}, minmax(0, 1fr))` }}
      >
        {periods.map((period, index) => {
          const count = period.films.length;
          const isActive = period === active;
          return (
            <button
              key={period.key}
              ref={(node) => (buttons.current[index] = node)}
              type="button"
              role="radio"
              aria-checked={isActive}
              tabIndex={isActive ? 0 : -1}
              aria-label={`${period.label}, ${count} ${count === 1 ? "film" : "films"}`}
              onClick={() => setChosen(period.key)}
              className="group flex min-w-0 flex-col items-center justify-end rounded-sm cursor-pointer focus-ring"
              style={{ height: `${chartHeight + 34}px` }}
            >
              <span
                className={`font-body font-semibold transition-opacity duration-fast ${isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
                style={{ fontSize: "0.75rem", color: ink, marginBottom: "0.35rem" }}
                aria-hidden
              >
                {count}
              </span>
              <span
                aria-hidden
                className={`film-timeline-bar flex w-full flex-col-reverse items-center ${isActive ? "is-active" : ""}`}
                style={{ gap: blocks ? `${GAP}px` : 0, color: ink }}
              >
                {blocks
                  ? period.films.map((film) => (
                      <span key={film.id} className="film-timeline-block" style={{ height: `${step - GAP}px` }} />
                    ))
                  : count > 0 && <span className="film-timeline-block" style={{ height: `${step * count}px` }} />}
              </span>
            </button>
          );
        })}
      </div>

      {/* Axis */}
      <div
        aria-hidden
        className={`grid border-t ${isCream ? "border-black/15" : "border-white/15"}`}
        style={{ gridTemplateColumns: `repeat(${periods.length}, minmax(0, 1fr))`, paddingTop: "0.45rem" }}
      >
        {periods.map((period, index) => (
          <span
            key={period.key}
            className={`text-center font-body ${period === active ? "font-semibold" : muted}`}
            style={{ fontSize: "0.75rem", whiteSpace: "nowrap", color: period === active ? ink : undefined }}
          >
            {axisLabel(period, index)}
          </span>
        ))}
      </div>

      {/* The chosen period's films */}
      {active && (
        <div aria-live="polite" style={{ marginTop: "clamp(1.25rem, 2vw, 1.6rem)" }}>
          <p className="font-body" style={{ fontSize: "0.9rem", color: ink }}>
            <span className="font-semibold">{active.label}</span>
            <span className={muted}>
              {" "}
              · {active.films.length} {active.films.length === 1 ? "film" : "films"}
            </span>
          </p>
          {active.films.length > 0 && (
            <ul className="flex overflow-x-auto scrollbar-hide" style={{ gap: "0.9rem", marginTop: "0.8rem", paddingBottom: "0.25rem" }}>
              {active.films.map((film) => (
                <li key={film.id} className="flex-shrink-0" style={{ width: "5.75rem" }}>
                  <Link to={`/film/${film.id}`} className="group block rounded-sm focus-ring">
                    <span className={`block overflow-hidden rounded-sm ${isCream ? "bg-black/10" : "bg-white/10"}`} style={{ aspectRatio: "2 / 3" }}>
                      {film.poster_path && (
                        <img src={posterUrl(film.poster_path, "w154")} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-normal group-hover:scale-[1.04]" />
                      )}
                    </span>
                    <span className="block font-body font-medium line-clamp-2" style={{ fontSize: "0.78rem", lineHeight: 1.3, marginTop: "0.45rem", color: ink }}>
                      {film.title}
                    </span>
                    {film.detail && (
                      <span className={`block truncate font-body ${muted}`} style={{ fontSize: "0.72rem", marginTop: "0.1rem" }}>
                        {film.detail}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default FilmTimeline;
