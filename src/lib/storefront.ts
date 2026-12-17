export function safeThemeColor(value?: string | null): string {
  return /^#[0-9a-f]{6}$/i.test(value || '') ? value! : '#065F46';
}
export function contrastTextColor(color: string): string {
  const hex = safeThemeColor(color).slice(1);
  const channels = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
  const luminance = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  return luminance > .179 ? '#000000' : '#FFFFFF';
}
export function safeBannerUrl(value?: string | null): string | null {
  try {
    if (!value || value.length > 2048 || /[\s"'();\\]/.test(value)) return null;
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function effectiveProductPrice(product: { harga: number; promo_price?: number | null }): number {
  const normal = Number(product.harga);
  const promo = product.promo_price == null ? NaN : Number(product.promo_price);
  return Number.isFinite(promo) && promo >= 0 && promo < normal ? promo : normal;
}
export function hasPromo(product: { harga: number; promo_price?: number | null }): boolean {
  return effectiveProductPrice(product) < Number(product.harga);
}
