import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import FavouriteFour from "@/components/profile/FavouriteFour";
import RegionPicker from "@/components/ui/RegionPicker";
import { useMyProfile } from "@/hooks/useMyProfile";

const NAME_MAX = 60;
const BIO_MAX = 300;

const Section = ({ title, note, children }) => (
  <section className="border-t border-white/10" style={{ padding: "1.75rem 0" }}>
    <h3 className="font-body font-semibold text-white" style={{ fontSize: "1.05rem" }}>{title}</h3>
    {note && <p className="font-body text-white/60" style={{ fontSize: "0.875rem", marginTop: "0.3rem", maxWidth: "38rem", lineHeight: 1.55 }}>{note}</p>}
    <div style={{ marginTop: "1.1rem" }}>{children}</div>
  </section>
);

const fieldClass =
  "w-full rounded-card border border-white/12 bg-white/[0.04] font-body text-white outline-none transition-colors focus:border-gold";

/* Public profile, favourite four, country, imports. */
const ProfileSettings = () => {
  const { profile, update, isLoading } = useMyProfile();
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.display_name ?? "");
    setBio(profile.bio ?? "");
  }, [profile]);

  if (isLoading || !profile) {
    return <div className="skeleton rounded-card" style={{ height: "16rem" }} aria-hidden />;
  }

  const link = `${window.location.origin}/u/${profile.username}`;

  const save = async (changes, message) => {
    setSaving(true);
    setStatus("");
    try {
      await update(changes);
      setStatus(message);
    } catch (error) {
      setStatus(error.message || "That didn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus("Link copied.");
    } catch {
      setStatus(link);
    }
  };

  const detailsChanged = name.trim() !== (profile.display_name ?? "") || bio.trim() !== (profile.bio ?? "");

  return (
    <div style={{ maxWidth: "48rem" }}>
      <Section
        title="Public profile"
        note="When it's on, anyone with your link can see your favourite four, your ratings and reviews, and the films you've watched. Your watchlist always stays private."
      >
        <label className="inline-flex items-center cursor-pointer" style={{ gap: "0.75rem" }}>
          <input
            type="checkbox"
            role="switch"
            checked={profile.is_public}
            disabled={saving}
            onChange={(event) =>
              save({ is_public: event.target.checked }, event.target.checked ? "Your profile is public." : "Your profile is private.")
            }
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative inline-block rounded-full bg-white/15 transition-colors peer-checked:bg-gold peer-focus-visible:ring-2 peer-focus-visible:ring-gold peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-black after:absolute after:left-[3px] after:top-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-[20px]"
            style={{ width: "44px", height: "24px" }}
          />
          <span className="font-body text-white" style={{ fontSize: "0.92rem" }}>
            {profile.is_public ? "Public" : "Private"}
          </span>
        </label>

        {profile.is_public && (
          <div className="flex flex-wrap items-center" style={{ gap: "0.6rem", marginTop: "1rem" }}>
            <code className="rounded-md bg-white/[0.06] font-mono text-white/85" style={{ padding: "0.45rem 0.7rem", fontSize: "0.82rem" }}>
              {link.replace(/^https?:\/\//, "")}
            </code>
            <button type="button" onClick={copyLink} className="rounded-full bg-white font-body font-semibold text-black hover:bg-white/85 cursor-pointer focus-ring" style={{ padding: "0.45rem 1rem", fontSize: "0.82rem" }}>
              Copy link
            </button>
            <Link to={`/u/${profile.username}`} className="rounded-full border border-white/15 font-body font-medium text-white hover:bg-white/10 focus-ring" style={{ padding: "0.45rem 1rem", fontSize: "0.82rem" }}>
              View it
            </Link>
          </div>
        )}
      </Section>

      <Section title="Favourite four" note="The four films that say the most about you. They lead your public profile.">
        <FavouriteFour
          ids={profile.favorite_film_ids ?? []}
          onChange={(ids) => save({ favorite_film_ids: ids }, "Favourites saved.")}
        />
      </Section>

      <Section title="Name and bio">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save({ display_name: name.trim() || null, bio: bio.trim() || null }, "Saved.");
          }}
          className="flex flex-col"
          style={{ gap: "0.9rem" }}
        >
          <label className="flex flex-col font-body text-white/70" style={{ gap: "0.35rem", fontSize: "0.82rem" }}>
            Name shown on your profile
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={NAME_MAX}
              placeholder={profile.username}
              className={fieldClass}
              style={{ padding: "0.6rem 0.85rem", fontSize: "0.92rem" }}
            />
          </label>
          <label className="flex flex-col font-body text-white/70" style={{ gap: "0.35rem", fontSize: "0.82rem" }}>
            Bio
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={BIO_MAX}
              rows={3}
              placeholder="What do you watch?"
              className={fieldClass}
              style={{ padding: "0.6rem 0.85rem", fontSize: "0.92rem", resize: "vertical" }}
            />
            <span className="self-end text-white/40" style={{ fontSize: "0.75rem" }}>{bio.length} / {BIO_MAX}</span>
          </label>
          <button
            type="submit"
            disabled={saving || !detailsChanged}
            className="self-start rounded-full bg-gold font-body font-semibold text-black hover:bg-gold-lt cursor-pointer disabled:cursor-default disabled:opacity-40 focus-ring"
            style={{ padding: "0.55rem 1.3rem", fontSize: "0.85rem" }}
          >
            Save
          </button>
        </form>
      </Section>

      <Section title="Your country" note="Sets the streaming services, release dates and certificates you see everywhere on CinemaScope.">
        <RegionPicker label="Country" />
      </Section>

      <Section title="Bring your films" note="Import what you've watched, your ratings and your watchlist from Letterboxd or IMDb.">
        <Link to="/import" className="inline-block rounded-full border border-white/15 font-body font-medium text-white hover:bg-white/10 focus-ring" style={{ padding: "0.55rem 1.2rem", fontSize: "0.85rem" }}>
          Import from Letterboxd or IMDb
        </Link>
      </Section>

      <p role="status" aria-live="polite" className="font-body text-white/80" style={{ fontSize: "0.875rem", minHeight: "1.25rem" }}>
        {status}
      </p>
    </div>
  );
};

export default ProfileSettings;
