import { Barcode, GOTHIC, Label, PaperFinish, SignedLine, Stars, Wordmark, fitTitle, ratingLabel } from "./parts";

const SW = 400;
const SH = 650;

/* A torn edge: teeth `depth` deep every `step` px. */
const tornRight = (w, h, step = 22, depth = 16) => {
  const points = [];
  for (let y = 0, i = 0; y <= h; y += step / 2, i += 1) points.push(`${i % 2 ? w - depth : w}px ${Math.min(y, h)}px`);
  return `polygon(0 0, ${points.join(", ")}, 0 100%)`;
};
const tornTopAndBottom = (w, h, step = 22, depth = 14) => {
  const top = [];
  const bottom = [];
  for (let x = 0, i = 0; x <= w; x += step / 2, i += 1) {
    top.push(`${Math.min(x, w)}px ${i % 2 ? depth : 0}px`);
    bottom.unshift(`${Math.min(x, w)}px ${i % 2 ? h - depth : h}px`);
  }
  return `polygon(${top.join(", ")}, ${bottom.join(", ")})`;
};

/* The stub you keep, torn off at both ends. */
const Stub = ({ f, film, title, meta, rating, watched, images }) => {
  const labelColour = f.label2 ?? f.ink;
  return (
    <div style={{ position: "relative", width: SW, height: SH, background: f.paper, clipPath: tornTopAndBottom(SW, SH) }}>
      <PaperFinish finish={f} radius={0} frameInset={24} />
      <div style={{ position: "absolute", inset: "50px 44px 40px", display: "flex", flexDirection: "column" }}>
        <span style={{ fontFamily: GOTHIC, fontSize: 24, letterSpacing: "0.28em", color: f.logo ? f.accent : f.ink, opacity: f.logo ? 1 : 0.6 }}>ADMIT ONE</span>
        {f.logo && images.logo ? (
          <img src={images.logo} alt="" style={{ display: "block", maxWidth: 312, maxHeight: 90, objectFit: "contain", objectPosition: "left", marginTop: 8 }} />
        ) : (
          <span style={{ fontFamily: GOTHIC, fontSize: fitTitle(title, 312, 78, 42), lineHeight: 0.92, color: f.ink, marginTop: 6, overflowWrap: "anywhere" }}>{title}</span>
        )}
        {meta && <span style={{ fontFamily: GOTHIC, fontSize: 26, letterSpacing: "0.06em", color: f.logo ? f.accent : f.ink, opacity: 0.8, marginTop: 6 }}>{meta}</span>}
        <span style={{ display: "block", borderTop: `3px dashed ${f.ink}`, opacity: 0.35, margin: "22px 0 18px" }} />
        <Label color={labelColour}>RATING</Label>
        <span style={{ fontFamily: GOTHIC, fontSize: 170, lineHeight: 0.9, color: f.accent }}>{ratingLabel(rating)}</span>
        <span style={{ marginTop: 8 }}>
          <Stars rating={rating} size={24} color={f.accent} empty={f.ink} />
        </span>
        <div style={{ display: "flex", gap: 34, marginTop: 18 }}>
          {watched && (
            <span>
              <Label color={labelColour}>WATCHED</Label>
              <span style={{ fontFamily: GOTHIC, fontSize: 30, color: f.ink }}>{watched}</span>
            </span>
          )}
          <span>
            <Label color={labelColour}>NO.</Label>
            <span style={{ fontFamily: GOTHIC, fontSize: 30, color: f.ink }}>{film.id}</span>
          </span>
        </div>
        <span style={{ marginTop: "auto" }}>
          <Barcode id={film.id} height={56} width={312} color={f.logo ? f.accent : f.ink} />
        </span>
      </div>
    </div>
  );
};

const LAYOUT = {
  square: { header: 82, poster: [62, 185, 432, 648], stub: [548, 222, 1], line: [62, 905, 26] },
  story: { header: 110, poster: [90, 250, 560, 840], stub: [520, 800, 1.18], line: [90, 1640, 34] },
};

/* D3 · Torn stub: the whole poster, torn down one side, and the stub you
   kept tilted beside it. */
const TornStub = ({ finish: f, format, line, signature, images, ...details }) => {
  const L = LAYOUT[format];
  const [px, py, pw, ph] = L.poster;
  const [sx, sy, sScale] = L.stub;
  const [lx, ly, lSize] = L.line;
  return (
    <>
      <div style={{ position: "absolute", left: 62, right: 62, top: L.header, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Wordmark size={30} />
        <span style={{ fontSize: 24, color: "rgba(255,255,255,0.6)" }}>cscope.akrishnasrikar.dev</span>
      </div>
      <div style={{ position: "absolute", left: px, top: py, width: pw, height: ph, filter: "drop-shadow(0 30px 40px rgba(0,0,0,0.5))" }}>
        <div style={{ width: "100%", height: "100%", background: "rgba(0,0,0,0.3)", clipPath: tornRight(pw, ph) }}>
          {images.poster && <img src={images.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", filter: f.photo }} />}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: sx,
          top: sy,
          transform: `rotate(6deg) scale(${sScale})`,
          transformOrigin: "top left",
          filter: ["drop-shadow(0 30px 36px rgba(0,0,0,0.55))", f.glow && `drop-shadow(0 0 18px ${f.edge})`].filter(Boolean).join(" "),
        }}
      >
        <Stub f={f} images={images} {...details} />
      </div>
      <div style={{ position: "absolute", left: lx, right: lx, top: ly }}>
        <SignedLine line={line} signature={signature} size={lSize} color="#ffffff" lines={2} />
      </div>
    </>
  );
};

export default TornStub;
