-- Row-level security: who can see and change which rows.
--
-- RLS is the only thing between one member's data and another's (the app and
-- the import write to these tables directly), so every policy is tested here
-- as each role that can reach it.
--
--   A  public profile    (is_public = true)
--   B  private profile   the signed-in member in most tests
--   C  private profile   a stranger to B
--
-- Run:  npx supabase test db --workdir backend   (needs Docker)
-- Each file runs in a transaction that is rolled back, so nothing persists.

BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(31);

-- ── Fixtures (as the postgres owner, which bypasses RLS) ─────────────────
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@test.local', '{"name": "alice"}'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@test.local', '{"name": "bobby"}'),
  ('cccccccc-0000-0000-0000-000000000003', 'c@test.local', '{"name": "carol"}');

SELECT is(
  (SELECT count(*)::int FROM public.profiles WHERE id IN (
    'aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'cccccccc-0000-0000-0000-000000000003')),
  3, 'the sign-up trigger creates a profile for each new user');

UPDATE public.profiles SET is_public = true WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001';

INSERT INTO public.reviews (user_id, tmdb_id, title, rating) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 550, 'Fight Club', 9),
  ('bbbbbbbb-0000-0000-0000-000000000002', 550, 'Fight Club', 7),
  ('cccccccc-0000-0000-0000-000000000003', 550, 'Fight Club', 5);

INSERT INTO public.watch_history (user_id, tmdb_id, title) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 550, 'Fight Club'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 550, 'Fight Club'),
  ('cccccccc-0000-0000-0000-000000000003', 550, 'Fight Club');

INSERT INTO public.watchlist (user_id, tmdb_id, title) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 603, 'The Matrix'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 603, 'The Matrix'),
  ('cccccccc-0000-0000-0000-000000000003', 603, 'The Matrix');

-- Only our fixture rows count, whatever the seed file adds.
CREATE TEMP VIEW fixture_users(id) AS VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001'::uuid),
  ('bbbbbbbb-0000-0000-0000-000000000002'::uuid),
  ('cccccccc-0000-0000-0000-000000000003'::uuid);
GRANT SELECT ON fixture_users TO anon, authenticated;


-- ── Signed out (anon) ────────────────────────────────────────────────────
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role": "anon"}', true);

SELECT results_eq(
  $$ SELECT username FROM public.profiles WHERE id IN (SELECT id FROM fixture_users) $$,
  $$ VALUES ('alice'::text) $$,
  'anon sees the public profile only');

SELECT results_eq(
  $$ SELECT user_id FROM public.reviews WHERE user_id IN (SELECT id FROM fixture_users) $$,
  $$ VALUES ('aaaaaaaa-0000-0000-0000-000000000001'::uuid) $$,
  'anon sees reviews of the public profile only');

SELECT results_eq(
  $$ SELECT user_id FROM public.watch_history WHERE user_id IN (SELECT id FROM fixture_users) $$,
  $$ VALUES ('aaaaaaaa-0000-0000-0000-000000000001'::uuid) $$,
  'anon sees watched films of the public profile only');

SELECT is_empty(
  $$ SELECT 1 FROM public.watchlist WHERE user_id IN (SELECT id FROM fixture_users) $$,
  'anon sees no watchlist, not even a public profile''s');

SELECT throws_ok(
  $$ INSERT INTO public.reviews (user_id, tmdb_id, title, rating)
     VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 13, 'Forrest Gump', 1) $$,
  '42501', NULL, 'anon cannot write a review');

SELECT throws_ok(
  $$ INSERT INTO public.watchlist (user_id, tmdb_id, title)
     VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 13, 'Forrest Gump') $$,
  '42501', NULL, 'anon cannot add to a watchlist');

SELECT results_eq(
  $$ WITH changed AS (
       UPDATE public.profiles SET bio = 'hacked' WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001' RETURNING 1)
     SELECT count(*)::int FROM changed $$,
  $$ VALUES (0) $$,
  'anon cannot edit a public profile');

SELECT results_eq(
  $$ WITH gone AS (
       DELETE FROM public.watch_history WHERE user_id = 'aaaaaaaa-0000-0000-0000-000000000001' RETURNING 1)
     SELECT count(*)::int FROM gone $$,
  $$ VALUES (0) $$,
  'anon cannot delete a public profile''s watched films');

SELECT throws_ok(
  $$ SELECT * FROM public.film_rating_summary(550) $$,
  '42501', NULL, 'anon cannot call film_rating_summary');

RESET ROLE;


-- ── Signed in as B (private profile) ─────────────────────────────────────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub": "bbbbbbbb-0000-0000-0000-000000000002", "role": "authenticated"}', true);

SELECT is(auth.uid(), 'bbbbbbbb-0000-0000-0000-000000000002'::uuid, 'auth.uid() is B');

-- Watchlist: always private.
SELECT results_eq(
  $$ SELECT user_id FROM public.watchlist WHERE user_id IN (SELECT id FROM fixture_users) $$,
  $$ VALUES ('bbbbbbbb-0000-0000-0000-000000000002'::uuid) $$,
  'B sees only their own watchlist, not even the public profile''s');

-- Watched films: own, plus public profiles'.
SELECT results_eq(
  $$ SELECT user_id FROM public.watch_history WHERE user_id IN (SELECT id FROM fixture_users) ORDER BY user_id $$,
  $$ VALUES ('aaaaaaaa-0000-0000-0000-000000000001'::uuid), ('bbbbbbbb-0000-0000-0000-000000000002'::uuid) $$,
  'B sees their own watched films and the public profile''s, never C''s');

-- By design (migration 0005): signed-in members read every review, for film
-- pages and attribution, and every profile row. If private profiles should
-- also hide reviews from members, change the policy and this test together.
SELECT is(
  (SELECT count(*)::int FROM public.reviews WHERE user_id IN (SELECT id FROM fixture_users)),
  3, 'B reads every review (by design: reviews are shown on film pages)');

SELECT is(
  (SELECT count(*)::int FROM public.profiles WHERE id IN (SELECT id FROM fixture_users)),
  3, 'B reads every profile row (by design: review attribution)');

-- Writing their own rows works.
SELECT lives_ok(
  $$ INSERT INTO public.watchlist (user_id, tmdb_id, title)
     VALUES ('bbbbbbbb-0000-0000-0000-000000000002', 13, 'Forrest Gump') $$,
  'B can add to their own watchlist');

SELECT lives_ok(
  $$ UPDATE public.reviews SET rating = 8 WHERE user_id = 'bbbbbbbb-0000-0000-0000-000000000002' AND tmdb_id = 550 $$,
  'B can edit their own review');

SELECT lives_ok(
  $$ UPDATE public.profiles SET bio = 'Mostly westerns.' WHERE id = 'bbbbbbbb-0000-0000-0000-000000000002' $$,
  'B can edit their own profile');

-- Writing as someone else fails.
SELECT throws_ok(
  $$ INSERT INTO public.reviews (user_id, tmdb_id, title, rating)
     VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 13, 'Forrest Gump', 1) $$,
  '42501', NULL, 'B cannot write a review as A');

SELECT throws_ok(
  $$ INSERT INTO public.watch_history (user_id, tmdb_id, title)
     VALUES ('cccccccc-0000-0000-0000-000000000003', 13, 'Forrest Gump') $$,
  '42501', NULL, 'B cannot add to C''s watched films');

SELECT throws_ok(
  $$ UPDATE public.reviews SET user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
     WHERE user_id = 'bbbbbbbb-0000-0000-0000-000000000002' AND tmdb_id = 550 $$,
  '42501', NULL, 'B cannot hand their review over to A');

SELECT results_eq(
  $$ WITH changed AS (
       UPDATE public.reviews SET rating = 1 WHERE user_id = 'aaaaaaaa-0000-0000-0000-000000000001' RETURNING 1)
     SELECT count(*)::int FROM changed $$,
  $$ VALUES (0) $$,
  'B cannot edit A''s review, though they can read it');

SELECT results_eq(
  $$ WITH gone AS (
       DELETE FROM public.reviews WHERE user_id = 'cccccccc-0000-0000-0000-000000000003' RETURNING 1)
     SELECT count(*)::int FROM gone $$,
  $$ VALUES (0) $$,
  'B cannot delete C''s review');

SELECT results_eq(
  $$ WITH gone AS (
       DELETE FROM public.watch_history WHERE user_id = 'aaaaaaaa-0000-0000-0000-000000000001' RETURNING 1)
     SELECT count(*)::int FROM gone $$,
  $$ VALUES (0) $$,
  'B cannot delete the public profile''s watched films, though they can read them');

SELECT results_eq(
  $$ WITH changed AS (
       UPDATE public.profiles SET is_public = false WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001' RETURNING 1)
     SELECT count(*)::int FROM changed $$,
  $$ VALUES (0) $$,
  'B cannot change A''s profile');

SELECT throws_ok(
  $$ UPDATE public.profiles SET id = 'aaaaaaaa-0000-0000-0000-000000000001'
     WHERE id = 'bbbbbbbb-0000-0000-0000-000000000002' $$,
  NULL, NULL, 'B cannot take over A''s profile id');

SELECT throws_ok(
  $$ INSERT INTO public.profiles (id, username) VALUES ('dddddddd-0000-0000-0000-000000000004', 'sneaky') $$,
  '42501', NULL, 'B cannot create profiles (only the sign-up trigger does)');

SELECT lives_ok(
  $$ SELECT * FROM public.film_rating_summary(550) $$,
  'B can call film_rating_summary');

SELECT throws_ok(
  $$ SELECT public.handle_new_user() $$,
  '42501', NULL, 'B cannot call the sign-up trigger function directly');

RESET ROLE;


-- ── Signed in as C: B's private data stays hidden from another member ─────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub": "cccccccc-0000-0000-0000-000000000003", "role": "authenticated"}', true);

SELECT results_eq(
  $$ SELECT user_id FROM public.watch_history WHERE user_id IN (SELECT id FROM fixture_users) ORDER BY user_id $$,
  $$ VALUES ('aaaaaaaa-0000-0000-0000-000000000001'::uuid), ('cccccccc-0000-0000-0000-000000000003'::uuid) $$,
  'C sees their own watched films and the public profile''s, never B''s');

SELECT results_eq(
  $$ SELECT tmdb_id FROM public.watchlist WHERE user_id IN (SELECT id FROM fixture_users) $$,
  $$ VALUES (603) $$,
  'C sees only their own watchlist (B''s new entry is invisible)');

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
