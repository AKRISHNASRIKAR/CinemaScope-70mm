import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

/** Back and forward buttons for a useRowScroll row. Hidden on phones, where rows are swiped. */
const RowArrows = ({ row, label, tone = "dark" }) => {
  if (!row.canScroll) return null;
  const isCream = tone === "cream";
  const style = `flex items-center justify-center rounded-full transition-colors duration-normal cursor-pointer disabled:cursor-default disabled:opacity-35 focus-ring ${
    isCream ? "bg-black/[0.06] text-ink enabled:hover:bg-black/[0.14]" : "bg-white/10 text-white enabled:hover:bg-white/20"
  }`;
  return (
    <span className="hidden sm:flex" style={{ gap: "0.5rem" }}>
      <button type="button" className={style} style={{ width: "2.25rem", height: "2.25rem" }} onClick={() => row.scroll(-1)} disabled={row.edges.start} aria-label={`Scroll ${label} back`}>
        <ChevronLeftIcon sx={{ fontSize: "1.35rem" }} />
      </button>
      <button type="button" className={style} style={{ width: "2.25rem", height: "2.25rem" }} onClick={() => row.scroll(1)} disabled={row.edges.end} aria-label={`Scroll ${label} forward`}>
        <ChevronRightIcon sx={{ fontSize: "1.35rem" }} />
      </button>
    </span>
  );
};

export default RowArrows;
