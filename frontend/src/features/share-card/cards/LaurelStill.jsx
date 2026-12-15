import { GOTHIC, Laurel, SERIF, SignedLine, Stars, Wordmark, fitTitle, ratingLabel } from "./parts";

const LAYOUT = {
  square: { stillTop: 0, R: 134, wreathTop: 222, titleMax: 104, titleGap: -34, meta: 33, line: 30, lineWidth: 834 },
  story: { stillTop: 200, R: 224, wreathTop: 600, titleMax: 170, titleGap: -50, meta: 46, line: 44, lineWidth: 920 },
};

/* R7-L2 · Laurels over the still: the AI-picked still, whole, with a
   festival wreath round your rating where its lower edge fades to dark. */
const LaurelStill = ({ finish: f, format, title, meta, watched, rating, line, signature, images }) => {
  const L = LAYOUT[format];
  const stillH = 607;
  const [light] = f.wreath;
  const facts = [meta, watched && `WATCHED ${watched}`].filter(Boolean).join(" · ");
  return (
    <>
      <span style={{ position: "absolute", inset: 0, background: "#0a0a0c" }} />
      {(images.still || images.backdrop) && (
        <div style={{ position: "absolute", left: 0, right: 0, top: L.stillTop, height: stillH, overflow: "hidden" }}>
          <img src={images.still || images.backdrop} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", filter: [f.photo, !images.still && "blur(40px)"].filter(Boolean).join(" ") || undefined }} />
          <span style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(10,10,12,0) 35%, #0a0a0c 100%)" }} />
          {L.stillTop > 0 && <span style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(10,10,12,0) 80%, #0a0a0c 100%)" }} />}
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, top: L.wreathTop, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <Laurel R={L.R} colours={f.wreath} pairs={9} stem={L.R * 0.025} glow={f.glow ? f.accent : undefined}>
          <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: L.R * 0.8, lineHeight: 1, color: light, marginTop: L.R * 0.1 }}>{ratingLabel(rating)}</span>
          <span style={{ marginTop: L.R * 0.12 }}>
            <Stars rating={rating} size={L.R * 0.17} color={light} />
          </span>
        </Laurel>
        <span style={{ marginTop: L.titleGap, padding: "0 60px", fontFamily: GOTHIC, fontSize: fitTitle(title, 960, L.titleMax, 64), lineHeight: 0.95, color: "#fff", overflowWrap: "anywhere" }}>{title}</span>
        {facts && <span style={{ marginTop: 14, fontFamily: GOTHIC, fontSize: L.meta, letterSpacing: "0.04em", color: "rgba(255,255,255,0.7)" }}>{facts}</span>}
        <span style={{ marginTop: 26, width: L.lineWidth }}>
          <SignedLine line={line} signature={signature} size={L.line} color="#fff" align="center" italic lines={2} />
        </span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: format === "story" ? 92 : 44, display: "flex", justifyContent: "center" }}>
        <Wordmark size={format === "story" ? 34 : 28} />
      </div>
    </>
  );
};

export default LaurelStill;
