import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import useSWR from "swr";
import { CloseRoundedIcon } from "@/components/ui/icons";

import StarRating from "@/components/ui/StarRating";
import { useBestStill } from "@/hooks/useBestStill";
import { useFilmImages } from "@/hooks/useFilmImages";
import { useFilmRating } from "@/hooks/useFilmRating";
import { useSession } from "@/hooks/useSession";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { fetcher } from "@/lib/api/fetcher";
import { TITLE_LOGO_WIDTH } from "@/lib/utils/filmArt";
import { backdropUrl, posterUrl, tmdbImage } from "@/lib/utils/tmdbImage";

import { getFontEmbedCSS } from "../utils/fontEmbed";
import { cardFileName, copyToClipboard, downloadBlob, shareOrDownload, toDataURL } from "../utils/shareCard";
import Ticket, { PAPERS as STOCKS, TICKET_SIZES, ratingLabel } from "./Ticket";

const LINE_MAX = 90;
/* Every ticket stock, its swatch drawn from the stock itself. */
const PAPERS = Object.entries(STOCKS).map(([id, stock]) => ({
  id,
  label: stock.label,
  swatch: { background: stock.paper, boxShadow: stock.frame ? `inset 0 0 0 1.5px ${stock.frame}` : "inset 0 0 0 1px rgba(255,255,255,0.15)" },
}));
const FORMATS = [
  { id: "square", label: "Square" },
  { id: "story", label: "Story" },
];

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

/** The ticket, scaled to fit whatever room the stage has. */
const Stage = ({ format, children }) => {
  const ref = useRef(null);
  const [scale, setScale] = useState(0.4);
  const [W, H] = TICKET_SIZES[format];
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const fit = () => setScale(Math.min(node.clientWidth / W, node.clientHeight / H));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, [W, H]);
  return (
    <div ref={ref} className="ticket-stage">
      <div style={{ width: W * scale, height: H * scale, borderRadius: 12 * scale, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.55)" }}>{children(scale)}</div>
    </div>
  );
};

const ControlLabel = ({ children, htmlFor }) => (
  <label htmlFor={htmlFor} className="block font-body font-semibold text-white/60" style={{ fontSize: "0.72rem", marginBottom: "0.4rem" }}>
    {children}
  </label>
);

/**
 * TicketShareModal — share a film as a cinema ticket on one of several
 * stocks (Ticket's PAPERS), square or story. The poster is always shown whole; the story's still is the
 * one the hero's AI picked. What you see is exactly what gets exported.
 */
const TicketShareModal = ({ film, onClose }) => {
  const dialogRef = useRef(null);
  const ticketRef = useRef(null);
  const { isAuthenticated } = useSession();
  const { rating } = useFilmRating(film.id, { enabled: isAuthenticated });
  const { history } = useWatchHistory({ enabled: isAuthenticated, limit: 100 });
  const { data: credits } = useSWR(`/movie/${film.id}/credits`, fetcher);
  const still = useBestStill(film);
  const { logo } = useFilmImages(film, { logoOnly: true });

  const [paper, setPaper] = useState("cream");
  const [format, setFormat] = useState("square");
  const [ticketRating, setTicketRating] = useState(null);
  const [line, setLine] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  // Start from the rating you gave the film; changing it here only changes the ticket.
  useEffect(() => {
    if (rating && ticketRating === null) setTicketRating(rating);
  }, [rating, ticketRating]);

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, []);

  const poster = useDataUrl(posterUrl(film.poster_path, "w780"));
  const backdrop = useDataUrl(posterUrl(film.poster_path, "w342"));
  const stillData = useDataUrl(still ? backdropUrl(still, "w1280") : null);
  const logoData = useDataUrl(logo?.file_path ? tmdbImage(TITLE_LOGO_WIDTH, logo.file_path) : null);
  const ready = poster.ready && backdrop.ready && stillData.ready && logoData.ready;

  const director = credits?.crew?.find((person) => person.job === "Director")?.name;
  const watchedOn = history.find((item) => item.tmdb_id === film.id)?.watched_at;
  const ticketFilm = {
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
    const [width, height] = TICKET_SIZES[format];
    const blob = await toBlob(ticketRef.current, { pixelRatio: 1, cacheBust: false, fontEmbedCSS, width, height, style: { transform: "none" } });
    if (!blob) throw new Error("Empty image");
    return blob;
  }, [format]);

  const run = (verb, action) => async () => {
    setBusy(true);
    setStatus(`${verb}…`);
    try {
      setStatus(await action(await capture()));
    } catch {
      setStatus("The ticket couldn't be made into an image. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const fileName = cardFileName(film.title, format);
  const shareText = `${film.title}: ${ratingLabel(ticketRating)} out of 5 on CinemaScope${line ? `. “${line}”` : ""}`;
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
      aria-labelledby="ticket-dialog-title"
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && onClose()}
    >
      {backdrop.data && (
        <div aria-hidden className="absolute inset-0 overflow-hidden">
          <img src={backdrop.data} alt="" className="ticket-dialog-bg" />
        </div>
      )}
      <div className="ticket-dialog-body">
        <header className="flex items-start justify-between" style={{ gap: "1rem" }}>
          <div>
            <h2 id="ticket-dialog-title" className="font-wordmark font-black text-white" style={{ fontSize: "clamp(1.3rem, 2.2vw, 1.75rem)", letterSpacing: "-0.03em" }}>
              Your ticket for {film.title}
            </h2>
            <p className="font-body text-white/75" style={{ fontSize: "0.875rem", marginTop: "0.2rem" }}>Share it, save it, or copy it into a message.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex flex-shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-fast hover:bg-white/20 cursor-pointer focus-ring" style={{ width: "2.5rem", height: "2.5rem" }}>
            <CloseRoundedIcon />
          </button>
        </header>

        <Stage format={format}>
          {(scale) => <Ticket ref={ticketRef} paper={paper} format={format} film={ticketFilm} rating={ticketRating} line={line.trim()} watched={formatWatched(watchedOn)} images={images} scale={scale} />}
        </Stage>

        <div className="ticket-controls">
          <div>
            <ControlLabel>Paper</ControlLabel>
            <div role="radiogroup" aria-label="Paper" className="ticket-papers">
              {PAPERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={paper === item.id}
                  onClick={() => setPaper(item.id)}
                  className={`flex items-center rounded-xl border font-body transition-colors duration-fast cursor-pointer focus-ring ${paper === item.id ? "border-white/60 bg-white/10 font-semibold text-white" : "border-white/15 font-medium text-white/80 hover:bg-white/[0.06]"}`}
                  style={{ gap: "0.55rem", padding: "0.4rem 0.75rem 0.4rem 0.45rem", fontSize: "0.85rem" }}
                >
                  <span aria-hidden className="rounded" style={{ width: "2.25rem", height: "1.35rem", ...item.swatch }} />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <ControlLabel>Size</ControlLabel>
            <div role="radiogroup" aria-label="Size" className="inline-flex rounded-full bg-white/[0.08]" style={{ padding: "0.25rem", gap: "0.2rem" }}>
              {FORMATS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={format === item.id}
                  onClick={() => setFormat(item.id)}
                  className={`rounded-full font-body font-semibold transition-colors duration-fast cursor-pointer focus-ring ${format === item.id ? "bg-white text-black" : "text-white/85 hover:text-white"}`}
                  style={{ padding: "0.45rem 1rem", fontSize: "0.85rem" }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <ControlLabel>Your rating</ControlLabel>
            <StarRating value={ticketRating} onChange={setTicketRating} label="Your rating on the ticket" size="1.6rem" />
          </div>
          <div className="ticket-line">
            <ControlLabel htmlFor="ticket-line">Your line</ControlLabel>
            <input
              id="ticket-line"
              type="text"
              value={line}
              maxLength={LINE_MAX}
              onChange={(event) => setLine(event.target.value)}
              placeholder="Add a line (optional)"
              className="w-full rounded-xl border border-white/15 bg-white/[0.06] font-body text-white outline-none placeholder:text-white/45 focus:border-white/40"
              style={{ padding: "0.6rem 0.8rem", fontSize: "0.875rem" }}
            />
          </div>
          <div className="ticket-actions">
            <button type="button" onClick={onShare} disabled={!ready || busy} className="rounded-full bg-white font-body font-semibold text-black transition-colors duration-fast hover:bg-white/85 disabled:opacity-50 cursor-pointer focus-ring" style={{ padding: "0.7rem 1.6rem", fontSize: "0.9rem" }}>
              {format === "story" ? "Share to your story" : "Share"}
            </button>
            <button type="button" onClick={onDownload} disabled={!ready || busy} className="rounded-full border border-white/20 bg-white/[0.06] font-body font-semibold text-white transition-colors duration-fast hover:bg-white/15 disabled:opacity-50 cursor-pointer focus-ring" style={{ padding: "0.7rem 1.1rem", fontSize: "0.9rem" }}>
              Download
            </button>
            <button type="button" onClick={onCopy} disabled={!ready || busy} className="rounded-full border border-white/20 bg-white/[0.06] font-body font-semibold text-white transition-colors duration-fast hover:bg-white/15 disabled:opacity-50 cursor-pointer focus-ring" style={{ padding: "0.7rem 1.1rem", fontSize: "0.9rem" }}>
              Copy
            </button>
          </div>
        </div>
        <p aria-live="polite" className="text-center font-body text-white/75" style={{ fontSize: "0.82rem", minHeight: "1.2em" }}>
          {!ready ? "Getting the poster ready…" : status}
        </p>
      </div>
    </dialog>
  );
};

export default TicketShareModal;
