/** Heading sizes shared by every band. */
export const bandHeading = { fontSize: "clamp(1.9rem, 4vw, 3.4rem)", lineHeight: 0.95, letterSpacing: "-0.04em" };

/**
 * Band — a full-width section in the home page's cream or dark, with a huge
 * heading, an optional note under it and an action opposite.
 */
const Band = ({ id, tone = "dark", title, note, action, children, headingId = id ? `${id}-heading` : undefined }) => {
  const isCream = tone === "cream";
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`band w-full ${isCream ? "bg-section-light text-ink" : "bg-section-dark text-white"}`}
      style={{ padding: "clamp(2.25rem, 4vw, 3.5rem) 0" }}
    >
      <div style={{ padding: "0 var(--band-gutter)" }}>
        <div className="flex items-end justify-between" style={{ gap: "1.5rem" }}>
          <div className="min-w-0">
            <h2 id={headingId} className="font-wordmark font-black uppercase" style={bandHeading}>
              {title}
            </h2>
            {note && (
              <p className={`font-body ${isCream ? "text-ink-muted" : "text-white/70"}`} style={{ fontSize: "0.875rem", marginTop: "0.6rem" }}>
                {note}
              </p>
            )}
          </div>
          {action && <div className="flex-shrink-0">{action}</div>}
        </div>
        <div style={{ marginTop: "clamp(1.5rem, 2.5vw, 2rem)" }}>{children}</div>
      </div>
    </section>
  );
};

export default Band;
