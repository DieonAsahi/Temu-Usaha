import { createApp } from 'vue';
import App from './App.vue';
import './assets/main.css';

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
