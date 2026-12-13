import { createClient } from '@supabase/supabase-js';

export const config = {
  runtime: 'edge'
};

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function resolveSafeOrigin(reqUrl: URL): string {
  const host = reqUrl.hostname.toLowerCase();
  const isAllowed =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.vercel.app') ||
    host.endsWith('temuusaha.id');
  if (isAllowed) return `${reqUrl.protocol}//${reqUrl.host}`;
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'https://temuusaha.vercel.app';
}

function toAbsoluteUrl(raw: unknown, origin: string): string {
  const val = String(raw ?? '').trim();
  if (!val) return `${origin}/icon-512x512.png`;
  if (val.startsWith('https://') || val.startsWith('http://')) return val;
  if (val.startsWith('/')) return `${origin}${val}`;
  return `${origin}/${val}`;
}

export default async function handler(req: Request): Promise<Response> {
  const reqUrl = new URL(req.url);
  const origin = resolveSafeOrigin(reqUrl);
  const slug = (reqUrl.searchParams.get('slug') || '').trim().toLowerCase();

  if (!/^[a-z0-9-]+$/.test(slug)) {
    return new Response(
      '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Toko Tidak Ditemukan — TemuUsaha</title></head><body><h1>Toko tidak ditemukan</h1></body></html>',
      { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
  if (!supabaseUrl || !supabaseAnonKey) {
    return new Response('Service unavailable', { status: 503 });
  }

  let store: Record<string, unknown> | null = null;
  let productList: Array<{
    id: string;
    judul_produk: string;
    harga: number;
    promo_price?: number | null;
    satuan_jual?: string;
    deskripsi?: string;
  }> = [];

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data: storeData } = await supabase
      .from('public_profiles')
      .select('id, nama_tampilan, nama_toko_profesi, slug_toko, bio_toko, foto, area_kota, store_banner_url')
      .eq('has_store', true)
      .eq('slug_toko', slug)
      .maybeSingle();

    store = (storeData as Record<string, unknown> | null) || null;
    if (store?.id) {
      const { data: products } = await supabase
        .from('showcase_products')
        .select('id, judul_produk, harga, promo_price, satuan_jual, deskripsi')
        .eq('owner_id', store.id)
        .neq('status', 'disembunyikan')
        .order('dibuat_pada', { ascending: false })
        .limit(20);
      productList = (products || []) as typeof productList;
    }
  } catch {
    return new Response('Service unavailable', { status: 503 });
  }

  if (!store) {
    return new Response(
      '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Toko Tidak Ditemukan — TemuUsaha</title></head><body><h1>Toko tidak ditemukan</h1></body></html>',
      { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  const storeName = String(store.nama_toko_profesi || store.nama_tampilan || 'Toko UMKM');
  const storeBio = String(store.bio_toko || `Jelajahi produk dan pasokan dari ${storeName} di TemuUsaha.`);
  const canonicalUrl = `${origin}/toko/${slug}`;
  const imageUrl = toAbsoluteUrl(store.store_banner_url || store.foto, origin);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: storeName,
    description: storeBio,
    url: canonicalUrl,
    image: imageUrl,
    address: store.area_kota ? { '@type': 'PostalAddress', addressLocality: String(store.area_kota), addressCountry: 'ID' } : undefined,
    makesOffer: productList.map((p) => ({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Product',
        name: p.judul_produk,
        description: p.deskripsi || p.judul_produk
      },
      price: p.promo_price != null && p.promo_price < p.harga ? p.promo_price : p.harga,
      priceCurrency: 'IDR'
    }))
  };

  const productsHtml = productList
    .map(
      (p) =>
        `<li><h2>${escapeHtml(p.judul_produk)}</h2><p>Rp ${escapeHtml(p.promo_price ?? p.harga)} / ${escapeHtml(p.satuan_jual || 'pcs')}</p><p>${escapeHtml(p.deskripsi || '')}</p></li>`
    )
    .join('\n');

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(storeName)} — Toko UMKM di TemuUsaha</title>
  <meta name="description" content="${escapeHtml(storeBio)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(storeName)} — Toko UMKM di TemuUsaha" />
  <meta property="og:description" content="${escapeHtml(storeBio)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(imageUrl)}" />
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
</head>
<body>
  <main>
    <h1>${escapeHtml(storeName)}</h1>
    <p>${escapeHtml(storeBio)}</p>
    <ul>${productsHtml}</ul>
  </main>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300'
    }
  });
}
