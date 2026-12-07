// The visitor's last few searches, on this device only (search page chips).

const KEY = "cs_recent_searches";
const MAX = 6;
const MAX_LENGTH = 80;

export function recentSearches() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter((term) => typeof term === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

const save = (list) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable: nothing is remembered */
  }
  return list;
};

const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/* Newest first; searching again moves a term to the front. Returns the list. */
export function rememberSearch(term) {
  const clean = term.trim().slice(0, MAX_LENGTH);
  if (clean.length < 2) return recentSearches();
  return save([clean, ...recentSearches().filter((item) => !same(item, clean))].slice(0, MAX));
}

export const forgetSearch = (term) => save(recentSearches().filter((item) => !same(item, term)));
