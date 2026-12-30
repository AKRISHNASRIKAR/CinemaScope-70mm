-- Diary, liked films and lists: the parts of a Letterboxd export that had
-- nowhere to go. Filled by the import (/import) and shown on the profile.
--
-- diary_entries  one row per viewing, so a rewatch is a second row. Imported
--                entries keep their Letterboxd diary URI in source_key, which
--                makes a second import update them instead of adding copies.
-- film_likes     one row per liked film.
-- lists          a member's lists; imported ones keep their Letterboxd URL in
--                source_url for the same reason.
-- list_films     the films of a list, in order. user_id is the list owner's,
--                copied here so row-level security needs no join on reads.
--
-- Visibility follows the profile, like watch_history: the owner sees
-- everything; anyone sees a public profile's diary and likes, and its lists
-- that are themselves public.

-- ── diary_entries ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.diary_entries (
  id          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tmdb_id     integer     NOT NULL,
  title       text        NOT NULL CHECK (char_length(title) <= 500),
  poster_path text        CHECK (poster_path IS NULL OR char_length(poster_path) <= 200),
  watched_on  date        NOT NULL,
  rating      smallint    CHECK (rating IS NULL OR rating BETWEEN 1 AND 10),
  rewatch     boolean     NOT NULL DEFAULT false,
  tags        text[]      NOT NULL DEFAULT '{}' CHECK (cardinality(tags) <= 30),
  source_key  text        CHECK (source_key IS NULL OR char_length(source_key) <= 200),
  created_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT diary_entries_user_source_unique UNIQUE (user_id, source_key)
);

CREATE INDEX IF NOT EXISTS idx_diary_entries_user_watched
  ON public.diary_entries (user_id, watched_on DESC, id DESC);

-- ── film_likes ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.film_likes (
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tmdb_id     integer     NOT NULL,
  title       text        NOT NULL CHECK (char_length(title) <= 500),
  poster_path text        CHECK (poster_path IS NULL OR char_length(poster_path) <= 200),
  liked_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tmdb_id)
);

CREATE INDEX IF NOT EXISTS idx_film_likes_user_liked
  ON public.film_likes (user_id, liked_at DESC);

-- ── lists ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.lists (
  id          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  description text        CHECK (description IS NULL OR char_length(description) <= 2000),
  is_public   boolean     NOT NULL DEFAULT true,
  source_url  text        CHECK (source_url IS NULL OR char_length(source_url) <= 200),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lists_user_source_unique UNIQUE (user_id, source_url),
  -- A second key to profiles (which share auth.users' ids) lets PostgREST
  -- embed the owner's username in a list, as 0010 did for reviews.
  CONSTRAINT lists_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_lists_user_created
  ON public.lists (user_id, created_at DESC);

CREATE TRIGGER lists_set_updated_at
  BEFORE UPDATE ON public.lists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── list_films ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.list_films (
  list_id     bigint      NOT NULL REFERENCES public.lists(id) ON DELETE CASCADE,
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tmdb_id     integer     NOT NULL,
  position    integer     NOT NULL CHECK (position > 0),
  title       text        NOT NULL CHECK (char_length(title) <= 500),
  poster_path text        CHECK (poster_path IS NULL OR char_length(poster_path) <= 200),
  note        text        CHECK (note IS NULL OR char_length(note) <= 1000),
  PRIMARY KEY (list_id, tmdb_id)
);

CREATE INDEX IF NOT EXISTS idx_list_films_list_position
  ON public.list_films (list_id, position);
CREATE INDEX IF NOT EXISTS idx_list_films_user
  ON public.list_films (user_id);

-- ── Row-level security ───────────────────────────────────────────────────
ALTER TABLE public.diary_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.film_likes    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lists         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.list_films    ENABLE ROW LEVEL SECURITY;

-- The owner reads and writes their own rows.
CREATE POLICY diary_entries_own ON public.diary_entries
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY film_likes_own ON public.film_likes
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY lists_own ON public.lists
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- A film can only be put on a list its writer owns.
CREATE POLICY list_films_own ON public.list_films
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.lists AS l WHERE l.id = list_films.list_id AND l.user_id = (SELECT auth.uid()))
  );

-- Anyone reads a public profile's diary, likes and public lists.
CREATE POLICY diary_entries_select_public ON public.diary_entries
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles AS p WHERE p.id = diary_entries.user_id AND p.is_public));

CREATE POLICY film_likes_select_public ON public.film_likes
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles AS p WHERE p.id = film_likes.user_id AND p.is_public));

CREATE POLICY lists_select_public ON public.lists
  FOR SELECT TO anon, authenticated
  USING (is_public AND EXISTS (SELECT 1 FROM public.profiles AS p WHERE p.id = lists.user_id AND p.is_public));

CREATE POLICY list_films_select_public ON public.list_films
  FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.lists AS l
    JOIN public.profiles AS p ON p.id = l.user_id
    WHERE l.id = list_films.list_id AND l.is_public AND p.is_public
  ));
