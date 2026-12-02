import { Link } from "react-router-dom";

/** "View all" beside a band's heading. */
const BandLink = ({ to, tone = "dark", children = "View all" }) => (
  <Link
    to={to}
    className={`band-link focus-ring ${tone === "cream" ? "bg-black/[0.06] text-ink hover:bg-black/[0.12]" : "bg-white/10 text-white hover:bg-white/20"}`}
  >
    {children}
  </Link>
);

export default BandLink;
