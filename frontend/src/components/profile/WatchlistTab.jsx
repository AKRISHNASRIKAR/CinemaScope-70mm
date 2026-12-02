import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useSWR from "swr";

import RegionPicker from "@/components/ui/RegionPicker";
import { CloseRoundedIcon } from "@/components/ui/icons";
import { useFilmsById } from "@/hooks/useFilmsById";
import { useRegion } from "@/hooks/useRegion";
import { fetcher } from "@/lib/api/fetcher";
import { monthDay } from "@/lib/utils/formatDate";
import { howToWatch, mergeProviders } from "@/lib/utils/providers";
import { nameOf } from "@/lib/utils/region";
import { posterUrl, tmdbImage } from "@/lib/utils/tmdbImage";

const MAX_LOGOS = 4;
const SORTS = [
  { key: "added", label: "Recently added" },
  { key: "streaming", label: "Streaming first" },
  { key: "release", label: "Release date" },
];

const today = () => new Date().toISOString().slice(0, 10);

/* Services showing this film in the region, streaming first. SWR shares the
   request with the film page, and with the sort below. */
const useProviders = (filmId, region) => {
  const { data, isLoading } = useSWR(`/movie/${filmId}/watch/providers`, fetcher, { revalidateOnFocus: false });
  const regionData = data?.results?.[region];
  return { providers: mergeProviders(regionData), link: regionData?.link, isLoading };
};

const WhereRow = ({ filmId, region, released }) => {
  const { providers, link, isLoading } = useProviders(filmId, region);

  if (isLoading) return <span className="skeleton block rounded-md" style={{ width: "9rem", height: "2rem" }} aria-hidden />;
  if (!providers.length) {
    return (
      <p className="font-body text-white/55" style={{ fontSize: "0.82rem" }}>
        {released ? `Not streaming in ${nameOf(region)} yet` : "Not out yet"}
      </p>
    );
  }

  const streaming = providers.some((provider) => provider.kinds.includes("Stream"));
  return (
    <div className="flex flex-wrap items-center" style={{ gap: "0.5rem 0.75rem" }}>
      <ul className="flex items-center" style={{ gap: "0.4rem", listStyle: "none" }}>
        {providers.slice(0, MAX_LOGOS).map((provider) => (
          <li key={provider.provider_id}>
            <img
              src={tmdbImage("w92", provider.logo_path)}
              alt={`${provider.provider_name}: ${howToWatch(provider.kinds)}`}
              title={`${provider.provider_name}: ${howToWatch(provider.kinds)}`}
              loading="lazy"
              className="block object-cover"
              style={{ width: "2rem", height: "2rem", borderRadius: "0.45rem" }}
            />
          </li>
        ))}
        {providers.length > MAX_LOGOS && (
          <li className="font-body text-white/60" style={{ fontSize: "0.75rem" }} aria-label={`${providers.length - MAX_LOGOS} more services`}>
            +{providers.length - MAX_LOGOS}
          </li>
        )}
      </ul>
      <span className="font-body text-white/70" style={{ fontSize: "0.8rem" }}>
        {streaming ? `Streaming on ${providers.find((p) => p.kinds.includes("Stream")).provider_name}` : howToWatch(providers[0].kinds)}
        {link && (
          <>
            {" · "}
            <a href={link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
              All options
            </a>
          </>
        )}
      </span>
    </div>
  );
};

const statusOf = (film, now) => {
  if (!film?.release_date) return null;
  if (film.release_date > now) return `Opens ${monthDay(film.release_date)}`;
  const weeks = (Date.parse(now) - Date.parse(film.release_date)) / (7 * 864e5);
  return weeks < 8 ? "In theaters" : film.release_date.slice(0, 4);
};

/* Your watchlist with where each film is showing in your country. */
const WatchlistTab = ({ items, isLoading, onRemove }) => {
  const region = useRegion();
  const [sort, setSort] = useState("added");
  const ids = useMemo(() => items.map((item) => item.tmdb_id), [items]);
  const { films } = useFilmsById(ids);
  const details = useMemo(() => new Map(films.map((film) => [film.id, film])), [films]);
  const now = today();

  // "Streaming first" reads the same cached provider lists the rows use.
  const { data: providerLists } = useSWR(
    sort === "streaming" && ids.length ? ["providers-for", region, ...ids] : null,
    () => Promise.all(ids.map((id) => fetcher(`/movie/${id}/watch/providers`).catch(() => null))),
    { revalidateOnFocus: false }
  );

  const rows = useMemo(() => {
    const list = [...items];
    if (sort === "release") {
      list.sort((a, b) => (details.get(b.tmdb_id)?.release_date ?? "").localeCompare(details.get(a.tmdb_id)?.release_date ?? ""));
    } else if (sort === "streaming" && providerLists) {
      const streams = new Set(
        ids.filter((id, index) => (providerLists[index]?.results?.[region]?.flatrate ?? []).length > 0)
      );
      list.sort((a, b) => Number(streams.has(b.tmdb_id)) - Number(streams.has(a.tmdb_id)));
    }
    return list;
  }, [items, sort, details, providerLists, ids, region]);

  if (isLoading) {
    return (
      <div className="flex flex-col" style={{ gap: "1rem" }} aria-hidden>
        {[0, 1, 2].map((key) => (
          <div key={key} className="skeleton rounded-card" style={{ height: "6.5rem" }} />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <p className="font-body text-white/70" style={{ fontSize: "0.95rem" }}>
        Save films from their page with <strong className="text-white">Watchlist</strong>, and you&rsquo;ll see where to watch each one here.
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between" style={{ gap: "1rem", marginBottom: "1.5rem" }}>
        <div role="group" aria-label="Sort the watchlist" className="flex flex-wrap" style={{ gap: "0.4rem" }}>
          {SORTS.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={sort === option.key}
              onClick={() => setSort(option.key)}
              className={`rounded-full font-body font-medium transition-colors duration-fast cursor-pointer focus-ring ${
                sort === option.key ? "bg-white text-black" : "border border-white/15 text-white/80 hover:bg-white/10"
              }`}
              style={{ padding: "0.42rem 0.95rem", fontSize: "0.82rem" }}
            >
              {option.label}
            </button>
          ))}
        </div>
        <RegionPicker label="Where to watch in" />
      </div>

      <ul className="flex flex-col divide-y divide-white/10 border-y border-white/10" style={{ listStyle: "none" }}>
        {rows.map((item) => {
          const film = details.get(item.tmdb_id);
          const status = statusOf(film, now);
          const released = !film?.release_date || film.release_date <= now;
          return (
            <li key={item.tmdb_id} className="flex items-start" style={{ gap: "1rem", padding: "1rem 0" }}>
              <Link to={`/film/${item.tmdb_id}`} className="block flex-shrink-0 overflow-hidden rounded-sm bg-white/5 focus-ring" style={{ width: "3.6rem", aspectRatio: "2 / 3" }}>
                {item.poster_path && <img src={posterUrl(item.poster_path, "w154")} alt="" loading="lazy" className="h-full w-full object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <Link to={`/film/${item.tmdb_id}`} className="font-body font-semibold text-white hover:text-gold focus-ring rounded-sm" style={{ fontSize: "1rem" }}>
                  {item.title}
                </Link>
                <p className="font-body text-white/55" style={{ fontSize: "0.8rem", marginTop: "0.15rem" }}>
                  {[status, film?.runtime ? `${Math.floor(film.runtime / 60)}h ${film.runtime % 60}m` : null, `Added ${monthDay(item.added_at)}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <div style={{ marginTop: "0.6rem" }}>
                  <WhereRow filmId={item.tmdb_id} region={region} released={released} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRemove(item.tmdb_id)}
                aria-label={`Remove ${item.title} from your watchlist`}
                className="flex flex-shrink-0 items-center justify-center rounded-full text-white/55 transition-colors duration-fast hover:bg-white/10 hover:text-white cursor-pointer focus-ring"
                style={{ width: "2.25rem", height: "2.25rem" }}
              >
                <CloseRoundedIcon style={{ fontSize: "1.15rem" }} />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="font-body text-white/45" style={{ fontSize: "0.78rem", marginTop: "0.9rem" }}>
        Where to watch data from JustWatch, for {nameOf(region)}.
      </p>
    </div>
  );
};

export default WatchlistTab;
