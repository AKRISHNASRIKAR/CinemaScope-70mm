// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { SWRConfig } from 'swr';
import App from './App';
import AppAuthProvider from '@/providers/AppAuthProvider';
import { swrConfig } from '@/lib/swr/config';
import { installErrorReporter } from '@/lib/errorReporter';
import '@/styles/globals.css';

// Marks each image once it has loaded (or failed), so the CSS shimmer behind
// TMDB photos stops. One listener for the whole page: load and error don't
// bubble, but they can be caught on the way down. An attribute, not a class,
// so React never overwrites it.
const markLoaded = (event) => {
  if (event.target instanceof HTMLImageElement) event.target.setAttribute('data-loaded', '');
};
document.addEventListener('load', markLoaded, true);
document.addEventListener('error', markLoaded, true);

// Uncaught errors go to the Pages logs (production only; lib/errorReporter.js).
installErrorReporter();

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <SWRConfig value={swrConfig}>
      <AppAuthProvider>
        <App />
      </AppAuthProvider>
    </SWRConfig>
  </React.StrictMode>
);

// Installable app and offline page (public/sw.js). Production only: in
// development a service worker would cache files Vite is still changing.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* the site works the same without it */
    });
  });
}
