import { useMemo, useRef } from "react";
import { useElementWidth } from "@/hooks/useElementWidth";

/* Drawn in pixels for the measured width, so the lumps keep their shape on a
   short pill and a long one. The pill's top edge is at y = EDGE. */
const HEIGHT = 15;
const EDGE = 8;
const LUMP_PX = 18;

/* The same "random" lumps on every render and every visit. */
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export function snowPath(width) {
  const random = seeded(width + 7);
  const lumps = Math.max(3, Math.round(width / LUMP_PX));
  const step = width / lumps;
  // Thin at the ends, where the cap runs into the pill's curve.
  const height = (i) => {
    const t = i / lumps;
    const taper = Math.min(1, Math.min(t, 1 - t) * 5);
    return (1 + taper * (2.5 + random() * 3.5)).toFixed(1);
  };

  let d = `M0 ${EDGE} L0 ${EDGE - height(0)}`;
  for (let i = 0; i < lumps; i++) {
    const x = (i + 1) * step;
    d += ` Q${(x - step / 2).toFixed(1)} ${EDGE - height(i) - 3} ${x.toFixed(1)} ${EDGE - height(i + 1)}`;
  }
  d += ` L${width} ${EDGE}`;

  // Back along the edge, with a few drips hanging over it.
  for (let x = width - step * 1.5; x > step; x -= step * (1.4 + random() * 1.6)) {
    const drop = (2 + random() * 4.5).toFixed(1);
    d += ` L${(x + 2.4).toFixed(1)} ${EDGE} Q${x.toFixed(1)} ${(EDGE + drop * 1.6).toFixed(1)} ${(x - 2.4).toFixed(1)} ${EDGE}`;
  }
  return `${d} L0 ${EDGE} Z`;
}

/**
 * SnowCap — snow settled along the top of a pill. Place it inside a
 * `position: relative` element; it overhangs the top edge.
 */
const SnowCap = ({ className = "" }) => {
  const ref = useRef(null);
  const width = useElementWidth(ref);
  const d = useMemo(() => (width ? snowPath(width) : null), [width]);

  return (
    <span ref={ref} className={`snow-cap ${className}`} aria-hidden>
      {d && (
        <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`}>
          <path d={d} />
        </svg>
      )}
    </span>
  );
};

export default SnowCap;
