import FilmListLayout from "@/components/layout/FilmListLayout";
import { iso, releasesBetween } from "@/lib/api/endpoints";

const MONTHS_AHEAD = 6;

const opens = (date) =>
  `Opens ${new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}`;

/** Every film opening in US cinemas over the next six months, most anticipated first. */
const ComingSoonPage = () => {
  const end = new Date();
  end.setMonth(end.getMonth() + MONTHS_AHEAD);
  return (
    <FilmListLayout
      title="Coming soon"
      note="Opening in cinemas over the next six months, most anticipated first."
      seo={{ path: "/coming-soon" }}
      endpoint={(page) => releasesBetween(iso(new Date()), iso(end), page)}
      detailFor={(film) => opens(film.release_date)}
    />
  );
};

export default ComingSoonPage;
