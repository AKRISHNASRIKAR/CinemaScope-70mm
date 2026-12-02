// Title logo, textless poster and textless stills for a film, from one
// /images request. Never suspends: callers show fallbacks while this loads or
// if it fails.

import { useMemo } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { pickTextlessPoster, pickTitleLogo, textlessBackdrops } from "@/lib/utils/filmArt";

/**
 * Options:
 *   logoOnly — skip posters and stills (a third of the size); for lists
 *   enabled  — false holds the request back, e.g. until a card is near view
 */
export function useFilmImages(film, { logoOnly = false, enabled = true } = {}) {
  const language = film?.original_language;
  const languages = [...new Set(["en", language].filter(Boolean)), ...(logoOnly ? [] : ["null"])].join(",");
  const { data, error } = useSWR(
    enabled && film?.id ? `/movie/${film.id}/images?include_image_language=${languages}` : null,
    fetcher
  );

  return useMemo(
    () => ({
      isLoading: !data && !error,
      logo: data ? pickTitleLogo(data, language) : null,
      poster: data ? pickTextlessPoster(data) : null,
      backdrops: data ? textlessBackdrops(data) : [],
    }),
    [data, error, language]
  );
}
