-- Public profiles at /u/:username, with a "favourite four".
--
-- Private by default: nothing changes for anyone until they switch
-- is_public on in their profile. A public profile shows the profile itself,
-- the member's ratings and reviews, and the films they have watched. The
-- watchlist stays private either way.
--
-- favourite_film_ids holds up to four TMDB ids, in the order they are shown.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS favorite_film_ids integer[] NOT NULL DEFAULT '{}';

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_favorites_max_four CHECK (cardinality(favorite_film_ids) <= 4),
  ADD CONSTRAINT profiles_username_format CHECK (username ~ '^[a-z0-9_]{3,30}$'),
  ADD CONSTRAINT profiles_display_name_length CHECK (display_name IS NULL OR char_length(display_name) <= 60),
  ADD CONSTRAINT profiles_bio_length CHECK (bio IS NULL OR char_length(bio) <= 300),
  ADD CONSTRAINT profiles_region_format CHECK (region ~ '^[A-Z]{2}$');

-- Signed-out visitors can read public profiles. (Signed-in members can
-- already read every profile, for review attribution.)
CREATE POLICY profiles_select_public
  ON public.profiles FOR SELECT
  TO anon
  USING (is_public);

-- Anyone can read the reviews and watched films of a public profile.
CREATE POLICY reviews_select_public
  ON public.reviews FOR SELECT
  TO anon
  USING (EXISTS (
    SELECT 1 FROM public.profiles AS p
    WHERE p.id = reviews.user_id AND p.is_public
  ));

CREATE POLICY watch_history_select_public
  ON public.watch_history FOR SELECT
  TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles AS p
    WHERE p.id = watch_history.user_id AND p.is_public
  ));
