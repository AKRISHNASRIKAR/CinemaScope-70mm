import { useMemo } from "react";

/* Pixel art drawn from rows of letters, one letter per pixel ("." is empty).
   Colours are the festive tokens. */
const PALETTE = {
  G: "var(--color-pine)",
  D: "var(--color-pine-dark)",
  W: "var(--color-festive-snow)",
  Y: "var(--color-bulb-gold)",
  R: "var(--color-festive-red)",
  B: "var(--color-bulb-blue)",
  T: "var(--color-trunk)",
  K: "var(--color-ink)",
  O: "var(--color-carrot)",
};

export const TREE = [
  "......Y......",
  ".....YYY.....",
  "......Y......",
  "......G......",
  ".....GGG.....",
  "....WGGGW....",
  ".....GRG.....",
  "....GGGGD....",
  "...WGGGGGW...",
  "....GGGYD....",
  "...GGGGGGD...",
  "..WGGRGGGGW..",
  "...GGGGGGD...",
  "..GGGGGBGGD..",
  ".WGGGGGGGGGW.",
  "......T......",
  "......T......",
];

export const SMALL_TREE = [
  "....G....",
  "...GGG...",
  "..WGGGW..",
  "...GGD...",
  "..GGGGD..",
  ".WGGGGGW.",
  "..GGGGD..",
  ".GGGGGGD.",
  "WGGGGGGGW",
  "....T....",
  "....T....",
];

export const SNOWMAN = [
  "...KKKKK...",
  "...KKKKK...",
  "...KRRRK...",
  ".KKKKKKKKK.",
  "...WWWWW...",
  "..WWKWKWW..",
  "..WWWOOOW..",
  "...WWWWW...",
  "..RRRRRRR..",
  "..WWWRWWW..",
  ".WWWWKWWWW.",
  ".WWWWWWWWW.",
  ".WWWWKWWWW.",
  ".WWWWWWWWW.",
  "..WWWWWWW..",
];

export const GIFT = [
  "..Y...Y..",
  "...Y.Y...",
  "RRRRYRRRR",
  "RRRRYRRRR",
  "YYYYYYYYY",
  "RRRRYRRRR",
  "RRRRYRRRR",
  "RRRRYRRRR",
];

export const SMALL_GIFT = [
  "..R.R..",
  "...R...",
  "GGGRGGG",
  "RRRRRRR",
  "GGGRGGG",
  "GGGRGGG",
];

/* Every sprite uses the same pixel size, so they read as one scene. */
const PIXEL_REM = 0.12;

/** Pixel — one sprite, its pixels square and PIXEL_REM across. */
export const Pixel = ({ rows, className = "" }) => {
  const height = `${(rows.length * PIXEL_REM).toFixed(3)}rem`;
  const rects = useMemo(
    () =>
      rows.flatMap((row, y) =>
        [...row].map((cell, x) => (PALETTE[cell] ? <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={PALETTE[cell]} /> : null))
      ),
    [rows]
  );
  const width = rows[0].length;
  return (
    <svg
      className={`pixel-sprite ${className}`}
      viewBox={`0 0 ${width} ${rows.length}`}
      style={{ height, width: `calc(${height} * ${width / rows.length})` }}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {rects}
    </svg>
  );
};

/* A strip of snow with a stepped, pixel top edge, fading out at both ends. */
const SNOW_STEPS = [2, 3, 3, 1, 2, 2, 3, 2, 1, 1, 2, 3, 3, 2, 1, 2, 3, 2, 2, 1, 3, 3, 2, 1];

export const PixelSnow = () => {
  const width = SNOW_STEPS.length * 4;
  let d = `M0 6`;
  SNOW_STEPS.forEach((step, i) => {
    d += ` V${6 - step} H${(i + 1) * 4}`;
  });
  d += ` V6 Z`;
  return (
    <svg className="pixel-snow" viewBox={`0 0 ${width} 6`} preserveAspectRatio="none" shapeRendering="crispEdges" aria-hidden>
      <path d={d} fill="var(--color-festive-snow)" />
    </svg>
  );
};

/**
 * FooterScene — the footer's logo in the holiday season: pine trees, a
 * snowman and presents either side of it, standing in pixel snow.
 */
export const FooterScene = ({ children }) => (
  <div className="footer-scene">
    <Pixel rows={SMALL_TREE} className="footer-scene-extra" />
    <Pixel rows={TREE} />
    <Pixel rows={SNOWMAN} />
    {children}
    <Pixel rows={GIFT} />
    <Pixel rows={SMALL_GIFT} />
    <Pixel rows={TREE} className="footer-scene-extra" />
    <PixelSnow />
  </div>
);
