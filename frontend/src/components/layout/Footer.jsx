import { Link } from "react-router-dom";

import { FooterScene } from "@/components/festive/PixelScene";
import RegionPicker from "@/components/ui/RegionPicker";
import Clapperboard from "@/components/ui/Clapperboard";
import { useFestive, useSnowSetting } from "@/hooks/useFestive";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useSession } from "@/hooks/useSession";
import { setSnow } from "@/lib/utils/festive";

const GITHUB_URL = import.meta.env.VITE_GITHUB_URL || "https://github.com";

const BROWSE = [
  { label: "Coming soon", to: "/coming-soon" },
  { label: "In theaters", to: "/in-theaters" },
  { label: "Streaming", to: "/#streaming" },
  { label: "Compare films", to: "/compare" },
];

const GENRES = [
  { label: "Action", id: 28 },
  { label: "Comedy", id: 35 },
  { label: "Drama", id: 18 },
  { label: "Horror", id: 27 },
  { label: "Science Fiction", id: 878 },
  { label: "Animation", id: 16 },
];

const Column = ({ title, children }) => (
  <nav aria-label={title}>
    <h2 className="font-body font-semibold text-white" style={{ fontSize: "0.82rem", marginBottom: "0.9rem" }}>
      {title}
    </h2>
    <ul className="flex flex-col" style={{ gap: "0.6rem" }}>
      {children}
    </ul>
  </nav>
);

const FooterLink = ({ to, children }) => (
  <li>
    <Link to={to} className="rounded-sm font-body text-white/65 transition-colors duration-fast hover:text-white focus-ring" style={{ fontSize: "0.875rem" }}>
      {children}
    </Link>
  </li>
);

/* Holiday season only, and not for visitors who've asked for less motion
   (they get no snow anyway). */
const SnowSwitch = () => {
  const festive = useFestive();
  const snow = useSnowSetting();
  const reduceMotion = useReducedMotion();
  if (!festive || reduceMotion) return null;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={snow}
      onClick={() => setSnow(!snow)}
      className="flex flex-shrink-0 items-center rounded-full font-body text-white/65 transition-colors duration-fast hover:text-white cursor-pointer focus-ring"
      style={{ gap: "0.5rem", fontSize: "0.8rem", padding: "0.2rem 0" }}
    >
      <span className={`snow-switch ${snow ? "is-on" : ""}`} aria-hidden />
      Falling snow
    </button>
  );
};

/** The site footer: what's where, and the credits TMDB and JustWatch ask for. */
const Footer = () => {
  const { isAuthenticated } = useSession();
  const festive = useFestive();
  const year = new Date().getFullYear();
  const logo = (
    <Link to="/" className="inline-flex flex-shrink-0 items-baseline rounded-sm text-white focus-ring" style={{ gap: "0.55rem" }} aria-label="CinemaScope home">
      <Clapperboard style={{ width: "2.1rem", height: "calc(2.1rem * 0.75)", flexShrink: 0 }} />
      <span className="font-wordmark font-black italic" style={{ fontSize: "1.55rem", letterSpacing: "-0.025em", lineHeight: 1 }}>
        CinemaScope
      </span>
    </Link>
  );

  return (
    <footer className="w-full bg-base border-t border-white/[0.08]">
      <div className="page-container" style={{ paddingTop: "clamp(2.5rem, 5vw, 4rem)", paddingBottom: "clamp(1.5rem, 2.5vw, 2rem)" }}>
        <div className="grid sm:grid-cols-[minmax(0,1fr)_auto]" style={{ gap: "clamp(2rem, 5vw, 4rem)" }}>
          <div style={{ maxWidth: festive ? "26rem" : "21rem" }}>
            {festive ? <FooterScene>{logo}</FooterScene> : logo}
            <p className="font-body text-white/55" style={{ fontSize: "0.9rem", lineHeight: 1.55, marginTop: "1rem" }}>
              Find what is playing tonight, what opens next, and who made it.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3" style={{ gap: "clamp(1.75rem, 4vw, 4.5rem)" }}>
            <Column title="Browse">
              {BROWSE.map((link) => (
                <FooterLink key={link.to} to={link.to}>{link.label}</FooterLink>
              ))}
            </Column>
            <Column title="Genres">
              {GENRES.map((genre) => (
                <FooterLink key={genre.id} to={`/genre/${genre.id}`}>{genre.label}</FooterLink>
              ))}
            </Column>
            <Column title="You">
              {isAuthenticated ? (
                <>
                  <FooterLink to="/profile">Profile</FooterLink>
                  <FooterLink to="/profile?tab=watchlist">Watchlist</FooterLink>
                  <FooterLink to="/profile?tab=watched">Watched</FooterLink>
                  <FooterLink to="/import">Import from Letterboxd or IMDb</FooterLink>
                </>
              ) : (
                <FooterLink to="/login">Sign in</FooterLink>
              )}
            </Column>
          </div>
        </div>

        <div
          className="flex flex-col border-t border-white/[0.08] font-body text-white/45 md:flex-row md:items-center md:justify-between"
          style={{ marginTop: "clamp(2rem, 4vw, 3rem)", paddingTop: "1.25rem", gap: "0.75rem", fontSize: "0.78rem", lineHeight: 1.5 }}
        >
          <p className="flex items-center" style={{ gap: "0.75rem" }}>
            <a
              href="https://www.themoviedb.org"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 rounded-sm font-body font-bold text-tmdb focus-ring"
              style={{ fontSize: "0.72rem", letterSpacing: "0.04em", padding: "0.2rem 0.5rem", background: "var(--color-tmdb-navy)" }}
              aria-label="The Movie Database"
            >
              TMDB
            </a>
            <span>
              This product uses the TMDB API but is not endorsed or certified by TMDB. Where to watch by{" "}
              <a href="https://www.justwatch.com" target="_blank" rel="noopener noreferrer" className="underline decoration-white/25 underline-offset-2 hover:text-white">JustWatch</a>.
              Clapperboard icon by{" "}
              <a href="https://fontawesome.com" target="_blank" rel="noopener noreferrer" className="underline decoration-white/25 underline-offset-2 hover:text-white">Font Awesome</a>.
            </span>
          </p>
          <RegionPicker label="Showing films for" className="flex-shrink-0" />
          <SnowSwitch />
          <p className="flex-shrink-0">
            © {year} CinemaScope · Built by{" "}
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="underline decoration-white/25 underline-offset-2 hover:text-white">
              @Krishna
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
