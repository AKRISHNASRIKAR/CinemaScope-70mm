import { useMemo } from "react";
import useSWR from "swr";
import { KeyboardArrowDownIcon } from "@/components/ui/icons";

import { fetcher } from "@/lib/api/fetcher";
import { nameOf, setRegion } from "@/lib/utils/region";
import { useRegion } from "@/hooks/useRegion";
import { howToWatch, mergeProviders } from "@/lib/utils/providers";
import { tmdbImage } from "@/lib/utils/tmdbImage";

const MAX_PROVIDERS = 5;

const WhereToWatch = ({ filmId }) => {
  const { data } = useSWR(`/movie/${filmId}/watch/providers`, fetcher, { suspense: true });
  const region = useRegion();
  const regions = data?.results;

  const options = useMemo(
    () =>
      [...new Set([region, ...Object.keys(regions ?? {})])]
        .map((code) => ({ code, name: nameOf(code) }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [region, regions]
  );

  if (!regions || Object.keys(regions).length === 0) return null;

  const providers = mergeProviders(regions[region]);

  // Changes the region everywhere on the site, not just here.
  const choose = (event) => setRegion(event.target.value);

  return (
    <section aria-labelledby="where-to-watch" style={{ minWidth: "12rem" }}>
      <div className="flex items-center" style={{ gap: "0.35rem", marginBottom: "0.75rem" }}>
        <h2 id="where-to-watch" className="font-body font-semibold text-white" style={{ fontSize: "0.92rem" }}>
          Where to watch in
        </h2>
        <span className="relative inline-flex items-center">
          <select
            value={region}
            onChange={choose}
            aria-label="Region"
            className="cursor-pointer appearance-none rounded-sm bg-transparent font-body font-semibold text-white focus-ring"
            style={{ fontSize: "0.92rem", padding: "0.2rem 1.5rem 0.2rem 0", maxWidth: "11rem", textOverflow: "ellipsis" }}
          >
            {options.map(({ code, name }) => (
              <option key={code} value={code} className="bg-elevated text-white">
                {name}
              </option>
            ))}
          </select>
          <KeyboardArrowDownIcon
            aria-hidden
            className="pointer-events-none absolute right-0 text-white/75"
            style={{ fontSize: "1.2rem" }}
          />
        </span>
      </div>

      {providers.length > 0 ? (
        <ul className="grid" style={{ gap: "0.65rem", listStyle: "none" }}>
          {providers.slice(0, MAX_PROVIDERS).map((provider) => (
            <li key={provider.provider_id} className="flex items-center" style={{ gap: "0.8rem" }}>
              <img
                src={tmdbImage("w92", provider.logo_path)}
                alt=""
                loading="lazy"
                className="flex-shrink-0 object-cover"
                style={{ width: "2.25rem", height: "2.25rem", borderRadius: "0.5rem" }}
              />
              <span className="font-body" style={{ lineHeight: 1.35 }}>
                <span className="block font-medium text-white" style={{ fontSize: "0.88rem" }}>{provider.provider_name}</span>
                <span className="block text-white/75" style={{ fontSize: "0.8rem" }}>{howToWatch(provider.kinds)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-body text-white/75" style={{ fontSize: "0.95rem", maxWidth: "22ch" }}>
          Not on any service in {nameOf(region)} yet.
        </p>
      )}

      <p className="font-body text-white/60" style={{ fontSize: "0.8rem", marginTop: "0.75rem" }}>
        {regions[region]?.link && providers.length > 0 && (
          <>
            <a
              href={regions[region].link}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 transition-colors duration-fast hover:text-white"
            >
              All options
            </a>
            {". "}
          </>
        )}
        Data from JustWatch.
      </p>
    </section>
  );
};

export default WhereToWatch;
