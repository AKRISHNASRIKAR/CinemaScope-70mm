import MovieCreationIcon from "@mui/icons-material/MovieCreation";

/* ── Base Shimmer ──────────────────────────────────────────────── */
const Shimmer = ({ className = "", style = {}, showIcon = false }) => (
  <div
    className={`skeleton rounded-[inherit] relative flex items-center justify-center ${className}`}
    style={{ width: "100%", height: "100%", ...style }}
  >
    {showIcon && (
      <MovieCreationIcon
        sx={{ color: "rgba(255,255,255,0.05)", fontSize: "clamp(2rem, 4vw, 3rem)" }}
      />
    )}
  </div>
);

/* ── Home Hero Skeleton (full viewport — matches Hero section height) ───── */
export const HomeHeroSkeleton = () => (
  <div className="relative min-h-screen w-full overflow-hidden bg-base" style={{ minHeight: "100svh" }}>
    <Shimmer className="absolute inset-0" />
    <div className="absolute inset-0 bg-gradient-to-t from-base via-base/60 to-transparent" />
    <div className="absolute inset-0 bg-gradient-to-r from-base/80 via-transparent to-transparent" />
  </div>
);

/* ── Film hero (art, title, credits) ───────────────────────────── */
export const FilmDetailHeroSkeleton = () => (
  <div className="art-frame film-hero relative w-full overflow-hidden" aria-hidden>
    <div className="skeleton absolute inset-x-0 top-0" style={{ height: "var(--art-height)", opacity: 0.5 }} />
    <div
      className="absolute inset-x-0 top-0"
      style={{ height: "var(--art-height)", background: "linear-gradient(to bottom, transparent 40%, var(--color-base))" }}
    />
    <div className="page-container film-hero-content relative">
      <div className="skeleton rounded-card" style={{ width: "min(76vw, 26rem)", height: "3.75rem" }} />
      <div className="skeleton rounded" style={{ width: "min(70vw, 24rem)", height: "1rem" }} />
      <div className="skeleton rounded" style={{ width: "min(84vw, 44rem)", height: "5.5rem" }} />
      <div className="skeleton rounded-full" style={{ width: "9rem", height: "2.6rem" }} />
    </div>
  </div>
);

/* ── Edge-to-edge portraits ────────────────────────────────────── */
export const PeopleWallSkeleton = () => (
  <div className="people-wall scrollbar-hide page-container" data-fill aria-hidden>
    {Array.from({ length: 8 }, (_, i) => (
      <div key={i} className="skeleton" style={{ aspectRatio: "3 / 4.3" }} />
    ))}
  </div>
);

/* ── Person hero (name left, portrait right) ───────────────────── */
export const PersonHeroSkeleton = () => (
  <div className="person-hero" aria-hidden>
    <div className="skeleton person-portrait" style={{ opacity: 0.6 }} />
    <div className="page-container" style={{ paddingBottom: "2rem" }}>
      <div className="person-identity grid" style={{ gap: "1.5rem" }}>
        <div className="skeleton rounded-card" style={{ width: "min(100%, 24rem)", height: "clamp(5rem, 11vw, 9rem)" }} />
        <div className="skeleton rounded" style={{ width: "min(90%, 24rem)", height: "1rem" }} />
        <div className="skeleton rounded" style={{ width: "min(100%, 36rem)", height: "5rem" }} />
      </div>
    </div>
  </div>
);

/* ── Similar Movies Row Skeleton ───────────────────────────────── */
/*
 * Used for SimilarMovies section — 6 cards in a grid,
 * matching grid-cols-2 sm:3 lg:6 with aspect-[2/3].
 */
/* ── Person Header Skeleton ────────────────────────────────────── */
/*
 * Real layout: flex-col sm:flex-row, left col sm:w-[38%] lg:w-[35%],
 * portrait aspect-[2/3], right col has name + bio lines.
 * Wrapped in center-container with paddingTop matching the page.
 */
/* ── Film Grid Skeleton ────────────────────────────────────────── */
/*
 * Used for GenrePage grid and SearchPage results.
 * Matches: gridTemplateColumns auto-fill minmax(clamp(130px,18vw,200px),1fr)
 */
export const FilmGridSkeleton = ({ count = 12 }) => (
  <div
    className="grid"
    style={{
      gridTemplateColumns: "repeat(auto-fill, minmax(clamp(130px, 18vw, 200px), 1fr))",
      gap: "clamp(0.75rem, 2vw, 1.5rem)",
    }}
  >
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="flex flex-col">
        <div className="aspect-[2/3] rounded-card bg-white/5">
          <Shimmer showIcon />
        </div>
        <div className="skeleton rounded mt-2" style={{ height: "0.75rem", width: "75%" }} />
        <div className="skeleton rounded mt-1" style={{ height: "0.6rem", width: "45%" }} />
      </div>
    ))}
  </div>
);

/* ── Ported from the standalone frontend ──────────────────────── */
export const TrendingRowSkeleton = ({ count = 6 }) => (
  <section className="w-full bg-base" style={{ paddingTop: "clamp(1.5rem,3vw,2.5rem)", paddingBottom: "clamp(0.5rem,1vw,1rem)" }}>
    <div className="center-container">
      <div
        className="border-b border-white/[0.08]"
        style={{ paddingBottom: "clamp(0.5rem,1vh,0.75rem)", marginBottom: "clamp(0.85rem,1.8vh,1.25rem)" }}
      >
        <div className="skeleton rounded" style={{ height: "0.6rem", width: "4rem", marginBottom: "0.5rem" }} />
        <div className="skeleton rounded" style={{ height: "clamp(1.1rem,2vw,1.6rem)", width: "9rem" }} />
      </div>

      <div className="flex overflow-hidden pb-2" style={{ gap: "clamp(0.75rem,1.5vw,1.25rem)" }}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex-shrink-0 flex flex-col" style={{ width: "clamp(118px, 13vw, 190px)" }}>
            <div className="aspect-[2/3] rounded-card bg-white/5">
              <Shimmer showIcon />
            </div>
            <div className="skeleton rounded" style={{ height: "0.7rem", width: "75%", marginTop: "clamp(0.4rem,0.8vh,0.6rem)" }} />
            <div className="skeleton rounded mt-1" style={{ height: "0.55rem", width: "45%" }} />
          </div>
        ))}
      </div>
    </div>
  </section>
);
