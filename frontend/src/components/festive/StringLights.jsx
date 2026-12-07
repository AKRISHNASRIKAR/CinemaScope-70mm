import { useMemo, useRef } from "react";
import { useElementWidth } from "@/hooks/useElementWidth";

/* In pixels, for the measured width: the wire swags between hooks and a bulb
   hangs every BULB_PX along it. */
const SWAG_PX = 76;
const SAG = 5;
const BULB_PX = 22;
const HEIGHT = 18;
const COLOURS = ["red", "gold", "green", "blue"];

/* Repeatable per position, so bulbs don't change colour or rhythm on resize. */
const wobble = (i) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

export function lights(width) {
  const swags = Math.max(1, Math.round(width / SWAG_PX));
  const swag = width / swags;
  const sagAt = (x) => 1 + SAG * Math.sin(Math.PI * ((x % swag) / swag));

  let wire = "M0 1";
  for (let i = 0; i < swags; i++) {
    wire += ` Q${(i * swag + swag / 2).toFixed(1)} ${1 + SAG * 2} ${((i + 1) * swag).toFixed(1)} 1`;
  }

  const count = Math.max(2, Math.round(width / BULB_PX));
  const gap = width / count;
  const bulbs = Array.from({ length: count }, (_, i) => {
    const x = gap * (i + 0.5);
    return {
      x,
      y: sagAt(x),
      colour: COLOURS[i % COLOURS.length],
      tilt: (i % 2 ? 1 : -1) * (6 + wobble(i) * 10),
      duration: `${(2.4 + wobble(i + 50) * 2.8).toFixed(2)}s`,
      delay: `${(-wobble(i + 99) * 4).toFixed(2)}s`,
    };
  });
  return { wire, bulbs };
}

/**
 * StringLights — a string of twinkling bulbs hanging under a pill. Place it
 * inside a `position: relative` element; it hangs below the bottom edge.
 */
const StringLights = ({ className = "" }) => {
  const ref = useRef(null);
  const width = useElementWidth(ref);
  const string = useMemo(() => (width ? lights(width) : null), [width]);

  return (
    <span ref={ref} className={`string-lights ${className}`} aria-hidden>
      {string && (
        <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`}>
          <path className="string-lights-wire" d={string.wire} />
          {string.bulbs.map((bulb) => (
            <g key={bulb.x} transform={`translate(${bulb.x.toFixed(1)} ${bulb.y.toFixed(1)}) rotate(${bulb.tilt.toFixed(1)})`}>
              <rect className="string-lights-socket" x="-1.6" y="0" width="3.2" height="3" rx="0.6" />
              <ellipse
                className={`string-lights-bulb is-${bulb.colour}`}
                cx="0"
                cy="6.4"
                rx="2.7"
                ry="3.8"
                style={{ animationDuration: bulb.duration, animationDelay: bulb.delay }}
              />
            </g>
          ))}
        </svg>
      )}
    </span>
  );
};

export default StringLights;
