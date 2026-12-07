import { Link } from "react-router-dom";

/**
 * The dropdown under the navbar search: grouped matches, then a link to every
 * result. `active` is the highlighted row (arrow keys move it in the navbar).
 */
const SearchSuggestions = ({ id, items, total, term, active, isLoading, onPick }) => {
  const groups = [];
  items.forEach((item, index) => {
    const last = groups.at(-1);
    if (last?.name === item.group) last.items.push({ ...item, index });
    else groups.push({ name: item.group, items: [{ ...item, index }] });
  });
  const allIndex = items.length;
  const seeAll = `/search?q=${encodeURIComponent(term)}`;

  return (
    <div className="search-suggestions">
      <ul id={id} role="listbox" aria-label="Suggestions">
        {isLoading && !items.length && (
          <li aria-hidden style={{ padding: "0.75rem 1.1rem" }}>
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="flex items-center" style={{ gap: "0.85rem", padding: "0.45rem 0" }}>
                <span className="skeleton rounded" style={{ width: "2.25rem", height: "3.3rem" }} />
                <span className="skeleton rounded" style={{ width: "50%", height: "0.8rem" }} />
              </span>
            ))}
          </li>
        )}
        {!isLoading && !items.length && (
          <li className="font-body text-white/70" style={{ padding: "1.1rem", fontSize: "0.9rem" }}>
            No films or people match “{term}”.
          </li>
        )}
        {groups.map((group) => (
          <li key={group.name} role="presentation">
            <p aria-hidden className="font-body font-semibold text-white/55" style={{ fontSize: "0.75rem", padding: "0.85rem 1.1rem 0.35rem" }}>
              {group.name}
            </p>
            <ul role="presentation">
              {group.items.map((item) => {
                const isTop = item.group === "Top result";
                return (
                  <li key={item.key} role="presentation" style={{ padding: "0 0.5rem" }}>
                    <Link
                      id={`${id}-${item.index}`}
                      role="option"
                      aria-selected={active === item.index}
                      to={item.href}
                      onClick={onPick}
                      tabIndex={-1}
                      className={`flex items-center rounded-lg transition-colors duration-fast ${active === item.index ? "bg-white/10" : "hover:bg-white/[0.06]"}`}
                      style={{ gap: "0.85rem", padding: isTop ? "0.55rem 0.6rem" : "0.4rem 0.6rem" }}
                    >
                      <span
                        className={`media-fill block flex-shrink-0 bg-white/10 ${item.kind === "person" ? "rounded-full" : "rounded"}`}
                        style={item.kind === "person" ? { width: "2.25rem", height: "2.25rem" } : { width: isTop ? "3rem" : "2.25rem", aspectRatio: "2 / 3" }}
                      >
                        {item.image ? (
                          <img src={item.image} alt="" loading="lazy" className="object-cover" />
                        ) : (
                          <span aria-hidden className="flex items-center justify-center font-body font-bold text-white/50" style={{ fontSize: "0.7rem" }}>
                            {item.title.split(/\s+/).slice(0, 2).map((word) => word[0]).join("")}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-body font-medium text-white" style={{ fontSize: isTop ? "1rem" : "0.9rem" }}>{item.title}</span>
                        {item.detail && <span className="block truncate font-body text-white/60" style={{ fontSize: "0.78rem" }}>{item.detail}</span>}
                      </span>
                      {isTop && active === item.index && <span aria-hidden className="hidden flex-shrink-0 font-body text-white/50 sm:inline" style={{ fontSize: "0.75rem" }}>↵ to open</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
        {items.length > 0 && (
          <li role="presentation" className="search-suggestions-footer border-t border-white/[0.08]" style={{ marginTop: "0.5rem", padding: "0.4rem 0.5rem 0.5rem" }}>
            <Link
              id={`${id}-${allIndex}`}
              role="option"
              aria-selected={active === allIndex}
              to={seeAll}
              onClick={onPick}
              tabIndex={-1}
              className={`flex items-center justify-between rounded-lg font-body transition-colors duration-fast ${active === allIndex ? "bg-white/10" : "hover:bg-white/[0.06]"}`}
              style={{ gap: "1rem", padding: "0.7rem 0.6rem", fontSize: "0.88rem" }}
            >
              <span className="font-semibold text-white">See all {total.toLocaleString("en-US")} results for “{term}”</span>
              <span aria-hidden className="hidden text-white/45 sm:inline" style={{ fontSize: "0.72rem" }}>↑ ↓ to move · ↵ to open · esc to close</span>
            </Link>
          </li>
        )}
      </ul>
    </div>
  );
};

export default SearchSuggestions;
