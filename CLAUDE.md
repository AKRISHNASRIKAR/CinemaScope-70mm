# CLAUDE.md — CinemaScope Project Guide

---

## Project Overview

**CinemaScope** is a cinematic film discovery web app. Users browse popular films, explore genre sections with live TMDB data, view detailed film pages, and search for movies and actors.

**Stage:** Live at https://cscope.akrishnasrikar.dev. Members sign in with Google or GitHub through Supabase Auth; watch history, ratings, reviews, watchlist, profiles and Letterboxd/IMDb imports are stored in Supabase Postgres under row-level security.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18, Vite 6, JSX |
| Styling | Tailwind CSS v4 — `@theme` block in `tokens.css` generates all utility classes |
| Fonts | Google Fonts: Epilogue (wordmark), Playfair Display (display), Inter (body), DM Mono (metadata) |
| Data source | TMDB API — all calls via `fetch` or `axios` |
| Auth | Supabase Auth: Google (Google's own button, `signInWithIdToken`) and GitHub (OAuth redirect). No email sign-in |
| State | React `useState` / `useEffect` — no global state library |
| Build | Vite 6 with `@tailwindcss/vite` plugin |
| Path alias | `@/` → `src/` (vite.config.js + jsconfig.json) |

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | Supabase project (auth, watchlist, watch history, ratings) | Yes |
| `TMDB_DEV_PROXY` | Dev only: deployed TMDB proxy the Vite dev server forwards `/api/tmdb` to (e.g. `https://cscope.akrishnasrikar.dev/api/tmdb`) | One of these two |
| `TMDB_API_KEY` | Dev only: TMDB key for calling TMDB directly from the Vite dev proxy. In production it is a Cloudflare Pages secret | One of these two |
| `VITE_GITHUB_URL` | Developer's GitHub URL (footer credit link) | No |

The TMDB key is never a `VITE_` variable and never reaches the browser bundle.

See `.env.example` for template.

---

## What Was Built / Changed

### Session Changelog

1. **Project restructured** — files moved to `components/ui/`, `sections/`, `layout/`, `pages/`, `hooks/`, `lib/`, `styles/`
2. **Design tokens** — `tokens.css` with `@theme` block: colors, typography, shadows, blur, radius, animation
3. **Navbar** — fixed translucent bar. Logo centered ("CinemaScope" in Playfair Display), search expands inline, user avatar right
4. **Hero** — full-viewport backdrop, vignettes + grain overlay, bottom-left film info (rating, genres, title, metadata), "NOW SHOWING" carousel hidden on mobile
5. **StatsBlock** — stats numbers + "Top Picks by Genre" heading + poster bleed
6. **GenreRow** — three genre sections (Drama & Romance, Action & Adventure, Comedy) with real TMDB tab switching (FEATURED / IN THEATERS / TOP RATED), skeleton loading, responsive grid
7. **Footer** — minimal dark footer, developer credit with GitHub link
8. **All pages redesigned** — FilmPage, SearchPage, Person, Profile, LoginPage all use cinematic dark aesthetic with clamp() responsive sizing
9. **Responsiveness** — every size value uses `clamp(min, preferred, max)` for mobile→desktop scaling

### Session 4 — Performance, UX Features, Code Quality, Accessibility

25. **Route-level code splitting** — `App.jsx` now uses `React.lazy()` + `Suspense` for all pages. Initial bundle reduced from one 534kB chunk to a 311kB vendor chunk + per-page chunks (FilmPage 12kB, GenrePage 13kB, etc.)
26. **WebP image URLs** — `src/lib/utils/tmdbImage.js` added: `tmdbImage()`, `posterUrl()`, `backdropUrl()`, `profileUrl()` helpers rewrite TMDB paths to `.webp` for ~30% smaller images. Used in `FilmCard`, `FilmPage`, `Person`, `HeroCarousel`, `Hero`
27. **Font subsetting** — Google Fonts URL updated with `&subset=latin` to reduce font payload
28. **Skip navigation link** — visually hidden "Skip to main content" link added to `index.html`; `<main id="main-content">` added in `App.jsx`
29. **`useReducedMotion` hook** — `src/hooks/useReducedMotion.js` reads `prefers-reduced-motion` media query reactively. Hero uses it to swap Framer Motion animated variants for instant static variants
30. **Hero keyboard navigation** — `ArrowLeft`/`ArrowRight` keys on the `<section>` advance the carousel; `aria-label` and `aria-roledescription="carousel"` added
31. **`ScrollRow` component** — `src/components/ui/ScrollRow.jsx`: generic horizontal scroll primitive with keyboard `ArrowLeft`/`ArrowRight` support, `role="region"`, `aria-label`, `focus-visible` ring, hover-reveal arrows. Replaces duplicated scroll logic
32. **`HeroCarousel` refactored** — uses WebP URLs, keyboard navigation on strip, `role="button"` + `tabIndex` + `aria-label` on each card item
33. **`FilmographyRow` refactored** — uses `ScrollRow`, keyboard-accessible items, WebP URLs via `posterUrl()`
34. **`FilmCard` updated** — WebP URLs, `role="button"`, `tabIndex`, `aria-label`, `focus-visible` ring, accepts `className` prop
35. **`useRecentlyViewed` hook** — `src/hooks/useRecentlyViewed.js`: persists last 10 visited film IDs in `localStorage`, cross-tab sync via `storage` event
36. **Recently Viewed row** — appears on homepage above genre sections after visiting any film; includes Clear button; uses `ScrollRow`
37. **Watch Providers section** — `WatchProviders` component on FilmPage fetches `/movie/{id}/watch/providers`, shows Stream/Rent/Buy provider logos with JustWatch attribution; independent `Suspense` boundary
38. **Film Comparison page** — `/compare?a=ID&b=ID` route; inline film search dropdowns, side-by-side poster/rating/runtime/genres/overview, swap button, shareable URL params
39. **Compare link** — added to Navbar right cluster (hidden on mobile)
40. **`@keyframes spin`** — added to `globals.css` for the `PageLoader` spinner in `App.jsx`
18. **Skeleton audit — full rewrite of `Skeletons.jsx`:**
    - Added `HomeHeroSkeleton` (90vh) — separate from `FilmDetailHeroSkeleton` (clamp 40–65vh) since they have different heights
    - `CastSectionSkeleton` — now renders 8 cards (matching `INITIAL_CAST`), correct `aspect-[3/4]` photo area, correct polaroid bottom padding proportion
    - `PersonHeaderSkeleton` — now uses correct `sm:w-[38%] lg:w-[35%]` left column, `aspect-[2/3]` portrait, bio line heights matching real text
    - `FilmRowSkeleton` — card width corrected to `clamp(100px, 12vw, 180px)` matching real filmography cards
    - Added `SimilarMoviesSkeleton` — 5-card grid matching `xl:grid-cols-5` layout with section heading placeholder
    - Added `GenreRowSkeleton` — 2/3/4 column grid matching `GenreRowContent` exactly (replaces `FilmRowSkeleton` in `GenreRow`)
    - All skeletons use `.skeleton` shimmer class, `rounded-card` border radius, `bg-white/5` surface
19. **GenreRow** — switched from `FilmRowSkeleton` to `GenreRowSkeleton` (grid layout, not flex row)
20. **GenrePage** — `NAV_HEIGHT` changed from hardcoded `clamp(3.5rem, 7vw, 5rem)` to `var(--navbar-height, 3.5rem)` so it tracks the real navbar
21. **Person.jsx** — removed stale `mb-8` BackButton wrapper div (BackButton is fixed-positioned)
22. **README.md** — written from scratch: overview, features (honest ✅/🚧), tech stack, getting started, project structure, design system, architecture decisions, roadmap
23. **docs/loom-walkthrough.md** — 5-minute timed Loom script for Bettrhq application
24. **docs/improvements.md** — candid technical improvements backlog: performance, UX, code quality, accessibility, review platform features, infrastructure

---

## Design System

### Color Tokens (from `src/styles/tokens.css`)

| Token | Value | Usage |
|-------|-------|-------|
| `--color-base` | `#090909` | Page background |
| `--color-surface` | `#111111` | Cards, inputs |
| `--color-section-dark/mid/light` | `#0f0f0f` / `#181e2c` / `#f5f5f0` | Genre row backgrounds |
| `--color-gold` | `#c9a843` | **Ratings, CTAs, active tabs ONLY** |
| `--color-muted` | `#8a8a8a` | Secondary text |
| `--color-ink` | `#111111` | Text on light sections |

### Typography

| Role | Font | Usage |
|------|------|-------|
| Display | Playfair Display (serif) | Hero title, section headings, page titles |
| Body | Inter (sans-serif) | All body text, buttons, labels |
| Mono | DM Mono | Metadata, ratings, timestamps |

### Responsive Approach

All sizes use `clamp(min, preferred, max)`:
- **Mobile:** `< 640px` — single column, hero carousel hidden
- **Tablet:** `640–1024px` — 2-3 column grids
- **Desktop:** `> 1024px` — full layout, 4-column poster grids

---

## Component Architecture

```
src/
├── components/
│   ├── ui/           ← Stateless primitives (FilmCard, FilterTabs, BrowseMoreLink, PaginationDots, PlayButton)
│   ├── sections/     ← Page sections (Hero, HeroCarousel, StatsBlock, GenreRow)
│   └── layout/       ← App chrome (Navbar, Footer)
├── pages/            ← One file per route
├── hooks/            ← Data fetching hooks (useMoviesByGenre)
├── lib/
│   ├── api/          ← TMDB API functions (tmdb.js)
│   └── constants/    ← Static data (GENRE_MAP, HERO_ART)
└── styles/           ← globals.css, tokens.css, LoginPage.css
```

### Key Components

| Component | Props | Notes |
|-----------|-------|-------|
| `Hero` | `film`, `relatedFilms` | Full-viewport, carousel hidden on mobile, keyboard navigable |
| `GenreRow` | `genre`, `tagline`, `genreIds`, `alignment`, `theme` | Fetches TMDB data per tab internally |
| `HeroCarousel` | `films`, `label` | Paginating portrait poster strip, keyboard navigable |
| `FilmCard` | `film`, `subtitle`, `className` | Reusable poster + title card, keyboard accessible |
| `FilterTabs` | `active`, `onChange`, `dark` | FEATURED / IN THEATERS / TOP RATED |
| `Navbar` | (none) | Fixed, translucent, search expand/collapse, Compare link |
| `ScrollRow` | `showArrows`, `scrollAmount`, `gap`, `label`, `arrowSize`, `children` | Generic keyboard-accessible horizontal scroll primitive |

---

## Pages & Routes

| Page | Route | Status |
|------|-------|--------|
| Home | `/` | ✅ Complete — includes Recently Viewed row |
| Login | `/login` | ✅ Complete — Google and GitHub |
| Profile | `/profile` | ✅ Complete |
| Film Detail | `/film/:id` | ✅ Complete — includes Watch Providers section |
| Person | `/person/:person_id` | ✅ Complete |
| Search | `/search/:query` | ✅ Complete |
| Genre Browse | `/genre/:id` | ✅ Complete |
| Compare | `/compare` | ✅ Complete — shareable URL params |

---

## Conventions

1. **All colors via tokens** — no hardcoded hex anywhere in components
2. **All sizes via `clamp()`** — no fixed `px` for fonts or layout widths
3. **Import aliases** — always `@/components`, `@/hooks`, `@/lib`, `@/styles`
4. **Gold accent** — ratings, CTAs, active states ONLY; never decorative
5. **Data fetching** — in hooks or page-level useEffect; never inside ui/ components
6. **Font assignment** — `font-display` for headings, `font-body` for text, `font-mono` for metadata
7. **Centering containers** — always use `.center-container` (defined in `globals.css`); never use `max-w-screen-xl mx-auto` directly in components
8. **Button padding (Tailwind v4 quirk)** — Tailwind v4 does not reliably compile shorthand padding utilities on `<button>` elements with `rounded-*`. Always use explicit inline `style={{ padding: "..." }}` on text buttons to prevent text clipping at the border. Example: `style={{ padding: "0.75rem 2rem" }}`
9. **BackButton** — already `fixed` positioned via `--navbar-height` CSS variable; never wrap it in an additional positioned container

### How to Add a New Page

1. Create `src/pages/YourPage.jsx`
2. Add route in `src/App.jsx`
3. Use `font-display` for page title, `bg-base` for background
4. Include `<Footer />` at the bottom
5. All sizes must use `clamp()` values

---

## Known Issues / TODOs

- Only `/profile` and `/import` are `ProtectedRoute` wrapped; every other page works signed out
- Chunk size advisory from Vite build (>500kB) — resolved by route-level code splitting; main vendor chunk is now 311kB
- Supabase's free plan pauses a project after about a week with no activity: sign-in and every saved film stop working until it is restored in the Supabase dashboard. `workers/keepalive` (a cron Worker, 04:17 and 16:17 UTC) queries it twice a day to prevent that; a failed run shows in its logs (`cd workers/keepalive && npx wrangler tail`). Deploy: `cd workers/keepalive && npx wrangler deploy` (not part of the Pages build). Tests: `node --test workers/keepalive/test.mjs`

## Docs

- [`docs/improvements.md`](./docs/improvements.md) — candid technical improvements backlog (performance, UX, accessibility, roadmap)
- [`docs/loom-walkthrough.md`](./docs/loom-walkthrough.md) — 5-minute Loom script for job application walkthrough

---

## Data Fetching Architecture

### Suspense & SWR
- **Strategy:** The project uses **SWR** with `suspense: true` for all client-side data fetching. This allows components to "suspend" while data is loading, offloading loading state management to parent `Suspense` boundaries.
- **Granular Boundaries:** Pages are divided into independent data-driven components (e.g., `FilmHero`, `CastSection`, `SimilarMovies`). Each has its own `Suspense` fallback (Skeleton) and `ErrorBoundary`, ensuring that a failure in one section doesn't crash the entire page.
- **Skeletons:** Custom skeletons in `src/components/ui/Skeletons.jsx` match exact content dimensions to eliminate Layout Shift (CLS).

### Performance — Waterfall Fixes
- **FilmPage:** Resolved waterfall by using `parallelFetcher` to request movie details and US certification release dates simultaneously.
- **PersonPage:** Header data and filmography credits are requested in parallel using independent Suspense boundaries.
- **HomePage:** Each `GenreRow` initiates its own fetch concurrently; a slow row doesn't block others.
- **Shared Fetcher:** `src/lib/api/fetcher.js` provides a centralized `fetcher` and `parallelFetcher`. Relative TMDB paths are requested from same-origin `/api/tmdb/<path>`.
- **TMDB proxy:** `functions/api/tmdb/[[path]].js` (repo root) is a Cloudflare Pages Function that adds the TMDB key, caches at the edge per endpoint TTL, and serves a stale copy if TMDB is down. In `vite dev` the same path is served by the dev-server proxy in `frontend/vite.config.js`.
- **Vercel previews:** the repo is also connected to Vercel, which builds `dev` pushes as previews. `vercel.json` points it at `frontend/dist` (the monorepo build output) and forwards `/api/*` to the Cloudflare site, since the Pages Functions don't run on Vercel. All Vercel visitors share one per-IP TMDB budget there, so it suits previews, not real traffic.
- **Hosting:** frontend + TMDB proxy on Cloudflare Pages at `https://cscope.akrishnasrikar.dev` (custom domain; DNS for akrishnasrikar.dev is on Cloudflare, `cscope.pages.dev` redirects to it); Postgres, auth and the user-data Edge Functions on Supabase.

---

## Navigation & UI

### BackButton
- **Component:** `src/components/ui/BackButton.jsx`
- **Behavior:** Smart back navigation via `useBackNavigation` hook.
  - Primary: `navigate(-1)`
  - Fallback: Uses `fallbackRoute` prop if no history exists (prevents users from getting stuck when landing via direct URL).
- **Styling:** Cinematic glass effect (blur + translucent bg) with responsive labels.

---

## Performance & Transitions

### Hero Cinematic Transitions
- **Three-Layer Logic:** The Hero uses Layer A (current), Layer B (incoming), and Layer C (permanent vignette).
- **Silent Preloading:** Next backdrop is preloaded via `img.onload` before the crossfade starts to prevent "flashing" or empty frames.
- **Staggered Content:** Film metadata (title, genre, etc.) uses `framer-motion` with staggered delays for a premium reveal effect.
- **Carousel Sync:** The "Now Showing" strip automatically smooth-scrolls the active film into the center of the viewport (using `scrollLeft` to avoid vertical page jumps).

### Lazy Loading Strategy
- **Above the Fold:** Hero backdrops and main film posters use `loading="eager"` and `fetchpriority="high"` for instant LCP.
- **Lazy Content:** All other posters and profile photos use `loading="lazy"` via the `LazyImage` component.
- **IntersectionObserver:** Heavy sections like the **Cast Grid** in `FilmPage` only load their images when the section scrolls into view (with a 200px rootMargin buffer).
- **Placeholders:** Every lazy image displays a `.skeleton` shimmer effect during load and a contextual icon fallback (Film or Person) on error to prevent layout shift.
- **No Dependencies:** Most logic uses native browser APIs (`IntersectionObserver`, `loading="lazy"`) to keep the bundle size small.

---

## Global UI & UX Refinements

- **Navbar Height Calculation:** The `Navbar` component measures its actual DOM height on mount and exposes it globally via the CSS custom property `--navbar-height` on the `:root` element. This guarantees perfect offsets for fixed elements like the `BackButton` and sticky filter tabs across all responsive breakpoints.
- **Accessibility & Motion:** All interactive elements feature a clear `focus-visible` gold outline. The application respects system accessibility settings globally via a `@media (prefers-reduced-motion: reduce)` rule that disables all CSS transitions and animations when requested by the user.
- **Future Improvements:** For a comprehensive list of planned frontend enhancements, low-effort high-impact tasks, and accessibility goals, see the living suggestions document at [docs/implement.md](./docs/implement.md).

---

## Hero Artwork

Which still a film leads with (home hero and film page hero), first match wins:

1. **Hand picks** — `HERO_ART` in `frontend/src/lib/constants/index.js` (TMDB file paths, e.g. `/96JyuB6RInlm6IadPShO7k1wiPp.jpg`).
2. **Daily AI choice** — `workers/hero-art/` is a separate cron Worker (05:00–06:00 UTC, one film per run). Two Workers AI vision models score each film's textless stills; the result is stored in KV and served at `/api/hero-art` by `functions/api/hero-art.js`.
3. **On-device check** — `frontend/src/lib/heroArt.js` scores thumbnails in the browser for films the job hasn't reached.

Films whose best art isn't strong are left out of the home hero.

**Sign-in page** (`/login`, "Lobby still" in Figma): the still on the left is one of the daily job's five best-scored picks (`lobbyStill` in `lib/heroArt.js`), a different one each day, credited "Still from <title>" (`/api/hero-art` now returns titles). With nothing judged (a local dev server) it falls back to a hand pick. The panel crops to the centre, which the job's centred-subject criteria suit. Choices are remembered in localStorage.

**Cost:** about 70 Workers AI neurons per film; the free allocation is 10,000 a day and the free plan errors instead of billing past it. Runs sit close to the free plan's 10 ms CPU limit, so the job marks each attempt first and a run that is cut short only delays that film by a day.

**Deploy the job:** `cd workers/hero-art && npx wrangler deploy` (it is not part of the Pages build). Tests: `node --test workers/hero-art/test.mjs`.

---

## Security, sharing and accounts (December 2026)

- **Security headers**: `frontend/public/_headers` sets the CSP and friends for static files; Pages Functions use `shared/securityHeaders.mjs`. Keep the two identical (`tests/securityHeaders.test.mjs` fails otherwise). A new outside origin (image host, embed, script) must be added to the CSP or it will be blocked.
- **TMDB proxy**: only paths in `ALLOWED_PATH` and query parameters in `ALLOWED_PARAMS` (`shared/tmdbRequest.mjs`) pass. Add a parameter there before using it in the app, or it is silently dropped.
- **Link previews**: `functions/film/[id].js`, `functions/person/[person_id].js` and `functions/u/[username].js` rewrite index.html's meta tags (`shared/linkPreview.mjs`). Test with `npx wrangler pages dev frontend/dist --compatibility-date 2026-05-03 --binding TMDB_PREVIEW_ORIGIN=https://cscope.akrishnasrikar.dev`.
- **Region**: one store in `lib/utils/region.js` (`getRegion`, `setRegion`, `useRegion`). Endpoints read it; `App` remounts routes when it changes; `RegionSync` keeps it on the signed-in member's profile.
- **Profiles**: private by default (`profiles.is_public`); `/u/:username` is public only when switched on. RLS does the gatekeeping (migration 0011). `favorite_film_ids` holds up to four TMDB ids.
- **Import**: `/import` takes the Letterboxd .zip as it comes (`lib/import/zip.js`, unzipped in the browser) or Letterboxd/IMDb CSVs (`lib/import/exports.js`), matches on TMDB, and upserts straight into Supabase under RLS: `watch_history`, `reviews`, `watchlist`, and from Letterboxd also `diary_entries` (every dated viewing, rewatches and tags included), `film_likes`, `lists` and `list_films` (migration 0013), plus the favourite four and bio when the member's are empty. Importing again updates rather than copies: diary entries are matched by their Letterboxd URI (`source_key`), lists by their URL (`source_url`), and a re-imported list's films are replaced in Letterboxd's order. Diary watch dates win for `watch_history`; otherwise the first day a film was logged. Films only on a list or liked are matched too, without being marked watched. Matching goes through `functions/api/import/match.js` (signed-in only, 5 films a request to stay under the free plan's 50 subrequests, its own budget of 600 films a minute per member, same cache as the proxy); without it (vite dev before a deploy) the page looks films up through `/api/tmdb` and backs off on 429. An empty profile shows an "Already on Letterboxd?" prompt. Tests: `tests/importExports.test.mjs`, `tests/importLetterboxd.test.mjs`, `backend/supabase/tests/rls_diary_lists.test.sql`.
- **Profile tabs**: Your films, Diary (`components/profile/DiaryTab.jsx`: by month, year chips, "Your years" chart, rewatches), Lists and likes (`ListsTab.jsx`), Watchlist, Profile and settings. Data hooks in `hooks/useShelves.js` (reads past PostgREST's 1,000-row cap). Each list has a page at `/lists/:id` (`pages/ListPage.jsx`), visible to others only when the list and the profile are both public. The films-watched figure is the full count, not the first 100 rows.
- **PWA**: `public/manifest.webmanifest`, `public/sw.js` (registered in production only), `public/offline.html`. Bump `VERSION` in sw.js to clear caches.
- **Tests**: `node --test tests/` (proxy rules, header sync, CSV import). CI runs them with lint and build (`.github/workflows/ci.yml`).

## Holiday dressing and image loading (December 2026)

- **Holiday season** (`lib/utils/festive.js`): 1 December to 2 January (by the visitor's date, every year, no switch needed), a Santa hat rides the logo's clapper arm (`components/festive/SantaHat.jsx`, drawn inside the arm's SVG group), snow and string lights sit on the navbar menu and the search page bar (`SnowCap`, `StringLights`), and snow falls over the site (`Snowfall`, a canvas under the navbar). Preview any time with `?festive=on` / `?festive=off` (lasts for the tab). The footer has a "Falling snow" switch; no snow for reduced motion. Colours are the `--color-festive-*` and `--color-bulb-*` tokens.
- **Search page**: centred heading and bar over a slow glow (`.search-glow`; red and green in the season, gold and blue otherwise), recent searches (`lib/utils/recentSearches.js`, this device only; a search is remembered when submitted, picked, arrived at from the navbar, or one of its results is opened), and "Trending today" posters before any search.
- **Hero art sizes**: TMDB's full-size stills are 3840 px and about 2 MB, ten times the w1280. `FittedArt` shows a blurred w300 at once, then the w1280; `sharpen` (film page only) swaps in full size later on large, fast screens. The rotating home hero stays on w1280: never put `original` in a srcset there.
- **Title logos** never time out to text: a shimmer holds their place until the PNG arrives. Text is only for films with no logo, or a failed lookup or image.
- **Image shimmer**: `main.jsx` marks every image `data-loaded` on load or error; until then every TMDB JPEG gets the shimmer background (globals.css). Opt out with `data-no-shimmer`.
- **Navbar menu**: one white highlight (`.nav-indicator`) slides with a small spring to the current page's item: Home, Compare, Search, or the profile/sign-in icon; it fades on pages that are none of these. It moves on the click, before the router has loaded the next page. Search is its own page: the icon links to `/search`, where the bar has the cursor; pressed on the search page it puts the cursor back (`lib/utils/searchFocus.js`). There is no dropdown search in the navbar any more.
- **Search page background**: `components/ui/LiquidGlow.jsx`, a small WebGL shader (domain-warped noise) drawn at a quarter resolution and blurred, colours from `--glow-*` on `.search-glow`. Paused off screen and in hidden tabs, still for reduced motion, and the CSS drifting lights without WebGL.
- **Footer in the holiday season**: pixel-art trees, snowman and presents around the logo on pixel snow (`components/festive/PixelScene.jsx`; sprites are rows of letters, colours from the festive tokens).
- **Tailwind margins and padding**: the unlayered `* { margin: 0; padding: 0 }` reset in globals.css beats every Tailwind margin/padding utility (they live in `@layer utilities`), and `display` utilities lose to unlayered component classes too. Use inline styles or our own CSS for these until the reset moves into `@layer base`.

## Share card (December 2026)

- **Designs** (`features/share-card/cards/`): Admit one, Torn stub, Upright, Laurels (the still with a wreath round your rating) and Festival (three laurels across the top). `DESIGNS` in `components/ShareCard.jsx` sets their order in the dialog.
- **Finishes** (`cards/finishes.js`): Cream, Black and gold, Holographic, Noir, Prism, Rose gold, Emerald, Sepia, Neon and Silver foil. Every design takes every finish; `photo` tints the poster and still, and `wreath` colours the laurels.
- **Your line** is signed "— username" on its own line, set right, from your profile. There is no signature when you're signed out.
- **Dialog** (`components/ShareCardModal.jsx`, Figma "Share M2, centre stage"): the card sits between two arrows, and ← → or a swipe also changes the design. One bar holds the size, the rating, the line, the finish and Share. The last design, finish and size are remembered on the device (`cs_share_card`).
- **Fonts in the export**: any new face on a card must be added to `utils/fontEmbed.js`, or the image falls back to system fonts.

## Hardening, caching and tests (December 2026)

- **TMDB proxy budget** (`shared/rateLimit.mjs`): each IP may make the proxy call TMDB 60 times a minute; cached answers are free. Over budget it serves cached copies only, or 429. Counters live in `caches.default` (per data centre, approximate).
- **Stale-while-revalidate** (`shared/tmdbCache.mjs`): a copy past its TTL but under 2 × TTL is served at once (`X-Cache: STALE`) and refreshed in `waitUntil`. Older copies wait for TMDB and are the fallback if it fails.
- **Shared misses**: concurrent requests for one key share a single TMDB call (`inflight` map in the function), and the upstream fetch uses Cloudflare's cache (`cf.cacheTtlByStatus`, 5 minutes at most) to collapse bursts.
- **Hero-art job** calls `api.themoviedb.org` with its own secret: `cd workers/hero-art && npx wrangler secret put TMDB_API_KEY`. Locally, put it in `workers/hero-art/.dev.vars`.
- **Link previews** cache their details (not the HTML, which names this deploy's scripts) for 10 minutes: `cachedMeta` in `shared/linkPreview.mjs`.
- **Service worker v3**: navigations time out after 6 s to the offline page, which says "Still loading" when the browser is online and reloads itself when the page arrives (`public/offline.js`; the CSP allows no inline script).
- **Errors**: `lib/errorReporter.js` sends uncaught browser errors and render errors (not failed requests) to `/api/client-error`; `_middleware.js` in each functions folder logs exceptions. Both write one JSON line to the Pages logs: `npx wrangler pages deployment tail --project-name cinemascope`.
- **Tests**: `node --test tests/*.test.mjs` (proxy end to end with fakes, error-report cleaning, …); `cd frontend && npm run build && npm run test:e2e` (Playwright, network mocked in `e2e/mocks.js`); `npx supabase test db --workdir backend` (pgTAP RLS tests in `backend/supabase/tests`, needs Docker). CI runs all three.
- **Crawlers** (`shared/bots.mjs`): in December 2026 an AI crawler (Reflectionbot) rendered the site and made ~34,000 function requests a day, almost all TMDB lookups, from ~15 AWS addresses (so the per-IP budget never tripped). Bots by User-Agent are now refused by the TMDB proxy and get previews with no lookups; search engines and link-preview fetchers are allowed. `robots.txt` disallows `/api/` and names the AI crawlers. Check traffic with `npx wrangler pages deployment tail <deployment-id> --project-name cinemascope --format json`.
- **Previews call the proxy in-process** (`handleTmdb` in `shared/tmdbProxy.mjs`, which is the whole proxy; `functions/api/tmdb/[[path]].js` only wraps it), so a preview is one function request, not two.
