import { useMemo, useState } from "react";
import useSWR from "swr";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";

import { fetcher } from "@/lib/api/fetcher";
import { tmdbImage } from "@/lib/utils/tmdbImage";

const REGION_KEY = "cs_watch_region";
const FALLBACK_REGION = "US";
const MAX_PROVIDERS = 5;

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const nameOf = (code) => {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
};

const savedRegion = () => {
  try {
    return localStorage.getItem(REGION_KEY);
  } catch {
    return null;
  }
};

/* Browsers often report en-US wherever they are, so the clock is the better
   hint for places where that's common. */
const REGION_BY_TIME_ZONE = {
  "Asia/Kolkata": "IN",
  "Asia/Calcutta": "IN",
  "Asia/Karachi": "PK",
  "Asia/Dhaka": "BD",
  "Asia/Dubai": "AE",
  "Asia/Singapore": "SG",
  "Asia/Manila": "PH",
  "Asia/Tokyo": "JP",
  "Asia/Seoul": "KR",
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Europe/London": "GB",
  "Europe/Paris": "FR",
  "Europe/Berlin": "DE",
  "Europe/Madrid": "ES",
  "Europe/Rome": "IT",
  "America/Sao_Paulo": "BR",
  "America/Mexico_City": "MX",
  "America/Toronto": "CA",
};

/* The visitor's last choice, else a guess from their clock, then language. */
const preferredRegion = () =>
  savedRegion() ??
  REGION_BY_TIME_ZONE[Intl.DateTimeFormat().resolvedOptions().timeZone] ??
  new Intl.Locale(navigator.language).region ??
  FALLBACK_REGION;

const howToWatch = (kinds) => {
  if (kinds.includes("Stream")) return "Stream";
  return kinds.length > 1 ? "Rent or buy" : kinds[0];
};

/** One row per service, however many ways it offers the film. */
const mergeProviders = (region) => {
  const byId = new Map();
  for (const [key, kind] of [["flatrate", "Stream"], ["free", "Free"], ["ads", "Free with ads"], ["rent", "Rent"], ["buy", "Buy"]]) {
    for (const provider of region?.[key] ?? []) {
      const entry = byId.get(provider.provider_id) ?? { ...provider, kinds: [] };
      entry.kinds.push(kind);
      byId.set(provider.provider_id, entry);
    }
  }
  return [...byId.values()];
};

const WhereToWatch = ({ filmId }) => {
  const { data } = useSWR(`/movie/${filmId}/watch/providers`, fetcher, { suspense: true });
  const [region, setRegion] = useState(preferredRegion);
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

  const choose = (event) => {
    setRegion(event.target.value);
    try {
      localStorage.setItem(REGION_KEY, event.target.value);
    } catch {
      /* private browsing: the choice just isn't remembered */
    }
  };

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
            sx={{ fontSize: "1.2rem" }}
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
