import qrcode from 'qrcode-generator';

/** SVG QR code (hitam di atas putih) untuk tautan toko. Tajam di ukuran apa pun dengan quiet zone minimal 4 modul. */
export function qrSvg(text: string, margin = 4): string {
  const cleanText = text.trim();
  const safeMargin = Math.max(4, margin);
  const qr = qrcode(0, 'M');
  qr.addData(cleanText);
  qr.make();
  const count = qr.getModuleCount();
  const size = count + safeMargin * 2;
  let path = '';
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) path += `M${col + safeMargin} ${row + safeMargin}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="100%" height="100%" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#FFFFFF"/><path d="${path}" fill="#000000"/></svg>`;
}

export function downloadQrSvg(text: string, fileName: string) {
  const blob = new Blob([qrSvg(text, 4)], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function storeUrl(slug: string) {
  const cleanSlug = slug.trim().replace(/^\/+/, '');
  const origin = (typeof window !== 'undefined' && window.location?.origin)
    ? window.location.origin.replace(/\/+$/, '')
    : 'https://temuusaha.id';
  return `${origin}/toko/${cleanSlug}`;
}

export function displayUrl(url: string) {
  return url.replace(/^https?:\/\//, '');
}
