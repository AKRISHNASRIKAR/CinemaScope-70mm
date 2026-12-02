import FilmListLayout from "@/components/layout/FilmListLayout";

/** TMDB's weekly trending films: what most people are looking up right now. */
const TrendingPage = () => (
  <FilmListLayout
    title="Trending this week"
    note="The films most people are looking up this week."
    seo={{ path: "/trending" }}
    endpoint={(page) => `/trending/movie/week?page=${page}`}
  />
);

export default TrendingPage;
