/** Tema warna toko publik (DS v2 4.12). Hanya menggantikan hijau tua dan Mint Tint di area konten toko. */
export const DEFAULT_STORE_THEME = '#065F46';

export const STORE_THEME_PRESETS = [
  { name: 'Hijau', hex: '#065F46' },
  { name: 'Arang', hex: '#292524' },
  { name: 'Terakota', hex: '#9A3412' },
  { name: 'Navy', hex: '#1E3A5F' },
  { name: 'Marun', hex: '#881337' },
  { name: 'Malam', hex: '#0F172A' }
] as const;

export function normalizeHex(value?: string | null): string {
  const raw = (value || '').trim();
  const short = /^#?([0-9a-f]{3})$/i.exec(raw);
  if (short) return `#${short[1].split('').map((c) => c + c).join('')}`.toUpperCase();
  const full = /^#?([0-9a-f]{6})$/i.exec(raw);
  return full ? `#${full[1]}`.toUpperCase() : DEFAULT_STORE_THEME;
}

function channels(hex: string): [number, number, number] {
  const clean = normalizeHex(hex).slice(1);
  return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Warna teks tombol otomatis: putih pada warna gelap, gelap (#0F2A24) pada warna terang. */
export function onAccentText(hex: string): string {
  const bg = luminance(hex);
  const contrastWhite = 1.05 / (bg + 0.05);
  const contrastInk = (bg + 0.05) / (luminance('#0F2A24') + 0.05);
  return contrastWhite >= contrastInk ? '#FFFFFF' : '#0F2A24';
}

/** Versi tint (pengganti Mint Tint) dari warna tema: dicampur 88% putih. */
export function tintOf(hex: string): string {
  const [r, g, b] = channels(hex).map((c) => Math.round(c + (255 - c) * 0.88));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function storeThemeVars(hex?: string | null): Record<string, string> {
  const accent = normalizeHex(hex);
  return { '--store-accent': accent, '--store-on-accent': onAccentText(accent), '--store-tint': tintOf(accent) };
}
