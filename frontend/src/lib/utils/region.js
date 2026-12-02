// The visitor's country for where-to-watch data: their last choice, else a
// guess. Shared by the film page and the home page's streaming section.

export const REGION_KEY = "cs_watch_region";
const FALLBACK_REGION = "US";

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
export const nameOf = (code) => {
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
export const preferredRegion = () =>
  savedRegion() ??
  REGION_BY_TIME_ZONE[Intl.DateTimeFormat().resolvedOptions().timeZone] ??
  new Intl.Locale(navigator.language).region ??
  FALLBACK_REGION;

