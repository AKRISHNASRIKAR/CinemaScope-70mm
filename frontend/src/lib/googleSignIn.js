// Google's own sign-in button (Google Identity Services) instead of the
// redirect through Supabase, so Google's prompt names this site rather than
// the Supabase project's address. Google hands back an ID token, which
// Supabase checks (signInWithIdToken). VITE_GOOGLE_CLIENT_ID is the OAuth web
// client's ID (public); without it the login page keeps the redirect button.
//
// Google Cloud Console → that client: Authorized JavaScript origins must list
// https://cscope.akrishnasrikar.dev and http://localhost:5173. Supabase →
// Auth → Providers → Google must list the same client ID.

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const SCRIPT = "https://accounts.google.com/gsi/client";
let loading = null;

/** Google's script, loaded once. Rejects if it can't load (blocked, offline). */
export function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error("Google sign-in didn't load.")));
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Google sign-in didn't load."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** A fresh nonce: the raw value goes to Supabase, its SHA-256 (hex) to Google. */
export async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}
