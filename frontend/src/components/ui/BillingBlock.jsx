import { Fragment } from "react";
import { Link } from "react-router-dom";

/**
 * BillingBlock — credits set like the foot of a film poster: condensed
 * capitals for names, small lowercase for the job. Every name links to
 * that person's page.
 *
 * `lines` comes from billingLines() in lib/utils/filmArt.
 */
const BillingBlock = ({ lines, size, align = "center" }) => {
  if (!lines?.length) return null;

  return (
    <div
      className="font-billing text-white"
      style={{
        fontSize: size,
        lineHeight: 1.22,
        letterSpacing: "0.03em",
        textAlign: align,
        textShadow: "0 1px 14px rgba(0,0,0,0.55)",
      }}
    >
      {lines.map((segments, lineIndex) => (
        <p key={lineIndex} style={{ lineHeight: "inherit" }}>
          {segments.map(({ label, people }, segmentIndex) => (
            /* inline-block: a wrapping line breaks between segments first */
            <span
              key={label ?? "leads"}
              style={{ display: "inline-block", marginLeft: segmentIndex > 0 ? "0.45em" : 0 }}
            >
              {label && <span style={{ fontSize: "0.6em", marginRight: "0.2em" }}>{label} </span>}
              {people.map((person, personIndex) => (
                <Fragment key={person.credit_id ?? person.id}>
                  {personIndex > 0 && " \u2002"}
                  <Link
                    to={`/person/${person.id}`}
                    className="uppercase transition-colors duration-fast hover:text-gold focus-ring"
                    style={{ whiteSpace: "nowrap" }}
                  >
                    {person.name}
                  </Link>
                </Fragment>
              ))}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
};

export default BillingBlock;
