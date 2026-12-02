import { Link } from "react-router-dom";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import { SORTS } from "@/lib/utils/filmography";

/** Every film as one line each — the quick way through a long career. */
const FilmIndex = ({ films, sortKey, isWatched }) => (
  <div className="page-container" style={{ paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
    <ul style={{ listStyle: "none" }}>
      {[...films].sort(SORTS[sortKey].compare).map((film) => {
        const year = film.release_date?.slice(0, 4) ?? "";
        const role = film.roles?.slice(0, 2).join(", ");

        return (
          <li key={film.id} className="border-t border-white/10">
            <Link
              to={`/film/${film.id}`}
              className="group grid items-center font-body text-white transition-colors duration-fast hover:bg-white/[0.06]"
              style={{ gridTemplateColumns: "3rem minmax(0, 1.6fr) minmax(0, 1fr) 3.5rem 1.5rem", gap: "1rem", padding: "0.65rem 0.6rem", outlineOffset: "-3px" }}
            >
              <span className="text-white/75" style={{ fontSize: "0.85rem" }}>{year}</span>
              <span className="truncate font-wordmark font-bold transition-colors duration-fast group-hover:text-gold" style={{ fontSize: "clamp(0.95rem, 1.2vw, 1.08rem)" }}>
                {film.title}
              </span>
              <span className="truncate text-white/75" style={{ fontSize: "0.85rem" }}>{role}</span>
              <span className="inline-flex items-center font-medium text-gold" style={{ gap: "0.2rem", fontSize: "0.85rem" }}>
                {film.vote_count > 0 && (
                  <>
                    <StarRoundedIcon sx={{ fontSize: "1.05rem" }} />
                    {film.vote_average.toFixed(1)}
                  </>
                )}
              </span>
              <span>{isWatched(film.id) && <CheckRoundedIcon titleAccess="Watched" className="text-gold" sx={{ fontSize: "1.25rem" }} />}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  </div>
);

export default FilmIndex;
