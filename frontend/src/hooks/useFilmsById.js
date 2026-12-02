// TMDB details for a list of film ids, in one SWR entry. For lists that only
// store an id, title and poster (watchlist, reviews) but need dates or stills.

import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";

export function useFilmsById(ids) {
  const key = ids.length ? ["films-by-id", ...ids] : null;
  const { data, isLoading } = useSWR(
    key,
    () => Promise.all(ids.map((id) => fetcher(`/movie/${id}`).catch(() => null))),
    { revalidateOnFocus: false }
  );
  return { films: (data ?? []).filter(Boolean), isLoading };
}
