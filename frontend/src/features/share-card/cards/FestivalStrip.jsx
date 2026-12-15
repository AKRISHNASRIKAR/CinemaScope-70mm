import { GOTHIC, INTER, Laurel, SignedLine, Wordmark, fitTitle, ratingLabel } from "./parts";

const LAYOUT = {
  square: { top: 78, R: 100, gap: 26, credit: 23, titleMax: 216, facts: 20, line: 30, lineWidth: 834 },
  story: { top: 250, R: 118, gap: 40, credit: 30, titleMax: 260, facts: 26, line: 38, lineWidth: 900 },
};

/* R7-L4 · Festival strip: three laurels across the top, like the awards on
   a film poster, holding your rating, when you watched it and its runtime. */
const FestivalStrip = ({ finish: f, format, film, title, rating, line, signature, watched }) => {
  const L = LAYOUT[format];
  const [light, mid] = f.wreath;
  const director = film.director?.split(" ").slice(-1)[0];
  const laurels = [
    ["YOUR RATING", ratingLabel(rating)],
    watched ? ["WATCHED", watched.replace(/, \d{4}$/, "")] : film.year && ["RELEASED", film.year],
    film.runtime ? ["RUNTIME", film.runtime] : director && ["DIRECTED BY", director.toUpperCase()],
  ].filter(Boolean);
  const facts = [film.year, `NO. ${film.id}`].filter(Boolean).join(" · ");

  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: L.top, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <div style={{ display: "flex", gap: L.gap * 0.2, justifyContent: "center" }}>
          {laurels.map(([label, value]) => (
            <Laurel key={label} R={L.R} colours={f.wreath} pairs={7} leafScale={1.05} stem={L.R * 0.028} glow={f.glow ? f.accent : undefined}>
              <span style={{ fontFamily: INTER, fontWeight: 600, fontSize: L.R * 0.15, letterSpacing: "0.16em", color: mid ?? light }}>{label}</span>
              <span style={{ fontFamily: GOTHIC, fontSize: L.R * (value.length > 6 ? 0.52 : 0.62), lineHeight: 1.05, color: light, whiteSpace: "nowrap" }}>{value}</span>
            </Laurel>
          ))}
        </div>
        {director && (
          <span style={{ marginTop: L.gap, fontFamily: INTER, fontWeight: 600, fontSize: L.credit, letterSpacing: "0.4em", color: "rgba(255,255,255,0.75)" }}>
            A {director.toUpperCase()} FILM
          </span>
        )}
        <span style={{ marginTop: 10, padding: "0 60px", fontFamily: GOTHIC, fontSize: fitTitle(title, 960, L.titleMax, 90), lineHeight: 0.92, color: "#fff", overflowWrap: "anywhere" }}>{title}</span>
        <span style={{ marginTop: 18, fontFamily: INTER, fontWeight: 600, fontSize: L.facts, letterSpacing: "0.24em", color: "rgba(255,255,255,0.55)" }}>{facts}</span>
        <span style={{ marginTop: L.gap + 6, width: L.lineWidth }}>
          <SignedLine line={line} signature={signature} size={L.line} color="#fff" align="center" italic lines={2} />
        </span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: format === "story" ? 92 : 44, display: "flex", justifyContent: "center" }}>
        <Wordmark size={format === "story" ? 34 : 28} />
      </div>
    </>
  );
};

export default FestivalStrip;
