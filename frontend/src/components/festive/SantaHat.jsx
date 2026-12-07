/**
 * SantaHat — drawn inside the navbar's clapperboard SVG (viewBox 512 × 384),
 * in the arm's group, so it rides the arm as the board claps. It sits on the
 * arm's right end and flops over to the right, poking out above the board
 * (the SVG has overflow: visible).
 */
const SantaHat = () => (
  <g className="santa-hat" transform="translate(392 8) rotate(16) scale(0.86)">
    {/* The cone, its tip flopping right and down. */}
    <path
      className="santa-hat-cone"
      d="M-104 -20 C-96 -112 -32 -176 48 -180 C118 -183 168 -146 188 -86 C160 -112 128 -122 102 -108 C110 -72 108 -46 104 -20 Z"
    />
    {/* Shade down the left of the cone and under the fold. */}
    <path
      className="santa-hat-shade"
      d="M-104 -20 C-96 -112 -32 -176 48 -180 C-4 -160 -52 -104 -60 -20 Z M102 -108 C128 -122 160 -112 188 -86 C164 -104 136 -108 112 -96 Z"
    />
    <rect className="santa-hat-fur" x="-124" y="-34" width="248" height="52" rx="26" />
    <circle className="santa-hat-fur" cx="192" cy="-80" r="32" />
  </g>
);

export default SantaHat;
