import { useId } from "react";
import { CLAPPER_PATH } from "@/components/ui/Clapperboard";

/* Pieces every card design shares. Cards are laid out at their export size
   (1080 wide) with inline styles only: html-to-image copies computed styles. */

export const GOTHIC = "'League Gothic', 'Arial Narrow', sans-serif";
export const INTER = "Inter, system-ui, sans-serif";
export const SERIF = "'Playfair Display', Georgia, serif";

/** "4½" from half-star units (1–10). */
export const ratingLabel = (rating) => {
  if (!rating) return "—";
  const whole = Math.floor(rating / 2);
  return `${whole || ""}${rating % 2 ? "½" : ""}`;
};

/** A title size that keeps a title on about one line of `width` (League Gothic). */
export const fitTitle = (title, width, max, min = max * 0.45) => Math.round(Math.max(min, Math.min(max, width / (Math.max(title.length, 1) * 0.42))));

export const Wordmark = ({ size, color = "#fff" }) => (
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
export const Barcode = ({ id, height, width, color }) => {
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

/* Notches at the tear line, cut out of the ticket so what's behind shows through. */
export const notchMask = (vertical, at, radius) => {
  const holes = vertical
    ? [`radial-gradient(circle at ${at}px 0, transparent ${radius}px, #000 ${radius + 0.5}px)`, `radial-gradient(circle at ${at}px 100%, transparent ${radius}px, #000 ${radius + 0.5}px)`]
    : [`radial-gradient(circle at 0 ${at}px, transparent ${radius}px, #000 ${radius + 0.5}px)`, `radial-gradient(circle at 100% ${at}px, transparent ${radius}px, #000 ${radius + 0.5}px)`];
  const mask = holes.join(", ");
  return { WebkitMaskImage: mask, maskImage: mask, WebkitMaskComposite: "source-in", maskComposite: "intersect" };
};

export const Perforation = ({ vertical, color, inset = 40 }) => (
  <span
    style={{
      position: "absolute",
      ...(vertical ? { top: inset, bottom: inset, width: 0, borderLeft: `3px dashed ${color}` } : { left: inset, right: inset, height: 0, borderTop: `3px dashed ${color}` }),
      opacity: 0.4,
    }}
  />
);

export const Label = ({ children, color, size = 18 }) => (
  <span style={{ display: "block", fontFamily: INTER, fontWeight: 600, fontSize: size, letterSpacing: "0.12em", color, opacity: 0.6 }}>{children}</span>
);

const STAR_PATH = "M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";

/* Five stars, filled to the rating in half stars. */
export const Stars = ({ rating, size, color, empty = color, emptyOpacity = 0.2 }) => (
  <span style={{ display: "flex", gap: size * 0.12 }}>
    {[0, 1, 2, 3, 4].map((i) => {
      const fill = Math.max(0, Math.min(1, ((rating || 0) - i * 2) / 2));
      return (
        <span key={i} style={{ position: "relative", width: size, height: size }}>
          <svg viewBox="0 0 24 24" style={{ position: "absolute", inset: 0, width: size, height: size }}>
            <path d={STAR_PATH} fill={empty} fillOpacity={emptyOpacity} />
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

/* The finish on top of a ticket's paper: foil sheen, the edge line and the
   inner frame. Sits inside the ticket, so it is cut by the same notches. */
export const PaperFinish = ({ finish, radius, frameInset = 20 }) => (
  <>
    {finish.sheen && <span style={{ position: "absolute", inset: 0, borderRadius: radius, background: finish.sheen, mixBlendMode: "overlay" }} />}
    {finish.edge && <span style={{ position: "absolute", inset: 0, borderRadius: radius, boxShadow: `inset 0 0 0 3px ${finish.edge}` }} />}
    {finish.frame && <span style={{ position: "absolute", inset: frameInset, borderRadius: Math.max(4, radius - frameInset / 2), border: `3px solid ${finish.frame}`, opacity: 0.45 }} />}
  </>
);

/** The ticket's own shadow, plus the finish's glow. */
export const ticketShadow = (finish, depth = 40) => [`0 ${depth}px ${depth * 2.2}px rgba(0,0,0,0.55)`, finish.glow].filter(Boolean).join(", ");

/**
 * Your line, then "— username" set right under it. Nothing when there's no
 * line; no signature when you're signed out.
 */
export const SignedLine = ({ line, signature, size, color, align = "left", lines = 3, font = INTER, italic = false, weight = 500, opacity = 0.9 }) =>
  line ? (
    <span style={{ display: "block", color }}>
      <span
        style={{
          display: "-webkit-box",
          WebkitLineClamp: lines,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
          fontFamily: font,
          fontWeight: weight,
          fontStyle: italic ? "italic" : "normal",
          fontSize: size,
          lineHeight: 1.38,
          textAlign: align,
          opacity,
        }}
      >
        “{line}”
      </span>
      {signature && (
        <span style={{ display: "block", marginTop: size * 0.3, fontFamily: INTER, fontWeight: 500, fontSize: size * 0.82, textAlign: "right", opacity: opacity * 0.75 }}>
          — {signature}
        </span>
      )}
    </span>
  ) : null;

/* ── Laurels: two branches of paired leaves, open at the top ──────── */
const leafPath = (px, py, dx, dy, L, W) => {
  const nx = -dy;
  const ny = dx;
  const f = (v) => v.toFixed(1);
  const a = [px + 0.25 * L * dx + W * nx, py + 0.25 * L * dy + W * ny];
  const b = [px + 0.8 * L * dx + 0.55 * W * nx, py + 0.8 * L * dy + 0.55 * W * ny];
  const t = [px + L * dx, py + L * dy];
  const c = [px + 0.8 * L * dx - 0.55 * W * nx, py + 0.8 * L * dy - 0.55 * W * ny];
  const d = [px + 0.25 * L * dx - W * nx, py + 0.25 * L * dy - W * ny];
  return `M${f(px)} ${f(py)}C${f(a[0])} ${f(a[1])} ${f(b[0])} ${f(b[1])} ${f(t[0])} ${f(t[1])}C${f(c[0])} ${f(c[1])} ${f(d[0])} ${f(d[1])} ${f(px)} ${f(py)}Z`;
};

const laurelPaths = (R, pairs, leafScale) => {
  const C = R * 1.55;
  const size = C * 2;
  const [from, to] = [102, 250];
  const at = (deg) => [C + R * Math.cos((deg * Math.PI) / 180), C + R * Math.sin((deg * Math.PI) / 180)];
  const branch = (mirror) => {
    const m = (x) => (mirror ? size - x : x);
    const [s0, s1] = [at(from), at(to)];
    const stem = `M${m(s0[0]).toFixed(1)} ${s0[1].toFixed(1)}A${R} ${R} 0 0 ${mirror ? 0 : 1} ${m(s1[0]).toFixed(1)} ${s1[1].toFixed(1)}`;
    let leaves = "";
    for (let i = 0; i < pairs; i += 1) {
      const t = i / (pairs - 1);
      const deg = from + (to - from) * (0.06 + 0.9 * t);
      const r = (deg * Math.PI) / 180;
      const [px, py] = at(deg);
      const [tx, ty] = [-Math.sin(r), Math.cos(r)];
      const [ox, oy] = [Math.cos(r), Math.sin(r)];
      const L = R * 0.42 * leafScale * (1 - 0.45 * t);
      for (const [angle, side] of [[42, 1], [38, -1]]) {
        const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
        const dx = tx * c + side * ox * s;
        const dy = ty * c + side * oy * s;
        leaves += leafPath(m(px), py, mirror ? -dx : dx, dy, L, L * 0.3);
      }
    }
    const r1 = (to * Math.PI) / 180;
    const dx = -Math.sin(r1);
    leaves += leafPath(m(s1[0]), s1[1], mirror ? -dx : dx, Math.cos(r1), R * 0.3 * leafScale, R * 0.09 * leafScale);
    return { stem, leaves };
  };
  return { size, left: branch(false), right: branch(true) };
};

/**
 * Laurel — a festival wreath of radius R, coloured with a gradient of
 * `colours` (light to dark). Whatever you put inside sits in its middle.
 */
export const Laurel = ({ R, colours, pairs = 9, leafScale = 1, stem = 3, glow, children }) => {
  const id = useId().replace(/:/g, "");
  const { size, left, right } = laurelPaths(R, pairs, leafScale);
  const stops = colours.length > 1 ? colours : [colours[0], colours[0]];
  const paint = `url(#laurel-${id})`;
  return (
    <span style={{ position: "relative", display: "block", width: size, height: size, flexShrink: 0 }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} style={{ position: "absolute", inset: 0, filter: glow ? `drop-shadow(0 0 ${R * 0.08}px ${glow})` : undefined }} aria-hidden>
        <defs>
          <linearGradient id={`laurel-${id}`} x1="0" y1="0" x2="0.35" y2="1">
            {stops.map((colour, i) => (
              <stop key={i} offset={i / (stops.length - 1)} stopColor={colour} />
            ))}
          </linearGradient>
        </defs>
        <path d={left.stem} fill="none" stroke={paint} strokeWidth={stem} strokeLinecap="round" />
        <path d={right.stem} fill="none" stroke={paint} strokeWidth={stem} strokeLinecap="round" />
        <path d={left.leaves} fill={paint} />
        <path d={right.leaves} fill={paint} />
      </svg>
      <span style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>{children}</span>
    </span>
  );
};
