import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import useSWR from "swr";
import { ChevronLeftRoundedIcon, ChevronRightRoundedIcon, CloseRoundedIcon, KeyboardArrowDownIcon } from "@/components/ui/icons";

import StarRating from "@/components/ui/StarRating";
import { useBestStill } from "@/hooks/useBestStill";
import { useFilmImages } from "@/hooks/useFilmImages";
import { useFilmRating } from "@/hooks/useFilmRating";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useSession } from "@/hooks/useSession";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { fetcher } from "@/lib/api/fetcher";
import { TITLE_LOGO_WIDTH } from "@/lib/utils/filmArt";
import { backdropUrl, posterUrl, tmdbImage } from "@/lib/utils/tmdbImage";

import { FINISHES, swatchStyle } from "../cards/finishes";
import { ratingLabel } from "../cards/parts";
import { getFontEmbedCSS } from "../utils/fontEmbed";
import { cardFileName, copyToClipboard, downloadBlob, shareOrDownload, toDataURL } from "../utils/shareCard";
import ShareCard, { CARD_SIZES, DESIGNS } from "./ShareCard";

const LINE_MAX = 90;
const SWIPE_PX = 50;
const FORMATS = [
  { id: "square", label: "1:1", name: "Square, for posts" },
  { id: "story", label: "9:16", name: "Story" },
];

/* The last design, finish and size you used, on this device. */
const CHOICE_KEY = "cs_share_card";
const savedChoice = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CHOICE_KEY) || "{}");
    return {
      design: DESIGNS.some((item) => item.id === saved.design) ? saved.design : DESIGNS[0].id,
      finish: FINISHES[saved.finish] ? saved.finish : "cream",
      format: CARD_SIZES[saved.format] ? saved.format : "square",
    };
  } catch {
    return { design: DESIGNS[0].id, finish: "cream", format: "square" };
  }
};

/* Images as data URLs: the export can only draw what it can read. */
function useDataUrl(src) {
  const [state, setState] = useState({ src: null, data: null });
  useEffect(() => {
    if (!src) return undefined;
    let cancelled = false;
    toDataURL(src).then((data) => !cancelled && setState({ src, data }));
    return () => {
      cancelled = true;
    };
  }, [src]);
  return { data: state.src === src ? state.data : null, ready: !src || state.src === src };
}

const formatWatched = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toUpperCase() : null;

/* Room the arrows take either side of the card. */
const ARROW_ROOM = 2 * (44 + 20);

/** The card, scaled to fit the stage, with the arrows right beside it. Swipe it to change design. */
const Stage = ({ format, onSwipe, prev, next, children }) => {
  const ref = useRef(null);
  const start = useRef(null);
  const [scale, setScale] = useState(0.4);
  const [W, H] = CARD_SIZES[format];
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const fit = () => setScale(Math.min((node.clientWidth - ARROW_ROOM) / W, node.clientHeight / H));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, [W, H]);
  return (
    <div ref={ref} className="share-stage">
      {prev}
      <div
        style={{ width: W * scale, height: H * scale, borderRadius: 12 * scale, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.55)", touchAction: "pan-y" }}
        onPointerDown={(event) => (start.current = event.clientX)}
        onPointerUp={(event) => {
          if (start.current === null) return;
          const dx = event.clientX - start.current;
          start.current = null;
          if (Math.abs(dx) > SWIPE_PX) onSwipe(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (start.current = null)}
      >
        {children(scale)}
      </div>
      {next}
    </div>
  );
};

const PencilIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    <path d="M13.5 6.5l4 4" />
  </svg>
);

/* The finish picker: a swatch button that opens every finish above the toolbar. */
const FinishPicker = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (event) => !ref.current?.contains(event.target) && setOpen(false);
    const escape = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open]);
  const current = FINISHES[value];
  return (
    <div ref={ref} className="share-finish">
      <button type="button" className="share-chip focus-ring" aria-expanded={open} aria-controls="share-finishes" onClick={() => setOpen((was) => !was)}>
        <span aria-hidden className="share-swatch" style={swatchStyle(current)} />
        <span>
          <span className="text-white/60">Finish:</span> {current.label}
        </span>
        <KeyboardArrowDownIcon style={{ fontSize: "1rem", transform: open ? "rotate(180deg)" : undefined }} />
      </button>
      {open && (
        <div id="share-finishes" role="radiogroup" aria-label="Finish" className="share-finishes">
          {Object.entries(FINISHES).map(([id, finish]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={value === id}
              onClick={() => onChange(id)}
              className={`share-finish-option focus-ring ${value === id ? "is-active" : ""}`}
            >
              <span aria-hidden className="share-swatch is-large" style={swatchStyle(finish)} />
              {finish.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * ShareCardModal — share a film as a souvenir card. The card takes the
 * stage; the arrows (or a swipe, or ← →) change its design, and one bar
 * under it sets the size, your rating, your line and the finish. What you
 * see is exactly what gets exported. (Figma: Share M2, centre stage.)
 */
const ShareCardModal = ({ film, onClose }) => {
  const dialogRef = useRef(null);
  const cardRef = useRef(null);
  const { isAuthenticated } = useSession();
  const { profile } = useMyProfile();
  const { rating } = useFilmRating(film.id, { enabled: isAuthenticated });
  const { history } = useWatchHistory({ enabled: isAuthenticated, limit: 100 });
  const { data: credits } = useSWR(`/movie/${film.id}/credits`, fetcher);
  const still = useBestStill(film);
  const { logo } = useFilmImages(film, { logoOnly: true });

  const [choice, setChoice] = useState(savedChoice);
  const { design, finish, format } = choice;
  const choose = (change) =>
    setChoice((was) => {
      const next = { ...was, ...change };
      try {
        localStorage.setItem(CHOICE_KEY, JSON.stringify(next));
      } catch {
        /* private browsing: forgotten when the tab closes */
      }
      return next;
    });
  const [cardRating, setCardRating] = useState(null);
  const [line, setLine] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  // Start from the rating you gave the film; changing it here only changes the card.
  useEffect(() => {
    if (rating && cardRating === null) setCardRating(rating);
  }, [rating, cardRating]);

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, []);

  const index = Math.max(0, DESIGNS.findIndex((item) => item.id === design));
  const step = (by) => choose({ design: DESIGNS[(index + by + DESIGNS.length) % DESIGNS.length].id });

  const onKeyDown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    // Arrows belong to the line, the stars and the size buttons while they have focus.
    if (event.target.closest?.("input, textarea, [role=slider], [role=radiogroup]")) return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  };

  const poster = useDataUrl(posterUrl(film.poster_path, "w780"));
  const backdrop = useDataUrl(posterUrl(film.poster_path, "w342"));
  const stillData = useDataUrl(still ? backdropUrl(still, "w1280") : null);
  const logoData = useDataUrl(logo?.file_path ? tmdbImage(TITLE_LOGO_WIDTH, logo.file_path) : null);
  const ready = poster.ready && backdrop.ready && stillData.ready && logoData.ready;

  const director = credits?.crew?.find((person) => person.job === "Director")?.name;
  const watchedOn = history.find((item) => item.tmdb_id === film.id)?.watched_at;
  const cardFilm = {
    id: film.id,
    title: film.title,
    year: film.release_date?.slice(0, 4),
    director,
    runtime: film.runtime ? `${Math.floor(film.runtime / 60)}H ${film.runtime % 60}M` : null,
  };
  const images = { poster: poster.data, backdrop: backdrop.data, still: stillData.data, logo: logoData.data };

  const capture = useCallback(async () => {
    const [{ toBlob }, fontEmbedCSS] = await Promise.all([import("html-to-image"), getFontEmbedCSS()]);
    await document.fonts.ready;
    const [width, height] = CARD_SIZES[format];
    const blob = await toBlob(cardRef.current, { pixelRatio: 1, cacheBust: false, fontEmbedCSS, width, height, style: { transform: "none" } });
    if (!blob) throw new Error("Empty image");
    return blob;
  }, [format]);

  const run = (verb, action) => async () => {
    setBusy(true);
    setStatus(`${verb}…`);
    try {
      setStatus(await action(await capture()));
    } catch {
      setStatus("The card couldn't be made into an image. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const fileName = cardFileName(film.title, format);
  const shareText = `${film.title}: ${ratingLabel(cardRating)} out of 5 on CinemaScope${line ? `. “${line}”` : ""}`;
  const onShare = run("Preparing", async (blob) => {
    // The story size goes out as the image alone, so Instagram, Snapchat and
    // WhatsApp offer it as a story; the square carries a caption.
    const result = await shareOrDownload(blob, fileName, format === "story" ? {} : { title: film.title, text: shareText });
    return result === "shared" ? "Shared." : result === "downloaded" ? "Sharing isn't available here, so it was downloaded." : "";
  });
  const onDownload = run("Preparing", async (blob) => {
    downloadBlob(blob, fileName);
    return "Downloaded.";
  });
  const onCopy = run("Copying", async (blob) => {
    try {
      await copyToClipboard(blob, { text: shareText });
      return "Copied. Paste it into a message.";
    } catch {
      return "This browser can't copy images. Use Download instead.";
    }
  });

  return (
    <dialog
      ref={dialogRef}
      className="ticket-dialog"
      aria-labelledby="share-dialog-title"
      onClose={onClose}
      onKeyDown={onKeyDown}
      onClick={(event) => event.target === dialogRef.current && onClose()}
    >
      {backdrop.data && (
        <div aria-hidden className="absolute inset-0 overflow-hidden">
          <img src={backdrop.data} alt="" className="ticket-dialog-bg" />
        </div>
      )}
      <div className="share-body">
        <header className="flex items-center justify-between" style={{ gap: "1rem" }}>
          <h2 id="share-dialog-title" className="font-wordmark font-black text-white" style={{ fontSize: "clamp(1.25rem, 2.2vw, 1.75rem)", letterSpacing: "-0.03em" }}>
            Share {film.title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex flex-shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-fast hover:bg-white/20 cursor-pointer focus-ring" style={{ width: "2.5rem", height: "2.5rem" }}>
            <CloseRoundedIcon />
          </button>
        </header>

        <Stage
          format={format}
          onSwipe={step}
          prev={
            <button type="button" className="share-arrow focus-ring" onClick={() => step(-1)} aria-label={`Previous design: ${DESIGNS[(index - 1 + DESIGNS.length) % DESIGNS.length].label}`}>
              <ChevronLeftRoundedIcon />
            </button>
          }
          next={
            <button type="button" className="share-arrow focus-ring" onClick={() => step(1)} aria-label={`Next design: ${DESIGNS[(index + 1) % DESIGNS.length].label}`}>
              <ChevronRightRoundedIcon />
            </button>
          }
        >
          {(scale) => (
            <ShareCard
              ref={cardRef}
              design={design}
              finish={finish}
              format={format}
              film={cardFilm}
              rating={cardRating}
              line={line.trim()}
              signature={isAuthenticated ? profile?.username : null}
              watched={formatWatched(watchedOn)}
              images={images}
              scale={scale}
            />
          )}
        </Stage>

        <div className="share-designs">
          <div className="share-dots" aria-hidden>
            {DESIGNS.map((item) => (
              <button key={item.id} type="button" tabIndex={-1} className={`share-dot ${item.id === design ? "is-active" : ""}`} onClick={() => choose({ design: item.id })} />
            ))}
          </div>
          <p aria-live="polite" className="font-body font-semibold text-white" style={{ fontSize: "0.9rem" }}>
            {DESIGNS[index].label}
          </p>
        </div>

        <div className="share-toolbar">
          <div role="radiogroup" aria-label="Size" className="share-sizes">
            {FORMATS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={format === item.id}
                aria-label={item.name}
                onClick={() => choose({ format: item.id })}
                className={`rounded-full font-body font-semibold transition-colors duration-fast cursor-pointer focus-ring ${format === item.id ? "bg-white text-black" : "text-white/85 hover:text-white"}`}
                style={{ padding: "0.4rem 0.9rem", fontSize: "0.82rem" }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="share-divider" aria-hidden />
          <StarRating value={cardRating} onChange={setCardRating} label="Your rating on the card" size="1.35rem" />
          <span className="share-divider" aria-hidden />
          <label className="share-line">
            <PencilIcon />
            <span className="sr-only">Your line</span>
            <input type="text" value={line} maxLength={LINE_MAX} onChange={(event) => setLine(event.target.value)} placeholder="Add a line" />
          </label>
          <span className="share-divider" aria-hidden />
          <FinishPicker value={finish} onChange={(id) => choose({ finish: id })} />
          <button type="button" onClick={onShare} disabled={!ready || busy} className="share-primary rounded-full bg-white font-body font-semibold text-black transition-colors duration-fast hover:bg-white/85 disabled:opacity-50 cursor-pointer focus-ring" style={{ padding: "0.65rem 1.4rem", fontSize: "0.9rem" }}>
            {format === "story" ? "Share to your story" : "Share"}
          </button>
        </div>

        <div className="share-after">
          <p className="font-body text-white/85" style={{ fontSize: "0.85rem" }}>
            <button type="button" onClick={onDownload} disabled={!ready || busy} className="font-semibold hover:text-white disabled:opacity-50 cursor-pointer focus-ring">
              Download image
            </button>
            <span aria-hidden className="text-white/40" style={{ padding: "0 0.6rem" }}>
              ·
            </span>
            <button type="button" onClick={onCopy} disabled={!ready || busy} className="font-semibold hover:text-white disabled:opacity-50 cursor-pointer focus-ring">
              Copy image
            </button>
          </p>
          <p aria-live="polite" className="font-body text-white/60" style={{ fontSize: "0.78rem", minHeight: "1.2em" }}>
            {!ready ? "Getting the poster ready…" : status || (isAuthenticated ? "← → or swipe to change design" : "← → or swipe to change design. Sign in to sign your line.")}
          </p>
        </div>
      </div>
    </dialog>
  );
};

export default ShareCardModal;
