import { useCallback, useEffect, useRef, useState } from "react";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import FilmStillCard from "@/components/sections/FilmStillCard";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const Arrow = ({ label, onClick, disabled, isCream, children }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={label}
    className={`flex items-center justify-center rounded-full transition-colors duration-normal cursor-pointer disabled:cursor-default disabled:opacity-35 ${
      isCream ? "bg-black/[0.06] text-ink enabled:hover:bg-black/[0.14]" : "bg-white/10 text-white enabled:hover:bg-white/20"
    }`}
    style={{ width: "2.25rem", height: "2.25rem" }}
  >
    {children}
  </button>
);

/**
 * FilmBand — a full-width band of films under one huge heading, in the home
 * page's cream or dark. A sideways row, or a grid with `layout="grid"`.
 * `detailFor(film)` sets the line under each card; otherwise it shows roles.
 */
const FilmBand = ({ id: idProp, title, films, tone, layout = "row", showRoles = true, detailFor, isWatched = () => false }) => {
  const rowRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [edges, setEdges] = useState({ start: true, end: true });
  const isCream = tone === "cream";
  const id = idProp ?? `band-${title.toLowerCase().replace(/\W+/g, "-")}`;

  const updateEdges = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    setEdges({ start: row.scrollLeft <= 4, end: row.scrollLeft >= row.scrollWidth - row.clientWidth - 4 });
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    if (!row || layout !== "row") return undefined;
    row.scrollLeft = 0;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(row);
    row.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", updateEdges);
    };
  }, [films, layout, updateEdges]);

  const scroll = (direction) =>
    rowRef.current?.scrollBy({ left: direction * rowRef.current.clientWidth * 0.8, behavior: reduceMotion ? "auto" : "smooth" });

  const canScroll = layout === "row" && !(edges.start && edges.end);

  return (
    <section
      aria-labelledby={id}
      className={`band w-full overflow-hidden ${isCream ? "bg-section-light text-ink" : "bg-section-dark text-white"}`}
      style={{ paddingTop: "clamp(1.75rem, 2.8vw, 2.5rem)", paddingBottom: "clamp(0.5rem, 1vw, 0.9rem)" }}
    >
      <div
        className="flex items-end justify-between"
        style={{ gap: "1.5rem", padding: "0 var(--band-gutter)", marginBottom: "clamp(0.8rem, 1.3vw, 1.1rem)" }}
      >
        <h2
          id={id}
          className="min-w-0 font-wordmark font-black uppercase"
          style={{ fontSize: "clamp(1.9rem, 4vw, 3.4rem)", lineHeight: 0.95, letterSpacing: "-0.04em" }}
        >
          {title}
        </h2>
        <div className="flex flex-shrink-0 items-center" style={{ gap: "1.1rem" }}>
          <span className={`font-body font-medium ${isCream ? "text-ink-muted" : "text-white/75"}`} style={{ fontSize: "0.85rem" }}>
            {films.length} {films.length === 1 ? "film" : "films"}
          </span>
          {canScroll && (
            <span className="hidden sm:flex" style={{ gap: "0.5rem" }}>
              <Arrow label={`Scroll ${title} back`} onClick={() => scroll(-1)} disabled={edges.start} isCream={isCream}>
                <ChevronLeftIcon sx={{ fontSize: "1.35rem" }} />
              </Arrow>
              <Arrow label={`Scroll ${title} forward`} onClick={() => scroll(1)} disabled={edges.end} isCream={isCream}>
                <ChevronRightIcon sx={{ fontSize: "1.35rem" }} />
              </Arrow>
            </span>
          )}
        </div>
      </div>

      <div ref={rowRef} className={layout === "row" ? "band-row scrollbar-hide" : "band-grid"}>
        {films.map((film) => (
          <FilmStillCard
            key={film.id}
            film={film}
            tone={tone}
            detail={detailFor ? detailFor(film) : showRoles ? film.roles?.slice(0, 2).join(", ") : undefined}
            watched={isWatched(film.id)}
          />
        ))}
      </div>
    </section>
  );
};

export default FilmBand;
