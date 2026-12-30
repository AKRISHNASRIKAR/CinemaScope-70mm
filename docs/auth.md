# Sign-in

CinemaScope uses **Supabase Auth**. Browsing needs no account; `/profile` and `/import` are wrapped in `ProtectedRoute` (`components/ui/ProtectedRoute.jsx`), which sends signed-out visitors to `/login`.

## Providers

- **Google**: Google's own button (Google Identity Services, `lib/googleSignIn.js` and `components/auth/GoogleSignIn.jsx`) returns an ID token, exchanged with `supabase.auth.signInWithIdToken` with a nonce. Google's prompt names CinemaScope, not the Supabase project. Needs `VITE_GOOGLE_CLIENT_ID`; without it the page falls back to Supabase's OAuth redirect.
- **GitHub**: `supabase.auth.signInWithOAuth`, a redirect through Supabase.

There is no email or magic-link sign-in.

## Settings that live outside the repo

- **Supabase → Authentication → URL configuration**: Site URL `https://cscope.akrishnasrikar.dev`; redirect URLs `https://cscope.akrishnasrikar.dev/**` and `http://localhost:5173/**` (the dev server must run on 5173).
- **Supabase → Authentication → Providers**: Google (client ID and secret) and GitHub switched on.
- **Google Cloud → OAuth client**: authorised JavaScript origins for the live site and `http://localhost:5173`.

## In code

`hooks/useSession.js` is the one place that talks to `supabase.auth`: `session`, `user`, `isAuthenticated`, `isLoading`, `signOut`, `signInWithGoogle`, `signInWithGoogleIdToken`, `signInWithGitHub`.

Data access is guarded by row-level security in Postgres (`backend/supabase/migrations`), not by the frontend.
