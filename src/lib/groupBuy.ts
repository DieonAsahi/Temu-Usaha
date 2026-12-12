/**
 * Perhitungan Paket Beli Bareng (Blueprint v2.4):
 * - Biaya barang anggota = porsi × harga grosir.
 * - Ongkir dibagi menurut metode: proporsional jumlah, proporsional nilai belanja, atau rata.
 * - Smart Cost Check: eceran × qty dibanding (grosir × qty + ongkir).
 */
import type { CommunityGroupBuy, CommunityGroupBuyItem, GroupBuyStatus, ShippingSplitMode } from '../types';

export const SPLIT_LABEL: Record<ShippingSplitMode, { title: string; desc: string }> = {
  proportional_qty: { title: 'Proporsional Jumlah/Berat', desc: 'Ongkir dibagi sesuai porsi kg masing-masing. (Default)' },
  proportional_value: { title: 'Proporsional Nilai Belanja', desc: 'Ongkir dibagi sesuai total rupiah belanja.' },
  equal: { title: 'Bagi Rata', desc: 'Ongkir dibagi sama besar untuk semua anggota.' }
};

export const STATUS_LABEL: Record<GroupBuyStatus, string> = {
  open: 'Terbuka',
  locked: 'Dikunci & Negosiasi',
  completed: 'Selesai',
  cancelled: 'Dibatalkan'
};

const n = (value: unknown) => (Number.isFinite(Number(value)) ? Number(value) : 0);

export function buyStatus(buy: CommunityGroupBuy): GroupBuyStatus {
  if (buy.status) return buy.status;
  return buy.is_finalized ? 'locked' : 'open';
}

export interface MemberShare {
  item: CommunityGroupBuyItem;
  qty: number;
  pct: number;
  goods: number;
  shipping: number;
  total: number;
  retail: number;
  /** Positif = lebih hemat dari eceran. */
  saving: number;
  commitState: 'setuju' | 'belum' | 'konfirmasi-ulang';
}

export function memberShares(buy: CommunityGroupBuy, items: CommunityGroupBuyItem[]): MemberShare[] {
  const unit = n(buy.unit_price);
  const shipping = n(buy.shipping_cost);
  const retailUnit = n(buy.retail_ref_price);
  const mode = buy.shipping_split_mode || 'proportional_qty';
  const active = items.filter((item) => n(item.quantity) > 0);
  const totalQty = active.reduce((sum, item) => sum + n(item.quantity), 0);
  const totalGoods = totalQty * unit;
  const shares = active.map((item) => {
    const qty = n(item.quantity);
    const goods = qty * unit;
    let ship = 0;
    if (shipping > 0 && active.length) {
      if (mode === 'equal') ship = shipping / active.length;
      else if (mode === 'proportional_value') ship = totalGoods > 0 ? (goods / totalGoods) * shipping : shipping / active.length;
      else ship = totalQty > 0 ? (qty / totalQty) * shipping : 0;
    }
    return { item, qty, goods, shipping: ship };
  });
  // Pembulatan ke rupiah tanpa kehilangan total ongkir: sisa pembulatan ditaruh di porsi terbesar.
  const rounded = shares.map((share) => Math.round(share.shipping));
  const drift = Math.round(shipping) - rounded.reduce((sum, value) => sum + value, 0);
  if (drift && rounded.length) {
    const biggest = shares.reduce((best, share, index) => (share.qty > shares[best].qty ? index : best), 0);
    rounded[biggest] += drift;
  }
  return shares.map((share, index) => {
    const total = Math.round(share.goods) + rounded[index];
    const retail = retailUnit > 0 ? Math.round(retailUnit * share.qty) : 0;
    const committed = Boolean(share.item.is_committed);
    const changed = committed && share.item.committed_total_amount != null && Math.round(n(share.item.committed_total_amount)) !== total;
    return {
      item: share.item,
      qty: share.qty,
      pct: totalQty > 0 ? Math.round((share.qty / totalQty) * 100) : 0,
      goods: Math.round(share.goods),
      shipping: rounded[index],
      total,
      retail,
      saving: retail ? retail - total : 0,
      commitState: changed ? 'konfirmasi-ulang' : committed ? 'setuju' : 'belum'
    } satisfies MemberShare;
  });
}

export interface BuySummary {
  totalQty: number;
  goods: number;
  shipping: number;
  total: number;
  retail: number;
  /** Positif = hemat, negatif = lebih mahal dari eceran. */
  saving: number;
  /** Ongkir maksimal agar patungan tidak lebih mahal dari eceran (null bila eceran belum diisi). */
  maxShipping: number | null;
  committedCount: number;
  memberCount: number;
}

export function buySummary(buy: CommunityGroupBuy, items: CommunityGroupBuyItem[]): BuySummary {
  const shares = memberShares(buy, items);
  const totalQty = shares.reduce((sum, share) => sum + share.qty, 0);
  const goods = shares.reduce((sum, share) => sum + share.goods, 0);
  const shipping = Math.round(n(buy.shipping_cost));
  const retailUnit = n(buy.retail_ref_price);
  const retail = retailUnit > 0 ? Math.round(retailUnit * totalQty) : 0;
  return {
    totalQty,
    goods,
    shipping,
    total: goods + shipping,
    retail,
    saving: retail ? retail - (goods + shipping) : 0,
    maxShipping: retail ? Math.max(0, retail - goods) : null,
    committedCount: shares.filter((share) => share.commitState === 'setuju').length,
    memberCount: shares.length
  };
}

export function formatQty(value: number) {
  return (Number.isFinite(value) ? value : 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });
}
