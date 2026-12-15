import { forwardRef } from "react";

import AdmitOne from "../cards/AdmitOne";
import FestivalStrip from "../cards/FestivalStrip";
import LaurelStill from "../cards/LaurelStill";
import TornStub from "../cards/TornStub";
import Upright from "../cards/Upright";
import { finishOf } from "../cards/finishes";
import { INTER } from "../cards/parts";

export const CARD_SIZES = { square: [1080, 1080], story: [1080, 1920] };

/* The designs, in the order the dialog's arrows step through them
   (Figma: Share card, rounds 5 and 7). */
export const DESIGNS = [
  { id: "admit", label: "Admit one", Card: AdmitOne },
  { id: "torn", label: "Torn stub", Card: TornStub },
  { id: "upright", label: "Upright", Card: Upright },
  { id: "laurels", label: "Laurels", Card: LaurelStill },
  { id: "festival", label: "Festival", Card: FestivalStrip },
];

/**
 * ShareCard — one film as a souvenir card, laid out at its export size so
 * the same element is the preview (scaled by its parent) and the image.
 *
 *   design    — an id from DESIGNS; finish — a key of FINISHES
 *   format    — "square" | "story"
 *   film      — { id, title, year, director, runtime }
 *   rating    — your rating in half stars (1–10), or null
 *   line      — your line, optional; signature — your username, optional
 *   watched   — "DEC 2, 2026" or null
 *   images    — { poster, still, logo, backdrop } (data URLs for export)
 *   scale     — preview scale; the export captures at 1
 */
const ShareCard = forwardRef(({ design = "admit", finish = "cream", format = "square", film, scale = 1, ...rest }, ref) => {
  const [W, H] = CARD_SIZES[format];
  const f = finishOf(finish);
  const { Card } = DESIGNS.find((item) => item.id === design) ?? DESIGNS[0];
  const meta = [film.director && film.director.split(" ").slice(-1)[0], film.year, film.runtime].filter(Boolean).join(" · ").toUpperCase();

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
      {rest.images.backdrop && (
        <img
          src={rest.images.backdrop}
          alt=""
          style={{ position: "absolute", inset: "-10%", width: "120%", height: "120%", objectFit: "cover", filter: `blur(70px) saturate(1.15) ${f.photo ?? ""}`, opacity: 0.9 }}
        />
      )}
      <span style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0.82) 100%)" }} />
      <Card finish={f} format={format} film={film} title={film.title.toUpperCase()} meta={meta} {...rest} />
    </div>
  );
});
ShareCard.displayName = "ShareCard";

export default ShareCard;
