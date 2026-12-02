import Pinned from "@/components/ui/Pinned";

/**
 * CollageHero — a page header of four images side by side (two on phones)
 * fading into the page, with a huge centred title, a line under it and room
 * for chips or a logo. Used by the genre page and every "View all" page.
 *
 * Props:
 *   images   — up to four image URLs
 *   title    — the page's name
 *   note     — a line under the title
 *   eyebrow  — something small above the title (a service logo, say)
 *   children — anything under the note (genre chips)
 *   portrait — the images are portraits: anchor them at the top
 */
const CollageHero = ({ images, title, note, eyebrow, children, portrait = false }) => (
  <Pinned>
    <header className="collage-hero relative isolate overflow-hidden bg-base">
      <div className="absolute inset-0 -z-10 grid grid-cols-2 md:grid-cols-4" style={{ gap: "2px" }} aria-hidden>
        {images.slice(0, 4).map((src, index) => (
          <img
            key={src}
            src={src}
            alt=""
            className={`h-full w-full object-cover ${index > 1 ? "hidden md:block" : ""}`}
            style={portrait ? { objectPosition: "50% 20%" } : undefined}
            {...(index < 2 ? { fetchpriority: "high" } : { loading: "lazy" })}
          />
        ))}
      </div>
      <div className="collage-hero-shade absolute inset-0 -z-10" aria-hidden />
      <div className="page-container flex flex-col items-center justify-end text-center collage-hero-body">
        {eyebrow}
        <h1 className="font-wordmark font-black uppercase text-white collage-hero-title">{title}</h1>
        {note && <p className="font-body text-white/85 collage-hero-note">{note}</p>}
        {children}
      </div>
    </header>
  </Pinned>
);

export const CollageHeroSkeleton = () => <div className="collage-hero bg-base" aria-hidden />;

export default CollageHero;
