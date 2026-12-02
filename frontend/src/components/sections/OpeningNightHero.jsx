import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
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

/* ── Dev builds only: flip through every still TMDB has ────────── */
const ArtworkPicker = ({ film, still, onPick }) => {
  const { backdrops } = useFilmImages(film);
  const stills = backdrops.includes(still) ? backdrops : [still, ...backdrops];
  const index = stills.indexOf(still);
  const step = (by) => onPick(stills[(index + by + stills.length) % stills.length]);

  return (
    <div
      role="group"
      aria-label="Artwork picker (development only)"
      className="fixed z-50 flex items-center rounded-full border border-white/15 bg-black/70 font-body font-medium text-white backdrop-blur-md"
      style={{ right: "1rem", top: "4.25rem", padding: "0.25rem", gap: "0.25rem", fontSize: "0.8rem" }}
    >
      <button type="button" onClick={() => step(-1)} aria-label="Previous artwork" className="rounded-full cursor-pointer hover:bg-white/15" style={{ padding: "0.45rem 0.8rem" }}>‹</button>
      <span title={still} style={{ minWidth: "7rem", textAlign: "center" }}>
        Artwork {index + 1} of {stills.length}
        {film.artScore !== undefined && still === film.still && `, score ${film.artScore.toFixed(2)}`}
      </span>
      <button
        type="button"
        onClick={() => navigator.clipboard.writeText(`${film.id}: "${still}", // ${film.title}`)}
        title="Copy a line for HERO_ART in lib/constants"
        className="rounded-full cursor-pointer hover:bg-white/15"
        style={{ padding: "0.45rem 0.7rem" }}
      >
        Copy
      </button>
      <button type="button" onClick={() => step(1)} aria-label="Next artwork" className="rounded-full cursor-pointer hover:bg-white/15" style={{ padding: "0.45rem 0.8rem" }}>›</button>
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
  const [pickedArt, setPickedArt] = useState({});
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

  const still = pickedArt[active.id] ?? active.still;

  return (
    <section className="opening-hero art-frame relative isolate flex w-full flex-col overflow-hidden bg-base text-white" aria-label="Opening soon">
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

      {import.meta.env.DEV && (
        <ArtworkPicker film={active} still={still} onPick={(path) => setPickedArt((all) => ({ ...all, [active.id]: path }))} />
      )}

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
                <OpeningButton key={film.id} film={film} isActive={film.id === active.id} onSelect={select} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default OpeningNightHero;
