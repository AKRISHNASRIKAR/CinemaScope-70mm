import { Link } from "react-router-dom";
import useSWR from "swr";

import Band from "@/components/ui/Band";
import LazyImage from "@/components/ui/LazyImage";
import BandLink from "@/components/ui/BandLink";
import RowArrows from "@/components/ui/RowArrows";
import { useRowScroll } from "@/hooks/useRowScroll";
import { fetcher } from "@/lib/api/fetcher";
import { profileUrl } from "@/lib/utils/tmdbImage";

const knownFor = (person) => (person.known_for ?? []).map((item) => item.title || item.name).find(Boolean);

/** The people most looked up on TMDB right now, each with what they're known for. */
const PeopleInFocus = () => {
  const { data } = useSWR("/person/popular?page=1", fetcher, { suspense: true });
  const people = (data?.results ?? []).filter((person) => person.profile_path).slice(0, 14);
  const row = useRowScroll([people.length]);
  if (!people.length) return null;

  return (
    <Band id="people" tone="cream" title="People in focus" note="The people most looked up this week" action={<span className="flex items-center" style={{ gap: "0.75rem" }}><RowArrows row={row} label="people" tone="cream" /><BandLink to="/people" tone="cream" /></span>}>
      <ul ref={row.ref} className="people-row scrollbar-hide">
        {people.map((person) => (
          <li key={person.id}>
            <Link to={`/person/${person.id}`} className="group block rounded-card focus-ring">
              <span className="media-fill block rounded-card bg-black/10" style={{ aspectRatio: "39 / 50", boxShadow: "0 14px 32px rgba(0,0,0,0.14)" }}>
                <LazyImage
                  src={profileUrl(person.profile_path, "h632")}
                  alt=""
                  fallbackType="person"
                  className="h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-[1.04]"
                />
              </span>
              <span className="block truncate font-body font-semibold text-ink group-hover:text-gold-ink" style={{ fontSize: "0.9rem", marginTop: "0.65rem" }}>
                {person.name}
              </span>
              {knownFor(person) && (
                <span className="block truncate font-body text-ink-muted" style={{ fontSize: "0.78rem", marginTop: "0.1rem" }}>
                  {knownFor(person)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Band>
  );
};

export default PeopleInFocus;
