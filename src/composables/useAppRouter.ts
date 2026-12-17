import { ref, computed, watch } from 'vue';
import { UserProfile } from '../types';

export type AppRoute =
  | '/'
  | '/404'
  | '/admin'
  | '/umkm'
  | '/katalog'
  | '/komunitas'
  | '/pesan'
  | '/buku-kas'
  | '/dampak'
  | '/aktivitas'
  | '/profil'
  | '/toko-saya'
  | '/login'
  | '/register'
  | `/toko/${string}`;

const STATIC_ROUTES = new Set<AppRoute>([
  '/umkm',
  '/katalog',
  '/komunitas',
  '/pesan',
  '/buku-kas',
  '/dampak',
  '/aktivitas',
  '/profil',
  '/toko-saya',
  '/login',
  '/register'
]);

function parseRouteFromLocation(): { path: AppRoute; storeSlug: string | null } {
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname;
    if (pathname === '/' || pathname === '') {
      return { path: '/', storeSlug: null };
    }
    if (pathname.startsWith('/admin')) {
      return { path: '/admin', storeSlug: null };
    }
    if (STATIC_ROUTES.has(pathname as AppRoute)) {
      return { path: pathname as AppRoute, storeSlug: null };
    }
    if (pathname.startsWith('/toko/')) {
      const slug = pathname.replace(/^\/toko\//, '').split('/')[0];
      if (slug) {
        return { path: `/toko/${slug}` as AppRoute, storeSlug: decodeURIComponent(slug) };
      }
    }
    return { path: '/404', storeSlug: null };
  }
  return { path: '/', storeSlug: null };
}

const initialLoc = parseRouteFromLocation();
const currentPath = ref<AppRoute>(initialLoc.path);
const currentStoreSlug = ref<string | null>(initialLoc.storeSlug);
const routeGuardAlert = ref<string | null>(null);

// Listener global popstate satu kali
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    const parsed = parseRouteFromLocation();
    currentPath.value = parsed.path;
    currentStoreSlug.value = parsed.storeSlug;
  });
}

const storeSeoMeta = ref<{ name?: string | null; bio?: string | null } | null>(null);

export function setStoreSeoMeta(meta: { name?: string | null; bio?: string | null } | null) {
  storeSeoMeta.value = meta;
}

function updateDynamicHeadMetadata(path: AppRoute, slug: string | null) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const origin = window.location.origin;
  const canonicalHref = `${origin}${path}`;

  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalHref;

  let metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement('meta');
    metaDesc.name = 'description';
    document.head.appendChild(metaDesc);
  }

  let ldScript = document.getElementById('temuusaha-store-jsonld') as HTMLScriptElement | null;

  if (path.startsWith('/toko/') && slug) {
    const fallbackName = slug
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ') || 'Toko UMKM';
    const storeName = storeSeoMeta.value?.name?.trim() || fallbackName;
    const storeBio = storeSeoMeta.value?.bio?.trim() || `Jelajahi katalog produk dan pasokan dari ${storeName} di TemuUsaha.`;
    document.title = `${storeName} — Toko UMKM di TemuUsaha`;
    metaDesc.content = storeBio;

    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'temuusaha-store-jsonld';
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: storeName,
      description: storeBio,
      url: canonicalHref
    });
  } else {
    document.title = 'TemuUsaha — Platform Katalog, Belanja Bareng & Buku Kas UMKM';
    metaDesc.content = 'Kelola katalog, belanja bareng komunitas, dan buku kas UMKM dalam satu tempat di TemuUsaha.';
    if (ldScript) ldScript.remove();
  }
}

watch(
  [currentPath, currentStoreSlug, storeSeoMeta],
  ([path, slug]) => {
    updateDynamicHeadMetadata(path, slug);
  },
  { immediate: true }
);

export function useAppRouter(currentUserGetter?: () => UserProfile | null) {
  const isCurrentAdmin = computed(() => currentPath.value === '/admin');
  const isStoreProfile = computed(() => currentPath.value.startsWith('/toko/'));
  const currentRoute = currentPath;

  // Pastikan sinkronisasi saat composable dipanggil
  if (typeof window !== 'undefined') {
    const currentLoc = parseRouteFromLocation();
    if (currentPath.value !== currentLoc.path) {
      currentPath.value = currentLoc.path;
      currentStoreSlug.value = currentLoc.storeSlug;
    }
  }

  function navigateTo(path: AppRoute, user?: UserProfile | null) {
    routeGuardAlert.value = null;

    // Route Guard untuk /admin jika bukan admin
    if (path === '/admin') {
      const activeUser = user !== undefined ? user : currentUserGetter ? currentUserGetter() : null;
      if (!activeUser || activeUser.peran_sistem !== 'admin') {
        routeGuardAlert.value = 'Akses ke panel admin ditolak.';
        currentStoreSlug.value = null;
        currentPath.value = '/';
        if (typeof window !== 'undefined' && window.location.pathname !== '/') {
          window.history.pushState({}, '', '/');
        }
        return false;
      }
      currentStoreSlug.value = null;
    } else if (path.startsWith('/toko/')) {
      const slug = path.replace(/^\/toko\//, '').split('/')[0];
      currentStoreSlug.value = decodeURIComponent(slug) || null;
    } else {
      currentStoreSlug.value = null;
    }

    currentPath.value = path;
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    return true;
  }

  function navigateToStore(slug: string) {
    return navigateTo(`/toko/${slug}` as AppRoute);
  }

  return {
    currentPath,
    currentRoute,
    currentStoreSlug,
    isCurrentAdmin,
    isStoreProfile,
    routeGuardAlert,
    navigateTo,
    navigateToStore
  };
}
