import { useEffect } from "react";
import { usePalette } from "@/hooks/usePalette";

/**
 * PageAmbient — carries an image's colours down the whole page. The page
 * background starts in the image's main colour and drifts into its second
 * as you scroll; the cream and dark bands take on a light tint of the same.
 * Everything returns to neutral when the page closes.
 *
 * `src` should be small (a w154 poster or w300 still): only its colours are used.
 */
const PageAmbient = ({ src }) => {
  const palette = usePalette(src);

  useEffect(() => {
    if (!palette) return undefined;
    const root = document.documentElement;
    root.style.setProperty("--tint-1", palette[0]);
    root.style.setProperty("--tint-2", palette[1]);
    root.classList.add("is-themed");

    let frame = 0;
    const update = () => {
      frame = 0;
      const max = Math.max(1, root.scrollHeight - window.innerHeight);
      root.style.setProperty("--theme-progress", Math.min(1, window.scrollY / max).toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      root.classList.remove("is-themed");
      ["--tint-1", "--tint-2", "--theme-progress"].forEach((name) => root.style.removeProperty(name));
    };
  }, [palette]);

  return <div className={`page-theme ${palette ? "is-ready" : ""}`} aria-hidden />;
};

export default PageAmbient;
