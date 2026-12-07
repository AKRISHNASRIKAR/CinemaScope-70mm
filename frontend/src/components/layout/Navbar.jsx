import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CompareArrowsRoundedIcon, HomeRoundedIcon, PersonOutlineRoundedIcon, SearchRoundedIcon } from "@/components/ui/icons";
import { CLAPPER_PATH } from "@/components/ui/Clapperboard";
import BackButton from "@/components/ui/BackButton";
import SantaHat from "@/components/festive/SantaHat";
import SnowCap from "@/components/festive/SnowCap";
import StringLights from "@/components/festive/StringLights";
import { useFestive } from "@/hooks/useFestive";
import { useSession } from "@/hooks/useSession";

import { focusSearch } from "@/lib/utils/searchFocus";

const LINKS = [
  { key: "home", to: "/", label: "Home", Icon: HomeRoundedIcon },
  { key: "compare", to: "/compare", label: "Compare", Icon: CompareArrowsRoundedIcon },
];

/* Which menu item the page belongs to, for the sliding highlight. Pages
   that belong to none (a film, a person) leave it hidden. */
const sectionOf = (pathname) => {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/compare")) return "compare";
  if (pathname.startsWith("/search")) return "search";
  if (pathname.startsWith("/profile") || pathname === "/login") return "account";
  return null;
};

/* The clapperboard (see ui/Clapperboard.jsx), drawn twice: the striped top
   bar, clipped out as the arm and hinged at its bottom left so it can swing
   open, and the board below it. In the holiday season the arm wears a Santa hat. */
const Clapperboard = ({ festive }) => (
  <svg className="brand-clapper" viewBox="0 0 512 384" aria-hidden>
    <defs>
      <clipPath id="clapper-arm" clipPathUnits="userSpaceOnUse">
        <rect width="512" height="96" />
      </clipPath>
      <clipPath id="clapper-board" clipPathUnits="userSpaceOnUse">
        <rect y="96" width="512" height="288" />
      </clipPath>
    </defs>
    <g className="brand-clapper-arm">
      <path d={CLAPPER_PATH} fill="currentColor" clipPath="url(#clapper-arm)" />
      {festive && <SantaHat />}
    </g>
    <path d={CLAPPER_PATH} fill="currentColor" clipPath="url(#clapper-board)" />
  </svg>
);

/**
 * The clapperboard claps with a jolt, "CinemaScope" slides out from behind
 * it, holds, and slides back in while the arm slowly lifts; then it claps
 * again (.brand-* in globals.css). The pill around it grows and shrinks with
 * the name. Reduced motion: the board and the name, still.
 */
const BrandMark = ({ festive }) => (
  <span className="brand-mark text-white" aria-hidden>
    <Clapperboard festive={festive} />
    <span className="brand-reveal">
      <span className="brand-name font-wordmark font-black italic">CinemaScope</span>
    </span>
  </span>
);

const TOP_ZONE_PX = 64;
const JITTER_PX = 6;

const itemClass = (isActive) =>
  `nav-item relative z-[1] flex flex-shrink-0 items-center rounded-full font-body font-medium ${
    isActive ? "is-active text-black" : "text-white/80 hover:bg-white/10 hover:text-white"
  }`;

const Header = () => {
  const { user, isAuthenticated } = useSession();
  const festive = useFestive();
  const { pathname } = useLocation();
  /* The router waits for the next page's code before it changes the URL;
     the highlight moves on the click instead of after that wait. */
  const [pending, setPending] = useState(null);
  useEffect(() => setPending(null), [pathname]);
  const section = pending ?? sectionOf(pathname);
  const [brandHidden, setBrandHidden] = useState(false);
  const headerRef = useRef(null);
  const rowRef = useRef(null);
  const itemRefs = useRef({});
  const [indicator, setIndicator] = useState(null);

  /* Expose the bar's height for offsets elsewhere (back button, sticky bars). */
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return undefined;
    const update = () => document.documentElement.style.setProperty("--navbar-height", `${header.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  /* The white highlight slides to the current page's item (.nav-indicator).
     It is measured, so it follows labels appearing on wider screens and the
     font loading. Off any item's page it fades where it was. */
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return undefined;
    const place = () => {
      const item = section && itemRefs.current[section];
      setIndicator((current) =>
        item
          ? { x: item.offsetLeft, y: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight, shown: true, ready: Boolean(current) }
          : current && { ...current, shown: false }
      );
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(row);
    return () => observer.disconnect();
  }, [section]);

  /* The logo pill hides while you scroll down and comes back as soon as you
     scroll up (or reach the top). Small jitters are ignored. */
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      if (y < TOP_ZONE_PX) setBrandHidden(false);
      else if (Math.abs(y - last) >= JITTER_PX) setBrandHidden(y > last);
      else return;
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // A new page starts with the logo showing.
  useEffect(() => setBrandHidden(false), [pathname]);

  const showBack = pathname !== "/";
  const glass = "bg-black/45 backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.35)]";
  const register = (key) => (element) => {
    itemRefs.current[key] = element;
  };

  return (
    /* Fixed at the top. The menu on the right always shows; the logo pill
       slides away while scrolling down and back on the way up. */
    <header
      ref={headerRef}
      className="pointer-events-none fixed inset-x-0 top-0 z-50"
      style={{ padding: "var(--nav-edge-y) var(--nav-edge-x)" }}
    >
      <nav aria-label="Main" className="flex items-center justify-between" style={{ gap: "0.75rem" }}>
        {/* Every page but home leads with a back arrow. */}
        <div
          className={`nav-brand pointer-events-auto flex flex-shrink-0 items-center rounded-full ${showBack ? glass : "border border-transparent"} ${
            brandHidden ? "is-hidden" : ""
          }`}
          inert={brandHidden ? "" : undefined}
          style={{ height: "2.9rem", gap: "0.2rem", padding: showBack ? "0 var(--nav-logo-pad, 0.85rem) 0 0.3rem" : "0 var(--nav-logo-pad, 0.85rem)" }}
        >
          {showBack && (
            <>
              <BackButton />
              <span aria-hidden className="bg-white/15" style={{ width: "1px", height: "1.2rem", marginRight: "0.4rem" }} />
            </>
          )}
          <Link to="/" aria-label="CinemaScope home" className="flex items-center rounded-full focus-ring">
            <BrandMark festive={festive} />
          </Link>
        </div>

        <div className={`nav-menu pointer-events-auto relative rounded-full ${glass}`}>
          {festive && (
            <>
              <SnowCap />
              <StringLights />
            </>
          )}
          <div ref={rowRef} className="nav-links">
            {indicator && (
              <span
                aria-hidden
                className={`nav-indicator ${indicator.shown ? "" : "is-hidden"} ${indicator.ready ? "is-ready" : ""}`}
                style={{
                  width: indicator.width,
                  height: indicator.height,
                  transform: `translate(${indicator.x}px, ${indicator.y}px)`,
                }}
              />
            )}
            {LINKS.map(({ key, to, label, Icon }) => (
              <Link
                key={key}
                ref={register(key)}
                to={to}
                aria-current={section === key ? "page" : undefined}
                aria-label={label}
                onClick={() => setPending(key)}
                className={itemClass(section === key)}
                style={{ height: "2.35rem", padding: "0 var(--nav-item-pad, 0.95rem)", gap: "0.4rem", fontSize: "0.88rem" }}
              >
                <Icon style={{ fontSize: "1.15rem" }} />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            ))}
            <span aria-hidden className="flex-shrink-0 bg-white/15" style={{ width: "1px", height: "1.25rem", margin: "0 0.3rem" }} />
            {/* Search is its own page. Already there: back to the search bar. */}
            <Link
              ref={register("search")}
              to="/search"
              aria-label="Search"
              aria-current={section === "search" ? "page" : undefined}
              onClick={(event) => {
                if (sectionOf(pathname) === "search") {
                  event.preventDefault();
                  focusSearch();
                } else setPending("search");
              }}
              className={`${itemClass(section === "search")} justify-center`}
              style={{ width: "2.35rem", height: "2.35rem" }}
            >
              <SearchRoundedIcon style={{ fontSize: "1.3rem" }} />
            </Link>
            <Link
              ref={register("account")}
              to={isAuthenticated ? "/profile" : "/login"}
              aria-label={isAuthenticated ? "Your profile" : "Sign in"}
              aria-current={section === "account" ? "page" : undefined}
              onClick={() => setPending("account")}
              className={`${itemClass(section === "account")} justify-center`}
              style={{ width: "2.35rem", height: "2.35rem" }}
            >
              {isAuthenticated && user?.user_metadata?.avatar_url ? (
                <img src={user.user_metadata.avatar_url} alt="" className="rounded-full object-cover" style={{ width: "1.75rem", height: "1.75rem" }} />
              ) : (
                <PersonOutlineRoundedIcon style={{ fontSize: "1.3rem" }} />
              )}
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Header;
