/** Format mata uang DS v2: Rp14.500 (titik ribuan, tanpa spasi). */
export function formatRupiah(value: number | null | undefined): string {
  const amount = Number(value);
  return `Rp${Math.round(Number.isFinite(amount) ? amount : 0).toLocaleString('id-ID')}`;
}
