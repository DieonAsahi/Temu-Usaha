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
  if (message.includes('isi kuantitas dan satuan pembelian bahan dengan benar')) return 'Isi kuantitas dan satuan pembelian bahan dengan benar.';
  if (message.includes('sumber pasokan tidak valid')) return 'Sumber pasokan pada ruang chat ini belum terhubung ke produk/listing aktif.';
  if (message.includes('tunggu semua peserta mengonfirmasi penerimaan')) {
    return 'Tunggu semua peserta mengonfirmasi penerimaan barang terlebih dahulu sebelum menandai selesai.';
  }
  if (message.includes('penjual tidak dapat membeli produk miliknya sendiri')) {
    return 'Penjual tidak dapat membeli produk miliknya sendiri.';
  }
  if (message.includes('tidak dapat keluar selama masih memiliki pesanan')) {
    return 'Tidak dapat keluar selama masih memiliki pesanan/komitmen aktif di paket Beli Bareng.';
  }
  if (message.includes('pemasok belum menyetujui permintaan') || message.includes('tunggu persetujuan pemasok')) {
    return 'Menunggu persetujuan penjual / pemasok terlebih dahulu.';
  }
  if (message.includes('pgrst202') || message.includes('could not find the function') || message.includes('schema cache') || message.includes('pgrst')) {
    return 'Layanan sedang disinkronkan. Muat ulang halaman lalu coba lagi.';
  }
  if (message.includes('23505') || message.includes('duplicate key') || message.includes('unique constraint')) {
    return 'Data yang dimasukkan sudah digunakan. Silakan gunakan nilai lain.';
  }
  if (message.includes('42501') || message.includes('row-level security')) {
    return 'Akses Anda tidak diizinkan untuk tindakan ini.';
  }
  if (message.includes('bukan peserta ruang chat')) return 'Anda bukan peserta ruang chat ini.';
  return fallback;
}

/** Pemeta pesan error khusus autentikasi (Supabase Auth & database) agar ramah pengguna. */
export function mapAuthErrorMessage(
  error: unknown,
  fallback = 'Terjadi kendala koneksi saat memproses permintaan. Silakan coba beberapa saat lagi.'
): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : typeof error === 'string'
          ? error
          : '';
  const msg = raw.toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return 'Email atau password salah. Periksa kembali data Anda.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email belum diverifikasi. Masukkan kode OTP 6 digit dari email Anda.';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.';
  }
  if (msg.includes('token has expired') || msg.includes('otp_expired') || msg.includes('invalid token')) {
    return 'Kode OTP tidak valid atau sudah kedaluwarsa. Periksa kembali atau kirim ulang kode.';
  }
  if (msg.includes('email rate limit exceeded') || msg.includes('over_email_send_rate_limit') || msg.includes('rate limit')) {
    return 'Terlalu banyak permintaan kode. Tunggu sebentar sebelum mencoba lagi.';
  }
  if (msg.includes('password should be at least')) {
    return 'Password minimal 8 karakter.';
  }
  if (msg.includes('nama toko') || msg.includes('username') || msg.includes('duplicate key')) {
    return 'Nama toko sudah digunakan. Silakan pilih nama lain.';
  }
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) {
    return 'Terjadi kendala koneksi saat memproses permintaan. Silakan coba beberapa saat lagi.';
  }
  return fallback;
}
