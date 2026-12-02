/**
 * Date formatters for TMDB release dates (ISO "YYYY-MM-DD" strings).
 * Both return undefined for missing dates so they can be dropped straight
 * into optional props.
 */

/** "Jul 2010" — the standard film card subtitle. */
export const monthYear = (dateStr) =>
  dateStr
    ? new Date(dateStr).toLocaleDateString("en-US", { month: "short", year: "numeric" })
    : undefined;

/** "2010" */
export const year = (dateStr) => (dateStr ? dateStr.slice(0, 4) : undefined);

/* ISO dates are calendar days, so compare them as local days rather than as
   UTC midnights (which land on the previous day west of Greenwich). */
const localDay = (dateStr) => {
  // Timestamps (watched_at, updated_at) are read in the visitor's time zone.
  if (dateStr.length > 10) return new Date(dateStr);
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** "December 18", with the year when it isn't this one. */
export const monthDay = (dateStr) => {
  if (!dateStr) return undefined;
  const date = localDay(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    ...(date.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }),
  });
};
