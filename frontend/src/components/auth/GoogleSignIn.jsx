import { useEffect, useRef, useState } from "react";

import { GOOGLE_CLIENT_ID, loadGoogleScript, makeNonce } from "@/lib/googleSignIn";

/* Google's widest button. */
const MAX_WIDTH = 400;

/**
 * "Continue with Google" through Google's own button. `fallback` (our styled
 * redirect button) is always what you see: once Google's button is ready it
 * lies over it, nearly invisible, and takes the click. Without a client ID, or
 * if Google's script can't load, the fallback works on its own.
 *
 * onCredential(idToken, rawNonce) signs in; onError(message) reports a failure.
 */
const GoogleSignIn = ({ fallback, onCredential, onError }) => {
  const holder = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(!GOOGLE_CLIENT_ID);
  const callbacks = useRef({ onCredential, onError });
  callbacks.current = { onCredential, onError };

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const [google, nonce] = await Promise.all([loadGoogleScript(), makeNonce()]);
        if (cancelled || !holder.current) return;
        google.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: nonce.hashed,
          ux_mode: "popup",
          use_fedcm_for_button: true,
          callback: ({ credential }) => {
            if (credential) callbacks.current.onCredential(credential, nonce.raw);
            else callbacks.current.onError("Google didn't sign you in. Try again.");
          },
        });
        google.renderButton(holder.current, {
          type: "standard",
          theme: "filled_black",
          size: "large",
          shape: "rectangular",
          text: "continue_with",
          logo_alignment: "center",
          width: Math.min(MAX_WIDTH, Math.floor(holder.current.parentElement.clientWidth)),
        });
        setReady(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) return fallback;
  // Our button is what shows; Google's (which can't be restyled) sits on top,
  // almost transparent, so the click and the keyboard focus are Google's.
  return (
    <div className="google-sign-in">
      <div className="google-sign-in-face" inert={ready ? true : undefined} aria-hidden={ready || undefined}>
        {fallback}
      </div>
      {/* Never display:none: Google sizes its button from this box while drawing it. */}
      <div ref={holder} className="google-sign-in-button" />
    </div>
  );
};

export default GoogleSignIn;
