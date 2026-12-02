import { useState } from "react";
import { Link } from "react-router-dom";
import TitleLogo from "@/components/ui/TitleLogo";
import { useFilmImages } from "@/hooks/useFilmImages";
import { profileUrl } from "@/lib/utils/tmdbImage";
import Pinned from "@/components/ui/Pinned";

const BIO_PREVIEW = 260;

const formatDate = (dateStr) =>
  dateStr
    ? new Date(dateStr).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })
    : null;

/* Cut at a sentence when there's one near the limit, else at a word. */
const preview = (text) => {
  if (text.length <= BIO_PREVIEW + 60) return text;
  const slice = text.slice(0, BIO_PREVIEW);
  const sentence = slice.lastIndexOf(". ");
  return sentence > BIO_PREVIEW * 0.5 ? slice.slice(0, sentence + 1) : `${slice.slice(0, slice.lastIndexOf(" "))}…`;
};

const Biography = ({ text }) => {
  const [open, setOpen] = useState(false);
  const short = preview(text);

  return (
    <div className="font-body text-white/90" style={{ fontSize: "clamp(0.92rem, 1.05vw, 0.98rem)", lineHeight: 1.55, maxWidth: "58ch" }}>
      <p style={{ whiteSpace: "pre-line" }}>{open ? text : short}</p>
      {short !== text && (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="rounded-sm font-medium text-white/75 transition-colors duration-fast hover:text-white cursor-pointer"
          style={{ fontSize: "0.85rem", padding: "0.3rem 0" }}
        >
          {open ? "Show less" : "Read full biography"}
        </button>
      )}
    </div>
  );
};

const KnownForLogo = ({ film }) => {
  const { logo, isLoading } = useFilmImages(film, { logoOnly: true });

  return (
    <li className="flex items-center justify-center" style={{ height: "clamp(2.6rem, 4vw, 3.25rem)" }}>
      <Link to={`/film/${film.id}`} className="block w-full rounded-card transition-opacity duration-normal hover:opacity-75 focus-ring">
        <TitleLogo
          title={film.title}
          logo={logo}
          isLoading={isLoading}
          maxWidth="100%"
          maxHeight="clamp(2.2rem, 3.4vw, 2.8rem)"
          scale="clamp(3.6rem, 4.6vw, 4.1rem)"
          fallbackSize="clamp(0.9rem, 1.1vw, 1rem)"
        />
      </Link>
    </li>
  );
};

/**
 * PersonHero — portrait fading into the page beside the name, with the films
 * they're best known for as a row of title logos.
 *
 * `seen` — { watched, total } for signed-in members, else null
 */
const PersonHero = ({ person, roleLabel, knownFor, seen }) => {
  const words = person.name.split(" ");
  const longestWord = Math.max(...words.map((word) => word.length));
  const born = formatDate(person.birthday);
  const died = formatDate(person.deathday);
  const facts = [
    roleLabel,
    born && died ? `${born} to ${died}` : born && `Born ${born}`,
    person.place_of_birth,
  ].filter(Boolean);

  return (
    <>
      <Pinned>
        <section className="person-hero text-white">
          {person.profile_path && (
            <img
              src={profileUrl(person.profile_path, "h632")}
              srcSet={`${profileUrl(person.profile_path, "h632")} 421w, ${profileUrl(person.profile_path, "original")} 1400w`}
              sizes="(max-width: 47.99rem) 100vw, 30rem"
              alt=""
              {...{ fetchpriority: "high" }}
              className="person-portrait"
            />
          )}
          <div className="page-container" style={{ paddingTop: "5rem", paddingBottom: "clamp(1.25rem, 2.4vw, 2rem)" }}>
            <div className="person-identity grid" style={{ gap: "clamp(0.75rem, 1.2vw, 1rem)" }}>
              <h1 className="person-name font-wordmark font-black uppercase" style={{ "--longest-word": Math.max(longestWord, 6) }}>
                {person.name}
              </h1>
              <ul className="flex flex-wrap font-body font-medium text-white" style={{ gap: "0.25rem 1.2rem", fontSize: "0.85rem", listStyle: "none" }}>
                {facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
              {person.biography && <Biography text={person.biography} />}
              {seen && seen.total > 0 && (
                <div style={{ maxWidth: "26rem" }}>
                  <p className="font-body font-semibold" style={{ fontSize: "0.9rem", marginBottom: "0.45rem" }}>
                    You’ve seen {seen.watched} of {seen.total} films
                  </p>
                  <div className="overflow-hidden rounded-full bg-white/10" style={{ height: "0.375rem" }} aria-hidden>
                    <div className="h-full rounded-full bg-gold" style={{ width: `${(seen.watched / seen.total) * 100}%` }} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </Pinned>

      {knownFor.length > 0 && (
        <section className="page-container" aria-label="Best known for" style={{ paddingBottom: "clamp(1.5rem, 2.6vw, 2.25rem)" }}>
          <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6" style={{ gap: "0.75rem clamp(1.25rem, 2.6vw, 2.5rem)", listStyle: "none" }}>
            {knownFor.map((film) => (
              <KnownForLogo key={film.id} film={film} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
};

export default PersonHero;
