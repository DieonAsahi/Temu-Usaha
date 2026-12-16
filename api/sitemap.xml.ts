import { createClient } from '@supabase/supabase-js';

export const config = {
  runtime: 'edge'
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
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

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const origin = resolveSafeOrigin(url);
  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

  const urls: string[] = [
    `<url><loc>${escapeXml(origin)}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    `<url><loc>${escapeXml(origin)}/katalog</loc><changefreq>daily</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${escapeXml(origin)}/login</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
    `<url><loc>${escapeXml(origin)}/register</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>`
  ];

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseAnonKey);
      const { data } = await supabase
        .from('public_profiles')
        .select('slug_toko, dibuat_pada')
        .eq('has_store', true)
        .not('slug_toko', 'is', null)
        .limit(1000);

      for (const row of (data || []) as Array<{ slug_toko?: string; dibuat_pada?: string }>) {
        const slug = (row.slug_toko || '').trim();
        if (!/^[a-z0-9-]+$/.test(slug)) continue;
        const lastmod = row.dibuat_pada ? `<lastmod>${escapeXml(String(row.dibuat_pada).slice(0, 10))}</lastmod>` : '';
        urls.push(`<url><loc>${escapeXml(`${origin}/toko/${slug}`)}</loc>${lastmod}<changefreq>daily</changefreq><priority>0.8</priority></url>`);
      }
    } catch {
      // Tetap kembalikan sitemap dasar jika query gagal
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400'
    }
  });
}
