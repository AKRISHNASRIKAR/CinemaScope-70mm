import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** A sideways-scrolling row: its ref, whether it is at either end, and a pager. */
export function useRowScroll(deps = []) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const [edges, setEdges] = useState({ start: true, end: true });

  const update = useCallback(() => {
    const row = ref.current;
    if (!row) return;
    setEdges({ start: row.scrollLeft <= 4, end: row.scrollLeft >= row.scrollWidth - row.clientWidth - 4 });
  }, []);

  useEffect(() => {
    const row = ref.current;
    if (!row) return undefined;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [update, ...deps]);

  const scroll = (direction) => ref.current?.scrollBy({ left: direction * ref.current.clientWidth * 0.8, behavior: reduceMotion ? "auto" : "smooth" });

  return { ref, edges, scroll, canScroll: !(edges.start && edges.end) };
}
