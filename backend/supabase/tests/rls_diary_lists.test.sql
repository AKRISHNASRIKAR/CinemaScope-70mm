-- Row-level security for the diary, liked films and lists (migration 0013).
--
--   A  public profile, with one public and one private list
--   B  private profile   the signed-in member in most tests
--   C  private profile   a stranger to B
--
-- Run:  npx supabase test db --workdir backend   (needs Docker)

BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(14);

-- ── Fixtures (as the postgres owner, which bypasses RLS) ─────────────────
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@test.local', '{"name": "alice"}'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@test.local', '{"name": "bobby"}'),
  ('cccccccc-0000-0000-0000-000000000003', 'c@test.local', '{"name": "carol"}');
UPDATE public.profiles SET is_public = true WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001';

INSERT INTO public.diary_entries (user_id, tmdb_id, title, watched_on, source_key) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 550, 'Fight Club', '2024-01-01', 'https://boxd.it/a'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 550, 'Fight Club', '2024-01-01', 'https://boxd.it/b'),
  ('cccccccc-0000-0000-0000-000000000003', 550, 'Fight Club', '2024-01-01', 'https://boxd.it/c');

INSERT INTO public.film_likes (user_id, tmdb_id, title) VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', 550, 'Fight Club'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 550, 'Fight Club'),
  ('cccccccc-0000-0000-0000-000000000003', 550, 'Fight Club');

INSERT INTO public.lists (id, user_id, name, is_public) OVERRIDING SYSTEM VALUE VALUES
  (9001, 'aaaaaaaa-0000-0000-0000-000000000001', 'A public', true),
  (9002, 'aaaaaaaa-0000-0000-0000-000000000001', 'A private', false),
  (9003, 'bbbbbbbb-0000-0000-0000-000000000002', 'B list', true),
  (9004, 'cccccccc-0000-0000-0000-000000000003', 'C list', true);

INSERT INTO public.list_films (list_id, user_id, tmdb_id, position, title) VALUES
  (9001, 'aaaaaaaa-0000-0000-0000-000000000001', 550, 1, 'Fight Club'),
  (9002, 'aaaaaaaa-0000-0000-0000-000000000001', 550, 1, 'Fight Club'),
  (9003, 'bbbbbbbb-0000-0000-0000-000000000002', 550, 1, 'Fight Club'),
  (9004, 'cccccccc-0000-0000-0000-000000000003', 550, 1, 'Fight Club');

CREATE TEMP VIEW fixture_users(id) AS VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001'::uuid),
  ('bbbbbbbb-0000-0000-0000-000000000002'::uuid),
  ('cccccccc-0000-0000-0000-000000000003'::uuid);
GRANT SELECT ON fixture_users TO anon, authenticated;


-- ── Signed out ───────────────────────────────────────────────────────────
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role": "anon"}', true);

SELECT results_eq(
  $$ SELECT user_id FROM public.diary_entries WHERE user_id IN (SELECT id FROM fixture_users) $$,
  $$ VALUES ('aaaaaaaa-0000-0000-0000-000000000001'::uuid) $$,
  'signed out, only the public profile''s diary is visible');

SELECT results_eq(
  $$ SELECT user_id FROM public.film_likes WHERE user_id IN (SELECT id FROM fixture_users) $$,
  $$ VALUES ('aaaaaaaa-0000-0000-0000-000000000001'::uuid) $$,
  'signed out, only the public profile''s likes are visible');

SELECT results_eq(
  $$ SELECT id FROM public.lists WHERE user_id IN (SELECT id FROM fixture_users) $$,
  $$ VALUES (9001::bigint) $$,
  'signed out, only a public list on a public profile is visible');

SELECT results_eq(
  $$ SELECT list_id FROM public.list_films WHERE user_id IN (SELECT id FROM fixture_users) $$,
  $$ VALUES (9001::bigint) $$,
  'signed out, only that list''s films are visible');

SELECT throws_ok(
  $$ INSERT INTO public.film_likes (user_id, tmdb_id, title) VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 603, 'The Matrix') $$,
  '42501', NULL, 'signed out, nothing can be liked');

RESET ROLE;


-- ── Signed in as B (private profile) ─────────────────────────────────────
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub": "bbbbbbbb-0000-0000-0000-000000000002", "role": "authenticated"}', true);

SELECT results_eq(
  $$ SELECT user_id FROM public.diary_entries WHERE user_id IN (SELECT id FROM fixture_users) ORDER BY user_id $$,
  $$ VALUES ('aaaaaaaa-0000-0000-0000-000000000001'::uuid), ('bbbbbbbb-0000-0000-0000-000000000002'::uuid) $$,
  'B sees their own diary and the public profile''s, never C''s');

SELECT results_eq(
  $$ SELECT id FROM public.lists WHERE user_id IN (SELECT id FROM fixture_users) ORDER BY id $$,
  $$ VALUES (9001::bigint), (9003::bigint) $$,
  'B sees their own list and A''s public one, not A''s private list or C''s');

SELECT lives_ok(
  $$ INSERT INTO public.diary_entries (user_id, tmdb_id, title, watched_on, rewatch) VALUES ('bbbbbbbb-0000-0000-0000-000000000002', 550, 'Fight Club', '2025-01-01', true) $$,
  'B can log a rewatch: a second entry for the same film');

SELECT throws_ok(
  $$ INSERT INTO public.diary_entries (user_id, tmdb_id, title, watched_on, source_key) VALUES ('bbbbbbbb-0000-0000-0000-000000000002', 550, 'Fight Club', '2025-01-01', 'https://boxd.it/b') $$,
  '23505', NULL, 'an imported diary entry is stored once, so a second import cannot copy it');

SELECT throws_ok(
  $$ INSERT INTO public.film_likes (user_id, tmdb_id, title) VALUES ('cccccccc-0000-0000-0000-000000000003', 603, 'The Matrix') $$,
  '42501', NULL, 'B cannot like a film as C');

SELECT throws_ok(
  $$ INSERT INTO public.list_films (list_id, user_id, tmdb_id, position, title) VALUES (9004, 'bbbbbbbb-0000-0000-0000-000000000002', 603, 2, 'The Matrix') $$,
  '42501', NULL, 'B cannot add a film to C''s list, even writing their own user id');

SELECT is_empty(
  $$ UPDATE public.lists SET name = 'mine now' WHERE id = 9004 RETURNING 1 $$,
  'B cannot rename C''s list');

SELECT is_empty(
  $$ DELETE FROM public.list_films WHERE list_id = 9001 RETURNING 1 $$,
  'B cannot take films off A''s public list');

SELECT throws_ok(
  $$ INSERT INTO public.diary_entries (user_id, tmdb_id, title, watched_on, rating) VALUES ('bbbbbbbb-0000-0000-0000-000000000002', 550, 'Fight Club', '2025-01-02', 11) $$,
  '23514', NULL, 'ratings stay between 1 and 10');

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
