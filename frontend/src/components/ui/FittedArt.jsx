import { useEffect, useState } from "react";
import { backdropUrl, posterUrl } from "@/lib/utils/tmdbImage";

/* React 18 only passes this attribute through in lowercase. */
const HIGH_PRIORITY = { fetchpriority: "high" };
const PORTRAIT = "(orientation: portrait), (max-width: 47.99rem)";
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/* TMDB stills come at 780, 1280 or full size, and full size is 3840 px and
   around 2 MB: ten times the 1280. Pages load with the 1280; `sharpen` swaps
   in full size afterwards, only for screens that would show the difference,
   and not on a slow or data-saving connection. */
const SHARPEN_ABOVE_PX = 1400;
const SHARPEN_AFTER_MS = 1500;

const wantsSharper = () => {
  const connection = navigator.connection;
  if (connection?.saveData || /(^|-)(2g|3g)$/.test(connection?.effectiveType ?? "")) return false;
  if (window.matchMedia(PORTRAIT).matches) return false;
  return window.innerWidth * (window.devicePixelRatio || 1) > SHARPEN_ABOVE_PX;
};

/* The full-size still once it has downloaded in the background, else null. */
function useSharpStill(still) {
  const [sharp, setSharp] = useState(null);

  useEffect(() => {
    setSharp(null);
    if (!still || !wantsSharper()) return undefined;
    let cancelled = false;
    let idle = 0;
    const fetchSharp = () => {
      const image = new Image();
      image.fetchPriority = "low";
      image.src = backdropUrl(still, "original");
      image.decode().then(
        () => !cancelled && setSharp(image.src),
        () => {}
      );
    };
    // After the rest of the page has had its turn.
    const timer = setTimeout(() => {
      idle = window.requestIdleCallback ? window.requestIdleCallback(fetchSharp, { timeout: 3000 }) : setTimeout(fetchSharp, 0);
    }, SHARPEN_AFTER_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else clearTimeout(idle);
    };
  }, [still]);

  return sharp;
}

/**
 * FittedArt — a film still shown whole rather than cropped; the textless
 * poster on portrait screens. Lives inside an .art-frame (globals.css).
 *
 * Loads in three steps so the frame is never empty: a tiny blurred copy
 * (a few KB) at once, then the 1280 px still over it, then, with `sharpen`,
 * the full-size still.
 *
 * Props:
 *   still         — backdrop path
 *   poster        — textless poster path, or null
 *   posterPending — the poster lookup is still running; portrait screens wait
 *                   so the still never flashes first
 *   fill          — back it with a blurred copy where it doesn't reach the edges
 *   sharpen       — swap in the full-size still once the page has loaded
 */
const FittedArt = ({ still, poster, posterPending = false, fill = false, sharpen = false }) => {
  // Keyed to the art, so new art starts unloaded without an effect racing the load event.
  const artKey = `${still}|${poster}`;
  const [loadedKey, setLoadedKey] = useState(null);
  const loaded = loadedKey === artKey;
  const sharp = useSharpStill(sharpen && loaded ? still : null);

  if (!still && !poster) return null;

  const portraitSrc = poster ? posterUrl(poster, "w780") : null;
  const stillSrc = still ? backdropUrl(still, "w1280") : portraitSrc;
  const tinyStill = still ? backdropUrl(still, "w300") : poster ? posterUrl(poster, "w92") : null;
  const tinyPortrait = poster ? posterUrl(poster, "w92") : null;

  return (
    <>
      {fill && still && <img src={backdropUrl(still, "w300")} alt="" className="fitted-art-fill" data-no-shimmer="" />}
      {!loaded && tinyStill && (
        <picture>
          {(tinyPortrait || posterPending) && <source media={PORTRAIT} srcSet={tinyPortrait ?? BLANK} />}
          <img src={tinyStill} alt="" {...HIGH_PRIORITY} className={`fitted-art is-placeholder ${poster ? "has-poster" : ""}`} />
        </picture>
      )}
      <picture>
        {(portraitSrc || posterPending) && <source media={PORTRAIT} srcSet={portraitSrc ?? BLANK} />}
        <img
          src={sharp ?? stillSrc}
          srcSet={sharp || !still ? undefined : `${backdropUrl(still, "w780")} 780w, ${stillSrc} 1280w`}
          sizes="100vw"
          alt=""
          {...HIGH_PRIORITY}
          onLoad={() => setLoadedKey(artKey)}
          data-no-shimmer=""
          className={`fitted-art ${poster ? "has-poster" : ""} ${loaded ? "is-loaded" : "is-loading"}`}
        />
      </picture>
    </>
  );
};

export default FittedArt;
