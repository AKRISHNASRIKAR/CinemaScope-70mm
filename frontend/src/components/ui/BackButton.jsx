import { ChevronLeftRoundedIcon } from "@/components/ui/icons";
import { useBackNavigation } from "@/hooks/useBackNavigation";

/**
 * BackButton — a small arrow at the front of the navbar's logo pill, on every
 * page but home. Goes back through history, or to `fallbackRoute` when the
 * page was opened directly.
 */
const BackButton = ({ fallbackRoute = "/", className = "" }) => {
  const { goBack } = useBackNavigation(fallbackRoute);

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Go back"
      title="Back"
      className={`back-button group flex flex-shrink-0 items-center justify-center rounded-full text-white transition-colors duration-fast hover:bg-white/12 hover:text-white cursor-pointer focus-ring ${className}`}
    >
      <ChevronLeftRoundedIcon className="transition-transform duration-fast group-hover:-translate-x-px" style={{ fontSize: "1.45rem" }} />
    </button>
  );
};

export default BackButton;
