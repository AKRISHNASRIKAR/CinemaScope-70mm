import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import useSWR from "swr";

import Footer from "@/components/layout/Footer";
import FavouriteFour from "@/components/profile/FavouriteFour";
import SEO from "@/components/seo/SEO";
import { useFilmsById } from "@/hooks/useFilmsById";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/lib/supabase";
import { monthDay } from "@/lib/utils/formatDate";
import { posterUrl } from "@/lib/utils/tmdbImage";

const PUBLIC_COLUMNS = "id, username, display_name, avatar_url, bio, is_public, favorite_film_ids, created_at";
const WATCHED_SHOWN = 24;
const REVIEWS_SHOWN = 20;

const stars = (rating) => "★".repeat(Math.floor(rating / 2)) + (rating % 2 ? "½" : "");
const heading = { fontSize: "clamp(1.9rem, 4vw, 3.4rem)", lineHeight: 0.95, letterSpacing: "-0.04em" };

/* Everything the page shows, in one request each. Row-level security does
   the gatekeeping: signed-out visitors only get rows of public profiles. */
const loadPublicProfile = async ([, username]) => {
  const { data: profile, error } = await supabase.from("profiles").select(PUBLIC_COLUMNS).eq("username", username).maybeSingle();
  if (error) throw error;
  if (!profile) return null;

  const [watched, reviews] = await Promise.all([
    supabase
      .from("watch_history")
      .select("tmdb_id, title, poster_path, watched_at", { count: "exact" })
      .eq("user_id", profile.id)
      .order("watched_at", { ascending: false })
      .limit(WATCHED_SHOWN),
    supabase
      .from("reviews")
      .select("tmdb_id, title, rating, body, updated_at")
      .eq("user_id", profile.id)
      .order("updated_at", { ascending: false }),
  ]);
  if (watched.error) throw watched.error;
  if (reviews.error) throw reviews.error;

  return { profile, watched: watched.data, watchedCount: watched.count ?? watched.data.length, reviews: reviews.data };
};

const Band = ({ id, tone, title, note, children }) => {
  const cream = tone === "cream";
  return (
    <section aria-labelledby={`${id}-heading`} className={`band w-full ${cream ? "bg-section-light text-ink" : "bg-section-dark text-white"}`} style={{ padding: "clamp(2.25rem, 4vw, 3.5rem) 0" }}>
      <div style={{ padding: "0 var(--band-gutter)" }}>
        <h2 id={`${id}-heading`} className="font-wordmark font-black uppercase" style={heading}>{title}</h2>
        {note && <p className={`font-body ${cream ? "text-ink-muted" : "text-white/70"}`} style={{ fontSize: "0.875rem", marginTop: "0.6rem" }}>{note}</p>}
        <div style={{ marginTop: "clamp(1.5rem, 2.5vw, 2rem)" }}>{children}</div>
      </div>
    </section>
  );
};

const Fact = ({ value, label, gold }) => (
  <div className="border-l border-white/15" style={{ paddingLeft: "1.1rem" }}>
    <p className={`font-wordmark font-bold ${gold ? "text-gold" : "text-white"}`} style={{ fontSize: "clamp(1.5rem, 2.4vw, 1.9rem)", letterSpacing: "-0.03em", lineHeight: 1.1 }}>{value}</p>
    <p className="font-body text-white/65" style={{ fontSize: "0.8rem", marginTop: "0.3rem" }}>{label}</p>
  </div>
);

const ReviewList = ({ reviews }) => {
  const ids = useMemo(() => reviews.map((review) => review.tmdb_id), [reviews]);
  const { films } = useFilmsById(ids);
  const posters = useMemo(() => new Map(films.map((film) => [film.id, film.poster_path])), [films]);

  return (
    <ul className="grid lg:grid-cols-2" style={{ gap: "1.75rem clamp(2rem, 4vw, 3.5rem)", listStyle: "none" }}>
      {reviews.map((review) => (
        <li key={review.tmdb_id}>
          <Link to={`/film/${review.tmdb_id}`} className="group flex rounded-sm focus-ring" style={{ gap: "1rem" }}>
            <span className="block flex-shrink-0 overflow-hidden rounded-sm bg-white/5" style={{ width: "4.25rem", aspectRatio: "2 / 3" }}>
              {posters.get(review.tmdb_id) && <img src={posterUrl(posters.get(review.tmdb_id), "w154")} alt="" loading="lazy" className="h-full w-full object-cover" />}
            </span>
            <span className="min-w-0">
              <span className="block font-body font-semibold text-white group-hover:text-gold" style={{ fontSize: "1rem" }}>{review.title}</span>
              <span className="block font-body" style={{ fontSize: "0.82rem", marginTop: "0.2rem" }}>
                <span className="text-gold" aria-label={`${review.rating / 2} out of 5 stars`}>{stars(review.rating)}</span>
                <span className="text-white/50"> · {monthDay(review.updated_at)}</span>
              </span>
              {review.body && (
                <span className="block font-body text-white/80 line-clamp-4" style={{ fontSize: "0.9rem", lineHeight: 1.6, marginTop: "0.5rem" }}>
                  {review.body}
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
};

const Unavailable = ({ username }) => (
  <div className="flex min-h-screen flex-col bg-base text-white">
    <SEO title="Profile not found" canonicalPath={`/u/${username}`} noIndex />
    <div className="flex flex-1 flex-col items-center justify-center text-center" style={{ gap: "1rem", padding: "8rem 1.5rem 4rem" }}>
      <h1 className="font-wordmark font-black uppercase" style={heading}>Nothing to see here</h1>
      <p className="font-body text-white/70" style={{ fontSize: "1rem", maxWidth: "28rem" }}>
        @{username} doesn&rsquo;t exist, or their profile is private.
      </p>
      <Link to="/" className="rounded-full bg-white font-body font-semibold text-black hover:bg-white/85 focus-ring" style={{ padding: "0.7rem 1.75rem", fontSize: "0.9rem" }}>
        Find a film
      </Link>
    </div>
    <Footer />
  </div>
);

const PublicProfile = () => {
  const { username = "" } = useParams();
  const handle = username.toLowerCase();
  const { user } = useSession();
  const { data, error, isLoading } = useSWR(supabase && handle ? ["public-profile", handle] : null, loadPublicProfile, {
    revalidateOnFocus: false,
  });
  const [shareStatus, setShareStatus] = useState("");

  if (isLoading) {
    return (
      <div className="min-h-screen bg-base" aria-busy="true">
        <div className="page-container" style={{ paddingTop: "calc(var(--navbar-height, 4rem) + 3rem)" }}>
          <div className="skeleton rounded-full" style={{ width: "5.5rem", height: "5.5rem" }} />
          <div className="skeleton rounded-md" style={{ width: "16rem", height: "2.5rem", marginTop: "1.25rem" }} />
        </div>
      </div>
    );
  }

  const isOwner = data?.profile && user?.id === data.profile.id;
  if (error || !data || (!data.profile.is_public && !isOwner)) return <Unavailable username={handle} />;

  const { profile, watched, watchedCount, reviews } = data;
  const name = profile.display_name || profile.username;
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length / 2 : null;
  const written = reviews.filter((review) => review.body?.trim());
  const ratingOf = new Map(reviews.map((review) => [review.tmdb_id, review.rating]));

  const share = async () => {
    const url = `${window.location.origin}/u/${profile.username}`;
    try {
      if (navigator.share) await navigator.share({ title: `${name} on CinemaScope`, url });
      else {
        await navigator.clipboard.writeText(url);
        setShareStatus("Link copied.");
      }
    } catch {
      /* closed the share sheet */
    }
  };

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO
        title={name}
        description={profile.bio || `${name}'s favourite films, ratings and reviews on CinemaScope.`}
        canonicalPath={`/u/${profile.username}`}
        noIndex={!profile.is_public}
      />

      <header className="page-container" style={{ paddingTop: "calc(var(--navbar-height, 4rem) + clamp(2rem, 4vw, 3.5rem))", paddingBottom: "clamp(2rem, 3.5vw, 3rem)" }}>
        {!profile.is_public && (
          <p className="rounded-card border border-gold/40 bg-gold/10 font-body text-white/85" style={{ padding: "0.7rem 1rem", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
            Only you can see this page. Make your profile public in{" "}
            <Link to="/profile?tab=settings" className="underline underline-offset-2">Profile and settings</Link>.
          </p>
        )}
        <div className="flex flex-wrap items-center" style={{ gap: "1.25rem" }}>
          <span className="flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-black" style={{ width: "5.5rem", height: "5.5rem" }}>
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <span className="font-wordmark font-black" style={{ fontSize: "2.4rem" }} aria-hidden>{name.charAt(0).toUpperCase()}</span>
            )}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-wordmark font-black" style={{ fontSize: "clamp(2rem, 4.2vw, 3.2rem)", letterSpacing: "-0.035em", lineHeight: 1.02 }}>{name}</h1>
            <p className="font-body text-white/60" style={{ fontSize: "0.9rem", marginTop: "0.3rem" }}>
              @{profile.username} · Member since {new Date(profile.created_at).getFullYear()}
            </p>
          </div>
          <div className="flex items-center" style={{ gap: "0.5rem" }}>
            {isOwner && (
              <Link to="/profile?tab=settings" className="rounded-full border border-white/15 font-body font-medium text-white hover:bg-white/10 focus-ring" style={{ padding: "0.6rem 1.15rem", fontSize: "0.85rem" }}>
                Edit profile
              </Link>
            )}
            {profile.is_public && (
              <button type="button" onClick={share} className="rounded-full bg-white font-body font-semibold text-black hover:bg-white/85 cursor-pointer focus-ring" style={{ padding: "0.6rem 1.25rem", fontSize: "0.85rem" }}>
                Share profile
              </button>
            )}
          </div>
        </div>
        {profile.bio && (
          <p className="font-body text-white/80" style={{ fontSize: "1rem", lineHeight: 1.6, marginTop: "1.25rem", maxWidth: "40rem" }}>{profile.bio}</p>
        )}
        <p role="status" aria-live="polite" className="font-body text-white/70" style={{ fontSize: "0.85rem", minHeight: "1.2rem", marginTop: "0.5rem" }}>{shareStatus}</p>

        <div className="grid grid-cols-2 lg:grid-cols-4" style={{ gap: "1.5rem 1rem", marginTop: "1.25rem" }}>
          <Fact value={watchedCount} label={watchedCount === 1 ? "film watched" : "films watched"} />
          <Fact value={reviews.length} label={reviews.length === 1 ? "film rated" : "films rated"} />
          <Fact value={average ? `${average.toFixed(1)} ★` : "–"} label="average rating" gold={Boolean(average)} />
          <Fact value={written.length} label={written.length === 1 ? "review" : "reviews"} />
        </div>
      </header>

      {profile.favorite_film_ids?.length > 0 && (
        <Band id="favourites" tone="dark" title="Favourite four">
          <FavouriteFour ids={profile.favorite_film_ids} />
        </Band>
      )}

      <Band id="watched" tone="cream" title="Recently watched" note={watchedCount > WATCHED_SHOWN ? `The latest ${WATCHED_SHOWN} of ${watchedCount}` : undefined}>
        {watched.length ? (
          <ul className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8" style={{ gap: "clamp(0.6rem, 1.4vw, 1rem)", listStyle: "none" }}>
            {watched.map((item) => (
              <li key={item.tmdb_id}>
                <Link to={`/film/${item.tmdb_id}`} className="group block rounded-sm focus-ring" title={item.title}>
                  <span className="block overflow-hidden rounded-sm bg-black/10" style={{ aspectRatio: "2 / 3" }}>
                    {item.poster_path && <img src={posterUrl(item.poster_path, "w185")} alt={item.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-normal group-hover:scale-[1.03]" />}
                  </span>
                  <span className="block font-body text-ink-muted" style={{ fontSize: "0.75rem", marginTop: "0.35rem" }}>
                    {ratingOf.has(item.tmdb_id) ? <span className="text-gold-ink">{stars(ratingOf.get(item.tmdb_id))}</span> : monthDay(item.watched_at)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-body text-ink-muted" style={{ fontSize: "0.95rem" }}>Nothing watched yet.</p>
        )}
      </Band>

      {written.length > 0 && (
        <Band id="reviews" tone="dark" title="Reviews" note={written.length > REVIEWS_SHOWN ? `The latest ${REVIEWS_SHOWN} of ${written.length}` : undefined}>
          <ReviewList reviews={written.slice(0, REVIEWS_SHOWN)} />
        </Band>
      )}

      <Footer />
    </div>
  );
};

export default PublicProfile;
