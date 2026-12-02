/** A titled section on the film page. `action` sits opposite the heading. */
const PageSection = ({ id, title, action, children }) => (
  <section className="page-container" aria-labelledby={id}>
    <div
      className="flex items-baseline justify-between"
      style={{ gap: "1rem", marginBottom: "clamp(0.8rem, 1.2vw, 1rem)" }}
    >
      <h2 id={id} className="font-wordmark font-bold text-white" style={{ fontSize: "clamp(1.2rem, 1.6vw, 1.4rem)", lineHeight: 1.1 }}>
        {title}
      </h2>
      {action}
    </div>
    {children}
  </section>
);

export const SectionAction = ({ onClick, children, ...rest }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex-shrink-0 rounded-sm font-body font-medium text-white/75 transition-colors duration-fast hover:text-white cursor-pointer"
    style={{ fontSize: "0.875rem", padding: "0.3rem 0" }}
    {...rest}
  >
    {children}
  </button>
);

export default PageSection;
