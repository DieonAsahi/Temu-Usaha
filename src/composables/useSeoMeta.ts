const SITE_ORIGIN = 'https://temuusaha-eta.vercel.app';
const DEFAULT_TITLE = 'TemuUsaha — Platform Pengadaan Bahan Baku & Etalase Digital UMKM';
const DEFAULT_DESCRIPTION =
  'TemuUsaha membantu UMKM belanja bahan baku lebih hemat lewat pembelian kolektif, memamerkan etalase produk secara online, dan mencatat kas usaha dengan rapi.';

export interface SeoMetaOptions {
  title: string;
  description?: string;
  path?: string;
  noindex?: boolean;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url: string) {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function applySeoMeta(options: SeoMetaOptions) {
  if (typeof document === 'undefined') return;
  const title = options.title || DEFAULT_TITLE;
  const description = options.description || DEFAULT_DESCRIPTION;
  const normalizedPath = options.path ? (options.path.startsWith('/') ? options.path : `/${options.path}`) : '/';
  const canonicalUrl = `${SITE_ORIGIN}${normalizedPath}`;

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'robots', options.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
  upsertCanonical(canonicalUrl);
}

export function resolveRouteSeoMeta(path: string, storeInfo?: { name?: string; city?: string; notFound?: boolean }): SeoMetaOptions {
  const cleanPath = path.split('?')[0] || '/';
  if (cleanPath === '/' || cleanPath === '') {
    return { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, path: '/' };
  }
  if (cleanPath.startsWith('/katalog')) {
    return {
      title: 'Katalog Produk & Bahan Baku UMKM — TemuUsaha',
      description: 'Cari bahan baku, kemasan, dan produk UMKM lokal untuk pembelian kolektif lebih hemat di TemuUsaha.',
      path: '/katalog'
    };
  }
  if (cleanPath.startsWith('/toko/')) {
    if (storeInfo?.notFound) {
      return {
        title: 'Toko Tidak Ditemukan — TemuUsaha',
        description: DEFAULT_DESCRIPTION,
        path: cleanPath,
        noindex: true
      };
    }
    const storeName = storeInfo?.name?.trim() || 'Etalase UMKM';
    const cityNote = storeInfo?.city?.trim() ? ` di ${storeInfo.city.trim()}` : '';
    return {
      title: `${storeName} — Etalase UMKM di TemuUsaha`,
      description: `Lihat produk dan penawaran dari ${storeName}${cityNote} melalui etalase digital TemuUsaha.`,
      path: cleanPath
    };
  }
  if (cleanPath === '/login') {
    return {
      title: 'Masuk — TemuUsaha',
      description: 'Masuk ke akun TemuUsaha untuk mengelola belanja kolektif, etalase toko, dan buku kas UMKM.',
      path: '/login'
    };
  }
  if (cleanPath === '/register') {
    return {
      title: 'Daftar Gratis — TemuUsaha',
      description: 'Daftar gratis di TemuUsaha untuk bergabung dengan jejaring pengadaan bahan baku dan etalase UMKM lokal.',
      path: '/register'
    };
  }
  if (
    cleanPath.startsWith('/admin') ||
    cleanPath.startsWith('/akun') ||
    cleanPath.startsWith('/kas') ||
    cleanPath.startsWith('/komunitas') ||
    cleanPath.startsWith('/pesan')
  ) {
    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      path: cleanPath,
      noindex: true
    };
  }
  return { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, path: cleanPath };
}
