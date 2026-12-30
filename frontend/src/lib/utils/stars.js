// Ratings are stored 1–10, in half stars.
const STEPS = ['½', '1', '1½', '2', '2½', '3', '3½', '4', '4½', '5'];

/** "★★★½" for 7. */
export const stars = (rating) => '★'.repeat(Math.floor(rating / 2)) + (rating % 2 ? '½' : '');

/** "3½" for 7, for labels like "3½ stars". */
export const starCount = (rating) => STEPS[rating - 1];

export const STAR_STEPS = STEPS;
