import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Loaded without the VITE_ prefix filter: these stay in Node and are never
  // exposed to client code.
  const env = loadEnv(mode, __dirname, "");

  // Dev stand-in for the Pages Function (functions/api/tmdb/[[path]].js).
  //   TMDB_DEV_PROXY set   → forward to a deployed proxy speaking the same
  //                          <base>/<tmdb-path> protocol, e.g.
  //                          https://cscope.akrishnasrikar.dev/api/tmdb. No key needed
  //                          locally, and it works on networks that block
  //                          api.themoviedb.org.
  //   TMDB_DEV_PROXY unset → call TMDB directly with TMDB_API_KEY.
  const remoteProxy = env.TMDB_DEV_PROXY ? new URL(env.TMDB_DEV_PROXY.replace(/\/$/, "")) : null;
  const tmdbKey = env.TMDB_API_KEY || "";
  const heroArtOrigin = env.HERO_ART_DEV_ORIGIN || "https://cscope.akrishnasrikar.dev";

  const rewriteTmdbPath = (requestPath) => {
    const url = new URL(requestPath, "http://localhost");
    const tmdbPath = url.pathname.replace(/^\/api\/tmdb/, "");
    url.searchParams.delete("api_key");
    if (remoteProxy) return `${remoteProxy.pathname}${tmdbPath}${url.search}`;

    url.searchParams.set("api_key", tmdbKey);
    if (!url.searchParams.has("language")) url.searchParams.set("language", "en-US");
    return `/3${tmdbPath}${url.search}`;
  };

  return {
    plugins: [react(), tailwindcss()],
    // Which build an error report came from (lib/errorReporter.js). Cloudflare
    // Pages sets CF_PAGES_COMMIT_SHA during its build; elsewhere it's "local".
    define: {
      "import.meta.env.VITE_RELEASE": JSON.stringify((env.CF_PAGES_COMMIT_SHA || "local").slice(0, 12)),
    },
    build: {
      // Relying on Vite's default chunking algorithm to avoid circular dependencies
      // and initialization ordering issues with React and Rollup.
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      port: 5173,
      proxy: {
        // The daily hero-art choices, from the deployed site (not the TMDB
        // proxy's host, which may be somewhere else). HERO_ART_DEV_ORIGIN
        // overrides it.
        "/api/hero-art": { target: heroArtOrigin, changeOrigin: true },
        // The import matcher (functions/api/import/match.js) has no dev
        // version; the import page falls back to the TMDB proxy without it.
        "/api/import": { target: heroArtOrigin, changeOrigin: true },
        "/api/tmdb": {
          target: remoteProxy ? remoteProxy.origin : "https://api.themoviedb.org",
          changeOrigin: true,
          rewrite: rewriteTmdbPath,
        },
      },
    },
  };
});
