import { useMemo } from "react";
import useSWR from "swr";

import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { parallelFetcher } from "@/lib/api/fetcher";
import { posterUrl, profileUrl } from "@/lib/utils/tmdbImage";

const MIN_LENGTH = 2;
const DELAY_MS = 300;
const FILMS = 3;
const PEOPLE = 2;

const year = (date) => date?.slice(0, 4);

const asItem = (result, group) =>
  result.media_type === "person"
    ? {
        key: `person-${result.id}`,
        group,
        kind: "person",
        href: `/person/${result.id}`,
        title: result.name,
        detail: result.known_for_department,
        image: result.profile_path && profileUrl(result.profile_path, "w185"),
      }
    : {
        key: `film-${result.id}`,
        group,
        kind: "film",
        href: `/film/${result.id}`,
        title: result.title,
        detail: [year(result.release_date), result.vote_count > 0 && `★ ${result.vote_average.toFixed(1)}`].filter(Boolean).join(" · "),
        image: result.poster_path && posterUrl(result.poster_path, "w92"),
      };

/**
 * Best matches while someone types: a top result, then films, then people.
 * Waits for a pause in typing so each keystroke doesn't send a request.
 */
export function useSearchSuggestions(query) {
  const term = useDebouncedValue(query.trim(), DELAY_MS);
  const ready = term.length >= MIN_LENGTH;
  // Films and people are searched separately: TMDB's combined search ranks
  // obscure people above well-known films for short queries.
  const encoded = encodeURIComponent(term);
  const { data, isLoading } = useSWR(
    ready ? [`/search/movie?query=${encoded}&include_adult=false&page=1`, `/search/person?query=${encoded}&include_adult=false&page=1`] : null,
    parallelFetcher,
    { keepPreviousData: true }
  );

  const items = useMemo(() => {
    const films = (data?.[0]?.results ?? []).map((item) => ({ ...item, media_type: "movie" }));
    const people = (data?.[1]?.results ?? []).map((item) => ({ ...item, media_type: "person" }));
    if (!films.length && !people.length) return [];
    // The top result is whichever leading match more people look at.
    const top = !people.length || (films.length && films[0].popularity >= people[0].popularity) ? films[0] : people[0];
    return [
      asItem(top, "Top result"),
      ...films.filter((item) => item !== top).slice(0, FILMS).map((item) => asItem(item, "Films")),
      ...people.filter((item) => item !== top).slice(0, PEOPLE).map((item) => asItem(item, "People")),
    ];
  }, [data]);

  const total = (data?.[0]?.total_results ?? 0) + (data?.[1]?.total_results ?? 0);
  return { term, ready, items, total, isLoading: ready && isLoading && !data };
}
