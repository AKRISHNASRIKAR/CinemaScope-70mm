import { KeyboardArrowDownIcon } from "@/components/ui/icons";
import { useRegion, useRegionOptions } from "@/hooks/useRegion";
import { nameOf, setRegion } from "@/lib/utils/region";

/* The country the whole site uses for streaming services, release dates and
   certificates. tone: "dark" on the site's dark bands, "light" on cream. */
const RegionPicker = ({ label = "Your country", tone = "dark", className = "" }) => {
  const region = useRegion();
  const options = useRegionOptions();
  // The current region stays selectable even before the list has loaded.
  const list = options.some((option) => option.code === region) ? options : [{ code: region, name: nameOf(region) }, ...options];
  const dark = tone === "dark";

  return (
    <label className={`inline-flex items-center font-body ${className}`} style={{ gap: "0.55rem", fontSize: "0.82rem" }}>
      <span className={dark ? "text-white/55" : "text-ink/60"}>{label}</span>
      <span className="relative inline-flex items-center">
        <select
          value={region}
          onChange={(event) => setRegion(event.target.value)}
          className={`appearance-none cursor-pointer rounded-full border font-medium outline-none focus-visible:ring-2 focus-visible:ring-gold ${
            dark ? "border-white/15 bg-white/[0.06] text-white" : "border-ink/15 bg-white text-ink"
          }`}
          style={{ padding: "0.38rem 2rem 0.38rem 0.85rem", fontSize: "0.82rem" }}
        >
          {list.map((option) => (
            <option key={option.code} value={option.code} className="text-black">
              {option.name}
            </option>
          ))}
        </select>
        <KeyboardArrowDownIcon
          className={`pointer-events-none absolute ${dark ? "text-white/60" : "text-ink/55"}`}
          style={{ right: "0.55rem", fontSize: "1.1rem" }}
        />
      </span>
    </label>
  );
};

export default RegionPicker;
