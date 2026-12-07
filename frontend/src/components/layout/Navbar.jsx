import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, matchPath, useLocation, useNavigate } from "react-router-dom";
import { CloseRoundedIcon, CompareArrowsRoundedIcon, HomeRoundedIcon, PersonOutlineRoundedIcon, SearchRoundedIcon } from "@/components/ui/icons";
import { CLAPPER_PATH } from "@/components/ui/Clapperboard";
import SearchSuggestions from "@/components/layout/SearchSuggestions";
import BackButton from "@/components/ui/BackButton";
import SantaHat from "@/components/festive/SantaHat";
import SnowCap from "@/components/festive/SnowCap";
import StringLights from "@/components/festive/StringLights";
import { useFestive } from "@/hooks/useFestive";
import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";
import { useSession } from "@/hooks/useSession";

/* Past this, the logo gets the same glass as the menu so it stays readable
   over light sections. */

const LINKS = [
  { to: "/", label: "Home", Icon: HomeRoundedIcon, end: true },
  { to: "/compare", label: "Compare", Icon: CompareArrowsRoundedIcon },
];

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

const IconButton = ({ label, onClick, children, ...rest }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="nav-item flex flex-shrink-0 items-center justify-center rounded-full text-white/80 transition-colors duration-fast hover:bg-white/10 hover:text-white cursor-pointer"
    style={{ width: "2.35rem", height: "2.35rem" }}
    {...rest}
  >
    {children}
  </button>
);

const TOP_ZONE_PX = 64;
const JITTER_PX = 6;

const Header = () => {
  const { user, isAuthenticated } = useSession();
  const festive = useFestive();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const suggestions = useSearchSuggestions(searchOpen ? query : "");
  const listId = "nav-search-suggestions";
  const showSuggestions = searchOpen && suggestions.ready;
  const optionCount = suggestions.items.length + (suggestions.items.length ? 1 : 0);
  const [brandHidden, setBrandHidden] = useState(false);
  const headerRef = useRef(null);
  const inputRef = useRef(null);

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

  /* The menu pill widens into the search bar and narrows back. Width can't
     transition to or from auto, so it is held at the measured width while it
     changes, and let go (auto) once closed. */
  const menuRef = useRef(null);
  const closedWidth = useRef(0);
  const openRef = useRef(false);
  const [menuWidth, setMenuWidth] = useState(null);

  const openSearch = () => {
    const menu = menuRef.current;
    closedWidth.current = menu?.offsetWidth ?? 0;
    openRef.current = true;
    // Render the open bar now so the input can take focus inside this click:
    // phones only raise the keyboard for a focus the tap itself caused.
    flushSync(() => {
      setMenuWidth(`${closedWidth.current}px`);
      setSearchOpen(true);
    });
    inputRef.current?.focus();
    // Two frames: the measured width has to be painted before the change starts.
    requestAnimationFrame(() => requestAnimationFrame(() => openRef.current && setMenuWidth("var(--search-open-w)")));
  };

  // Narrowing goes from the open width straight to the remembered one: both
  // are lengths, so it transitions.
  const closeSearch = useCallback(() => {
    if (openRef.current) setMenuWidth(`${closedWidth.current}px`);
    openRef.current = false;
    setSearchOpen(false);
    setQuery("");
    setActive(0);
  }, []);

  /* Back to its natural width once it has finished narrowing (or straight
     away, when motion is reduced and nothing transitions). */
  const onMenuTransitionEnd = (event) => {
    if (event.target === event.currentTarget && event.propertyName === "width" && !searchOpen) setMenuWidth(null);
  };
  useEffect(() => {
    if (searchOpen || menuWidth == null) return undefined;
    const timer = setTimeout(() => setMenuWidth(null), 900);
    return () => clearTimeout(timer);
  }, [searchOpen, menuWidth]);

  // New results: the top result is highlighted, so Enter opens it.
  useEffect(() => setActive(0), [suggestions.term]);

  // A click anywhere outside the bar closes the search.
  useEffect(() => {
    if (!searchOpen) return undefined;
    const onDown = (event) => !headerRef.current?.contains(event.target) && closeSearch();
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [searchOpen, closeSearch]);

  // A new page starts with the search closed.
  useEffect(closeSearch, [pathname, closeSearch]);

  const submit = (event) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    // Enter opens the highlighted suggestion, otherwise every result.
    const item = suggestions.items[active];
    navigate(item ? item.href : `/search?q=${encodeURIComponent(term)}`);
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      closeSearch();
      // The field goes inert; keep the keyboard where it was.
      requestAnimationFrame(() => menuRef.current?.querySelector('button[aria-label="Search"]')?.focus());
      return undefined;
    }
    if (!showSuggestions || !optionCount) return undefined;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      // -1 is the input itself; moving past either end wraps through it.
      setActive((index) => {
        const next = index + step;
        if (next >= optionCount) return -1;
        if (next < -1) return optionCount - 1;
        return next;
      });
    }
    return undefined;
  };

  const showBack = pathname !== "/";
  const glass = "bg-black/45 backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.35)]";

  return (
    /* Fixed at the top. The menu on the right always shows; the logo pill
       slides away while scrolling down and back on the way up. */
    <header
      ref={headerRef}
      className="pointer-events-none fixed inset-x-0 top-0 z-50"
      style={{ padding: "var(--nav-edge-y) var(--nav-edge-x)" }}
    >
      <nav aria-label="Main" className="flex items-center justify-between" style={{ gap: "0.75rem" }}>
        {/* Every page but home leads with a back arrow. Where there isn't room
            for both, the logo fades while the search bar is open. */}
        <div
          className={`nav-brand pointer-events-auto flex flex-shrink-0 items-center rounded-full ${showBack ? glass : "border border-transparent"} ${
            searchOpen ? "is-searching" : ""
          } ${brandHidden && !searchOpen ? "is-hidden" : ""}`}
          inert={brandHidden && !searchOpen ? "" : undefined}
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

        <div
          ref={menuRef}
          className={`nav-menu pointer-events-auto relative ml-auto rounded-full ${glass} ${searchOpen ? "is-searching" : ""}`}
          style={{ width: menuWidth ?? undefined }}
          onTransitionEnd={onMenuTransitionEnd}
        >
          {festive && (
            <>
              <SnowCap />
              <StringLights />
            </>
          )}
          <div className="nav-menu-body">
            {/* Both stay mounted so they can cross-fade while the pill changes width:
                the links (in the flow, they set the closed width) dissolve as the
                search bar, laid over them, fades in; and back on closing. */}
            <div className="nav-links" inert={searchOpen ? "" : undefined} aria-hidden={searchOpen || undefined}>
                {LINKS.map(({ to, label, Icon, end }) => {
                  const active = Boolean(matchPath({ path: to, end: Boolean(end) }, pathname));
                  return (
                    <Link
                      key={to}
                      to={to}
                      aria-current={active ? "page" : undefined}
                      aria-label={label}
                      className={`nav-item flex flex-shrink-0 items-center rounded-full font-body font-medium transition-colors duration-fast ${
                        active ? "bg-white text-black" : "text-white/80 hover:bg-white/10 hover:text-white"
                      }`}
                      style={{ height: "2.35rem", padding: "0 var(--nav-item-pad, 0.95rem)", gap: "0.4rem", fontSize: "0.88rem" }}
                    >
                      <Icon style={{ fontSize: "1.15rem" }} />
                      <span className="hidden sm:inline">{label}</span>
                    </Link>
                  );
                })}
                <span aria-hidden className="flex-shrink-0 bg-white/15" style={{ width: "1px", height: "1.25rem", margin: "0 0.3rem" }} />
                <IconButton label="Search" onClick={openSearch}>
                  <SearchRoundedIcon style={{ fontSize: "1.3rem" }} />
                </IconButton>
                <Link
                  to={isAuthenticated ? "/profile" : "/login"}
                  aria-label={isAuthenticated ? "Your profile" : "Sign in"}
                  className="nav-item flex flex-shrink-0 items-center justify-center rounded-full text-white/80 transition-colors duration-fast hover:bg-white/10 hover:text-white"
                  style={{ width: "2.35rem", height: "2.35rem" }}
                >
                  {isAuthenticated && user?.user_metadata?.avatar_url ? (
                    <img
                      src={user.user_metadata.avatar_url}
                      alt=""
                      className="rounded-full object-cover"
                      style={{ width: "1.75rem", height: "1.75rem" }}
                    />
                  ) : (
                    <PersonOutlineRoundedIcon style={{ fontSize: "1.3rem" }} />
                  )}
                </Link>
              </div>
            <form role="search" onSubmit={submit} className="nav-search" inert={searchOpen ? undefined : ""} aria-hidden={!searchOpen || undefined}>
                <label className="nav-search-field">
                  <SearchRoundedIcon className="flex-shrink-0 text-white/70" style={{ fontSize: "1.2rem" }} aria-hidden />
                  <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Search films and people"
                    aria-label="Search films and people"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={showSuggestions}
                    aria-controls={showSuggestions ? listId : undefined}
                    aria-activedescendant={showSuggestions && active >= 0 && active < optionCount ? `${listId}-${active}` : undefined}
                    enterKeyHint="search"
                    className="nav-search-input min-w-0 flex-1 bg-transparent font-body text-white placeholder-white/50 outline-none"
                  />
                </label>
                <IconButton label="Close search" onClick={closeSearch}>
                  <CloseRoundedIcon style={{ fontSize: "1.2rem" }} />
                </IconButton>
              </form>
          </div>
          {/* Outside the body, which clips: the panel hangs below the bar at its width. */}
          {showSuggestions && (
            <SearchSuggestions
              id={listId}
              items={suggestions.items}
              total={suggestions.total}
              term={suggestions.term}
              active={active}
              isLoading={suggestions.isLoading}
              onPick={closeSearch}
            />
          )}
        </div>
      </nav>
    </header>
  );
};

export default Header;
