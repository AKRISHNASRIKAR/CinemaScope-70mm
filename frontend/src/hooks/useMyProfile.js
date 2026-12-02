// The signed-in member's own profile row, read and written straight through
// Supabase (RLS: anyone signed in can read profiles, only you can update
// yours).

import useSWR from "swr";

import { supabase } from "@/lib/supabase";
import { useSession } from "@/hooks/useSession";

/* A "favourite four": the database allows at most this many. */
export const MAX_FAVOURITES = 4;

export const PROFILE_COLUMNS =
  "id, username, display_name, avatar_url, bio, region, is_public, favorite_film_ids, created_at";

const myProfileKey = (userId) => (userId ? ["my-profile", userId] : null);

const loadProfile = async ([, userId]) => {
  const { data, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", userId).maybeSingle();
  if (error) throw error;
  return data;
};

export function useMyProfile() {
  const { user } = useSession();
  const userId = supabase ? user?.id : null;
  const { data, error, isLoading, mutate } = useSWR(myProfileKey(userId), loadProfile, { revalidateOnFocus: false });

  /* Saves some columns, showing the change straight away. Throws (and puts the
     old values back) if the database refuses it, e.g. a bio over 300 characters. */
  const update = async (changes) => {
    if (!userId) throw new Error("Sign in first.");
    await mutate(
      async (current) => {
        const { data: row, error: saveError } = await supabase
          .from("profiles")
          .update(changes)
          .eq("id", userId)
          .select(PROFILE_COLUMNS)
          .single();
        if (saveError) throw saveError;
        return row ?? { ...current, ...changes };
      },
      { optimisticData: (current) => ({ ...current, ...changes }), rollbackOnError: true, revalidate: false }
    );
  };

  return { profile: data ?? null, error, isLoading: Boolean(userId) && isLoading, update };
}
