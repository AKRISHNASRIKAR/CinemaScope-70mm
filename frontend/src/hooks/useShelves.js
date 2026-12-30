// A member's diary, liked films and lists (migration 0013), read straight from
// their tables: row-level security shows the owner everything, and anyone a
// public profile's diary, likes and public lists. Filled by the import.

import useSWR from 'swr';
import { supabase } from '@/lib/supabase';

/* PostgREST returns at most 1,000 rows a request: read in pages. */
const PAGE = 1000;
async function readAll(build) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

const options = { revalidateOnFocus: false };

/** Every diary entry, newest viewing first. */
export function useDiary(userId, { enabled = true } = {}) {
  const { data, error, isLoading } = useSWR(
    enabled && supabase && userId ? ['diary', userId] : null,
    () =>
      readAll(() =>
        supabase
          .from('diary_entries')
          .select('id, tmdb_id, title, poster_path, watched_on, rating, rewatch, tags')
          .eq('user_id', userId)
          .order('watched_on', { ascending: false })
          .order('id', { ascending: false }),
      ),
    options,
  );
  return { diary: data ?? [], error, isLoading };
}

/** Liked films, most recently liked first. */
export function useLikes(userId, { enabled = true } = {}) {
  const { data, error, isLoading } = useSWR(
    enabled && supabase && userId ? ['likes', userId] : null,
    () =>
      readAll(() =>
        supabase
          .from('film_likes')
          .select('tmdb_id, title, poster_path, liked_at')
          .eq('user_id', userId)
          .order('liked_at', { ascending: false }),
      ),
    options,
  );
  return { likes: data ?? [], error, isLoading };
}

/** Lists, newest first, each with its films in order: { ...list, films }. */
export function useLists(userId, { enabled = true } = {}) {
  const { data, error, isLoading } = useSWR(
    enabled && supabase && userId ? ['lists', userId] : null,
    async () => {
      const [lists, films] = await Promise.all([
        readAll(() =>
          supabase
            .from('lists')
            .select('id, name, description, is_public, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false }),
        ),
        readAll(() =>
          supabase
            .from('list_films')
            .select('list_id, tmdb_id, position, title, poster_path, note')
            .eq('user_id', userId)
            .order('position'),
        ),
      ]);
      const byList = new Map(lists.map((list) => [list.id, []]));
      for (const film of films) byList.get(film.list_id)?.push(film);
      return lists.map((list) => ({ ...list, films: byList.get(list.id) }));
    },
    options,
  );
  return { lists: data ?? [], error, isLoading };
}

/** One list and its films, for /lists/:id. Null when it's missing or not visible. */
export function useList(listId) {
  const { data, error, isLoading } = useSWR(
    supabase && listId ? ['list', listId] : null,
    async () => {
      const { data: list, error: listError } = await supabase
        .from('lists')
        .select(
          'id, user_id, name, description, is_public, created_at, profiles!inner(username, display_name)',
        )
        .eq('id', listId)
        .maybeSingle();
      if (listError) throw listError;
      if (!list) return null;
      const films = await readAll(() =>
        supabase
          .from('list_films')
          .select('tmdb_id, position, title, poster_path, note')
          .eq('list_id', listId)
          .order('position'),
      );
      return { ...list, films };
    },
    options,
  );
  return { list: data ?? null, error, isLoading };
}

/** How many films the member has marked watched, and those watched this year. */
export function useWatchedCounts(userId, { enabled = true } = {}) {
  const { data, isLoading } = useSWR(
    enabled && supabase && userId ? ['watched-counts', userId] : null,
    async () => {
      const yearStart = `${new Date().getFullYear()}-01-01T00:00:00Z`;
      const [{ count, error }, thisYear] = await Promise.all([
        supabase
          .from('watch_history')
          .select('tmdb_id', { count: 'exact', head: true })
          .eq('user_id', userId),
        readAll(() =>
          supabase
            .from('watch_history')
            .select('tmdb_id, title, poster_path, watched_at')
            .eq('user_id', userId)
            .gte('watched_at', yearStart)
            .order('watched_at', { ascending: false }),
        ),
      ]);
      if (error) throw error;
      return { total: count ?? 0, thisYear };
    },
    options,
  );
  return { total: data?.total ?? null, thisYear: data?.thisYear ?? [], isLoading };
}
