import { GENRE_MAP } from "@/lib/constants";

/** Genres to browse, A to Z. TV Movie is left out. */
export const GENRES = Object.entries(GENRE_MAP)
  .filter(([id]) => id !== "10770")
  .map(([id, name]) => ({ id: Number(id), name }))
  .sort((a, b) => a.name.localeCompare(b.name));

/** One line about each genre. */
export const GENRE_BLURBS = {
  28: "Chases, fights and the people who run toward trouble.",
  12: "Long journeys, strange places and what people find there.",
  16: "Drawn, modelled and moved one frame at a time.",
  35: "Films made to make you laugh.",
  80: "Crimes, the people who commit them and the people who chase them.",
  99: "Real people, real events, as they happened.",
  18: "People under pressure, choices that cost something.",
  10751: "Films the whole family can watch together.",
  14: "Magic, myths and worlds that never were.",
  36: "The past, told through the people who lived it.",
  27: "Films made to frighten you.",
  10402: "Stories told through music and the people who make it.",
  9648: "Puzzles, secrets and somebody who wants the truth.",
  10749: "Falling in love, and everything that gets in the way.",
  878: "Science, the future and what they do to us.",
  53: "Suspense that keeps tightening until the end.",
  10752: "Soldiers, civilians and the wars that changed them.",
  37: "The frontier, the law and those who live outside it.",
};
