// The visitor's country: which streaming services, release dates and
// certificates the site shows. Their last choice, else a guess. Chosen in the
// footer, the film page or Profile; signed-in members also keep it on their
// profile (see RegionSync), so it follows them between devices.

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

/* True once the visitor has picked a region themselves on this device. */
export const hasChosenRegion = () => savedRegion() != null;

/* ── The current region, shared by every component ─────────────────────
   A tiny store rather than a context, so plain functions (endpoints.js) can
   read it too. Components subscribe with useRegion(). */
let current = null;
const listeners = new Set();

export const getRegion = () => (current ??= preferredRegion());

export const isRegionCode = (code) => typeof code === "string" && /^[A-Z]{2}$/.test(code);

/* remember: store it as this device's choice (false when adopting the
   region saved on the member's profile, so a later sign-out keeps the guess). */
export const setRegion = (code, { remember = true } = {}) => {
  if (!isRegionCode(code) || code === getRegion()) return;
  current = code;
  if (remember) {
    try {
      localStorage.setItem(REGION_KEY, code);
    } catch {
      /* private browsing: the choice lasts until the tab closes */
    }
  }
  listeners.forEach((listener) => listener());
};

export const subscribeRegion = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

