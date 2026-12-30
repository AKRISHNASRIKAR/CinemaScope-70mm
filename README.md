# 🎬 CinemaScope

![CinemaScope](public/fallback-image-film.jpg)

**CinemaScope** is a cinematic, modern film discovery application designed to provide an immersive browsing experience. Built with performance and premium aesthetics in mind, it leverages real-time data from the TMDB API to let users explore popular films, deep-dive into detailed cast and movie pages, and seamlessly search across a vast database.

---

## ✨ Features

- **Immersive Cinematic UI**: Features a dark, premium aesthetic with full-viewport backdrops, glassmorphism elements, and smooth framer-motion transitions.
- **Fluid Responsiveness**: Utilizes CSS `clamp()` functions across the board for typography and layout, ensuring a flawless layout from mobile screens to 4K monitors.
- **Performance Optimized**: Implements route-level code-splitting (lazy loading), aggressive Suspense boundaries, and WebP image optimizations for minimal bundle sizes and fast First Contentful Paint (FCP).
- **Modern Data Fetching**: Powered by SWR with `suspense: true` for concurrent, non-blocking requests and seamless skeleton loading states that prevent Cumulative Layout Shift (CLS).
- **Accounts**: sign in with Google or GitHub (Supabase Auth) to keep a watchlist, log and rate films, write reviews, and import your Letterboxd or IMDb history. Every other page works signed out.
- **Accessible & Keyboard Friendly**: Features horizontal scroll primitives with keyboard navigation, clear `focus-visible` rings, and a `useReducedMotion` hook to respect user OS settings.

## 🛠 Tech Stack

- **Frontend Framework**: React 18 & Vite 6
- **Styling**: Tailwind CSS v4 (Custom Design Tokens)
- **Data Fetching**: SWR & Axios/Fetch
- **Animations**: Framer Motion
- **Accounts and data**: Supabase (Auth, Postgres with row-level security)
- **Hosting**: Cloudflare Pages and Pages Functions (TMDB proxy, link previews)
- **External API**: The Movie Database (TMDB) API

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- A [TMDB API Key](https://developer.themoviedb.org/docs/getting-started)
- A [Supabase](https://supabase.com/) project (for sign-in and saved data)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/cscope.git
   cd cscope
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Copy the example environment file and fill in your credentials.
   ```bash
   cp .env.example .env
   ```
   *Required Variables:*
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`: your Supabase project.
   - `TMDB_DEV_PROXY` (a deployed proxy, e.g. `https://cscope.akrishnasrikar.dev/api/tmdb`) or `TMDB_API_KEY`: where the dev server gets TMDB data. The key never reaches the browser.
   - `VITE_GOOGLE_CLIENT_ID` (optional): shows Google's own sign-in button.

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Build for production:**
   ```bash
   npm run build
   ```

---

## 📂 Project Structure

```text
src/
├── components/
│   ├── layout/       # App shell components (Navbar, Footer)
│   ├── sections/     # Major page sections (Hero, HeroCarousel, GenreRow)
│   └── ui/           # Reusable primitives (FilmCard, LazyImage, Skeletons)
├── hooks/            # Custom React hooks (useReducedMotion, useRecentlyViewed)
├── lib/              # Utilities, constants, and API fetchers
├── pages/            # Route-level components (lazy-loaded)
└── styles/           # Global CSS and Tailwind v4 design tokens
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
Feel free to check the [issues page](https://github.com/YOUR_USERNAME/cscope/issues) if you want to contribute.

## 📝 License

This project is licensed under the MIT License.
