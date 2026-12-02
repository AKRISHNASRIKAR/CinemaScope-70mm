import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

// Cloudflare Turnstile, the bot check on the magic-link form. Free, and
// Supabase Auth verifies the token itself (Auth → Bot and Abuse Protection).
//
// Only rendered when VITE_TURNSTILE_SITE_KEY is set (see LoginPage), so local
// development and a deploy without the key behave as before.
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || "";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise;

const loadScript = () => {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => {
      scriptPromise = undefined;
      reject(new Error("The bot check could not load."));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
};

// Calls onToken with a fresh token, or null when it expires or fails.
// ref.reset() asks for a new one; each token works once.
const Turnstile = forwardRef(function Turnstile({ onToken }, ref) {
  const box = useRef(null);
  const widget = useRef(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useImperativeHandle(ref, () => ({
    reset: () => widget.current != null && window.turnstile?.reset(widget.current),
  }));

  useEffect(() => {
    let cancelled = false;
    loadScript()
      .then((turnstile) => {
        if (cancelled || !box.current) return;
        widget.current = turnstile.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "dark",
          appearance: "interaction-only",
          callback: (token) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(null),
          "error-callback": () => onTokenRef.current(null),
        });
      })
      .catch(() => onTokenRef.current(null));
    return () => {
      cancelled = true;
      if (widget.current != null) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, []);

  return <div ref={box} />;
});

export default Turnstile;
