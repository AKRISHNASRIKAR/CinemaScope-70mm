import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import useSWR, { preload as preloadData } from "swr";

import BillingBlock from "@/components/ui/BillingBlock";
import FittedArt from "@/components/ui/FittedArt";
import TitleLogo from "@/components/ui/TitleLogo";
import { HomeHeroSkeleton } from "@/components/ui/Skeletons";
import { filmImagesKey, useFilmImages } from "@/hooks/useFilmImages";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { fetcher } from "@/lib/api/fetcher";
import { TITLE_LOGO_WIDTH, billingLines, pickTitleLogo } from "@/lib/utils/filmArt";
import { backdropUrl, tmdbImage } from "@/lib/utils/tmdbImage";
import { monthDay } from "@/lib/utils/formatDate";

/* How long each film stays before the next comes round. */
const ROTATE_MS = 3000;
const BILLING_SIZE = "clamp(1.3rem, 2.3vw, 2.1rem)";

const preload = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve();
    const img = new Image();
    img.onload = resolve;
    img.onerror = resolve;
    img.src = src;
  });

/* Longest the hero waits for everything before showing what it has. */
const REVEAL_PATIENCE_MS = 2200;

/**
 * True once the hero can appear whole: the lead still, the lead's credits and
 * every film's title logo, all fetched at the same time. Without this each
 * piece popped in as it came (dates first, then art, logos, cast). Gives up
 * waiting after REVEAL_PATIENCE_MS; whatever is late then fills in as before.
 */
function useHeroReady(films, lead, pending) {
  const [ready, setReady] = useState(false);
  const ids = films.map((film) => film.id).join();

  useEffect(() => {
    if (ready || !lead) return undefined;
    let live = true;
    const logo = (film) =>
      preloadData(filmImagesKey(film), fetcher)
        .then((data) => {
          const found = pickTitleLogo(data, film.original_language);
          return found && preload(tmdbImage(TITLE_LOGO_WIDTH, found.file_path));
        })
        .catch(() => {});
    const everything = Promise.all([
      preload(backdropUrl(lead.still, "w1280")),
      preloadData(`/movie/${lead.id}/credits`, fetcher).catch(() => {}),
      ...films.map(logo),
    ]);
    // More films are still being chosen: fetch, but wait for them to be known.
    if (pending) return () => (live = false);
    const timer = setTimeout(() => live && setReady(true), REVEAL_PATIENCE_MS);
    everything.then(() => live && setReady(true));
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `ids` stands for `films`
  }, [ids, lead, pending, ready]);

  // Never wait on the film list for ever: after the cap, show the lead alone.
  useEffect(() => {
    if (ready) return undefined;
    const timer = setTimeout(() => setReady(true), REVEAL_PATIENCE_MS * 2);
    return () => clearTimeout(timer);
  }, [ready]);

  return ready;
}

/* One layer of hero art. A new layer fades in over the one before it (see
   .hero-art-in); once it is opaque the old layer is dropped. */
const Artwork = ({ film, still, entering, onShown }) => {
  const { poster, isLoading } = useFilmImages(film);

  return (
    <div
      className={entering ? "hero-art-in absolute inset-0" : "absolute inset-0"}
      onAnimationEnd={(event) => event.target === event.currentTarget && onShown?.()}
    >
      <FittedArt still={still} poster={poster} posterPending={isLoading} fill />
    </div>
  );
};

/* ── One film in the row of openings ───────────────────────────── */
const OpeningButton = ({ film, isActive, onSelect }) => {
  const { logo, isLoading } = useFilmImages(film);

  return (
    <button
      type="button"
      onClick={() => onSelect(film)}
      onMouseEnter={() => preload(backdropUrl(film.still, "w1280"))}
      aria-pressed={isActive}
      className="flex flex-shrink-0 flex-col items-center justify-end rounded-card cursor-pointer transition-opacity duration-normal focus-ring"
      style={{
        width: "clamp(8.5rem, 13vw, 12rem)",
        gap: "0.7rem",
        padding: "0.6rem 0.4rem",
        opacity: isActive ? 1 : 0.75,
        scrollSnapAlign: "center",
      }}
    >
      <span className="flex w-full items-end justify-center" style={{ height: "clamp(2.8rem, 4.4vw, 4rem)" }}>
        <TitleLogo
          title={film.title}
          logo={logo}
          isLoading={isLoading}
          maxWidth="100%"
          maxHeight="clamp(2.8rem, 4.4vw, 4rem)"
          scale="clamp(3rem, 4.8vw, 4.4rem)"
          fallbackSize="clamp(0.95rem, 1.3vw, 1.15rem)"
        />
      </span>
      <span className={`font-body font-medium ${isActive ? "text-gold" : "text-white"}`} style={{ fontSize: "0.9rem" }}>
        {monthDay(film.release_date)}
      </span>
    </button>
  );
};

const ReleaseDate = ({ film }) => (
  <p
    className="font-wordmark font-bold text-gold"
    style={{ fontSize: "clamp(1rem, 1.35vw, 1.2rem)", whiteSpace: "nowrap", textShadow: "0 1px 12px rgba(0,0,0,0.6)" }}
  >
    In cinemas {monthDay(film.release_date)}
  </p>
);

/* Poster credits. Holds its space while they load. */
const Billing = ({ filmId }) => {
  const { data } = useSWR(`/movie/${filmId}/credits`, fetcher);

  return (
    <div style={{ minHeight: data ? undefined : `calc(${BILLING_SIZE} * 2.44)` }}>
      {data && <BillingBlock lines={billingLines(data)} size={BILLING_SIZE} />}
    </div>
  );
};

/* ── Title, cast, director, date: centred, kept low ────────────── */
const ActiveFilm = ({ film }) => {
  const { logo, isLoading } = useFilmImages(film);

  return (
    <div className="flex flex-col items-center" style={{ gap: "clamp(0.6rem, 1.6vh, 1.05rem)", textAlign: "center" }}>
      <Link to={`/film/${film.id}`} className="block rounded-card focus-ring" style={{ maxWidth: "100%" }}>
        <TitleLogo
          as="h1"
          title={film.title}
          logo={logo}
          isLoading={isLoading}
          maxWidth="min(86vw, 34rem)"
          maxHeight="clamp(4rem, 12vh, 6.75rem)"
          scale="clamp(6rem, 9.5vw, 9rem)"
          fallbackSize="clamp(2.2rem, 4.2vw, 3.8rem)"
        />
      </Link>
      <Billing filmId={film.id} />
      <ReleaseDate film={film} />
    </div>
  );
};

/**
 * OpeningNightHero — the next big release: its art shown whole, with the title
 * logo and poster credits kept low. The other openings sit underneath as
 * title logos; choosing one makes it the hero.
 *
 * `films`  — upcoming releases, each with the `still` chosen for it
 * `pending` — more films are on their way; hold space for the row
 */
const OpeningNightHero = ({ films, pending = false }) => {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(films[0]);
  const ready = useHeroReady(films, films[0], pending);

  /* The art on screen: the current film's, plus the one it is fading in over. */
  const artKey = active ? `${active.id}${active.still}` : "";
  const [layers, setLayers] = useState(() => (active ? [{ key: artKey, film: active, still: active.still }] : []));
  if (active && layers.at(-1)?.key !== artKey) {
    setLayers((current) => [...current.slice(-1), { key: artKey, film: active, still: active.still }]);
  }
  const requestedId = useRef(active?.id);
  const rowRef = useRef(null);

  const byDate = useMemo(
    () => [...films].sort((a, b) => a.release_date.localeCompare(b.release_date)),
    [films]
  );

  /* Wait for the art so the crossfade never shows an empty frame. If the
     visitor picks again meanwhile, only the latest choice is shown. */
  const select = useCallback(async (film) => {
    requestedId.current = film.id;
    await preload(backdropUrl(film.still, "w1280"));
    if (requestedId.current === film.id) setActive(film);
  }, []);

  /* Rotation: the next film by date every ROTATE_MS, starting over each time
     a film comes up (including one the visitor picked). It holds while the
     pointer or keyboard focus is in the hero, while the tab is hidden, and
     never runs for visitors who prefer reduced motion. */
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  const rotates = ready && !pending && byDate.length > 1 && !reduceMotion;
  const holding = hovered || focused || hidden;

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  /* Time left for this film, kept across holds so the line resumes, not restarts. */
  const remaining = useRef(ROTATE_MS);
  const startedAt = useRef(0);
  useEffect(() => {
    remaining.current = ROTATE_MS;
  }, [active?.id]);

  useEffect(() => {
    if (!rotates || holding || !active) return undefined;
    startedAt.current = Date.now();
    const timer = setTimeout(() => {
      const index = byDate.findIndex((film) => film.id === active.id);
      select(byDate[(index + 1) % byDate.length]);
    }, remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
    };
  }, [rotates, holding, active, byDate, select]);

  /* Narrow screens: keep the active film centred in the row. Sets scrollLeft
     rather than scrollIntoView, which would also move the page. */
  useLayoutEffect(() => {
    const row = rowRef.current;
    const button = row?.querySelector('[aria-pressed="true"]');
    if (!button) return;
    const offset = button.getBoundingClientRect().left - row.getBoundingClientRect().left;
    row.scrollLeft += offset - (row.clientWidth - button.offsetWidth) / 2;
  }, [active?.id, ready]);

  if (!active) return null;
  if (!ready) return <HomeHeroSkeleton />;

  return (
    <section
      className="opening-hero art-frame relative isolate flex w-full flex-col overflow-hidden bg-base text-white"
      aria-label="Opening soon"
      aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(false)}
    >
      <div className="absolute inset-0 -z-10" aria-hidden>
        {layers.map((layer, index) => (
          <Artwork
            key={layer.key}
            film={layer.film}
            still={layer.still}
            entering={index > 0}
            onShown={index > 0 ? () => setLayers((current) => current.slice(-1)) : undefined}
          />
        ))}
      </div>

      {/* Readability: navbar, credits, and wherever the title sits */}
      <div
        className="absolute inset-0 -z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, rgba(9,9,9,0.5) 0%, rgba(9,9,9,0) 16%, rgba(9,9,9,0) 58%, rgba(9,9,9,0.5) 78%, var(--color-base) 100%)",
        }}
        aria-hidden
      />
      <div
        className="absolute inset-0 -z-10 pointer-events-none"
        style={{ background: "radial-gradient(40% 34% at 50% 74%, rgba(9,9,9,0.6) 0%, rgba(9,9,9,0) 100%)" }}
        aria-hidden
      />


      <div
        className="center-container flex flex-1 flex-col items-center justify-end"
        style={{ paddingTop: "clamp(9rem, 26svh, 20rem)", paddingBottom: "clamp(1.25rem, 3vh, 2.25rem)", gap: "clamp(1.1rem, 2.8vh, 2rem)" }}
      >
        <div key={active.id} className="hero-rise w-full" style={{ "--rise-y": "12px", "--rise-blur": "0px" }}>
          <ActiveFilm film={active} />
        </div>

        {pending && <div aria-hidden style={{ height: "calc(clamp(2.8rem, 4.4vw, 4rem) + 3.6rem)" }} />}
        {!pending && byDate.length > 1 && (
          <div
            ref={rowRef}
            role="group"
            aria-label="Choose an opening film"
            className="flex w-full overflow-x-auto scrollbar-hide"
            style={{ scrollSnapType: "x proximity" }}
          >
            <div className="flex items-end" style={{ gap: "clamp(0.5rem, 2vw, 2rem)", marginInline: "auto" }}>
              {byDate.map((film) => (
                <OpeningButton
                  key={film.id}
                  film={film}
                  isActive={film.id === active.id}
                  onSelect={select}
                />
              ))}
            </div>
          </div>
        )}

        {/* One dot per film, centred under the hero. The current film's dot
            stretches and fills over its time on screen; any dot jumps to its film. */}
        {!pending && byDate.length > 1 && (
          <div className="flex items-center justify-center" style={{ gap: "0.5rem" }} role="group" aria-label="Films in the hero">
            {byDate.map((film, index) => {
              const isActive = film.id === active.id;
              return (
                <button
                  key={film.id}
                  type="button"
                  onClick={() => select(film)}
                  aria-label={`${film.title}, ${index + 1} of ${byDate.length}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`hero-pager-dot cursor-pointer focus-ring ${isActive ? "is-active" : ""}`}
                >
                  {isActive && (
                    <span
                      key={active.id}
                      aria-hidden
                      className="hero-pager-fill"
                      style={
                        rotates
                          ? { animation: `opening-progress ${ROTATE_MS}ms linear forwards, pager-fade-in ${ROTATE_MS}ms ease-out`, animationPlayState: holding ? "paused" : "running" }
                          : { transform: "scaleX(1)" }
                      }
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default OpeningNightHero;
