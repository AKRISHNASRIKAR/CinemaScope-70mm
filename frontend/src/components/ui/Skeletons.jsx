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

/* ── Genre Row Carousel Skeleton ───────────────────────────────── */
/*
 * Used inside GenreRow — matches the wide editorial carousel treatment.
 */
export const GenreRowSkeleton = () => (
  <div
    className="flex overflow-hidden"
    style={{
      gap: "clamp(0.75rem, 2vw, 1.25rem)",
      marginTop: "clamp(1rem, 2vh, 1.5rem)",
    }}
  >
    {Array.from({ length: 2 }).map((_, i) => (
      <div
        key={i}
        className="flex-shrink-0"
        style={{ width: "clamp(230px, 38vw, 460px)" }}
      >
        <div className="aspect-[16/9] overflow-hidden rounded-card bg-white/5">
          <Shimmer showIcon />
        </div>
        <div className="skeleton rounded mt-2" style={{ height: "0.75rem", width: "74%" }} />
        <div className="skeleton rounded mt-1" style={{ height: "0.55rem", width: "30%" }} />
      </div>
    ))}
  </div>
);

/* ── Film Row Skeleton ─────────────────────────────────────────── */
/*
 * Used for: SimilarMovies (FilmPage) and FilmographyRow (Person page).
 * Real filmography card width: clamp(100px, 12vw, 180px), aspect-[2/3].
 */
export const FilmRowSkeleton = ({ count = 5 }) => (
  <div className="flex overflow-hidden pb-4" style={{ gap: "clamp(0.75rem, 1.5vw, 1.25rem)" }}>
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="flex-shrink-0 flex flex-col"
        style={{ width: "clamp(100px, 12vw, 180px)" }}
      >
        <div className="aspect-[2/3] rounded-card bg-white/5">
          <Shimmer showIcon />
        </div>
        <div className="skeleton rounded mt-2" style={{ height: "0.75rem", width: "75%" }} />
        <div className="skeleton rounded mt-1" style={{ height: "0.6rem", width: "40%" }} />
      </div>
    ))}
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

export const SearchResultsSkeleton = ({ rows = 5, people = 4 }) => (
  <div className="flex flex-wrap items-start" style={{ gap: "clamp(1.5rem, 4vw, 3.5rem)" }}>
    {/* Films column */}
    <div style={{ flex: "3 1 clamp(300px, 45vw, 620px)", minWidth: 0 }}>
      <div
        className="skeleton rounded"
        style={{ height: "clamp(1rem,1.8vw,1.4rem)", width: "6rem", marginBottom: "clamp(0.85rem,1.8vh,1.25rem)" }}
      />
      <div className="flex flex-col" style={{ gap: "clamp(0.5rem, 1.2vh, 0.85rem)" }}>
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="flex items-stretch rounded-card border border-white/[0.06] bg-white/[0.02]"
            style={{ gap: "clamp(0.75rem, 1.6vw, 1.25rem)", padding: "clamp(0.5rem, 1vw, 0.75rem)" }}
          >
            <div
              className="flex-shrink-0 rounded-card bg-white/5"
              style={{ width: "clamp(58px, 8vw, 92px)", aspectRatio: "2 / 3" }}
            >
              <Shimmer />
            </div>
            <div className="flex-1 min-w-0 flex flex-col justify-center" style={{ gap: "0.5rem" }}>
              <div className="skeleton rounded" style={{ height: "clamp(0.9rem,1.6vw,1.25rem)", width: "55%" }} />
              <div className="skeleton rounded" style={{ height: "0.6rem", width: "30%" }} />
              <div className="skeleton rounded" style={{ height: "0.55rem", width: "90%" }} />
              <div className="skeleton rounded" style={{ height: "0.55rem", width: "70%" }} />
            </div>
          </div>
        ))}
      </div>
    </div>

    {/* People column */}
    <div style={{ flex: "1 1 clamp(240px, 24vw, 320px)", minWidth: 0 }}>
      <div
        className="skeleton rounded"
        style={{ height: "clamp(1rem,1.8vw,1.4rem)", width: "5rem", marginBottom: "clamp(0.85rem,1.8vh,1.25rem)" }}
      />
      <div
        className="grid"
        style={{
          gridTemplateColumns: "repeat(auto-fill, minmax(clamp(96px, 12vw, 132px), 1fr))",
          gap: "clamp(0.9rem, 2vw, 1.4rem)",
        }}
      >
        {Array.from({ length: people }).map((_, i) => (
          <div
            key={i}
            className="bg-white/90 flex flex-col"
            style={{
              padding: "clamp(6px,0.8vw,10px) clamp(6px,0.8vw,10px) clamp(18px,2.5vw,28px)",
              borderRadius: "2px",
              boxShadow: "3px 4px 14px rgba(0,0,0,0.35)",
            }}
          >
            <div className="w-full aspect-[3/4]">
              <Shimmer style={{ borderRadius: "1px" }} />
            </div>
            <div style={{ paddingTop: "clamp(6px,0.8vw,10px)" }}>
              <div className="skeleton rounded" style={{ height: "0.5rem", width: "80%" }} />
              <div className="skeleton rounded mt-1" style={{ height: "0.4rem", width: "55%" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);
