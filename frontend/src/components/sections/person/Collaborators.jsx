import useSWR from "swr";
import PeopleWall from "@/components/ui/PeopleWall";
import { PeopleWallSkeleton } from "@/components/ui/Skeletons";
import { useInView } from "@/hooks/useInView";
import { fetcher } from "@/lib/api/fetcher";
import { bestKnown, collaborators } from "@/lib/utils/filmography";

/* Each film is one small, edge-cached request; its best-known films say
   enough about who someone works with. */
const FILMS_READ = 20;
const SHOWN = 8;

const creditsFor = async (urls) => {
  const results = await Promise.allSettled(urls.map(fetcher));
  return results.filter((result) => result.status === "fulfilled").map((result) => result.value);
};

const Collaborators = ({ person, films }) => {
  const [ref, inView] = useInView("600px");
  const urls = bestKnown(films, FILMS_READ).map((film) => `/movie/${film.id}/credits`);
  const { data, error } = useSWR(inView && urls.length > 1 ? urls : null, creditsFor);

  const people = data ? collaborators(data, person.id, SHOWN) : [];
  const empty = urls.length < 2 || error || (data && people.length < 3);

  return (
    <section ref={ref} className="page-container" aria-label={`The people ${person.name} has worked with most`}>
      {!empty && (
        <>
          {data ? <PeopleWall people={people} label="Frequent collaborators" /> : <PeopleWallSkeleton />}
          <p className="font-body text-white/75" style={{ fontSize: "0.85rem", paddingTop: "0.6rem" }}>
            The people {person.name} has worked with most
          </p>
        </>
      )}
    </section>
  );
};

export default Collaborators;
