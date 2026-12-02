import { useEffect, useState } from "react";
import { judgeArt, knownArt } from "@/lib/heroArt";

const PATIENCE_MS = 900;

/**
 * The best still for one film's hero. null while it's being chosen (only the
 * first time a film is opened); TMDB's own pick if that takes too long.
 * Mount with a key per film.
 */
export function useBestStill(film) {
  const [still, setStill] = useState(() => knownArt(film)?.path ?? null);

  useEffect(() => {
    if (still) return undefined;
    let settled = false;
    const settle = (path) => {
      if (settled) return;
      settled = true;
      setStill(path);
    };
    const timer = setTimeout(() => settle(film.backdrop_path), PATIENCE_MS);
    judgeArt(film).then(
      (entry) => settle(entry.path ?? film.backdrop_path),
      () => settle(film.backdrop_path)
    );
    return () => {
      settled = true;
      clearTimeout(timer);
    };
  }, [film, still]);

  return still;
}
