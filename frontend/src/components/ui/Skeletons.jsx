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

/* ── Bands (home, genre, in theaters) ──────────────────────────────
   Each matches its section's layout so nothing jumps when data lands. */
const block = (tone) => (tone === "cream" ? "skeleton-cream" : "skeleton");

export const BandSkeleton = ({ tone = "dark", children }) => (
  <section
    aria-hidden
    className={`band w-full ${tone === "cream" ? "bg-section-light" : "bg-section-dark"}`}
    style={{ padding: "clamp(2.25rem, 4vw, 3.5rem) 0" }}
  >
    <div style={{ padding: "0 var(--band-gutter)" }}>
      <div className={`${block(tone)} rounded`} style={{ height: "clamp(1.9rem, 4vw, 3.2rem)", width: "min(22rem, 60%)" }} />
      <div className={`${block(tone)} rounded`} style={{ height: "0.8rem", width: "14rem", marginTop: "0.8rem" }} />
      <div style={{ marginTop: "clamp(1.5rem, 2.5vw, 2rem)" }}>{children}</div>
    </div>
  </section>
);

const StillBlock = ({ tone, lines = true }) => (
  <div>
    <div className={`${block(tone)} rounded-card`} style={{ aspectRatio: "16 / 9" }} />
    {lines && (
      <>
        <div className={`${block(tone)} rounded`} style={{ height: "0.8rem", width: "70%", marginTop: "0.65rem" }} />
        <div className={`${block(tone)} rounded`} style={{ height: "0.65rem", width: "40%", marginTop: "0.4rem" }} />
      </>
    )}
  </div>
);

export const StillGridSkeleton = ({ tone = "dark", count = 8 }) => (
  <div className="band-grid" style={{ padding: 0 }} aria-hidden>
    {Array.from({ length: count }, (_, i) => (
      <StillBlock key={i} tone={tone} />
    ))}
  </div>
);

export const BentoSkeleton = ({ tone = "cream" }) => (
  <div className="film-bento" aria-hidden>
    {Array.from({ length: 5 }, (_, i) => (
      <div key={i} className={`film-bento-tile ${i === 0 ? "is-lead" : ""} ${block(tone)}`} style={{ boxShadow: "none" }} />
    ))}
  </div>
);

export const RankingSkeleton = ({ count = 10 }) => (
  <div className="genre-ranking" aria-hidden>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex items-center" style={{ gap: "1rem", padding: "0.6rem 0" }}>
        <div className="skeleton rounded" style={{ width: "3.2rem", height: "2.4rem" }} />
        <div className="skeleton rounded-card" style={{ width: "clamp(6.5rem, 11vw, 9.5rem)", aspectRatio: "16 / 9" }} />
        <div className="flex-1">
          <div className="skeleton rounded" style={{ height: "0.85rem", width: "60%" }} />
          <div className="skeleton rounded" style={{ height: "0.65rem", width: "20%", marginTop: "0.45rem" }} />
        </div>
      </div>
    ))}
  </div>
);

export const PosterRowSkeleton = ({ tone = "dark", count = 7, width = "clamp(7rem, 10vw, 8.5rem)" }) => (
  <div className="flex overflow-hidden" style={{ gap: "clamp(0.8rem, 1.3vw, 1.1rem)" }} aria-hidden>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex-shrink-0" style={{ width }}>
        <div className={`${block(tone)} rounded-card`} style={{ aspectRatio: "2 / 3" }} />
        <div className={`${block(tone)} rounded`} style={{ height: "0.75rem", width: "80%", marginTop: "0.6rem" }} />
      </div>
    ))}
  </div>
);
