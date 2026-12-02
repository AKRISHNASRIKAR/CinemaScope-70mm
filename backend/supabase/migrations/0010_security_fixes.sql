-- Security and correctness fixes from the December 2026 review.
--
-- 1. Reviews could not load: the reviews function embeds the reviewer's
--    profile (profiles(username, ...)), but reviews.user_id only referenced
--    auth.users, so PostgREST found no relationship and every request failed.
--    A second foreign key to profiles gives it one. Profiles share their id
--    with auth.users, so this adds no new constraint on real data.
--
-- 2. Supabase security advisor:
--    - pin search_path on the two trigger functions;
--    - handle_new_user is SECURITY DEFINER and was callable through
--      /rest/v1/rpc by anyone; trigger functions need no EXECUTE grant.
--
-- 3. Supabase performance advisor: auth.uid() in RLS policies is wrapped in
--    a sub-select so it runs once per query, not once per row.
--
-- 4. Length limits in the database, not only in the Edge Functions: the app
--    also writes some of these tables directly (ratings, imports).
--
-- Retiring the old tmdb_cache table is in 0012, kept apart because it
-- deletes data.

-- ── 1. reviews → profiles ─────────────────────────────────────────────────
ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- ── 2. Trigger functions ─────────────────────────────────────────────────
ALTER FUNCTION public.handle_new_user() SET search_path = '';
ALTER FUNCTION public.set_updated_at() SET search_path = '';
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- ── 3. RLS: evaluate auth.uid() once per query ───────────────────────────
ALTER POLICY profiles_update_own ON public.profiles
  USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));
ALTER POLICY watch_history_own ON public.watch_history
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY watchlist_own ON public.watchlist
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY reviews_insert_own ON public.reviews
  WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY reviews_update_own ON public.reviews
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
ALTER POLICY reviews_delete_own ON public.reviews
  USING (user_id = (SELECT auth.uid()));

-- ── 4. Length limits ─────────────────────────────────────────────────────
ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_title_length CHECK (char_length(title) <= 500),
  ADD CONSTRAINT reviews_body_length CHECK (body IS NULL OR char_length(body) <= 5000);

ALTER TABLE public.watch_history
  ADD CONSTRAINT watch_history_title_length CHECK (char_length(title) <= 500),
  ADD CONSTRAINT watch_history_poster_length CHECK (poster_path IS NULL OR char_length(poster_path) <= 200);

ALTER TABLE public.watchlist
  ADD CONSTRAINT watchlist_title_length CHECK (char_length(title) <= 500),
  ADD CONSTRAINT watchlist_poster_length CHECK (poster_path IS NULL OR char_length(poster_path) <= 200);
