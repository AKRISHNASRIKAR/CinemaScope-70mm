import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { useBackNavigation } from "@/hooks/useBackNavigation";

/**
 * BackButton — "← Back" in the navbar's frosted glass. It sits beside the
 * logo in the navbar on every page but home; pages without a navbar (sign
 * in) pass `floating` to pin it to the top left instead.
 */
const BackButton = ({ fallbackRoute = "/", floating = false, className = "" }) => {
  const { goBack } = useBackNavigation(fallbackRoute);

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Go back"
      className={`back-button group pointer-events-auto flex flex-shrink-0 items-center rounded-full border border-white/10 bg-black/45 font-body font-semibold text-white shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-colors duration-fast hover:bg-black/65 cursor-pointer focus-ring ${
        floating ? "fixed z-50" : ""
      } ${className}`}
      style={floating ? { top: "clamp(0.6rem, 1.4vw, 1rem)", left: "clamp(0.75rem, 2.4vw, 1.75rem)" } : undefined}
    >
      <ArrowBackRoundedIcon className="transition-transform duration-fast group-hover:-translate-x-0.5" sx={{ fontSize: "1.2rem" }} />
      <span className="back-button-label">Back</span>
    </button>
  );
};

export default BackButton;
