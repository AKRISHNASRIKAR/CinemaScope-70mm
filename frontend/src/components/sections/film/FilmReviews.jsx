import { useState } from "react";
import { Link } from "react-router-dom";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import StarHalfRoundedIcon from "@mui/icons-material/StarHalfRounded";

import PageSection, { SectionAction } from "@/components/ui/PageSection";
import StarRating from "@/components/ui/StarRating";
import { useFilmReviews } from "@/hooks/useFilmReviews";
import { useSession } from "@/hooks/useSession";

const MAX_LENGTH = 5000;
const FIRST = 4;
const STAR_LEVELS = [5, 4, 3, 2, 1];

const BUTTON = "inline-flex items-center justify-center rounded-full font-body font-semibold transition-colors duration-normal cursor-pointer focus-ring disabled:opacity-50 disabled:cursor-not-allowed";
const BUTTON_STYLE = { minHeight: "2.75rem", padding: "0.65rem 1.4rem", fontSize: "0.95rem" };

const reviewerName = (review) => review.profiles?.display_name || review.profiles?.username || "Member";

const Stars = ({ rating }) => (
  <span className="inline-flex text-gold" role="img" aria-label={`${rating / 2} out of 5 stars`}>
    {Array.from({ length: Math.floor(rating / 2) }, (_, i) => (
      <StarRoundedIcon key={i} sx={{ fontSize: "1.15rem" }} />
    ))}
    {rating % 2 === 1 && <StarHalfRoundedIcon sx={{ fontSize: "1.15rem" }} />}
  </span>
);

/* Every rating counts here, written review or not. */
const Summary = ({ reviews }) => {
  const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length / 2;
  const counts = STAR_LEVELS.map((level) => reviews.filter((review) => Math.ceil(review.rating / 2) === level).length);
  const most = Math.max(...counts);

  return (
    <div style={{ maxWidth: "19rem" }}>
      <p className="flex items-center font-wordmark font-black text-white" style={{ fontSize: "2.4rem", lineHeight: 1, gap: "0.6rem", letterSpacing: "-0.04em" }}>
        {average.toFixed(1)}
        <StarRoundedIcon className="text-gold" sx={{ fontSize: "1.7rem" }} />
      </p>
      <p className="font-body text-white/75" style={{ fontSize: "0.875rem", margin: "0.6rem 0 1rem" }}>
        Average from {reviews.length} {reviews.length === 1 ? "member" : "members"}
      </p>
      <ul className="grid" style={{ gap: "0.7rem", listStyle: "none" }}>
        {STAR_LEVELS.map((level, index) => (
          <li key={level} className="flex items-center font-body text-white/75" style={{ gap: "0.8rem", fontSize: "0.875rem" }}>
            <span style={{ width: "0.8rem" }}>{level}</span>
            <span className="flex-1 overflow-hidden rounded-full bg-white/10" style={{ height: "0.5rem" }} aria-hidden>
              <span className="block h-full rounded-full bg-gold" style={{ width: `${(counts[index] / most) * 100}%` }} />
            </span>
            <span className="sr-only">{counts[index]} ratings</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const ReviewCard = ({ review }) => {
  const [open, setOpen] = useState(false);
  const isLong = review.body.length > 280;

  return (
    <li className="rounded-card bg-white/10" style={{ padding: "1.1rem 1.2rem" }}>
      <p className="flex flex-wrap items-center font-body font-semibold text-white" style={{ gap: "0.4rem 0.75rem", fontSize: "1rem" }}>
        {reviewerName(review)} <Stars rating={review.rating} />
      </p>
      <p
        className={`font-body text-white/90 ${isLong && !open ? "line-clamp-4" : ""}`}
        style={{ fontSize: "0.94rem", lineHeight: 1.55, marginTop: "0.6rem", whiteSpace: "pre-line", overflowWrap: "anywhere" }}
      >
        {review.body}
      </p>
      {isLong && (
        <SectionAction onClick={() => setOpen((value) => !value)} aria-expanded={open}>
          {open ? "Show less" : "Read full review"}
        </SectionAction>
      )}
    </li>
  );
};

const ReviewForm = ({ film, mine, onSave, onClose }) => {
  const [rating, setRating] = useState(mine?.rating ?? null);
  const [body, setBody] = useState(mine?.body ?? "");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    if (!rating) {
      setProblem("Add a star rating before saving your review.");
      return;
    }
    setSaving(true);
    setProblem("");
    try {
      await onSave({ title: film.title, rating, body: body.trim() || null });
      onClose();
    } catch (error) {
      setProblem(error.message || "Your review could not be saved. Try again.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-card bg-white/10" style={{ padding: "1.5rem", marginBottom: "2rem", maxWidth: "46rem" }}>
      <StarRating value={rating} onChange={setRating} disabled={saving} label={`Rate ${film.title}`} />
      <label htmlFor="review-body" className="block font-body font-semibold text-white" style={{ fontSize: "0.95rem", margin: "1rem 0 0.5rem" }}>
        Your review
      </label>
      <textarea
        id="review-body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={MAX_LENGTH}
        rows={5}
        disabled={saving}
        className="block w-full rounded-card border border-white/20 bg-black/30 font-body text-white focus-ring"
        style={{ padding: "0.85rem 1rem", fontSize: "1rem", lineHeight: 1.5, resize: "vertical" }}
      />
      {problem && (
        <p role="alert" className="font-body text-white" style={{ fontSize: "0.9rem", marginTop: "0.6rem" }}>{problem}</p>
      )}
      <div className="flex" style={{ gap: "0.6rem", marginTop: "1rem" }}>
        <button type="submit" disabled={saving} className={`${BUTTON} bg-gold text-black hover:bg-gold-lt`} style={BUTTON_STYLE}>
          {saving ? "Saving" : "Save review"}
        </button>
        <button type="button" onClick={onClose} disabled={saving} className={`${BUTTON} bg-white/10 text-white hover:bg-white/20`} style={BUTTON_STYLE}>
          Cancel
        </button>
      </div>
    </form>
  );
};

const FilmReviews = ({ film }) => {
  const { isAuthenticated, isLoading: sessionLoading, user } = useSession();
  const { reviews, isLoading, error, saveReview } = useFilmReviews(film.id, { enabled: isAuthenticated });
  const [writing, setWriting] = useState(false);
  const [showAll, setShowAll] = useState(false);

  if (sessionLoading) return null;

  if (!isAuthenticated) {
    return (
      <PageSection id="film-reviews" title="Reviews">
        <p className="font-body text-white/85" style={{ fontSize: "1rem" }}>
          <Link to="/login" className="font-semibold text-gold underline underline-offset-4 transition-colors duration-fast hover:text-gold-lt">
            Sign in
          </Link>{" "}
          to read what members think and write your own review.
        </p>
      </PageSection>
    );
  }

  const mine = reviews.find((review) => review.user_id === user?.id);
  const written = reviews.filter((review) => review.body?.trim());
  const visible = showAll ? written : written.slice(0, FIRST);

  return (
    <PageSection
      id="film-reviews"
      title="Reviews"
      action={
        !writing && !isLoading && !error && (
          <SectionAction onClick={() => setWriting(true)}>{mine?.body ? "Edit your review" : "Write a review"}</SectionAction>
        )
      }
    >
      {writing && <ReviewForm film={film} mine={mine} onSave={saveReview} onClose={() => setWriting(false)} />}

      {error ? (
        <p className="font-body text-white/85">Reviews could not be loaded. Reload the page to try again.</p>
      ) : reviews.length === 0 ? (
        !isLoading && !writing && <p className="font-body text-white/85">No reviews yet. Write the first one.</p>
      ) : (
        <div className="grid md:grid-cols-[auto_minmax(0,1fr)]" style={{ gap: "clamp(1.75rem, 4vw, 3.5rem)", alignItems: "start" }}>
          <div className="md:w-[15rem]"><Summary reviews={reviews} /></div>
          <div>
            {written.length > 0 ? (
              <ul className="grid lg:grid-cols-2" style={{ gap: "1.25rem", listStyle: "none", alignItems: "start" }}>
                {visible.map((review) => (
                  <ReviewCard key={review.id ?? review.user_id} review={review} />
                ))}
              </ul>
            ) : (
              <p className="font-body text-white/85">Members have rated this film, but nobody has written about it yet.</p>
            )}
            {written.length > FIRST && (
              <SectionAction onClick={() => setShowAll((value) => !value)} aria-expanded={showAll}>
                {showAll ? "Show fewer" : `All ${written.length} reviews`}
              </SectionAction>
            )}
          </div>
        </div>
      )}
    </PageSection>
  );
};

export default FilmReviews;
