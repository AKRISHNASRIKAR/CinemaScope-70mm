// The signed-in member's own ratings and reviews, newest first. Read straight
// from the reviews table: its row-level security lets signed-in members read
// reviews, and the reviews Edge Function only lists them per film.

import useSWR from "swr";
import { supabase } from "@/lib/supabase";

export function useMyReviews(userId, { enabled = true } = {}) {
  const key = enabled && supabase && userId ? ["my-reviews", userId] : null;
  const { data, error, isLoading } = useSWR(
    key,
    async () => {
      const { data: rows, error: dbError } = await supabase
        .from("reviews")
        .select("tmdb_id, title, rating, body, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });
      if (dbError) throw dbError;
      return rows;
    },
    { revalidateOnFocus: false }
  );

  return { reviews: data ?? [], error, isLoading };
}
