import { forwardRef } from "react";
import { CLAPPER_PATH } from "@/components/ui/Clapperboard";

/* The ticket share card, laid out at its final pixel size (1080 wide) so the
   same element is both the preview (scaled down by its parent) and the
   exported image. Inline styles only: html-to-image copies computed styles. */

export const TICKET_SIZES = { square: [1080, 1080], story: [1080, 1920] };

/* Ticket stocks. `paper` is a CSS background (a gradient works too); `logo`
   uses the film's title logo (light on dark stocks) instead of type; `sheen`
   lays a band of light across foil. More stocks are being designed in Figma. */
export const PAPERS = {
  cream: { label: "Cream", paper: "#f3efe4", ink: "#141414", accent: "#7a5d15", frame: null, bars: "#141414" },
  gold: { label: "Black and gold", paper: "#111111", ink: "#ffffff", accent: "#c9a843", frame: "#c9a843", bars: "#c9a843", logo: true, label2: "#c9a843" },
};

const GOTHIC = "'League Gothic', 'Arial Narrow', sans-serif";
const INTER = "Inter, system-ui, sans-serif";

/** "4½" from half-star units (1–10). */
export const ratingLabel = (rating) => {
  if (!rating) return "—";
  const whole = Math.floor(rating / 2);
  return `${whole || ""}${rating % 2 ? "½" : ""}`;
};

const Wordmark = ({ size, color = "#fff" }) => (
  <span style={{ display: "inline-flex", alignItems: "baseline", gap: size * 0.35, color }}>
    <svg viewBox="0 0 512 384" style={{ width: size * 1.4, height: size * 1.05 }} aria-hidden>
      <path d={CLAPPER_PATH} fill="currentColor" />
    </svg>
    <span style={{ fontFamily: "Epilogue, sans-serif", fontWeight: 900, fontStyle: "italic", fontSize: size, letterSpacing: "-0.025em", lineHeight: 1 }}>
      CinemaScope
    </span>
  </span>
);

/* A barcode drawn from the film's TMDB id, so every film's is its own. */
const Barcode = ({ id, height, width, color }) => {
  const digits = String(id || 0).split("").map(Number);
  const bars = [];
  let x = 0;
  for (let i = 0; x < width; i += 1) {
    const d = digits[i % digits.length];
    const w = (d % 3) + 1.5;
    bars.push(<span key={i} style={{ position: "absolute", left: x, top: 0, width: w, height, background: color }} />);
    x += w + ((d + i) % 2) * 2 + 3;
  }
  return <span style={{ position: "relative", display: "block", width, height, overflow: "hidden" }}>{bars}</span>;
};

/* Notches at the tear line, cut out of the ticket so the poster shows through. */
const notchMask = (vertical, at, radius) => {
  const holes = vertical
    ? [`radial-gradient(circle at ${at}px 0, transparent ${radius}px, #000 ${radius + 0.5}px)`, `radial-gradient(circle at ${at}px 100%, transparent ${radius}px, #000 ${radius + 0.5}px)`]
    : [`radial-gradient(circle at 0 ${at}px, transparent ${radius}px, #000 ${radius + 0.5}px)`, `radial-gradient(circle at 100% ${at}px, transparent ${radius}px, #000 ${radius + 0.5}px)`];
  const mask = holes.join(", ");
  return { WebkitMaskImage: mask, maskImage: mask, WebkitMaskComposite: "source-in", maskComposite: "intersect" };
};

const Perforation = ({ vertical, color }) => (
  <span
    style={{
      position: "absolute",
      ...(vertical ? { top: 40, bottom: 40, width: 0, borderLeft: `3px dashed ${color}` } : { left: 40, right: 40, height: 0, borderTop: `3px dashed ${color}` }),
      opacity: 0.4,
    }}
  />
);

const Label = ({ children, color }) => (
  <span style={{ display: "block", fontFamily: INTER, fontWeight: 600, fontSize: 18, letterSpacing: "0.12em", color, opacity: 0.6 }}>{children}</span>
);

const STAR_PATH = "M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";

/* Five stars, filled to the rating in half stars. */
const Stars = ({ rating, size, color, empty }) => (
  <span style={{ display: "flex", gap: size * 0.12 }}>
    {[0, 1, 2, 3, 4].map((i) => {
      const fill = Math.max(0, Math.min(1, ((rating || 0) - i * 2) / 2));
      return (
        <span key={i} style={{ position: "relative", width: size, height: size }}>
          <svg viewBox="0 0 24 24" style={{ position: "absolute", inset: 0, width: size, height: size }}>
            <path d={STAR_PATH} fill={empty} fillOpacity="0.2" />
          </svg>
          {fill > 0 && (
            <span style={{ position: "absolute", left: 0, top: 0, width: size * fill, height: size, overflow: "hidden" }}>
              <svg viewBox="0 0 24 24" style={{ width: size, height: size }}>
                <path d={STAR_PATH} fill={color} />
              </svg>
            </span>
          )}
        </span>
      );
    })}
  </span>
);

/**
 * Ticket — props:
 *   paper    — a key of PAPERS
 *   format   — "square" | "story"
 *   film     — { id, title, year, director, runtime }
 *   rating   — your rating in half stars (1–10), or null
 *   line     — your line, optional
 *   watched  — "DEC 2, 2026" or null
 *   images   — { poster, still, logo, backdrop } (data URLs for export)
 *   scale    — preview scale; the export captures at 1
 */
const Ticket = forwardRef(({ paper = "cream", format = "square", film, rating, line, watched, images, scale = 1 }, ref) => {
  const [W, H] = TICKET_SIZES[format];
  const p = PAPERS[paper] ?? PAPERS.cream;
  // Dark stocks: the film's title logo, and a second colour for small labels.
  const isGold = Boolean(p.logo);
  const labelColour = p.label2 ?? p.ink;
  const emptyStar = p.ink;
  const meta = [film.director && film.director.split(" ").slice(-1)[0], film.year, film.runtime].filter(Boolean).join(" · ").toUpperCase();
  const title = film.title.toUpperCase();

  const titleBlock = (align, size, maxLogoW, maxLogoH) =>
    isGold && images.logo ? (
      <img src={images.logo} alt="" style={{ display: "block", maxWidth: maxLogoW, maxHeight: maxLogoH, objectFit: "contain", margin: align === "center" ? "0 auto" : 0 }} />
    ) : (
      <span style={{ display: "block", fontFamily: GOTHIC, fontSize: size, lineHeight: 0.9, letterSpacing: "0.02em", color: p.ink, textAlign: align, overflowWrap: "anywhere" }}>{title}</span>
    );

  return (
    <div
      ref={ref}
      style={{
        position: "relative",
        width: W,
        height: H,
        overflow: "hidden",
        background: "#120d09",
        transform: scale === 1 ? undefined : `scale(${scale})`,
        transformOrigin: "top left",
        fontFamily: INTER,
      }}
    >
      {/* The poster, blurred into a gradient, behind everything */}
      {images.backdrop && (
        <img src={images.backdrop} alt="" style={{ position: "absolute", inset: "-10%", width: "120%", height: "120%", objectFit: "cover", filter: "blur(70px) saturate(1.15)", opacity: 0.9 }} />
      )}
      <span style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0.82) 100%)" }} />

      {format === "square" ? (
        <>
          <div style={{ position: "absolute", left: 62, right: 62, top: 82, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Wordmark size={30} />
            <span style={{ fontSize: 24, color: "rgba(255,255,255,0.6)" }}>cscope.pages.dev</span>
          </div>

          <div
            style={{
              position: "absolute", left: 62, top: 226, width: 956, height: 628, borderRadius: 26, background: p.paper,
              boxShadow: "0 40px 90px rgba(0,0,0,0.55)", ...notchMask(true, 736, 28),
            }}
          >
            {p.sheen && <span style={{ position: "absolute", inset: 0, borderRadius: 26, background: p.sheen }} />}
            {p.frame && <span style={{ position: "absolute", inset: 20, borderRadius: 14, border: `3px solid ${p.frame}`, opacity: 0.45 }} />}
            {/* The whole poster, never cropped */}
            <div style={{ position: "absolute", left: 42, top: 42, width: 363, height: 544, borderRadius: 10, overflow: "hidden", background: "rgba(0,0,0,0.2)" }}>
              {images.poster && <img src={images.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />}
            </div>
            <div style={{ position: "absolute", left: 441, top: 48, width: 262, bottom: 42, display: "flex", flexDirection: "column", gap: 14 }}>
              <span style={{ fontFamily: GOTHIC, fontSize: 28, letterSpacing: "0.28em", color: isGold ? p.accent : p.ink, opacity: isGold ? 1 : 0.6 }}>ADMIT ONE</span>
              {titleBlock("left", title.length > 18 ? 64 : 84, 262, 150)}
              {meta && <span style={{ fontFamily: GOTHIC, fontSize: 28, letterSpacing: "0.06em", color: isGold ? p.accent : p.ink, opacity: 0.85 }}>{meta}</span>}
              <div style={{ display: "flex", gap: 34 }}>
                {watched && (
                  <span>
                    <Label color={p.ink}>WATCHED</Label>
                    <span style={{ fontFamily: GOTHIC, fontSize: 34, color: p.ink }}>{watched}</span>
                  </span>
                )}
                <span>
                  <Label color={p.ink}>NO.</Label>
                  <span style={{ fontFamily: GOTHIC, fontSize: 34, color: p.ink }}>{film.id}</span>
                </span>
              </div>
              {line && (
                <span style={{ fontWeight: 500, fontSize: 23, lineHeight: 1.38, color: p.ink, opacity: 0.88, display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  “{line}”
                </span>
              )}
            </div>
            <span style={{ position: "absolute", left: 734, top: 0, bottom: 0 }}><Perforation vertical color={p.ink} /></span>
            <div style={{ position: "absolute", left: 772, top: 60, right: 36, bottom: 42, display: "flex", flexDirection: "column" }}>
              <Label color={labelColour}>RATING</Label>
              <span style={{ fontFamily: GOTHIC, fontSize: 150, lineHeight: 0.95, color: p.accent }}>{ratingLabel(rating)}</span>
              <span style={{ marginTop: 6 }}><Stars rating={rating} size={26} color={p.accent} empty={emptyStar} /></span>
              <span style={{ marginTop: "auto" }}><Barcode id={film.id} height={140} width={148} color={p.bars} /></span>
            </div>
          </div>
        </>
      ) : (
        <>
          <div
            style={{
              position: "absolute", left: 97, top: 170, width: 886, height: 1560, borderRadius: 34, background: p.paper,
              boxShadow: "0 50px 110px rgba(0,0,0,0.6)", ...notchMask(false, 1070, 36),
            }}
          >
            {p.sheen && <span style={{ position: "absolute", inset: 0, borderRadius: 34, background: p.sheen }} />}
            {p.frame && <span style={{ position: "absolute", inset: 28, borderRadius: 20, border: `3px solid ${p.frame}`, opacity: 0.35 }} />}
            {/* The still the hero's AI chose, whole; the poster when there is none */}
            <div style={{ position: "absolute", left: 46, top: 46, right: 46, height: 446, borderRadius: 16, overflow: "hidden", background: "rgba(0,0,0,0.25)", display: "flex", justifyContent: "center" }}>
              {images.still ? (
                <img src={images.still} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                images.poster && <img src={images.poster} alt="" style={{ height: "100%", objectFit: "contain" }} />
              )}
            </div>
            <div style={{ position: "absolute", left: 80, right: 80, top: 540, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, textAlign: "center" }}>
              {!isGold && <span style={{ fontFamily: GOTHIC, fontSize: 34, letterSpacing: "0.3em", color: p.ink, opacity: 0.6 }}>ADMIT ONE</span>}
              {titleBlock("center", title.length > 16 ? 110 : 150, 660, 170)}
              {meta && <span style={{ fontFamily: GOTHIC, fontSize: 36, letterSpacing: "0.08em", color: isGold ? p.accent : p.ink, opacity: 0.85 }}>{meta}</span>}
              {line && (
                <span style={{ fontWeight: 500, fontSize: 34, lineHeight: 1.4, color: isGold ? "#e5e5e5" : p.ink, opacity: 0.9, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  “{line}”
                </span>
              )}
            </div>
            <span style={{ position: "absolute", left: 0, right: 0, top: 1068 }}><Perforation color={isGold ? p.accent : p.ink} /></span>
            <div style={{ position: "absolute", left: 80, top: 1120, display: "flex", flexDirection: "column" }}>
              <Label color={labelColour}>RATING</Label>
              <span style={{ fontFamily: GOTHIC, fontSize: 200, lineHeight: 0.95, color: p.accent }}>{ratingLabel(rating)}</span>
              <span style={{ marginTop: 8 }}><Stars rating={rating} size={44} color={p.accent} empty={emptyStar} /></span>
            </div>
            <div style={{ position: "absolute", left: 470, top: 1130, display: "flex", flexDirection: "column", gap: 20 }}>
              {watched && (
                <span>
                  <Label color={labelColour}>WATCHED</Label>
                  <span style={{ fontFamily: GOTHIC, fontSize: 44, color: p.ink }}>{watched}</span>
                </span>
              )}
              <span>
                <Label color={labelColour}>NO.</Label>
                <span style={{ fontFamily: GOTHIC, fontSize: 44, color: p.ink }}>{film.id}</span>
              </span>
            </div>
            <span style={{ position: "absolute", left: 80, bottom: 70 }}><Barcode id={film.id} height={96} width={726} color={p.bars} /></span>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, display: "flex", justifyContent: "center" }}>
            <Wordmark size={34} />
          </div>
        </>
      )}
    </div>
  );
});
Ticket.displayName = "Ticket";

export default Ticket;
