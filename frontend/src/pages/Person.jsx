import { Suspense, useMemo } from "react";
import { useParams } from "react-router-dom";
import useSWR from "swr";

import Footer from "@/components/layout/Footer";
import CareerStrip from "@/components/sections/person/CareerStrip";
import Collaborators from "@/components/sections/person/Collaborators";
import Filmography from "@/components/sections/person/Filmography";
import PersonHero from "@/components/sections/person/PersonHero";
import SEO from "@/components/seo/SEO";
import BackButton from "@/components/ui/BackButton";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import PageAmbient from "@/components/ui/PageAmbient";
import { PersonHeroSkeleton } from "@/components/ui/Skeletons";
import { useSession } from "@/hooks/useSession";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { parallelFetcher } from "@/lib/api/fetcher";
import { bestKnown, buildFilmography } from "@/lib/utils/filmography";
import { backdropUrl, profileUrl } from "@/lib/utils/tmdbImage";

const KNOWN_FOR = 6;
const HISTORY_LIMIT = 100; // the API's page limit

const ROLE_NAMES = {
  Acting: "Actor",
  Directing: "Director",
  Writing: "Writer",
  Production: "Producer",
  Camera: "Cinematographer",
  Editing: "Editor",
  Sound: "Composer",
};

const PersonContent = ({ personId }) => {
  const { data } = useSWR([`/person/${personId}`, `/person/${personId}/movie_credits`], parallelFetcher, { suspense: true });
  const [person, credits] = data;
  const { isAuthenticated } = useSession();
  const { history } = useWatchHistory({ enabled: isAuthenticated, limit: HISTORY_LIMIT });

  const tabs = useMemo(() => buildFilmography(credits, person.known_for_department), [credits, person.known_for_department]);
  const mainFilms = useMemo(() => tabs.find((tab) => tab.key === person.known_for_department)?.films ?? tabs[0]?.films ?? [], [tabs, person.known_for_department]);
  const knownFor = useMemo(() => bestKnown(mainFilms, KNOWN_FOR), [mainFilms]);
  const watched = useMemo(() => (isAuthenticated ? new Set(history.map((item) => item.tmdb_id)) : null), [isAuthenticated, history]);

  const portrait = profileUrl(person.profile_path, "h632") ?? "/fallback-image.jpg";
  const description = person.biography || `${person.name} biography, known films, and credits on CinemaScope.`;

  return (
    <>
      <SEO
        title={person.name}
        description={description}
        image={portrait}
        canonicalPath={`/person/${person.id}`}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: person.name,
          description,
          image: portrait,
          birthDate: person.birthday || undefined,
          deathDate: person.deathday || undefined,
          birthPlace: person.place_of_birth || undefined,
          jobTitle: person.known_for_department || undefined,
        }}
      />
      <PageAmbient src={backdropUrl(knownFor[0]?.backdrop_path, "w300")} />

      <PersonHero
        person={person}
        roleLabel={ROLE_NAMES[person.known_for_department] ?? person.known_for_department}
        knownFor={knownFor}
        seen={watched && { watched: mainFilms.filter((film) => watched.has(film.id)).length, total: mainFilms.length }}
      />

      <ErrorBoundary>
        <Collaborators person={person} films={mainFilms} />
      </ErrorBoundary>

      <div style={{ paddingTop: "clamp(1.5rem, 2.6vw, 2.25rem)" }}>
        <CareerStrip films={mainFilms} />
      </div>

      {tabs.length > 0 ? (
        <Filmography tabs={tabs} watched={watched} />
      ) : (
        <p className="page-container font-body text-white/85" style={{ paddingBottom: "4rem" }}>
          No film credits listed for {person.name} yet.
        </p>
      )}
    </>
  );
};

const Person = () => {
  const { person_id } = useParams();

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip text-white">
      <BackButton
        fallbackRoute="/"
        className="h-10 w-10 rounded-full border border-white/10 bg-black/35 backdrop-blur-md hover:bg-black/55"
      />
      <div className="flex-1">
        <ErrorBoundary key={person_id}>
          <Suspense fallback={<PersonHeroSkeleton />}>
            <PersonContent personId={person_id} />
          </Suspense>
        </ErrorBoundary>
      </div>
      <Footer />
    </div>
  );
};

export default Person;
