// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { SWRConfig } from 'swr';
import App from './App';
import AppAuthProvider from '@/providers/AppAuthProvider';
import { swrConfig } from '@/lib/swr/config';
import '@/styles/globals.css';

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
