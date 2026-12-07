import { useState } from "react";
import { tmdbImage } from "@/lib/utils/tmdbImage";
import { TITLE_LOGO_WIDTH } from "@/lib/utils/filmArt";

const ALIGN_CLASS = {
  center: "justify-center text-center",
  left: "justify-start text-left",
  responsive: "justify-center text-center md:justify-start md:text-left",
};

/**
 * TitleLogo — the film's official title treatment, or its name in the
 * wordmark font when the film has no logo, or the lookup or the image fails.
 * A slow logo is waited for, with a shimmer in its place: switching to text
 * and back would show the visitor two different titles.
 *
 * Mount with `key={film.id}` so a new film starts fresh.
 *
 * Logos are sized by area, not width, so a long thin title and a square one
 * carry the same visual weight:
 *   width = min(maxWidth, maxHeight × ratio, scale × √ratio)
 *
 * Props:
 *   title     — film title (alt text, and the fallback)
 *   logo      — { file_path, aspect_ratio } or null
 *   isLoading — the logo lookup is still running
 *   maxWidth, maxHeight, scale — CSS lengths, see the formula above
 *   align     — "center" | "left" | "responsive" (centred on phones, left from 48rem)
 *   fallbackSize — CSS font-size for the text fallback
 *   as        — wrapping element ("h1" for the page's main title)
 */
const TitleLogo = ({
  title,
  logo,
  isLoading = false,
  maxWidth,
  maxHeight,
  scale,
  align = "center",
  fallbackSize,
  as: Tag = "span",
}) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const showText = failed || (!isLoading && !logo);
  const ratio = logo?.aspect_ratio;

  return (
    <Tag
      className={`flex items-end ${ALIGN_CLASS[align]}`}
      style={{
        minHeight: showText ? undefined : `calc(${maxHeight} * 0.45)`,
        maxWidth: "100%",
        lineHeight: 1,
      }}
    >
      {showText ? (
        <span
          className="font-wordmark font-black uppercase text-white"
          style={{
            fontSize: fallbackSize,
            maxWidth, // same box as the logo, so long names wrap instead of spreading
            lineHeight: 0.88,
            letterSpacing: "-0.05em",
            textWrap: "balance",
            overflowWrap: "break-word",
          }}
        >
          {title}
        </span>
      ) : logo ? (
        <img
          src={tmdbImage(TITLE_LOGO_WIDTH, logo.file_path)}
          alt={title}
          width={logo.width}
          height={logo.height}
          decoding="async"
          {...{ fetchpriority: "high" }}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={loaded ? "title-logo is-loaded" : "title-logo skeleton-glass"}
          style={{
            display: "block",
            width: `min(100%, ${maxWidth}, calc(${maxHeight} * ${ratio}), calc(${scale} * ${Math.sqrt(ratio)}))`,
            height: "auto",
            aspectRatio: ratio,
            objectFit: "contain",
            borderRadius: loaded ? 0 : "0.4rem",
            filter: loaded ? "drop-shadow(0 2px 18px rgba(0,0,0,0.45))" : undefined,
          }}
        />
      ) : (
        /* Still finding out whether there's a logo: a shimmer the size of a typical one. */
        <span
          className="skeleton-glass block"
          style={{
            width: `min(100%, ${maxWidth}, calc(${scale} * 1.7))`,
            height: `calc(${maxHeight} * 0.5)`,
            borderRadius: "0.4rem",
          }}
        >
          <span className="sr-only">{title}</span>
        </span>
      )}
    </Tag>
  );
};

export default TitleLogo;
