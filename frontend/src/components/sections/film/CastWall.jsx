import { useState } from "react";
import useSWR from "swr";
import PeopleWall from "@/components/ui/PeopleWall";
import { SectionAction } from "@/components/ui/PageSection";
import { fetcher } from "@/lib/api/fetcher";

const FIRST = 18;

const CastWall = ({ filmId }) => {
  const { data } = useSWR(`/movie/${filmId}/credits`, fetcher, { suspense: true });
  const [showAll, setShowAll] = useState(false);
  const cast = data?.cast ?? [];
  if (!cast.length) return null;

  const people = (showAll ? cast : cast.slice(0, FIRST)).map((member) => ({
    key: member.credit_id,
    id: member.id,
    name: member.name,
    detail: member.character,
    profile_path: member.profile_path,
  }));

  return (
    <section aria-label="Cast" className="page-container">
      <PeopleWall people={people} label="Cast" />
      {cast.length > FIRST && (
        <div className="flex justify-end" style={{ marginTop: "0.5rem" }}>
          <SectionAction onClick={() => setShowAll((value) => !value)} aria-expanded={showAll}>
            {showAll ? "Show fewer" : `All ${cast.length} cast members`}
          </SectionAction>
        </div>
      )}
    </section>
  );
};

export default CastWall;
