import { useLayoutEffect, useRef, useState } from "react";

/**
 * Pinned — holds its children still while the page scrolls past them.
 *
 *   edge="top"     a hero: it stays put and the page slides up over it
 *   edge="bottom"  the footer: it waits underneath and is revealed at the end
 *
 * How: the children are position: fixed, inside a box that keeps their place
 * in the page and clips them (clip-path) to that box. So they are only ever
 * seen where they would have been, and no section needs an opaque background
 * to hide them (the poster-themed pages have none).
 *
 * Only pins when it can work: the children must fit the screen, a hero must
 * start at the top of the page, and the footer must end it with enough page
 * above to fill the screen. Otherwise they scroll normally.
 */
const Pinned = ({ edge = "top", className = "", children }) => {
  const outer = useRef(null);
  const inner = useRef(null);
  const [pin, setPin] = useState(null); // { height, offset } when pinned

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return undefined;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const height = content.offsetHeight;
      const viewport = window.innerHeight;
      const top = box.getBoundingClientRect().top + window.scrollY;
      const pageHeight = document.documentElement.scrollHeight;
      const fits = height > 0 && height <= viewport;
      const placed =
        edge === "top"
          ? top < 2
          : Math.abs(top + height - pageHeight) < 2 && pageHeight - height >= viewport;
      const next = fits && placed ? { height, offset: edge === "top" ? top : 0 } : null;
      setPin((current) => (current?.height === next?.height && current?.offset === next?.offset ? current : next));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    const observer = new ResizeObserver(schedule);
    observer.observe(content);
    // The page's length changes as sections load; body and #root are fixed at
    // the viewport's height, so watch the main content instead.
    observer.observe(document.getElementById("main-content") ?? document.body);
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [edge]);

  return (
    <div
      ref={outer}
      className={className}
      style={pin ? { position: "relative", height: pin.height, clipPath: "inset(0)" } : undefined}
    >
      <div
        ref={inner}
        style={pin ? { position: "fixed", left: 0, right: 0, [edge]: pin.offset } : undefined}
      >
        {children}
      </div>
    </div>
  );
};

export default Pinned;
