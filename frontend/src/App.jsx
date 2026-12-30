import { lazy, Suspense, useEffect, useRef } from "react";
import { BrowserRouter as Router, Routes, Route, matchPath, useLocation } from "react-router-dom";
import Header from "@/components/layout/Navbar";
import Snowfall from "@/components/festive/Snowfall";
import ProtectedRoute from "@/components/ui/ProtectedRoute";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import useScrollRestoration from "@/hooks/useScrollRestoration";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useRegion } from "@/hooks/useRegion";
import { hasChosenRegion, setRegion } from "@/lib/utils/region";
import { preload } from "swr";
import { comingSoonEndpoint } from "@/lib/api/endpoints";
import { fetcher } from "@/lib/api/fetcher";

/* ── Route-level code splitting ─────────────────────────────────
   Each page is a separate chunk — only the current page's JS is
   loaded. Reduces initial bundle from ~534kB to ~homepage chunk.
─────────────────────────────────────────────────────────────── */
const loadHome = () => import("@/pages/Home");
const Home        = lazy(loadHome);
const LoginPage   = lazy(() => import("@/pages/LoginPage"));
const Profile     = lazy(() => import("@/pages/Profile"));
const FilmPage    = lazy(() => import("@/pages/FilmPage"));
const SearchPage  = lazy(() => import("@/pages/SearchPage"));
const Person      = lazy(() => import("@/pages/Person"));
const GenrePage   = lazy(() => import("@/pages/GenrePage"));
const ComparePage = lazy(() => import("@/pages/ComparePage"));
const InTheatersPage = lazy(() => import("@/pages/InTheatersPage"));
const ComingSoonPage = lazy(() => import("@/pages/ComingSoonPage"));
const TrendingPage = lazy(() => import("@/pages/TrendingPage"));
const PeoplePage = lazy(() => import("@/pages/PeoplePage"));
const StreamingServicePage = lazy(() => import("@/pages/StreamingServicePage"));
const PublicProfile = lazy(() => import("@/pages/PublicProfile"));
const ListPage = lazy(() => import("@/pages/ListPage"));
const ImportPage  = lazy(() => import("@/pages/ImportPage"));
const NotFound    = lazy(() => import("@/pages/NotFound"));

/* Landing on the home page: fetch its code and the upcoming releases its hero
   is made from now, alongside this bundle, instead of one after the other
   (the hero showed about a second later on a first visit). SWR shares the
   request with the hero's own. */
if (typeof window !== "undefined" && window.location.pathname === "/") {
  loadHome();
  preload(comingSoonEndpoint(), fetcher).catch(() => {});
}

const HEADER_ROUTE_PATTERNS = [
  "/",
  "/login",
  "/search",
  "/search/:query",
  "/film/:id",
  "/person/:person_id",
  "/genre/:id",
  "/compare",
  "/profile",
  "/in-theaters",
  "/coming-soon",
  "/trending",
  "/people",
  "/streaming/:providerId",
  "/u/:username",
  "/import",
];

const shouldShowHeader = (pathname) =>
  HEADER_ROUTE_PATTERNS.some((path) => matchPath({ path, end: true }, pathname));

/* ── Minimal page-transition fallback ──────────────────────────── */
const PageLoader = () => (
  <div className="min-h-screen bg-base flex items-center justify-center">
    <div
      className="rounded-full border-2 border-gold border-t-transparent"
      style={{ width: "2rem", height: "2rem", animation: "spin 0.8s linear infinite" }}
      aria-label="Loading page"
      role="status"
    />
  </div>
);

const AppRoutes = () => {
  const location = useLocation();
  // Pages read the region when they build their TMDB requests, so a new
  // region remounts the page rather than threading it through every section.
  const region = useRegion();

  return (
    <ErrorBoundary resetKey={`${location.pathname}${location.search}`}>
      <Suspense fallback={<PageLoader />}>
        <Routes key={region}>
          {/* Public routes */}
          <Route path="/"               element={<Home />} />
          <Route path="/login"          element={<LoginPage />} />
          <Route path="/search"         element={<SearchPage />} />
          <Route path="/search/:query"  element={<SearchPage />} />
          <Route path="/film/:id"       element={<FilmPage />} />
          <Route path="/person/:person_id" element={<Person />} />
          <Route path="/genre/:id"      element={<GenrePage />} />
          <Route path="/compare"        element={<ComparePage />} />
          <Route path="/in-theaters"    element={<InTheatersPage />} />
          <Route path="/coming-soon"    element={<ComingSoonPage />} />
          <Route path="/trending"       element={<TrendingPage />} />
          <Route path="/people"         element={<PeoplePage />} />
          <Route path="/streaming/:providerId" element={<StreamingServicePage />} />
          <Route path="/u/:username"    element={<PublicProfile />} />
          <Route path="/lists/:id"      element={<ListPage />} />

          {/* Protected routes — account-specific data only */}
          <Route path="/profile"        element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/import"         element={<ProtectedRoute><ImportPage /></ProtectedRoute>} />

          <Route path="*"               element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
};

/* ── Scroll behaviour for every navigation ──────────────────────
   Must live inside <Router> to read location. Renders nothing.
   <BrowserRouter> keeps the previous page's offset, and React Router's
   own <ScrollRestoration> only ships with data routers.
─────────────────────────────────────────────────────────────── */
const ScrollManager = () => {
  useScrollRestoration();
  return null;
};

/* ── Region follows a signed-in member between devices ──────────
   On sign-in: a region picked on this device (or a guess, when the profile
   still has the default US) is saved to the profile; otherwise the
   profile's region is used. After that, any change is saved. Renders nothing.
─────────────────────────────────────────────────────────────── */
const RegionSync = () => {
  const { profile, update } = useMyProfile();
  const region = useRegion();
  const settledFor = useRef(null);
  const triedToSave = useRef(null); // one attempt per region, so a refused save can't loop

  useEffect(() => {
    if (!profile) {
      settledFor.current = null;
      return;
    }
    if (settledFor.current !== profile.id) {
      settledFor.current = profile.id;
      if (!hasChosenRegion() && profile.region !== "US") {
        setRegion(profile.region, { remember: false });
        return;
      }
    }
    if (profile.region !== region && triedToSave.current !== region) {
      triedToSave.current = region;
      update({ region }).catch(() => {});
    }
  }, [profile, region, update]);

  return null;
};

const AppShell = () => {
  const location = useLocation();

  return (
    <>
      <ScrollManager />
      <RegionSync />
      {shouldShowHeader(location.pathname) && <Header />}
      {/* id="main-content" is the skip-nav target */}
      <main id="main-content">
        <AppRoutes />
      </main>
      <Snowfall />
    </>
  );
};

function App() {
  return (
    <Router>
      <AppShell />
    </Router>
  );
}

export default App;
