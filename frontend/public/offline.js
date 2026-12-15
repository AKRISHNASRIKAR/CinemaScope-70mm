// The offline page's behaviour (an outside file: the CSP allows no inline script).
//
// The service worker shows this page in two cases: no connection at all, or a
// page taking more than 6 seconds. In the second the browser still reports
// being online, the request carries on, and the worker messages this page
// when the real one has arrived.

const retry = document.getElementById("retry");
retry.href = location.href; // try this page again, not the home page

if (navigator.onLine) {
  document.title = "Still loading · CinemaScope";
  document.getElementById("heading").textContent = "Still loading";
  document.getElementById("message").textContent =
    "Your connection is slow. This page will open by itself as soon as it arrives.";
  retry.textContent = "Reload now";
}

navigator.serviceWorker?.addEventListener("message", (event) => {
  if (event.data?.type === "cs-page-ready" && event.data.url === location.href) location.reload();
});

window.addEventListener("online", () => location.reload());
