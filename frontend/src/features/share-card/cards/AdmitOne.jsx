import { Barcode, GOTHIC, Label, PaperFinish, Perforation, SignedLine, Stars, Wordmark, notchMask, ratingLabel, ticketShadow } from "./parts";

/* T1 · Admit one: the whole poster beside the details, the rating on a
   stub you could tear off. The story size stands it upright with the
   AI-picked still on top. */
const AdmitOne = ({ finish: f, format, film, title, meta, rating, line, signature, watched, images }) => {
  const labelColour = f.label2 ?? f.ink;
  const useLogo = f.logo && images.logo;
  const photo = { filter: f.photo };

  const titleBlock = (align, size, maxLogoW, maxLogoH) =>
    useLogo ? (
      <img src={images.logo} alt="" style={{ display: "block", maxWidth: maxLogoW, maxHeight: maxLogoH, objectFit: "contain", margin: align === "center" ? "0 auto" : 0 }} />
    ) : (
      <span style={{ display: "block", fontFamily: GOTHIC, fontSize: size, lineHeight: 0.9, letterSpacing: "0.02em", color: f.ink, textAlign: align, overflowWrap: "anywhere" }}>{title}</span>
    );

  if (format === "square") {
    return (
      <>
        <div style={{ position: "absolute", left: 62, right: 62, top: 82, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Wordmark size={30} />
          <span style={{ fontSize: 24, color: "rgba(255,255,255,0.6)" }}>cscope.akrishnasrikar.dev</span>
        </div>

        <div style={{ position: "absolute", left: 62, top: 226, width: 956, height: 628, borderRadius: 26, boxShadow: ticketShadow(f) }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 26, background: f.paper, ...notchMask(true, 736, 28) }}>
            <PaperFinish finish={f} radius={26} />
            {/* The whole poster, never cropped */}
            <div style={{ position: "absolute", left: 42, top: 42, width: 363, height: 544, borderRadius: 10, overflow: "hidden", background: "rgba(0,0,0,0.2)" }}>
              {images.poster && <img src={images.poster} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", ...photo }} />}
            </div>
            <div style={{ position: "absolute", left: 441, top: 48, width: 262, bottom: 42, display: "flex", flexDirection: "column", gap: 14 }}>
              <span style={{ fontFamily: GOTHIC, fontSize: 28, letterSpacing: "0.28em", color: f.logo ? f.accent : f.ink, opacity: f.logo ? 1 : 0.6 }}>ADMIT ONE</span>
              {titleBlock("left", title.length > 18 ? 64 : 84, 262, 150)}
              {meta && <span style={{ fontFamily: GOTHIC, fontSize: 28, letterSpacing: "0.06em", color: f.logo ? f.accent : f.ink, opacity: 0.85 }}>{meta}</span>}
              <div style={{ display: "flex", gap: 34 }}>
                {watched && (
                  <span>
                    <Label color={f.ink}>WATCHED</Label>
                    <span style={{ fontFamily: GOTHIC, fontSize: 34, color: f.ink }}>{watched}</span>
                  </span>
                )}
                <span>
                  <Label color={f.ink}>NO.</Label>
                  <span style={{ fontFamily: GOTHIC, fontSize: 34, color: f.ink }}>{film.id}</span>
                </span>
              </div>
              <SignedLine line={line} signature={signature} size={22} color={f.ink} lines={signature ? 3 : 4} />
            </div>
            <span style={{ position: "absolute", left: 734, top: 0, bottom: 0 }}>
              <Perforation vertical color={f.ink} />
            </span>
            <div style={{ position: "absolute", left: 772, top: 60, right: 36, bottom: 42, display: "flex", flexDirection: "column" }}>
              <Label color={labelColour}>RATING</Label>
              <span style={{ fontFamily: GOTHIC, fontSize: 150, lineHeight: 0.95, color: f.accent }}>{ratingLabel(rating)}</span>
              <span style={{ marginTop: 6 }}>
                <Stars rating={rating} size={26} color={f.accent} empty={f.ink} />
              </span>
              <span style={{ marginTop: "auto" }}>
                <Barcode id={film.id} height={140} width={148} color={f.ink} />
              </span>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div style={{ position: "absolute", left: 97, top: 170, width: 886, height: 1560, borderRadius: 34, boxShadow: ticketShadow(f, 50) }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 34, background: f.paper, ...notchMask(false, 1070, 36) }}>
          <PaperFinish finish={f} radius={34} frameInset={28} />
          {/* The still the hero's AI chose, whole; the poster when there is none */}
          <div style={{ position: "absolute", left: 46, top: 46, right: 46, height: 446, borderRadius: 16, overflow: "hidden", background: "rgba(0,0,0,0.25)", display: "flex", justifyContent: "center" }}>
            {images.still ? (
              <img src={images.still} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", ...photo }} />
            ) : (
              images.poster && <img src={images.poster} alt="" style={{ height: "100%", objectFit: "contain", ...photo }} />
            )}
          </div>
          <div style={{ position: "absolute", left: 80, right: 80, top: 540, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, textAlign: "center" }}>
            {!f.logo && <span style={{ fontFamily: GOTHIC, fontSize: 34, letterSpacing: "0.3em", color: f.ink, opacity: 0.6 }}>ADMIT ONE</span>}
            {titleBlock("center", title.length > 16 ? 110 : 150, 660, 170)}
            {meta && <span style={{ fontFamily: GOTHIC, fontSize: 36, letterSpacing: "0.08em", color: f.logo ? f.accent : f.ink, opacity: 0.85 }}>{meta}</span>}
            <span style={{ alignSelf: "stretch" }}>
              <SignedLine line={line} signature={signature} size={32} color={f.dark ? "#e5e5e5" : f.ink} align="center" lines={signature ? 2 : 3} />
            </span>
          </div>
          <span style={{ position: "absolute", left: 0, right: 0, top: 1068 }}>
            <Perforation color={f.logo ? f.accent : f.ink} />
          </span>
          <div style={{ position: "absolute", left: 80, top: 1120, display: "flex", flexDirection: "column" }}>
            <Label color={labelColour}>RATING</Label>
            <span style={{ fontFamily: GOTHIC, fontSize: 200, lineHeight: 0.95, color: f.accent }}>{ratingLabel(rating)}</span>
            <span style={{ marginTop: 8 }}>
              <Stars rating={rating} size={44} color={f.accent} empty={f.ink} />
            </span>
          </div>
          <div style={{ position: "absolute", left: 470, top: 1130, display: "flex", flexDirection: "column", gap: 20 }}>
            {watched && (
              <span>
                <Label color={labelColour}>WATCHED</Label>
                <span style={{ fontFamily: GOTHIC, fontSize: 44, color: f.ink }}>{watched}</span>
              </span>
            )}
            <span>
              <Label color={labelColour}>NO.</Label>
              <span style={{ fontFamily: GOTHIC, fontSize: 44, color: f.ink }}>{film.id}</span>
            </span>
          </div>
          <span style={{ position: "absolute", left: 80, bottom: 70 }}>
            <Barcode id={film.id} height={96} width={726} color={f.logo ? f.accent : f.ink} />
          </span>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, display: "flex", justifyContent: "center" }}>
        <Wordmark size={34} />
      </div>
    </>
  );
};

export default AdmitOne;
