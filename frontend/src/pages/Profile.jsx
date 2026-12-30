import { useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import Footer from "@/components/layout/Footer";
import DiaryTab from "@/components/profile/DiaryTab";
import FavouriteFour from "@/components/profile/FavouriteFour";
import ListsTab from "@/components/profile/ListsTab";
import ProfileSettings from "@/components/profile/ProfileSettings";
import WatchlistTab from "@/components/profile/WatchlistTab";
import SEO from "@/components/seo/SEO";
import FilmTimeline from "@/components/ui/FilmTimeline";
import { useFilmsById } from "@/hooks/useFilmsById";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useMyReviews } from "@/hooks/useMyReviews";
import { useSession } from "@/hooks/useSession";
import { useDiary, useLikes, useLists, useWatchedCounts } from "@/hooks/useShelves";
import { useWatchlist } from "@/hooks/useWatchlist";
import { monthDay } from "@/lib/utils/formatDate";
import { STAR_STEPS, starCount, stars } from "@/lib/utils/stars";
import { posterUrl } from "@/lib/utils/tmdbImage";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const STEPS = STAR_STEPS;

const TABS = [
  { key: "films", label: "Your films" },
  { key: "diary", label: "Diary" },
  { key: "lists", label: "Lists and likes" },
  { key: "watchlist", label: "Watchlist" },
  { key: "settings", label: "Profile and settings" },
];

const heading = { fontSize: "clamp(1.9rem, 4vw, 3.4rem)", lineHeight: 0.95, letterSpacing: "-0.04em" };

const Band = ({ id, tone, title, note, children }) => {
  const isCream = tone === "cream";
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`band w-full ${isCream ? "bg-section-light text-ink" : "bg-section-dark text-white"}`}
      style={{ padding: "clamp(2.25rem, 4vw, 3.5rem) 0" }}
    >
      <div style={{ padding: "0 var(--band-gutter)" }}>
        <h2 id={`${id}-heading`} className="font-wordmark font-black uppercase" style={heading}>
          {title}
        </h2>
        {note && (
          <p className={`font-body ${isCream ? "text-ink-muted" : "text-white/70"}`} style={{ fontSize: "0.875rem", marginTop: "0.6rem" }}>
            {note}
          </p>
        )}
        <div style={{ marginTop: "clamp(1.5rem, 2.5vw, 2rem)" }}>{children}</div>
      </div>
    </section>
  );
};

const Empty = ({ children, tone }) => (
  <p className={`font-body ${tone === "cream" ? "text-ink-muted" : "text-white/70"}`} style={{ fontSize: "0.95rem" }}>
    {children}
  </p>
);

const Fact = ({ value, label, isRating }) => (
  <div className="border-l border-white/15" style={{ paddingLeft: "1.1rem" }}>
    <p className={`font-wordmark font-bold ${isRating ? "text-gold" : "text-white"}`} style={{ fontSize: "clamp(1.5rem, 2.4vw, 1.9rem)", letterSpacing: "-0.03em", lineHeight: 1.1 }}>
      {value}
    </p>
    <p className="font-body text-white/65" style={{ fontSize: "0.8rem", marginTop: "0.3rem" }}>{label}</p>
  </div>
);

const RatingChart = ({ reviews }) => {
  const counts = useMemo(() => {
    const tally = Array(10).fill(0);
    for (const review of reviews) tally[review.rating - 1] += 1;
    return tally;
  }, [reviews]);
  const most = Math.max(...counts);
  const mode = counts.indexOf(most);

  return (
    <figure>
      <div className="flex items-end" style={{ gap: "0.45rem", height: "9rem" }} aria-hidden>
        {counts.map((count, index) => (
          <span
            key={STEPS[index]}
            className="block rounded-sm"
            style={{
              width: "clamp(1.4rem, 2.6vw, 2.25rem)",
              height: `${count ? Math.max(6, (count / most) * 100) : 2}%`,
              background: "var(--color-gold-ink)",
              opacity: index === mode ? 1 : count ? 0.45 : 0.15,
            }}
          />
        ))}
      </div>
      <div className="flex" style={{ gap: "0.45rem", marginTop: "0.45rem" }} aria-hidden>
        {STEPS.map((step) => (
          <span key={step} className="text-center font-body text-ink-muted" style={{ width: "clamp(1.4rem, 2.6vw, 2.25rem)", fontSize: "0.75rem" }}>
            {step}
          </span>
        ))}
      </div>
      <figcaption className="font-body font-semibold text-ink" style={{ fontSize: "0.9rem", marginTop: "1rem" }}>
        Mostly {starCount(mode + 1)} {mode === 1 ? "star" : "stars"}
        <span className="sr-only">
          {counts.map((count, index) => `${starCount(index + 1)} stars: ${count}`).join(", ")}
        </span>
      </figcaption>
    </figure>
  );
};

const RecentReviews = ({ reviews }) => {
  const written = useMemo(() => reviews.filter((review) => review.body?.trim()).slice(0, 3), [reviews]);
  const ids = useMemo(() => written.map((review) => review.tmdb_id), [written]);
  const { films } = useFilmsById(ids);
  const posters = useMemo(() => new Map(films.map((film) => [film.id, film.poster_path])), [films]);

  if (!written.length) return <Empty tone="cream">Reviews you write on a film page appear here.</Empty>;

  return (
    <ul className="flex flex-col" style={{ gap: "1.5rem" }}>
      {written.map((review) => (
        <li key={review.tmdb_id}>
          <Link to={`/film/${review.tmdb_id}`} className="group flex rounded-sm focus-ring" style={{ gap: "1rem" }}>
            <span className="block flex-shrink-0 overflow-hidden rounded-sm bg-black/10" style={{ width: "4rem", aspectRatio: "2 / 3" }}>
              {posters.get(review.tmdb_id) && (
                <img src={posterUrl(posters.get(review.tmdb_id), "w154")} alt="" loading="lazy" className="h-full w-full object-cover" />
              )}
            </span>
            <span className="min-w-0">
              <span className="block font-body font-semibold text-ink group-hover:text-gold-ink" style={{ fontSize: "1rem" }}>
                {review.title}
              </span>
              <span className="block font-body" style={{ fontSize: "0.8rem", marginTop: "0.2rem" }}>
                <span className="text-gold-ink" aria-label={`${starCount(review.rating)} stars`}>{stars(review.rating)}</span>
                <span className="text-ink-muted"> · {monthDay(review.updated_at)}</span>
              </span>
              <span className="block font-body text-ink/80 line-clamp-3" style={{ fontSize: "0.875rem", lineHeight: 1.55, marginTop: "0.45rem" }}>
                {review.body}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
};

/* ── Page ──────────────────────────────────────────────────────── */
const Profile = () => {
  const { user, isAuthenticated, signOut } = useSession();
  const navigate = useNavigate();
  const { watchlist, isLoading: watchlistLoading, removeFromWatchlist } = useWatchlist({ enabled: isAuthenticated });
  const { profile } = useMyProfile();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((item) => item.key === params.get("tab")) ? params.get("tab") : "films";
  const chooseTab = (key) => setParams(key === "films" ? {} : { tab: key }, { replace: true });
  const { total: watchedTotal, thisYear: history, isLoading: historyLoading } = useWatchedCounts(user?.id, { enabled: isAuthenticated });
  const { reviews } = useMyReviews(user?.id, { enabled: isAuthenticated });
  const { diary, isLoading: diaryLoading } = useDiary(user?.id, { enabled: isAuthenticated });
  const { lists, isLoading: listsLoading } = useLists(user?.id, { enabled: isAuthenticated });
  const { likes, isLoading: likesLoading } = useLikes(user?.id, { enabled: isAuthenticated });
  const reviewedIds = useMemo(() => new Set(reviews.filter((review) => review.body?.trim()).map((review) => review.tmdb_id)), [reviews]);
  const tabCount = { diary: diary.length, lists: lists.length + likes.length, watchlist: watchlist.length };

  const year = new Date().getFullYear();
  const ratingOf = useMemo(() => new Map(reviews.map((review) => [review.tmdb_id, review.rating])), [reviews]);

  const months = useMemo(() => {
    const byMonth = MONTHS.map(() => []);
    for (const item of history) {
      const date = new Date(item.watched_at);
      if (date.getFullYear() !== year) continue;
      const rating = ratingOf.get(item.tmdb_id);
      byMonth[date.getMonth()].push({
        id: item.tmdb_id,
        title: item.title,
        poster_path: item.poster_path,
        detail: [date.toLocaleDateString("en-US", { month: "short", day: "numeric" }), rating && stars(rating)].filter(Boolean).join(" · "),
      });
    }
    return byMonth.map((films, index) => ({ key: index, label: `${MONTH_NAMES[index]} ${year}`, short: MONTHS[index], films }));
  }, [history, ratingOf, year]);

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col bg-base text-white">
        <SEO title="Profile" canonicalPath="/profile" noIndex />
        <div className="flex flex-1 flex-col items-center justify-center text-center" style={{ gap: "1.25rem", padding: "8rem 1.5rem 4rem" }}>
          <h1 className="font-wordmark font-black uppercase" style={heading}>Your films</h1>
          <p className="font-body text-white/70" style={{ fontSize: "1rem", maxWidth: "26rem" }}>
            Sign in to keep a watchlist, mark films as watched and rate them.
          </p>
          <Link to="/login" className="rounded-full bg-white font-body font-semibold text-black transition-colors duration-fast hover:bg-white/85 focus-ring" style={{ padding: "0.7rem 1.75rem", fontSize: "0.9rem" }}>
            Sign in
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const meta = user?.user_metadata ?? {};
  const avatarUrl = meta.avatar_url ?? meta.picture ?? null;
  const displayName = profile?.display_name || meta.full_name || meta.name || user?.email?.split("@")[0] || "You";
  const memberSince = new Date(user?.created_at ?? Date.now()).getFullYear();
  const watchedThisYear = months.reduce((sum, month) => sum + month.films.length, 0);
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length / 2 : null;
  const written = reviews.filter((review) => review.body?.trim()).length;

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO title="Profile" canonicalPath="/profile" noIndex />

      <header className="page-container" style={{ paddingTop: "calc(var(--navbar-height, 4rem) + clamp(2rem, 4vw, 3.5rem))", paddingBottom: "clamp(2rem, 3.5vw, 3rem)" }}>
        <div className="flex flex-wrap items-center" style={{ gap: "1.25rem" }}>
          <span className="flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-black" style={{ width: "4.5rem", height: "4.5rem" }}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <span className="font-wordmark font-black" style={{ fontSize: "2rem" }} aria-hidden>
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-wordmark font-black" style={{ fontSize: "clamp(1.9rem, 3.6vw, 2.75rem)", letterSpacing: "-0.035em", lineHeight: 1.05 }}>
              {displayName}
            </h1>
            <p className="font-body text-white/65" style={{ fontSize: "0.875rem", marginTop: "0.25rem" }}>
              {profile?.username && <>@{profile.username} · </>}Member since {memberSince}
              {profile?.is_public && (
                <>
                  {" · "}
                  <Link to={`/u/${profile.username}`} className="underline underline-offset-2 hover:text-white">
                    Your public profile
                  </Link>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-full border border-white/15 bg-white/5 font-body font-semibold text-white transition-colors duration-fast hover:bg-white/12 cursor-pointer focus-ring"
            style={{ padding: "0.6rem 1.25rem", fontSize: "0.85rem" }}
          >
            Sign out
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4" style={{ gap: "1.5rem 1rem", marginTop: "clamp(1.75rem, 3vw, 2.5rem)" }}>
          <Fact value={historyLoading || watchedTotal == null ? "–" : watchedTotal.toLocaleString()} label={watchedTotal ? `films watched, ${watchedThisYear} in ${year}` : "films watched"} />
          <Fact value={average ? `${average.toFixed(1)} ★` : "–"} label="your average rating" isRating={Boolean(average)} />
          <Fact value={written} label={written === 1 ? "review written" : "reviews written"} />
          <Fact value={watchlistLoading ? "–" : watchlist.length} label="on your watchlist" />
        </div>
        <nav aria-label="Profile sections" className="flex overflow-x-auto scrollbar-hide border-b border-white/10" style={{ gap: "1.5rem", marginTop: "clamp(1.75rem, 3vw, 2.5rem)" }}>
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => chooseTab(item.key)}
              aria-current={tab === item.key ? "page" : undefined}
              className={`flex-shrink-0 border-b-2 font-body font-semibold transition-colors duration-fast cursor-pointer focus-ring ${
                tab === item.key ? "border-gold text-white" : "border-transparent text-white/55 hover:text-white"
              }`}
              style={{ padding: "0.7rem 0", fontSize: "0.92rem", marginBottom: "-1px" }}
            >
              {item.label}
              {tabCount[item.key] > 0 && <span className="text-white/45"> {tabCount[item.key]}</span>}
            </button>
          ))}
        </nav>
      </header>

      {tab === "watchlist" && (
        <section aria-label="Watchlist" className="page-container" style={{ paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
          <WatchlistTab items={watchlist} isLoading={watchlistLoading} onRemove={removeFromWatchlist} />
        </section>
      )}

      {tab === "diary" && (
        <section aria-label="Diary" className="page-container" style={{ paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
          <DiaryTab diary={diary} isLoading={diaryLoading} reviewedIds={reviewedIds} total={watchedTotal} />
        </section>
      )}

      {tab === "lists" && (
        <section aria-label="Lists and likes" className="page-container" style={{ paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
          <ListsTab lists={lists} likes={likes} isLoading={listsLoading || likesLoading} />
        </section>
      )}

      {tab === "settings" && (
        <section aria-label="Profile and settings" className="page-container" style={{ paddingBottom: "clamp(3rem, 6vw, 5rem)" }}>
          <ProfileSettings />
        </section>
      )}

      {tab === "films" && !historyLoading && watchedTotal === 0 && (
        <section aria-labelledby="bring-films" className="band w-full bg-section-dark text-white border-t border-white/10" style={{ padding: "clamp(2.5rem, 6vw, 5rem) 0" }}>
          <div style={{ padding: "0 var(--band-gutter)" }}>
            <h2 id="bring-films" className="font-wordmark font-black uppercase" style={{ fontSize: "clamp(2rem, 4.4vw, 3.5rem)", lineHeight: 0.95, letterSpacing: "-0.04em", maxWidth: "14ch" }}>
              Already on Letterboxd?
            </h2>
            <p className="font-body text-white/75" style={{ fontSize: "1rem", lineHeight: 1.6, marginTop: "1rem", maxWidth: "36rem" }}>
              Bring your diary, ratings, reviews, lists, liked films, watchlist and favourite four. Choose the .zip Letterboxd emails you; nothing is saved until you check it.
            </p>
            <div className="flex flex-wrap items-center" style={{ gap: "0.75rem", marginTop: "1.5rem" }}>
              <Link to="/import" className="rounded-full bg-white font-body font-semibold text-ink hover:bg-white/85 focus-ring" style={{ padding: "0.75rem 1.6rem", fontSize: "0.92rem" }}>
                Import from Letterboxd
              </Link>
              <Link to="/import" className="rounded-full border border-white/20 font-body font-semibold text-white hover:bg-white/10 focus-ring" style={{ padding: "0.7rem 1.4rem", fontSize: "0.92rem" }}>
                IMDb instead
              </Link>
            </div>
          </div>
        </section>
      )}

      {tab === "films" && profile?.favorite_film_ids?.length > 0 && (
        <Band id="favourites" tone="dark" title="Favourite four">
          <FavouriteFour ids={profile.favorite_film_ids} />
        </Band>
      )}

      {tab === "films" && (
        <>
          <Band id="watched" tone="cream" title={`Your ${year} in film`} note="Films you marked as watched, by month. Choose a month to see them.">
            {watchedThisYear ? (
              <FilmTimeline periods={months} label={`Films watched in ${year}, by month`} tone="cream" axisLabel={(period) => period.short} />
            ) : (
              <Empty tone="cream">
                Mark a film as watched on its page and it lands here, or{" "}
                <Link to="/import" className="text-ink underline underline-offset-2">import your Letterboxd history</Link>.
              </Empty>
            )}
          </Band>

          <Band id="ratings" tone="cream" title="How you rate" note={reviews.length ? `${reviews.length} ${reviews.length === 1 ? "rating" : "ratings"}` : undefined}>
            {reviews.length ? (
              <div className="grid lg:grid-cols-2" style={{ gap: "clamp(2rem, 5vw, 4rem)" }}>
                <RatingChart reviews={reviews} />
                <div>
                  <h3 className="font-body font-semibold text-ink-muted" style={{ fontSize: "0.82rem", marginBottom: "1rem" }}>Recent reviews</h3>
                  <RecentReviews reviews={reviews} />
                </div>
              </div>
            ) : (
              <Empty tone="cream">Rate a film on its page to start your chart.</Empty>
            )}
          </Band>
        </>
      )}

      <Footer />
    </div>
  );
};

export default Profile;
