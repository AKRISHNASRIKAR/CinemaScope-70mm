import { useCallback, useEffect, useRef, useState } from "react";
import { Link, matchPath, useLocation, useNavigate } from "react-router-dom";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CompareArrowsRoundedIcon from "@mui/icons-material/CompareArrowsRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import { useSession } from "@/hooks/useSession";

/* Past this, the logo gets the same glass as the menu so it stays readable
   over light sections. */
const SCROLLED_PX = 80;

const LINKS = [
  { to: "/", label: "Home", Icon: HomeRoundedIcon, end: true },
  { to: "/compare", label: "Compare", Icon: CompareArrowsRoundedIcon },
];

/* A clapperboard. The arm is its own group, hinged at its bottom left, so it
   can swing open; its stripes are masked in its own coordinates so they swing
   with it. The view box ends at the board's bottom edge, so the board sits on
   the text's baseline. */
const Clapperboard = () => (
  <svg className="brand-clapper" viewBox="2 0 20 21" aria-hidden>
    <defs>
      <mask id="clapper-arm-stripes" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="#fff" />
        <path d="M6 6h2.4l-2 3.1H4zM11 6h2.4l-2 3.1H9zM16 6h2.4l-2 3.1H14zM21 6h1v1.6l-1 1.5h-2z" fill="#000" />
      </mask>
      <mask id="clapper-band-stripes" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="#fff" />
        <path d="M6.6 10.4H9l-2 2.4H4.6zM11.6 10.4H14l-2 2.4H9.6zM16.6 10.4H19l-2 2.4h-2.4z" fill="#000" />
      </mask>
    </defs>
    <g className="brand-clapper-arm" fill="currentColor">
      <rect x="2.5" y="6" width="19" height="3.1" rx="0.7" mask="url(#clapper-arm-stripes)" />
    </g>
    <rect x="2.5" y="10.4" width="19" height="2.4" rx="0.5" fill="currentColor" mask="url(#clapper-band-stripes)" />
    <rect x="2.5" y="13.4" width="19" height="7.6" rx="1.4" fill="currentColor" />
  </svg>
);

/**
 * The clapperboard claps, "CinemaScope" lights up beside it, goes dark, and
 * the board opens to clap again (.brand-mark in globals.css). Visitors who
 * prefer reduced motion get the board and the name, still.
 */
const BrandMark = () => (
  <span className="brand-mark text-white" aria-hidden>
    <Clapperboard />
    <span className="brand-name font-wordmark font-black italic">CinemaScope</span>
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

const Header = () => {
  const { user, isAuthenticated } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLLED_PX);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setQuery("");
  }, []);

  // A new page starts with the search closed.
  useEffect(closeSearch, [pathname, closeSearch]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const submit = (event) => {
    event.preventDefault();
    const term = query.trim();
    if (term) navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const glass = "bg-black/45 backdrop-blur-xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.35)]";

  return (
    <header
      ref={headerRef}
      className="pointer-events-none fixed inset-x-0 top-0 z-50"
      style={{ padding: "clamp(0.6rem, 1.4vw, 1rem) clamp(0.75rem, 2.4vw, 1.75rem)" }}
    >
      <nav aria-label="Main" className="flex items-center justify-between" style={{ gap: "0.75rem" }}>
        <Link
          to="/"
          aria-label="CinemaScope home"
          className={`pointer-events-auto flex flex-shrink-0 items-center rounded-full transition-[background-color,border-color,box-shadow] duration-normal ${
            scrolled ? glass : "border border-transparent"
          }`}
          style={{ height: "2.9rem", padding: "0 0.85rem" }}
        >
          <BrandMark />
        </Link>

        <div className={`pointer-events-auto flex items-center rounded-full ${glass}`} style={{ padding: "0.25rem", gap: "0.15rem" }}>
          {searchOpen ? (
            <form role="search" onSubmit={submit} className="flex items-center" style={{ gap: "0.15rem" }}>
              <SearchRoundedIcon className="text-white/70" sx={{ fontSize: "1.25rem", marginLeft: "0.6rem" }} aria-hidden />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => event.key === "Escape" && closeSearch()}
                placeholder="Search films and people"
                aria-label="Search films and people"
                className="nav-search-input bg-transparent font-body text-white placeholder-white/55 outline-none"
                style={{ fontSize: "0.92rem", padding: "0.5rem 0.4rem" }}
              />
              <IconButton label="Close search" onClick={closeSearch}>
                <CloseRoundedIcon sx={{ fontSize: "1.2rem" }} />
              </IconButton>
            </form>
          ) : (
            <>
              {LINKS.map(({ to, label, Icon, end }) => {
                const active = Boolean(matchPath({ path: to, end: Boolean(end) }, pathname));
                return (
                  <Link
                    key={to}
                    to={to}
                    aria-current={active ? "page" : undefined}
                    aria-label={label}
                    className={`nav-item flex items-center rounded-full font-body font-medium transition-colors duration-fast ${
                      active ? "bg-white text-black" : "text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                    style={{ height: "2.35rem", padding: "0 0.95rem", gap: "0.4rem", fontSize: "0.88rem" }}
                  >
                    <Icon sx={{ fontSize: "1.15rem" }} />
                    <span className="hidden sm:inline">{label}</span>
                  </Link>
                );
              })}
              <span aria-hidden className="bg-white/15" style={{ width: "1px", height: "1.25rem", margin: "0 0.3rem" }} />
              <IconButton label="Search" onClick={() => setSearchOpen(true)}>
                <SearchRoundedIcon sx={{ fontSize: "1.3rem" }} />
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
                  <PersonOutlineRoundedIcon sx={{ fontSize: "1.3rem" }} />
                )}
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Header;
