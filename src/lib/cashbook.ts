/**
 * Rumus Buku Kas, HPP Multi-Bahan, dan Simulasi Margin Sejati sesuai Blueprint v2.4 (bagian 3.3 dan 3.5).
 * Semua fungsi di sini murni (tanpa efek samping) agar mudah diuji dan konsisten dengan Pricing Advisor.
 */
import type { CashbookCostScope, CashbookEntry } from '../types';

export const COST_SCOPE_LABEL: Record<CashbookCostScope, string> = {
  belanja_bahan: 'Belanja bahan',
  pemakaian_batch: 'Pemakaian batch',
  operasional: 'Operasional',
  penjualan: 'Penjualan'
};

function n(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Scope efektif sebuah catatan. Catatan lama tanpa cost_scope dianggap operasional / penjualan. */
export function scopeOf(entry: Pick<CashbookEntry, 'entry_type' | 'cost_scope'>): CashbookCostScope {
  if (entry.cost_scope) return entry.cost_scope;
  return entry.entry_type === 'pemasukan' ? 'penjualan' : 'operasional';
}

/** 1. Catat 1-Klik: Unit_Effective_Cost = Total_Bayar ÷ Qty. */
export function unitEffectiveCost(totalPaid: number, qty: number) {
  const q = n(qty);
  return q > 0 ? n(totalPaid) / q : 0;
}

export interface RecipeItem {
  name: string;
  qty: number;
  unit: string;
  unitCost: number;
}

/** 2. HPP Multi-Bahan: Biaya_Batch = Σ(Qty_k × Unit_Effective_Cost_k) + Biaya_Kemasan_Ops. */
export function batchCost(items: RecipeItem[], packagingOps: number) {
  const materials = items.reduce((total, item) => total + n(item.qty) * n(item.unitCost), 0);
  return { materials, packagingOps: Math.max(0, n(packagingOps)), total: materials + Math.max(0, n(packagingOps)) };
}

/** HPP_Unit = Biaya_Batch ÷ units_produced. Guard: units_produced ≥ 1. */
export function hppPerUnit(batchTotal: number, unitsProduced: number) {
  const units = Math.floor(n(unitsProduced));
  if (units < 1) return null;
  return n(batchTotal) / units;
}

/** Target margin valid: 0 ≤ M < 100. */
export function isValidMargin(marginPct: number) {
  const m = Number(marginPct);
  return Number.isFinite(m) && m >= 0 && m < 100;
}

/** 3. Simulasi Margin Sejati: Harga_Jual = HPP_Unit ÷ (1 − M ÷ 100). */
export function sellingPriceForMargin(hpp: number, marginPct: number) {
  if (!isValidMargin(marginPct)) return null;
  return n(hpp) / (1 - marginPct / 100);
}

/** Pembulatan harga jual ke atas ke kelipatan Rp100 agar tidak pernah di bawah target margin. */
export function roundUpPrice(value: number, step = 100) {
  return Math.ceil(n(value) / step) * step;
}

/** Margin_% = ((Harga_Jual − HPP_Unit) ÷ Harga_Jual) × 100. */
export function marginPct(price: number, hpp: number) {
  const p = n(price);
  if (p <= 0) return -100;
  return ((p - n(hpp)) / p) * 100;
}

export type PricingZone = 'rugi' | 'tipis' | 'stabil' | 'sehat';

/** 4 Zona Pricing Advisor tanpa dead zone (Blueprint 3.5). */
export function pricingZone(margin: number): PricingZone {
  if (margin <= 0) return 'rugi';
  if (margin < 15) return 'tipis';
  if (margin < 30) return 'stabil';
  return 'sehat';
}

export const ZONE_META: Record<PricingZone, { label: string; tone: 'danger' | 'warning' | 'neutral' | 'success' }> = {
  rugi: { label: 'Rugi', tone: 'danger' },
  tipis: { label: 'Margin Tipis', tone: 'warning' },
  stabil: { label: 'Margin Stabil', tone: 'neutral' },
  sehat: { label: 'Untung Sehat', tone: 'success' }
};

export interface PricingAdvice {
  zone: PricingZone;
  margin: number;
  /** Harga usulan. Untuk zona Stabil sama dengan harga sekarang (info saja). */
  suggestedPrice: number;
  text: string;
}

/**
 * Usulan aksi otomatis per zona:
 * - Rugi: naikkan ke titik aman (target margin 20%).
 * - Tipis: naik bertahap +10%.
 * - Stabil: pertahankan harga.
 * - Sehat: promo aman diskon 10%, dengan lantai wajib ≥ HPP × 1,15.
 */
export function pricingAdvice(price: number, hpp: number): PricingAdvice {
  const margin = marginPct(price, hpp);
  const zone = pricingZone(margin);
  if (zone === 'rugi') {
    const target = roundUpPrice(sellingPriceForMargin(hpp, 20) ?? 0);
    return { zone, margin, suggestedPrice: target, text: 'Harga jual di bawah HPP. Naikkan ke titik aman (margin 20%) atau cari bahan lebih murah.' };
  }
  if (zone === 'tipis') {
    return { zone, margin, suggestedPrice: roundUpPrice(price * 1.1), text: 'Untung masih tipis. Naikkan harga bertahap 10% atau buat paket beli 2.' };
  }
  if (zone === 'stabil') {
    return { zone, margin, suggestedPrice: price, text: 'Margin sehat-stabil. Pertahankan harga dan pantau kenaikan HPP bahan baku.' };
  }
  const floor = roundUpPrice(hpp * 1.15);
  const promo = Math.max(floor, roundUpPrice(price * 0.9));
  return { zone, margin, suggestedPrice: promo, text: 'Untung sehat. Promo aman diskon hingga 10% tetap di atas HPP × 1,15.' };
}

/** Laba_Bersih = (Harga_Jual − HPP_Unit) × Qty_Terjual. */
export function netProfit(price: number, hpp: number, qty: number) {
  return (n(price) - n(hpp)) * n(qty);
}

export interface CashbookTotals {
  income: number;
  incomeCount: number;
  /** Pengeluaran riil: belanja bahan + operasional. Pemakaian batch tidak dihitung. */
  expenses: number;
  net: number;
  materialPurchases: number;
  materialUsed: number;
  usedPct: number;
}

export function cashbookTotals(entries: CashbookEntry[]): CashbookTotals {
  let income = 0;
  let incomeCount = 0;
  let expenses = 0;
  let materialPurchases = 0;
  let materialUsed = 0;
  for (const entry of entries) {
    const scope = scopeOf(entry);
    const amount = n(entry.amount);
    if (entry.entry_type === 'pemasukan') {
      income += amount;
      incomeCount += 1;
      continue;
    }
    if (scope === 'pemakaian_batch') {
      materialUsed += amount;
      continue;
    }
    expenses += amount;
    if (scope === 'belanja_bahan') materialPurchases += amount;
  }
  const usedPct = materialPurchases > 0 ? Math.min(100, (materialUsed / materialPurchases) * 100) : 0;
  return { income, incomeCount, expenses, net: income - expenses, materialPurchases, materialUsed, usedPct };
}

/** Batch terakhir: catatan pemakaian_batch terbaru dengan unit ≥ 1. */
export function latestBatch(entries: CashbookEntry[]) {
  const batches = entries
    .filter((entry) => scopeOf(entry) === 'pemakaian_batch' && n(entry.units_produced) >= 1)
    .sort((a, b) => b.entry_date.localeCompare(a.entry_date));
  const batch = batches[0];
  if (!batch) return null;
  return { entry: batch, cost: n(batch.amount), units: n(batch.units_produced), hpp: n(batch.amount) / n(batch.units_produced) };
}
