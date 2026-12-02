import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { BookmarkAddOutlinedIcon, BookmarkAddedIcon, FavoriteBorderRoundedIcon, FavoriteRoundedIcon, StarRoundedIcon, VisibilityIcon, VisibilityOutlinedIcon } from "@/components/ui/icons";

import StarRating from "@/components/ui/StarRating";
import { ShareCardButton } from "@/features/share-card";
import { useFilmRating } from "@/hooks/useFilmRating";
import { MAX_FAVOURITES, useMyProfile } from "@/hooks/useMyProfile";
import { useSession } from "@/hooks/useSession";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { useWatchlist } from "@/hooks/useWatchlist";

const CELL_PADDING = "0.75rem 0.5rem";
/* The API's page limit. A film watched longer ago than this many others
   would show as unwatched. */
const HISTORY_LIMIT = 100;

const formatStars = (rating) => (rating / 2).toFixed(1);

/* Icon-over-label toggle: watched, watchlist. */
const ActionToggle = ({ active, onClick, disabled, icon: Icon, activeIcon: ActiveIcon, label }) => {
  const Glyph = active ? ActiveIcon : Icon;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`flex flex-1 flex-col items-center font-body font-medium transition-colors duration-normal cursor-pointer disabled:cursor-wait disabled:opacity-60 ${
        active ? "text-gold" : "text-white hover:bg-white/[0.06]"
      }`}
      style={{ gap: "0.45rem", padding: CELL_PADDING, fontSize: "0.85rem", outlineOffset: "-3px" }}
    >
      <Glyph style={{ fontSize: "1.35rem" }} />
      {label}
    </button>
  );
};

const Score = ({ value, label }) => (
  <div className="flex flex-1 flex-col items-center font-body" style={{ padding: CELL_PADDING, gap: "0.1rem" }}>
    <span className="inline-flex items-center font-wordmark font-bold text-white" style={{ gap: "0.25rem", fontSize: "1.1rem", lineHeight: 1.2 }}>
      <StarRoundedIcon className="text-gold" style={{ fontSize: "1.05rem" }} />
      {value}
    </span>
    <span className="text-white/75" style={{ fontSize: "0.78rem", textAlign: "center" }}>{label}</span>
  </div>
);

/**
 * FilmActionCard — rate the film, mark it watched, save it, see how others
 * rated it, share it. Signed-out visitors see the same card; rating and saving
 * take them to sign in. The share card needs no account.
 */
const FilmActionCard = ({ film }) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useSession();
  const { history, isLoading: historyLoading, logWatch, removeWatch } = useWatchHistory({
    enabled: isAuthenticated,
    limit: HISTORY_LIMIT,
  });
  const {
    isLoading: watchlistLoading,
    addToWatchlist,
    removeFromWatchlist,
    isInWatchlist,
  } = useWatchlist({ enabled: isAuthenticated });
  const { rating, average, count, isLoading: ratingLoading, rate, clearRating } = useFilmRating(film.id, {
    enabled: isAuthenticated,
  });
  const { profile, update: updateProfile } = useMyProfile();
  const [status, setStatus] = useState("");
  const [pendingAction, setPendingAction] = useState(null);

  const inWatchlist = isAuthenticated && isInWatchlist(film.id);
  const favourites = profile?.favorite_film_ids ?? [];
  const isFavourite = favourites.includes(film.id);
  const watched = isAuthenticated && history.some((item) => item.tmdb_id === film.id);
  const payload = {
    tmdb_id: film.id,
    title: film.title,
    poster_path: film.poster_path ?? null,
  };

  const run = async (action, task, fallbackMessage) => {
    setPendingAction(action);
    setStatus("");
    try {
      setStatus(await task());
    } catch (error) {
      setStatus(error.message || fallbackMessage);
    } finally {
      setPendingAction(null);
    }
  };

  const signIn = () => navigate("/login");

  const handleWatchlist = () =>
    run(
      "watchlist",
      async () => {
        if (inWatchlist) {
          await removeFromWatchlist(film.id);
          return "Removed from watchlist.";
        }
        await addToWatchlist(payload);
        return "Added to watchlist.";
      },
      "Could not update watchlist."
    );

  const handleFavourite = () =>
    run(
      "favourite",
      async () => {
        if (isFavourite) {
          await updateProfile({ favorite_film_ids: favourites.filter((id) => id !== film.id) });
          return "Removed from your favourite four.";
        }
        if (favourites.length >= MAX_FAVOURITES) {
          return "Your favourite four is full. Remove one in Profile, under Profile and settings.";
        }
        await updateProfile({ favorite_film_ids: [...favourites, film.id] });
        return `Added to your favourite four (${favourites.length + 1} of ${MAX_FAVOURITES}).`;
      },
      "Could not update your favourites."
    );

  const handleWatched = () =>
    run(
      "watched",
      async () => {
        if (watched) {
          await removeWatch(film.id);
          return "Removed from watched.";
        }
        await logWatch(payload);
        return "Marked as watched.";
      },
      "Could not update watch history."
    );

  const handleRate = (next) =>
    run(
      "rating",
      async () => {
        await rate({ title: film.title, rating: next });
        // Rating a film implies having seen it.
        if (!watched) await logWatch(payload);
        return `Rated ${formatStars(next)} out of 5.`;
      },
      "Could not save your rating."
    );

  const handleClearRating = () =>
    run(
      "rating",
      async () => {
        await clearRating();
        return "Rating removed.";
      },
      "Could not remove your rating."
    );

  const scores = [
    count > 0 && average !== null
      ? { value: formatStars(average), label: `${count} CinemaScope ${count === 1 ? "member" : "members"}` }
      : null,
    film.vote_count > 0 ? { value: film.vote_average.toFixed(1), label: "TMDB, out of 10" } : null,
  ].filter(Boolean);

  return (
    <aside
      aria-label={`Your activity for ${film.title}`}
      className="overflow-hidden bg-white/10 backdrop-blur-xl"
      style={{ borderRadius: "0.625rem" }}
    >
      <div className="flex flex-col items-center" style={{ gap: "0.45rem", padding: "1.1rem 1rem 0.9rem" }}>
        <p className="font-body font-semibold text-white" style={{ fontSize: "0.92rem", textAlign: "center" }}>
          {rating ? `You rated it ${formatStars(rating)}` : `Rate ${film.title}`}
        </p>
        <StarRating
          value={rating}
          onChange={isAuthenticated ? handleRate : signIn}
          disabled={ratingLoading || pendingAction === "rating"}
          label={`Rate ${film.title}`}
          size="2rem"
        />
        {isAuthenticated ? (
          rating && (
            <button
              type="button"
              onClick={handleClearRating}
              disabled={pendingAction === "rating"}
              className="rounded-sm font-body text-white/75 transition-colors duration-fast hover:text-white cursor-pointer disabled:cursor-wait"
              style={{ fontSize: "0.875rem", padding: "0.25rem 0.5rem" }}
            >
              Remove rating
            </button>
          )
        ) : (
          <p className="font-body text-white/75" style={{ fontSize: "0.8rem" }}>Sign in to rate, log and save films</p>
        )}
      </div>

      <div className="flex divide-x divide-white/10 border-t border-white/10">
        <ActionToggle
          active={watched}
          onClick={isAuthenticated ? handleWatched : signIn}
          disabled={historyLoading || pendingAction === "watched"}
          icon={VisibilityOutlinedIcon}
          activeIcon={VisibilityIcon}
          label={watched ? "Watched" : "Mark watched"}
        />
        <ActionToggle
          active={inWatchlist}
          onClick={isAuthenticated ? handleWatchlist : signIn}
          disabled={watchlistLoading || pendingAction === "watchlist"}
          icon={BookmarkAddOutlinedIcon}
          activeIcon={BookmarkAddedIcon}
          label="Watchlist"
        />
        <ActionToggle
          active={isFavourite}
          onClick={isAuthenticated ? handleFavourite : signIn}
          disabled={(isAuthenticated && !profile) || pendingAction === "favourite"}
          icon={FavoriteBorderRoundedIcon}
          activeIcon={FavoriteRoundedIcon}
          label="Favourite"
        />
      </div>

      {scores.length > 0 && (
        <div className="flex divide-x divide-white/10 border-t border-white/10">
          {scores.map((score) => (
            <Score key={score.label} {...score} />
          ))}
        </div>
      )}

      <div className="border-t border-white/10">
        <ShareCardButton
          film={film}
          className="flex w-full items-center justify-center font-body font-medium text-white transition-colors duration-normal hover:bg-white/[0.06] cursor-pointer"
          style={{ gap: "0.6rem", padding: "0.75rem", fontSize: "0.85rem", outlineOffset: "-3px" }}
        />
      </div>

      {/* Always mounted, so screen readers announce changes to it */}
      <p
        className={status ? "border-t border-white/10 font-body text-white/85" : "sr-only"}
        style={status ? { fontSize: "0.875rem", padding: "0.7rem 1rem", textAlign: "center" } : undefined}
        role="status"
        aria-live="polite"
      >
        {status}
      </p>
    </aside>
  );
};

export default FilmActionCard;
