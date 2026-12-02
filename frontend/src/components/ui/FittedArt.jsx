import { backdropSrcSet, backdropUrl, posterUrl } from "@/lib/utils/tmdbImage";

/* React 18 only passes this attribute through in lowercase. */
const HIGH_PRIORITY = { fetchpriority: "high" };
const PORTRAIT = "(orientation: portrait), (max-width: 47.99rem)";
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/**
 * FittedArt — a film still shown whole rather than cropped; the textless
 * poster on portrait screens. Lives inside an .art-frame (globals.css).
 *
 * Props:
 *   still         — backdrop path
 *   poster        — textless poster path, or null
 *   posterPending — the poster lookup is still running; portrait screens wait
 *                   so the still never flashes first
 *   fill          — back it with a blurred copy where it doesn't reach the edges
 */
const FittedArt = ({ still, poster, posterPending = false, fill = false }) => {
  if (!still && !poster) return null;

  const portraitSrc = poster ? posterUrl(poster, "w780") : null;
  const stillSrc = still ? backdropUrl(still, "w1280") : portraitSrc;

  return (
    <>
      {fill && still && <img src={backdropUrl(still, "w300")} alt="" className="fitted-art-fill" />}
      <picture>
        {(portraitSrc || posterPending) && <source media={PORTRAIT} srcSet={portraitSrc ?? BLANK} />}
        <img
          src={stillSrc}
          srcSet={backdropSrcSet(still)}
          sizes="100vw"
          alt=""
          {...HIGH_PRIORITY}
          className={`fitted-art ${poster ? "has-poster" : ""}`}
        />
      </picture>
    </>
  );
};

export default FittedArt;
