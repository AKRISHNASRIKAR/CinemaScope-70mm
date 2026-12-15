import { Barcode, GOTHIC, Label, PaperFinish, Perforation, SignedLine, Stars, Wordmark, fitTitle, notchMask, ratingLabel, ticketShadow } from "./parts";

const TW = 620;
const TH = 990;
const TEAR = 742;

/* D2 · Upright: a standing ticket, the AI-picked still on top and the
   rating on the stub below the tear. The story size is the same ticket,
   larger. */
const Upright = ({ finish: f, format, film, title, meta, rating, line, signature, watched, images }) => {
  const labelColour = f.label2 ?? f.ink;
  const scale = format === "story" ? 1.45 : 1;
  const [W, H] = format === "story" ? [1080, 1920] : [1080, 1080];
  const photo = { filter: f.photo };

  return (
    <div
      style={{
        position: "absolute",
        left: (W - TW * scale) / 2,
        top: (H - TH * scale) / 2,
        width: TW,
        height: TH,
        transform: scale === 1 ? undefined : `scale(${scale})`,
        transformOrigin: "top left",
        borderRadius: 34,
        boxShadow: ticketShadow(f),
      }}
    >
      <div style={{ position: "absolute", inset: 0, borderRadius: 34, background: f.paper, ...notchMask(false, TEAR, 26) }}>
        <PaperFinish finish={f} radius={34} />
        <span style={{ position: "absolute", left: 42, top: 38 }}>
          <Wordmark size={30} color={f.ink} />
        </span>
        <div style={{ position: "absolute", left: 42, right: 42, top: 100, height: 301, borderRadius: 16, overflow: "hidden", background: "rgba(0,0,0,0.25)", display: "flex", justifyContent: "center" }}>
          {images.still ? (
            <img src={images.still} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", ...photo }} />
          ) : (
            images.poster && <img src={images.poster} alt="" style={{ height: "100%", objectFit: "contain", ...photo }} />
          )}
        </div>
        <div style={{ position: "absolute", left: 42, right: 42, top: 432, bottom: TH - TEAR + 26, display: "flex", flexDirection: "column", gap: 10, overflow: "hidden" }}>
          <span style={{ fontFamily: GOTHIC, fontSize: 24, letterSpacing: "0.28em", color: f.logo ? f.accent : f.ink, opacity: f.logo ? 1 : 0.6 }}>ADMIT ONE</span>
          {f.logo && images.logo ? (
            <img src={images.logo} alt="" style={{ display: "block", maxWidth: 420, maxHeight: 110, objectFit: "contain", objectPosition: "left" }} />
          ) : (
            <span style={{ fontFamily: GOTHIC, fontSize: fitTitle(title, 536, 92, 54), lineHeight: 0.92, color: f.ink, overflowWrap: "anywhere" }}>{title}</span>
          )}
          {meta && <span style={{ fontFamily: GOTHIC, fontSize: 28, letterSpacing: "0.06em", color: f.logo ? f.accent : f.ink, opacity: 0.8 }}>{meta}</span>}
          <span style={{ marginTop: 6 }}>
            <SignedLine line={line} signature={signature} size={22} color={f.ink} lines={2} />
          </span>
        </div>
        <span style={{ position: "absolute", left: 0, right: 0, top: TEAR }}>
          <Perforation color={f.logo ? f.accent : f.ink} inset={36} />
        </span>
        <div style={{ position: "absolute", left: 42, top: TEAR + 32, display: "flex", flexDirection: "column" }}>
          <Label color={labelColour}>RATING</Label>
          <span style={{ fontFamily: GOTHIC, fontSize: 140, lineHeight: 0.95, color: f.accent }}>{ratingLabel(rating)}</span>
          <span style={{ marginTop: 6 }}>
            <Stars rating={rating} size={24} color={f.accent} empty={f.ink} />
          </span>
        </div>
        <div style={{ position: "absolute", left: 270, right: 42, top: TEAR + 36, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", gap: 34 }}>
            {watched && (
              <span>
                <Label color={labelColour}>WATCHED</Label>
                <span style={{ fontFamily: GOTHIC, fontSize: 34, color: f.ink }}>{watched}</span>
              </span>
            )}
            <span>
              <Label color={labelColour}>NO.</Label>
              <span style={{ fontFamily: GOTHIC, fontSize: 34, color: f.ink }}>{film.id}</span>
            </span>
          </div>
          <Barcode id={film.id} height={84} width={308} color={f.logo ? f.accent : f.ink} />
        </div>
      </div>
    </div>
  );
};

export default Upright;
