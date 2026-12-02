import { useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { CloseRoundedIcon, SearchRoundedIcon } from "@/components/ui/icons";
import { useFilmsById } from "@/hooks/useFilmsById";
import { MAX_FAVOURITES } from "@/hooks/useMyProfile";
import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";
import { posterUrl } from "@/lib/utils/tmdbImage";

const slotStyle = { aspectRatio: "2 / 3", borderRadius: "0.5rem" };

/* A film search for an empty slot: type, then choose one of the matches. */
const FilmPicker = ({ exclude, onPick, onCancel }) => {
  const [query, setQuery] = useState("");
  const { items, ready, isLoading } = useSearchSuggestions(query);
  const films = items.filter((item) => item.kind === "film" && !exclude.includes(Number(item.key.slice(5))));
  const listId = useId();

  return (
    <div className="col-span-full rounded-card border border-white/12 bg-white/[0.04]" style={{ padding: "0.9rem" }}>
      <label className="flex items-center rounded-full border border-white/15 bg-black/30" style={{ gap: "0.5rem", padding: "0 0.85rem" }}>
        <SearchRoundedIcon className="text-white/60" style={{ fontSize: "1.15rem" }} />
        <span className="sr-only">Search for a film</span>
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && onCancel()}
          placeholder="Search for a film"
          aria-controls={listId}
          className="min-w-0 flex-1 bg-transparent font-body text-white outline-none placeholder:text-white/40"
          style={{ padding: "0.6rem 0", fontSize: "0.9rem" }}
        />
        <button type="button" onClick={onCancel} className="font-body text-white/60 hover:text-white cursor-pointer" style={{ fontSize: "0.8rem" }}>
          Cancel
        </button>
      </label>
      <ul id={listId} className="flex flex-col" style={{ marginTop: "0.5rem", listStyle: "none" }} aria-live="polite">
        {ready && !isLoading && !films.length && (
          <li className="font-body text-white/55" style={{ fontSize: "0.85rem", padding: "0.5rem" }}>No films match.</li>
        )}
        {films.map((film) => (
          <li key={film.key}>
            <button
              type="button"
              onClick={() => onPick(Number(film.key.slice(5)))}
              className="flex w-full items-center rounded-md text-left transition-colors duration-fast hover:bg-white/10 cursor-pointer focus-ring"
              style={{ gap: "0.75rem", padding: "0.4rem 0.5rem" }}
            >
              <span className="block flex-shrink-0 overflow-hidden rounded-sm bg-white/5" style={{ width: "2rem", aspectRatio: "2 / 3" }}>
                {film.image && <img src={film.image} alt="" className="h-full w-full object-cover" />}
              </span>
              <span className="min-w-0 font-body">
                <span className="block truncate text-white" style={{ fontSize: "0.9rem" }}>{film.title}</span>
                <span className="block text-white/55" style={{ fontSize: "0.78rem" }}>{film.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

/**
 * FavouriteFour — up to four posters, in order.
 *   ids:      TMDB film ids
 *   onChange: when given, the four can be edited (remove, add by search)
 *   tone:     "dark" | "cream"
 */
const FavouriteFour = ({ ids, onChange, tone = "dark" }) => {
  const { films, isLoading } = useFilmsById(ids);
  const byId = useMemo(() => new Map(films.map((film) => [film.id, film])), [films]);
  const [picking, setPicking] = useState(false);
  const editable = Boolean(onChange);
  const empty = tone === "cream" ? "border-ink/20 text-ink/50" : "border-white/20 text-white/50";

  if (!editable && !ids.length) return null;

  return (
    <div className="grid grid-cols-4" style={{ gap: "clamp(0.5rem, 1.5vw, 1rem)", maxWidth: "40rem" }}>
      {ids.map((id, index) => {
        const film = byId.get(id);
        return (
          <div key={id} className="relative">
            <Link to={`/film/${id}`} className="block overflow-hidden bg-white/5 focus-ring" style={slotStyle} aria-label={film?.title ?? "Film"}>
              {film?.poster_path ? (
                <img src={posterUrl(film.poster_path, "w342")} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                isLoading && <span className="skeleton block h-full w-full" aria-hidden />
              )}
            </Link>
            {editable && (
              <button
                type="button"
                onClick={() => onChange(ids.filter((_, at) => at !== index))}
                aria-label={`Remove ${film?.title ?? "this film"} from your favourites`}
                className="absolute flex items-center justify-center rounded-full bg-black/75 text-white transition-colors duration-fast hover:bg-black cursor-pointer focus-ring"
                style={{ top: "0.35rem", right: "0.35rem", width: "1.75rem", height: "1.75rem" }}
              >
                <CloseRoundedIcon style={{ fontSize: "1rem" }} />
              </button>
            )}
          </div>
        );
      })}

      {editable &&
        ids.length < MAX_FAVOURITES &&
        !picking &&
        Array.from({ length: MAX_FAVOURITES - ids.length }, (_, index) => (
          <button
            key={`empty-${index}`}
            type="button"
            onClick={() => setPicking(true)}
            className={`flex items-center justify-center border border-dashed font-body transition-colors duration-fast hover:border-gold hover:text-gold cursor-pointer focus-ring ${empty}`}
            style={{ ...slotStyle, fontSize: "0.82rem", padding: "0.5rem", textAlign: "center" }}
          >
            {index === 0 ? "Add a film" : ""}
            <span className="sr-only">{index === 0 ? "" : "Add a film"}</span>
          </button>
        ))}

      {picking && (
        <FilmPicker
          exclude={ids}
          onCancel={() => setPicking(false)}
          onPick={(id) => {
            setPicking(false);
            onChange([...ids, id].slice(0, MAX_FAVOURITES));
          }}
        />
      )}
    </div>
  );
};

export default FavouriteFour;
