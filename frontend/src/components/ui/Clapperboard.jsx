/* The clapperboard: Font Awesome Free "clapperboard" (fontawesome.com,
   CC BY 4.0, credited in the footer), moved up so the board's bottom edge is
   the view box's. The navbar animates its arm; this is the still version. */
export const CLAPPER_PATH =
  "M448 0 c2 0 3.9 0.1 5.8 0.3 l-95.7 95.7 67.9 0 72 -72 c8.8 11 14 24.9 14 40 l0 256 c0 35.3 -28.7 64 -64 64 L64 384 c-35.3 0 -64 -28.7 -64 -64 L0 64 C0 28.7 28.7 0 64 0 l70.1 0 -96 96 67.9 0 95 -95 1 -1 92.1 0 -96 96 67.9 0 95 -95 1 -1 86.1 0z";

const Clapperboard = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 512 384" aria-hidden>
    <path d={CLAPPER_PATH} fill="currentColor" />
  </svg>
);

export default Clapperboard;
