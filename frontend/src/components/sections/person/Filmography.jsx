import { useMemo, useState } from "react";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import ViewAgendaOutlinedIcon from "@mui/icons-material/ViewAgendaOutlined";
import ViewListOutlinedIcon from "@mui/icons-material/ViewListOutlined";

import FilmBand from "@/components/sections/person/FilmBand";
import FilmIndex from "@/components/sections/person/FilmIndex";
import { GENRE_MAP } from "@/lib/constants";
import { SORTS, toBands } from "@/lib/utils/filmography";

const ANY_GENRE = "any";

const Select = ({ label, value, onChange, options }) => (
  <span className="relative inline-flex items-center">
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={label}
      className="cursor-pointer appearance-none rounded-sm bg-transparent font-body font-medium text-white focus-ring"
      style={{ fontSize: "0.85rem", padding: "0.4rem 1.5rem 0.4rem 0" }}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} className="bg-elevated text-white">
          {option.label}
        </option>
      ))}
    </select>
    <KeyboardArrowDownIcon aria-hidden className="pointer-events-none absolute right-0 text-white" sx={{ fontSize: "1.2rem" }} />
  </span>
);

const Switch = ({ checked, onChange, children }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="inline-flex items-center rounded-sm font-body font-medium text-white cursor-pointer"
    style={{ gap: "0.6rem", fontSize: "0.85rem", padding: "0.4rem 0" }}
  >
    {children}
    <span
      aria-hidden
      className={`relative rounded-full transition-colors duration-normal ${checked ? "bg-gold" : "bg-white/15"}`}
      style={{ width: "2.25rem", height: "1.25rem" }}
    >
      <span
        className="absolute rounded-full bg-white transition-transform duration-normal"
        style={{ width: "0.9rem", height: "0.9rem", top: "0.175rem", left: "0.175rem", transform: checked ? "translateX(1rem)" : "none" }}
      />
    </span>
  </button>
);

const VIEWS = [
  { key: "bands", label: "Show as stills", Icon: ViewAgendaOutlinedIcon },
  { key: "index", label: "Show as a list", Icon: ViewListOutlinedIcon },
];

/**
 * Filmography — tabs for each kind of work, then the films: full-width decade
 * bands alternating cream and dark, or a plain list.
 *
 * `tabs`    — from buildFilmography()
 * `watched` — Set of film ids for signed-in members, else null
 */
const Filmography = ({ tabs, watched }) => {
  const [tabKey, setTabKey] = useState(tabs[0].key);
  const [genre, setGenre] = useState(ANY_GENRE);
  const [sortKey, setSortKey] = useState("newest");
  const [hideWatched, setHideWatched] = useState(false);
  const [view, setView] = useState("bands");

  const tab = tabs.find((item) => item.key === tabKey) ?? tabs[0];
  const isWatched = (id) => Boolean(watched?.has(id));

  const genres = useMemo(() => {
    const ids = new Set(tab.films.flatMap((film) => film.genre_ids ?? []));
    return [...ids].filter((id) => GENRE_MAP[id]).map((id) => ({ value: String(id), label: GENRE_MAP[id] }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [tab]);

  const activeGenre = genres.some((item) => item.value === genre) ? genre : ANY_GENRE;

  const films = useMemo(
    () =>
      tab.films.filter(
        (film) =>
          (activeGenre === ANY_GENRE || film.genre_ids?.includes(Number(activeGenre))) &&
          !(hideWatched && watched?.has(film.id))
      ),
    [tab, activeGenre, hideWatched, watched]
  );
  /* "Director" under every film someone directed says nothing. */
  const sameRole = new Set(tab.films.map((film) => film.roles?.join())).size === 1 && tab.films.length > 1;
  const bands = useMemo(() => toBands(films, sortKey, "To be dated"), [films, sortKey]);

  return (
    <section aria-label="Filmography">
      <div
        className="page-container flex flex-wrap items-center justify-between"
        style={{ gap: "0.75rem 2rem", paddingTop: "clamp(1.5rem, 2.4vw, 2.25rem)", paddingBottom: "clamp(0.9rem, 1.4vw, 1.2rem)" }}
      >
        <div role="group" aria-label="Kind of work" className="flex max-w-full overflow-x-auto scrollbar-hide" style={{ gap: "clamp(1rem, 1.6vw, 1.4rem)" }}>
          {tabs.map((item) => {
            const active = item.key === tab.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setTabKey(item.key)}
                className={`flex flex-shrink-0 items-baseline rounded-sm font-wordmark font-bold transition-colors duration-fast cursor-pointer ${
                  active ? "text-white" : "text-white/60 hover:text-white"
                }`}
                style={{ gap: "0.5rem", padding: "0.4rem 0", fontSize: "clamp(1rem, 1.25vw, 1.1rem)" }}
              >
                {item.label}
                <span className={`font-body font-medium ${active ? "text-gold" : ""}`} style={{ fontSize: "0.85rem" }}>{item.films.length}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center" style={{ gap: "0.25rem 1.35rem" }}>
          {genres.length > 1 && (
            <Select label="Genre" value={activeGenre} onChange={setGenre} options={[{ value: ANY_GENRE, label: "Any genre" }, ...genres]} />
          )}
          <Select
            label="Sort films"
            value={sortKey}
            onChange={setSortKey}
            options={Object.entries(SORTS).map(([value, { label }]) => ({ value, label }))}
          />
          {watched && <Switch checked={hideWatched} onChange={setHideWatched}>Hide watched</Switch>}
          <span role="group" aria-label="View" className="flex" style={{ gap: "0.15rem" }}>
            {VIEWS.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                aria-label={label}
                title={label}
                onClick={() => setView(key)}
                className={`flex items-center justify-center rounded-sm transition-colors duration-fast cursor-pointer ${view === key ? "text-gold" : "text-white/60 hover:text-white"}`}
                style={{ width: "2.4rem", height: "2.4rem" }}
              >
                <Icon sx={{ fontSize: "1.4rem" }} />
              </button>
            ))}
          </span>
        </div>
      </div>

      {films.length === 0 ? (
        <p className="page-container font-body text-white/85" style={{ paddingBottom: "4rem" }}>
          No films match. Try another genre{hideWatched ? " or show watched films" : ""}.
        </p>
      ) : view === "index" ? (
        <FilmIndex films={films} sortKey={sortKey} isWatched={isWatched} />
      ) : (
        bands.map((band, index) => (
          <FilmBand
            key={band.title}
            title={band.title}
            films={band.films}
            tone={index % 2 === 0 ? "cream" : "dark"}
            layout={SORTS[sortKey].byDecade ? "row" : "grid"}
            showRoles={!sameRole}
            isWatched={isWatched}
          />
        ))
      )}
    </section>
  );
};

export default Filmography;
