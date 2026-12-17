import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE_ORIGIN = 'https://temuusaha-eta.vercel.app';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-temuusaha.png`;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadHtmlTemplate(): string {
  try {
    return readFileSync(join(process.cwd(), 'dist', 'index.html'), 'utf-8');
  } catch {
    return `<!doctype html><html lang="id"><head><meta charset="UTF-8" /><title>TemuUsaha</title><meta name="description" content="" /><meta name="robots" content="index, follow" /><link rel="canonical" href="${SITE_ORIGIN}/" /><meta property="og:title" content="" /><meta property="og:description" content="" /><meta property="og:url" content="${SITE_ORIGIN}/" /><meta property="og:image" content="${DEFAULT_OG_IMAGE}" /></head><body><div id="app"></div></body></html>`;
  }
}

function injectMeta(
  html: string,
  opts: {
    title: string;
    description: string;
    canonical: string;
    ogImage?: string;
    robots?: string;
    jsonLd?: Record<string, unknown>;
    prerenderHtml?: string;
  }
): string {
function safeHttpUrl(url?: string | null): string {
  if (!url) return DEFAULT_OG_IMAGE;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return DEFAULT_OG_IMAGE;
}

  const safeTitle = escapeHtml(opts.title);
  const safeDesc = escapeHtml(opts.description);
  const safeCanonical = escapeHtml(opts.canonical);
  const safeImage = escapeHtml(safeHttpUrl(opts.ogImage));
  const safeRobots = escapeHtml(opts.robots || 'index, follow, max-image-preview:large');

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${safeDesc}" />`)
    .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${safeRobots}" />`)
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${safeCanonical}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${safeDesc}" />`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${safeCanonical}" />`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${safeImage}" />`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}" />`)
    .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${safeDesc}" />`)
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${safeImage}" />`);

  if (opts.jsonLd) {
    const ldScript = `<script type="application/ld+json">${JSON.stringify(opts.jsonLd).replace(/</g, '\\u003c')}</script>`;
    out = out.replace('</head>', `${ldScript}\n  </head>`);
  }

  if (opts.prerenderHtml) {
    out = out.replace('<div id="app"></div>', `<div id="app"><main data-seo-prerender>${opts.prerenderHtml}</main></div>`);
  }

  return out;
}

export default async function handler(req: { url?: string }, res: { status: (code: number) => { setHeader: (k: string, v: string) => void; send: (body: string) => void }; setHeader: (k: string, v: string) => void; statusCode: number; end: (body: string) => void }) {
  const reqUrl = new URL(req.url || '/', SITE_ORIGIN);
  const path = reqUrl.pathname;
  const template = loadHtmlTemplate();

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
  const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

  if (path.startsWith('/katalog')) {
    let storeLinks = '';
    if (supabase) {
      try {
        const { data } = await supabase
          .from('public_profiles')
          .select('nama_toko_profesi, slug_toko, area_kota')
          .eq('has_store', true)
          .not('slug_toko', 'is', null)
          .limit(24);
        storeLinks = ((data || []) as Array<{ nama_toko_profesi?: string; slug_toko?: string; area_kota?: string }>)
          .filter((s) => s.slug_toko && /^[a-z0-9-]+$/.test(s.slug_toko))
          .map((s) => `<li><a href="/toko/${escapeHtml(s.slug_toko!)}">${escapeHtml(s.nama_toko_profesi || s.slug_toko!)}</a></li>`)
          .join('');
      } catch {
        storeLinks = '';
      }
    }

    const html = injectMeta(template, {
      title: 'Katalog Bahan Baku & Produk UMKM — TemuUsaha',
      description: 'Jelajahi katalog bahan baku, kemasan, dan produk UMKM lokal untuk pembelian kolektif lebih hemat di TemuUsaha.',
      canonical: `${SITE_ORIGIN}/katalog`,
      prerenderHtml: `<h1>Katalog Bahan Baku &amp; Produk UMKM — TemuUsaha</h1><p>Temukan bahan baku, kemasan, dan produk UMKM di sekitarmu.</p>${storeLinks ? `<ul>${storeLinks}</ul>` : ''}`
    });

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    res.statusCode = 200;
    res.end(html);
    return;
  }

  const slugMatch = path.match(/^\/toko\/([a-z0-9-]+)\/?$/i);
  const slug = slugMatch ? slugMatch[1].toLowerCase() : '';

  if (slug && supabase) {
    try {
      const { data: store } = await supabase
        .from('public_profiles')
        .select('id, nama_toko_profesi, slug_toko, bio_toko, area_kota, foto_toko, banner_toko')
        .eq('slug_toko', slug)
        .eq('has_store', true)
        .maybeSingle();

      if (!store) {
        const notFoundHtml = injectMeta(template, {
          title: 'Toko Tidak Ditemukan — TemuUsaha',
          description: 'Halaman etalase toko UMKM tidak ditemukan di TemuUsaha.',
          canonical: `${SITE_ORIGIN}/toko/${slug}`,
          robots: 'noindex, nofollow',
          prerenderHtml: '<h1>Toko Tidak Ditemukan</h1><p>Etalase toko yang Anda cari tidak tersedia.</p>'
        });
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.statusCode = 404;
        res.end(notFoundHtml);
        return;
      }

      const storeName = String(store.nama_toko_profesi || slug);
      const city = String(store.area_kota || '').trim();
      const bio = String(store.bio_toko || '').trim();
      const storeImage = String(store.banner_toko || store.foto_toko || DEFAULT_OG_IMAGE);

      const { data: listings } = await supabase
        .from('listings')
        .select('id, judul, harga_satuan, satuan')
        .eq('penjual_id', store.id)
        .eq('status', 'aktif')
        .limit(12);

      const productNames = ((listings || []) as Array<{ judul?: string }>)
        .map((p) => p.judul)
        .filter(Boolean)
        .slice(0, 4)
        .join(', ');

      const description =
        bio ||
        `${storeName}${city ? ` di ${city}` : ''} — Etalase digital UMKM di TemuUsaha.${productNames ? ` Produk: ${productNames}.` : ''}`;

      const canonical = `${SITE_ORIGIN}/toko/${slug}`;
      const productListHtml = ((listings || []) as Array<{ judul?: string; harga_satuan?: number; satuan?: string }>)
        .map((p) => `<li>${escapeHtml(String(p.judul || 'Produk'))}${p.harga_satuan ? ` — Rp${Number(p.harga_satuan).toLocaleString('id-ID')}` : ''}</li>`)
        .join('');

      const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Store',
            name: storeName,
            url: canonical,
            description,
            image: storeImage,
            ...(city ? { address: { '@type': 'PostalAddress', addressLocality: city, addressCountry: 'ID' } } : {})
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${SITE_ORIGIN}/` },
              { '@type': 'ListItem', position: 2, name: 'Katalog', item: `${SITE_ORIGIN}/katalog` },
              { '@type': 'ListItem', position: 3, name: storeName, item: canonical }
            ]
          }
        ]
      };

      const html = injectMeta(template, {
        title: `${storeName} — Etalase UMKM ${city ? `di ${city} ` : ''}| TemuUsaha`,
        description,
        canonical,
        ogImage: storeImage,
        jsonLd,
        prerenderHtml: `<h1>${escapeHtml(storeName)}</h1>${city ? `<p>${escapeHtml(city)}</p>` : ''}<p>${escapeHtml(description)}</p>${productListHtml ? `<ul>${productListHtml}</ul>` : ''}`
      });

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      res.statusCode = 200;
      res.end(html);
      return;
    } catch {
      // Fallback ke template standar jika query gagal
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.statusCode = 200;
  res.end(template);
}
