// The holiday dressing: Santa hat on the logo, snow and lights on the search
// bars, falling snow (components/festive). On from 1 December to 6 January.
//
// Preview it any time with ?festive=on (or hide it with ?festive=off); the
// choice lasts until the tab closes. Visitors can turn the falling snow off
// in the footer; that's remembered on the device.

const SNOW_KEY = "cs_snow";
const PREVIEW_KEY = "cs_festive_preview";

/* 1 December to 6 January (Epiphany), by the visitor's own calendar. */
export const inFestiveSeason = (date = new Date()) =>
  date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);

const storage = (kind) => {
  try {
    return kind === "session" ? sessionStorage : localStorage;
  } catch {
    return null;
  }
};

const preview = () => {
  const asked = new URLSearchParams(window.location.search).get("festive");
  if (asked === "on" || asked === "off") storage("session")?.setItem(PREVIEW_KEY, asked);
  return storage("session")?.getItem(PREVIEW_KEY);
};

let festive = null;
export const isFestive = () => {
  if (festive == null) {
    const asked = preview();
    festive = asked ? asked === "on" : inFestiveSeason();
  }
  return festive;
};

/* ── Falling snow on or off: a tiny store, like lib/utils/region.js ───── */
let snow = null;
const listeners = new Set();

export const getSnow = () => (snow ??= storage("local")?.getItem(SNOW_KEY) !== "off");

export const setSnow = (on) => {
  snow = Boolean(on);
  try {
    if (snow) localStorage.removeItem(SNOW_KEY);
    else localStorage.setItem(SNOW_KEY, "off");
  } catch {
    /* private browsing: lasts until the tab closes */
  }
  listeners.forEach((listener) => listener());
};

export const subscribeSnow = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
