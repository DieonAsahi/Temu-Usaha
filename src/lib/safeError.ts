/** Pesan generik untuk UI; jangan pernah meneruskan detail Supabase/PostgreSQL. */
export function mapSafeErrorMessage(error: unknown, fallback = 'Permintaan belum dapat diproses. Silakan coba lagi.'): string {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  if (message.includes('network') || message.includes('fetch')) return 'Koneksi bermasalah. Periksa jaringan Anda lalu coba lagi.';
  if (message.includes('not authenticated') || message.includes('jwt') || message.includes('permission')) return 'Akses Anda tidak diizinkan untuk tindakan ini.';
  return fallback;
}
