import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

/* TMDB serves at most 500 pages of any list. */
export const MAX_PAGES = 500;

/** 1 … 4 5 6 … 20: the first, the last, and the pages either side of this one. */
function pageList(page, total) {
  const pages = new Set([1, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1] > 1 ? ["gap" + n, n] : [n]));
}

/**
 * Pagination — numbered pages with previous and next.
 *   page, totalPages, onChange(page), tone "dark" | "cream", label
 */
const Pagination = ({ page, totalPages, onChange, tone = "dark", label = "Pages" }) => {
  const total = Math.min(totalPages, MAX_PAGES);
  if (total <= 1) return null;
  const isCream = tone === "cream";
  const base = "flex items-center justify-center rounded-full font-body transition-colors duration-fast cursor-pointer focus-ring disabled:cursor-default disabled:opacity-35";
  const idle = isCream ? "text-ink hover:bg-black/[0.07]" : "text-white hover:bg-white/10";
  const current = isCream ? "bg-ink font-semibold text-white" : "bg-white font-semibold text-black";
  const size = { minWidth: "2.4rem", height: "2.4rem", padding: "0 0.6rem", fontSize: "0.875rem" };

  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-center" style={{ gap: "0.3rem" }}>
      <button type="button" className={`${base} ${idle}`} style={size} onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <ChevronLeftRoundedIcon sx={{ fontSize: "1.3rem" }} />
      </button>
      {pageList(page, total).map((item) =>
        typeof item === "string" ? (
          <span key={item} aria-hidden className={isCream ? "text-ink-muted" : "text-white/50"} style={{ padding: "0 0.25rem" }}>
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            aria-label={`Page ${item}`}
            className={`${base} ${item === page ? current : idle}`}
            style={size}
          >
            {item}
          </button>
        )
      )}
      <button type="button" className={`${base} ${idle}`} style={size} onClick={() => onChange(page + 1)} disabled={page >= total} aria-label="Next page">
        <ChevronRightRoundedIcon sx={{ fontSize: "1.3rem" }} />
      </button>
    </nav>
  );
};

export default Pagination;
