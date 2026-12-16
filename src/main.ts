import { createApp } from 'vue';
import App from './App.vue';
import './assets/main.css';

const CHUNK_RELOAD_KEY = 'temuusaha_chunk_reload';

function triggerChunkReloadOnce() {
  if (typeof window === 'undefined') return;
  try {
    if (!sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
      window.location.reload();
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    triggerChunkReloadOnce();
  });

  window.addEventListener('unhandledrejection', (event) => {
    const msg = event.reason?.message || String(event.reason || '');
    if (
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed')
    ) {
      triggerChunkReloadOnce();
    }
  });
}

createApp(App).mount('#app');

// Registrasi Service Worker PWA (Offline shell & static asset caching)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        console.log('TemuUsaha PWA Service Worker terdaftar:', reg.scope);
      })
      .catch((err) => {
        console.warn('Gagal mendaftarkan Service Worker:', err);
      });
  });
}
