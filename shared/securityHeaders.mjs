// Security headers for responses from Pages Functions, which don't get the
// ones in frontend/public/_headers. The two must match:
// tests/securityHeaders.test.mjs checks they do.

export const SECURITY_HEADERS = {
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://challenges.cloudflare.com https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://image.tmdb.org https://i.ytimg.com https://lh3.googleusercontent.com https://avatars.githubusercontent.com; connect-src 'self' https://jdcwheqgijtzfbxxvnjx.supabase.co wss://jdcwheqgijtzfbxxvnjx.supabase.co https://image.tmdb.org https://fonts.googleapis.com https://fonts.gstatic.com https://cloudflareinsights.com https://accounts.google.com/gsi/; frame-src https://www.youtube-nocookie.com https://challenges.cloudflare.com https://accounts.google.com/gsi/; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups", // Google's sign-in popup
};

// Copies the security headers onto a response's headers.
export function withSecurityHeaders(headers) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  return headers;
}
