import { useMemo } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import useSWR from "swr";

import FilmListLayout from "@/components/layout/FilmListLayout";
import { fetcher } from "@/lib/api/fetcher";
import { nameOf } from "@/lib/utils/region";
import { useRegion } from "@/hooks/useRegion";
import { tmdbImage } from "@/lib/utils/tmdbImage";

/** New films on one streaming service in one country, newest first. ?region= picks the country. */
const StreamingServicePage = () => {
  const { providerId } = useParams();
  const [params] = useSearchParams();
  const yourRegion = useRegion();
  const region = params.get("region") || yourRegion;
  const today = new Date().toISOString().slice(0, 10);
  const { data } = useSWR(`/watch/providers/movie?watch_region=${region}`, fetcher);
  const service = useMemo(() => data?.results?.find((item) => String(item.provider_id) === providerId), [data, providerId]);
  const name = service?.provider_name ?? "this service";

  return (
    <FilmListLayout
      title={`New on ${service?.provider_name ?? "streaming"}`}
      note={`The latest films to arrive on ${name} in ${nameOf(region)}, newest first.`}
      seo={{ title: `New on ${name}`, path: `/streaming/${providerId}?region=${region}` }}
      before={
        service?.logo_path && (
          <img src={tmdbImage("w154", service.logo_path)} alt="" className="rounded-xl" style={{ width: "3.5rem", height: "3.5rem", marginBottom: "1rem", boxShadow: "0 12px 30px rgba(0,0,0,0.5)" }} />
        )
      }
      endpoint={(page) =>
        `/discover/movie?with_watch_providers=${providerId}&watch_region=${region}&with_watch_monetization_types=flatrate` +
        `&sort_by=primary_release_date.desc&primary_release_date.lte=${today}&vote_count.gte=5&page=${page}`
      }
      detailFor={(film) => film.release_date && `Released ${new Date(`${film.release_date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`}
      empty={`Nothing new on ${name} in ${nameOf(region)} yet.`}
    />
  );
};

export default StreamingServicePage;
