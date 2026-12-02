// TMDB genre ID → genre name mapping (source: /genre/movie/list endpoint)
export const GENRE_MAP = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

/* Hand-picked hero stills, by film id. These win over the daily AI choice.
   Paths are TMDB file paths: copy one from a still's image URL on TMDB. */
export const HERO_ART = {
  1417668: "/96JyuB6RInlm6IadPShO7k1wiPp.jpg", // Star Wars: Starfighter
  1260649: "/hjdvvXaS2IbRm5mhJWlG59wzaBt.jpg", // Jumanji: Open World
};
