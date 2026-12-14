/** Pesan generik untuk UI; jangan pernah meneruskan detail Supabase/PostgreSQL. */
export function mapSafeErrorMessage(error: unknown, fallback = 'Permintaan belum dapat diproses. Silakan coba lagi.'): string {
  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message || '').toLowerCase()
        : '';
  if (message.includes('network') || message.includes('fetch')) return 'Koneksi bermasalah. Periksa jaringan Anda lalu coba lagi.';
  if (message.includes('not authenticated') || message.includes('jwt') || message.includes('permission')) return 'Akses Anda tidak diizinkan untuk tindakan ini.';
  if (message.includes('titik cod')) return 'Isi titik pengajuan COD terlebih dahulu.';
  if (message.includes('stok produk tidak mencukupi') || message.includes('stok tidak mencukupi')) return 'Stok produk tidak mencukupi untuk jumlah pesanan ini.';
  if (message.includes('self-dealing') || message.includes('akun yang sama')) return 'Anda tidak dapat membuat kesepakatan dengan akun sendiri.';
  if (message.includes('menyetujui penawarannya sendiri')) return 'Menunggu persetujuan pihak lawan (pengaju tidak dapat menyetujui sendiri).';
  if (message.includes('jumlah pesanan harus lebih dari nol')) return 'Jumlah (Qty) minimal 1.';
  if (message.includes('harga satuan')) return 'Harga satuan tidak valid.';
  if (message.includes('ongkir')) return 'Ongkir tidak boleh negatif.';
  if (message.includes('bukan peserta ruang chat')) return 'Anda bukan peserta ruang chat ini.';
  return fallback;
}
