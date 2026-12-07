// The navbar's search icon on the search page puts the cursor back in the
// search bar instead of reloading the page (SearchPage listens).

const EVENT = "cs:focus-search";

export const focusSearch = () => window.dispatchEvent(new Event(EVENT));

export const onFocusSearch = (listener) => {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
};
