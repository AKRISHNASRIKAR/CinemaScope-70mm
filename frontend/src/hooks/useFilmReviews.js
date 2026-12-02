// Members' written reviews of a film, and saving your own. Reading requires a
// session: the Edge Function doesn't serve reviews to signed-out visitors.

import useSWR, { mutate as globalMutate } from "swr";
import { apiFetch } from "@/lib/api/userApi";
import { supabase } from "@/lib/supabase";

export function useFilmReviews(tmdbId, { enabled = true } = {}) {
  const key = enabled && supabase && tmdbId ? `/reviews?tmdb_id=${tmdbId}` : null;
  const { data, error, isLoading, mutate } = useSWR(key, apiFetch, { revalidateOnFocus: false });

  const saveReview = async ({ title, rating, body }) => {
    await apiFetch("/reviews", {
      method: "POST",
      body: JSON.stringify({ tmdb_id: tmdbId, title, rating, body }),
    });
    // The rating card reads the same row through the summary endpoint.
    await Promise.all([mutate(), globalMutate(`/reviews/summary?tmdb_id=${tmdbId}`)]);
  };

  return { reviews: data?.data ?? [], error, isLoading, saveReview };
}
