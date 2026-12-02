import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import useSWR from "swr";

import BillingBlock from "@/components/ui/BillingBlock";
import FittedArt from "@/components/ui/FittedArt";
import TitleLogo from "@/components/ui/TitleLogo";
import { useFilmImages } from "@/hooks/useFilmImages";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { fetcher } from "@/lib/api/fetcher";
import { billingLines } from "@/lib/utils/filmArt";
import { backdropUrl } from "@/lib/utils/tmdbImage";
import { monthDay } from "@/lib/utils/formatDate";

const EASE = [0.16, 1, 0.3, 1];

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

const Artwork = ({ film, still, reduceMotion }) => {
  const { poster, isLoading } = useFilmImages(film);

  return (
    <motion.div
      className="absolute inset-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.9, ease: EASE }}
    >
      <FittedArt still={still} poster={poster} posterPending={isLoading} fill />
    </motion.div>
  );
};

/* ── One film in the row of openings ───────────────────────────── */
const OpeningButton = ({ film, isActive, onSelect, timing }) => {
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
      {/* Time left before the next film; only while rotating */}
      <span aria-hidden className="block w-full overflow-hidden rounded-full bg-white/15" style={{ height: "2px", visibility: isActive && timing ? "visible" : "hidden" }}>
        {isActive && timing && (
          <span
            key={timing.key}
            className="block h-full bg-gold"
            style={{
              transformOrigin: "left",
              animation: `opening-progress ${ROTATE_MS}ms linear forwards`,
              animationPlayState: timing.paused ? "paused" : "running",
            }}
          />
        )}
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
     pointer or keyboard focus is in the hero, while the tab is hidden, when
     the visitor pauses it, and for visitors who prefer reduced motion. */
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  const rotates = !pending && byDate.length > 1 && !reduceMotion && !stopped;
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
  }, [active?.id]);

  if (!active) return null;

  const still = active.still;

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
        <AnimatePresence initial={false}>
          <Artwork key={`${active.id}${still}`} film={active} still={still} reduceMotion={reduceMotion} />
        </AnimatePresence>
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
        <motion.div
          key={active.id}
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="w-full"
        >
          <ActiveFilm film={active} />
        </motion.div>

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
                  timing={rotates ? { key: active.id, paused: holding } : null}
                />
              ))}
              {!reduceMotion && (
                <button
                  type="button"
                  onClick={() => setStopped((value) => !value)}
                  aria-label={stopped ? "Play the films" : "Pause the films"}
                  className="flex flex-shrink-0 items-center justify-center self-end rounded-full bg-white/10 text-white transition-colors duration-fast hover:bg-white/20 cursor-pointer focus-ring"
                  style={{ width: "2.25rem", height: "2.25rem", marginBottom: "1.9rem" }}
                >
                  {stopped ? <PlayArrowRoundedIcon sx={{ fontSize: "1.3rem" }} /> : <PauseRoundedIcon sx={{ fontSize: "1.3rem" }} />}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default OpeningNightHero;
