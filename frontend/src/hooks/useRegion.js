import { useSyncExternalStore } from "react";
import useSWR from "swr";

import { fetcher } from "@/lib/api/fetcher";
import { getRegion, nameOf, subscribeRegion } from "@/lib/utils/region";

/* The current region code ("IN", "US", …); re-renders when it changes. */
export const useRegion = () => useSyncExternalStore(subscribeRegion, getRegion, getRegion);

/* Every country TMDB has streaming data for, by name. */
export const useRegionOptions = () => {
  const { data } = useSWR("/watch/providers/regions", fetcher, { revalidateIfStale: false });
  return (data?.results ?? [])
    .map((entry) => ({ code: entry.iso_3166_1, name: nameOf(entry.iso_3166_1) }))
    .sort((a, b) => a.name.localeCompare(b.name));
};
