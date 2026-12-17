export function isNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msg = err instanceof Error ? err.message : String(err || '');
  return /failed to fetch|networkerror|network request failed|err_internet_disconnected|timeout|timed out|load failed/i.test(msg);
}

export function toFriendlyErrorMessage(err: unknown, fallback = 'Coba sebentar lagi.'): string {
  if (isNetworkError(err)) {
    return 'Periksa koneksi internetmu, lalu coba lagi.';
  }
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : String((err as { message?: string })?.message || '');
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: string }).code || '') : '';
  const status = typeof err === 'object' && err !== null && 'status' in err ? Number((err as { status?: number }).status) : 0;

  if (status === 401 || /jwt|expired|invalid token|not authenticated|unauthorized/i.test(raw)) {
    return 'Sesi kamu sudah berakhir. Silakan masuk kembali.';
  }
  if (status === 403 || code === '42501' || /permission denied|row-level security|forbidden/i.test(raw)) {
    return 'Kamu tidak memiliki akses untuk tindakan ini.';
  }
  if (code === '23505' || /duplicate key|already exists/i.test(raw)) {
    return 'Data sudah ada atau sedang digunakan.';
  }

  // Teruskan pesan validasi bisnis berbahasa Indonesia yang sudah ramah
  const trimmed = raw.trim();
  if (
    trimmed &&
    trimmed.length <= 160 &&
    !/error:|exception|postgres|syntax|unexpected|undefined|null|stack|select |insert |update |delete /i.test(trimmed) &&
    /[a-z]/i.test(trimmed) &&
    /(tidak|belum|sudah|harus|hanya|minimal|maksimal|gagal|pilih|ketik|masukkan|silakan|komunitas|ketua|pengguna|slug|nomor|nama|stok|harga|sesi)/i.test(trimmed)
  ) {
    return trimmed;
  }

  return fallback;
}
