import {
  CatalogSignalType,
  RecommendationBadge,
  UnifiedCatalogCategory,
  UserCatalogSignal
} from '../types';

export const UNIFIED_CATALOG_CATEGORIES: readonly UnifiedCatalogCategory[] = [
  'Bahan Baku Usaha',
  'Kemasan & Perlengkapan',
  'Kuliner',
  'Fesyen & Batik',
  'Kerajinan'
] as const;

export interface CatalogRankableItem {
  id: string;
  kind: 'listing' | 'product';
  title: string;
  category: string;
  unifiedCategory: UnifiedCatalogCategory;
  searchText: string;
  baseMaterial?: string | null;
  ownerId?: string;
  distanceKm?: number | null;
  createdAt: string;
}

export interface TransactionBasket {
  id: string;
  tokens: string[];
}

export interface AprioriRule {
  antecedent: string;
  consequent: string;
  support: number;
  confidence: number;
  lift: number;
  pairCount: number;
}

export interface AprioriOptions {
  minSupport?: number;
  minConfidence?: number;
  nowMs?: number;
}

export interface RankedCatalogEntry<T> {
  item: T;
  score: number;
  affinityScore: number;
  aprioriScore: number;
  tier: number;
  badge: RecommendationBadge;
  matchedRule?: AprioriRule;
}

const SIGNAL_WEIGHTS: Record<
  CatalogSignalType,
  { item: number; category: number; keyword: number; anchor: number }
> = {
  purchase: { item: 120, category: 55, keyword: 45, anchor: 1.0 },
  search: { item: 50, category: 24, keyword: 30, anchor: 0.65 },
  view: { item: 14, category: 7, keyword: 9, anchor: 0.2 }
};

export function mapToUnifiedCategory(
  rawCategory?: string | null,
  _kind: 'listing' | 'product' = 'product'
): UnifiedCatalogCategory {
  const normalized = (rawCategory || '').toLowerCase().trim();
  if (!normalized) return 'Bahan Baku Usaha';

  if (
    normalized === 'kemasan & perlengkapan' ||
    normalized.includes('kemasan') ||
    normalized.includes('perlengkapan') ||
    normalized.includes('kardus') ||
    normalized.includes('kertas')
  ) {
    return 'Kemasan & Perlengkapan';
  }
  if (
    normalized === 'kuliner' ||
    normalized.includes('kuliner') ||
    normalized.includes('jamur') ||
    normalized.includes('makanan') ||
    normalized.includes('minuman')
  ) {
    return 'Kuliner';
  }
  if (
    normalized === 'fesyen & batik' ||
    normalized.includes('fesyen') ||
    normalized.includes('batik') ||
    normalized.includes('mode') ||
    normalized.includes('tekstil') ||
    normalized.includes('perca') ||
    normalized.includes('kain')
  ) {
    return 'Fesyen & Batik';
  }
  if (
    normalized === 'kerajinan' ||
    normalized.includes('kerajinan') ||
    normalized.includes('kriya') ||
    normalized.includes('aksesoris') ||
    normalized.includes('anyam')
  ) {
    return 'Kerajinan';
  }
  return 'Bahan Baku Usaha';
}

const SUPPLY_STOPWORDS = new Set([
  'dan', 'atau', 'dari', 'yang', 'untuk', 'dengan', 'pada', 'ke', 'di',
  'ini', 'itu', 'oleh', 'sebagai', 'bahan', 'olahan', 'lokal', 'usaha',
  'produk', 'baku', 'bekas', 'layak', 'pakai', 'alami', 'asli', 'murni',
  'berkualitas', 'ramah', 'lingkungan', 'daur', 'ulang', 'kreatif'
]);

function tokenizeText(input?: string | null): string[] {
  if (!input) return [];
  return input
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2);
}

function tokenizeMeaningfulBase(input?: string | null): string[] {
  return tokenizeText(input).filter((token) => token.length >= 3 && !SUPPLY_STOPWORDS.has(token));
}

function recencyMultiplier(createdAt: string, nowMs: number): number {
  const ts = new Date(createdAt).getTime();
  if (!Number.isFinite(ts)) return 0.75;
  const ageDays = Math.max(0, (nowMs - ts) / (24 * 3600 * 1000));
  return Math.max(0.45, Math.min(1, 1 / (1 + ageDays * 0.04)));
}

export function itemToken(itemId: string): string {
  return `item:${itemId}`;
}

export function categoryToken(categoryName: string): string {
  return `cat:${mapToUnifiedCategory(categoryName)}`;
}

export function buildBasketsFromRecords(params: {
  deals?: Array<{ pencari_id: string; listing_id: string; category_nama?: string; status?: string }>;
  groupPickups?: Array<{
    id: string;
    listing_id: string;
    category_nama?: string;
    members?: Array<{ user_id: string }>;
  }>;
  groupBuys?: Array<{
    id: string;
    community_id: string;
    listing_id?: string | null;
    product_id?: string | null;
    product_name?: string;
  }>;
  groupBuyItems?: Array<{ group_buy_id: string; user_id: string }>;
  signals?: UserCatalogSignal[];
  catalogItems?: CatalogRankableItem[];
}): TransactionBasket[] {
  const baskets: TransactionBasket[] = [];
  const itemMap = new Map<string, CatalogRankableItem>();
  for (const item of params.catalogItems || []) {
    itemMap.set(item.id, item);
  }

  // 1. Transaksi pembeli: gabungkan semua barang/kategori yang pernah dipesan pembeli yang sama
  const dealsByBuyer = new Map<string, Set<string>>();
  for (const deal of params.deals || []) {
    if (deal.status === 'batal') continue;
    const set = dealsByBuyer.get(deal.pencari_id) || new Set<string>();
    if (deal.listing_id) set.add(itemToken(deal.listing_id));
    const cat = deal.category_nama || itemMap.get(deal.listing_id)?.unifiedCategory;
    if (cat) set.add(categoryToken(cat));
    dealsByBuyer.set(deal.pencari_id, set);
  }
  for (const [buyerId, tokens] of dealsByBuyer.entries()) {
    if (tokens.size >= 2) {
      baskets.push({ id: `deal-buyer:${buyerId}`, tokens: [...tokens] });
    }
  }

  // 2. Patungan angkut: peserta patungan yang juga membeli di listing/kategori lain
  const pickupByUser = new Map<string, Set<string>>();
  for (const pickup of params.groupPickups || []) {
    const cat = pickup.category_nama || itemMap.get(pickup.listing_id)?.unifiedCategory;
    for (const member of pickup.members || []) {
      const set = pickupByUser.get(member.user_id) || new Set<string>();
      if (pickup.listing_id) set.add(itemToken(pickup.listing_id));
      if (cat) set.add(categoryToken(cat));
      pickupByUser.set(member.user_id, set);
    }
  }
  for (const [userId, tokens] of pickupByUser.entries()) {
    if (tokens.size >= 2) {
      baskets.push({ id: `pickup-user:${userId}`, tokens: [...tokens] });
    }
  }

  // 3. Patungan komunitas: peserta pembelian komunitas yang membeli item/kategori bersama
  const buyById = new Map<string, NonNullable<typeof params.groupBuys>[number]>();
  for (const buy of params.groupBuys || []) {
    buyById.set(buy.id, buy);
  }
  const communityUserTokens = new Map<string, Set<string>>();
  for (const entry of params.groupBuyItems || []) {
    const buy = buyById.get(entry.group_buy_id);
    if (!buy) continue;
    const set = communityUserTokens.get(entry.user_id) || new Set<string>();
    const refId = buy.product_id || buy.listing_id;
    if (refId) {
      set.add(itemToken(refId));
      const matched = itemMap.get(refId);
      if (matched) set.add(categoryToken(matched.unifiedCategory));
    }
    if (buy.product_name) {
      set.add(categoryToken(mapToUnifiedCategory(buy.product_name)));
    }
    communityUserTokens.set(entry.user_id, set);
  }
  for (const [userId, tokens] of communityUserTokens.entries()) {
    if (tokens.size >= 2) {
      baskets.push({ id: `community-user:${userId}`, tokens: [...tokens] });
    }
  }

  // 4. Keranjang sinyal pembelian pengguna per akun & hari
  // Hanya membentuk basket jika pengguna membeli >= 2 item berbeda di hari tersebut,
  // sehingga pembelian tunggal tidak memicu aturan palsu item -> kategori.
  const purchaseByUserDay = new Map<string, { itemTokens: Set<string>; catTokens: Set<string> }>();
  for (const sig of params.signals || []) {
    if (sig.signal_type !== 'purchase' || !sig.item_id) continue;
    const dayKey = (sig.created_at || '').slice(0, 10) || 'recent';
    const userDayKey = `${sig.user_id || 'local'}:${dayKey}`;
    const bucket = purchaseByUserDay.get(userDayKey) || { itemTokens: new Set<string>(), catTokens: new Set<string>() };
    bucket.itemTokens.add(itemToken(sig.item_id));
    if (sig.category) bucket.catTokens.add(categoryToken(sig.category));
    purchaseByUserDay.set(userDayKey, bucket);
  }
  for (const [userDayKey, bucket] of purchaseByUserDay.entries()) {
    if (bucket.itemTokens.size >= 2) {
      baskets.push({
        id: `user-purchase:${userDayKey}`,
        tokens: [...bucket.itemTokens, ...bucket.catTokens]
      });
    }
  }

  // 5. Keterkaitan bahan dasar <-> produk olahan antar-item di katalog
  // Dibatasi maksimal 1 pemasok bahan baku paling cocok per produk agar tidak membanjiri basket.
  const listings = (params.catalogItems || []).filter((item) => item.kind === 'listing');
  const products = (params.catalogItems || []).filter((item) => item.kind === 'product');
  for (const product of products) {
    if (!product.baseMaterial) continue;
    const baseWords = tokenizeMeaningfulBase(product.baseMaterial);
    if (!baseWords.length) continue;

    let bestListing: CatalogRankableItem | null = null;
    let bestOverlap = 0;
    for (const listing of listings) {
      const listingWords = new Set(tokenizeText(listing.searchText));
      const overlap = baseWords.filter((word) => listingWords.has(word)).length;
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestListing = listing;
      }
    }

    if (bestListing && bestOverlap > 0) {
      baskets.push({
        id: `supply-link:${bestListing.id}:${product.id}`,
        tokens: [
          itemToken(bestListing.id),
          categoryToken(bestListing.unifiedCategory),
          itemToken(product.id),
          categoryToken(product.unifiedCategory)
        ]
      });
    }
  }

  return baskets;
}

export function mineAprioriRules(
  baskets: TransactionBasket[],
  options: { minSupport?: number; minConfidence?: number } = {}
): AprioriRule[] {
  const normalizedBaskets = baskets
    .map((basket) => Array.from(new Set(basket.tokens.filter(Boolean))))
    .filter((tokens) => tokens.length >= 2);

  const totalBaskets = normalizedBaskets.length;
  if (totalBaskets === 0) return [];

  const minSupport = options.minSupport ?? 0.05;
  const minConfidence = options.minConfidence ?? 0.25;

  // Step 1: Hitung frekuensi 1-itemset (L1)
  const singleCounts = new Map<string, number>();
  for (const tokens of normalizedBaskets) {
    for (const token of tokens) {
      singleCounts.set(token, (singleCounts.get(token) || 0) + 1);
    }
  }

  const frequentSingles = new Set<string>();
  for (const [token, count] of singleCounts.entries()) {
    if (count / totalBaskets >= minSupport) {
      frequentSingles.add(token);
    }
  }

  // Step 2: Bangkitkan & hitung 2-itemset (L2) dari L1
  const pairCounts = new Map<string, number>();
  for (const tokens of normalizedBaskets) {
    const valid = tokens.filter((token) => frequentSingles.has(token)).sort();
    for (let i = 0; i < valid.length; i++) {
      for (let j = i + 1; j < valid.length; j++) {
        const key = `${valid[i]}||${valid[j]}`;
        pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
      }
    }
  }

  // Step 3: Bentuk aturan asosiasi A -> B beserta Support, Confidence, Lift
  const rules: AprioriRule[] = [];
  for (const [pairKey, pairCount] of pairCounts.entries()) {
    const support = pairCount / totalBaskets;
    if (support < minSupport) continue;

    const [a, b] = pairKey.split('||');
    const countA = singleCounts.get(a) || 0;
    const countB = singleCounts.get(b) || 0;
    if (countA <= 0 || countB <= 0) continue;

    const confAB = pairCount / countA;
    if (confAB >= minConfidence) {
      const supportB = countB / totalBaskets;
      rules.push({
        antecedent: a,
        consequent: b,
        support,
        confidence: confAB,
        lift: supportB > 0 ? confAB / supportB : 1,
        pairCount
      });
    }

    const confBA = pairCount / countB;
    if (confBA >= minConfidence) {
      const supportA = countA / totalBaskets;
      rules.push({
        antecedent: b,
        consequent: a,
        support,
        confidence: confBA,
        lift: supportA > 0 ? confBA / supportA : 1,
        pairCount
      });
    }
  }

  return rules.sort((x, y) => {
    if (y.confidence !== x.confidence) return y.confidence - x.confidence;
    if (y.support !== x.support) return y.support - x.support;
    return y.lift - x.lift;
  });
}

export function computeItemAffinity(
  item: CatalogRankableItem,
  signals: UserCatalogSignal[],
  nowMs: number = Date.now()
): {
  affinityScore: number;
  hasPurchaseMatch: boolean;
  hasSearchMatch: boolean;
  hasViewMatch: boolean;
} {
  let purchaseScore = 0;
  let searchScore = 0;
  let viewScore = 0;
  let hasPurchaseMatch = false;
  let hasSearchMatch = false;
  let hasViewMatch = false;

  const haystack = `${item.title} ${item.category} ${item.unifiedCategory} ${item.baseMaterial || ''} ${item.searchText}`.toLowerCase();

  for (const signal of signals) {
    const weights = SIGNAL_WEIGHTS[signal.signal_type];
    if (!weights) continue;

    const decay = recencyMultiplier(signal.created_at, nowMs);
    let signalScore = 0;

    if (signal.item_id) {
      if (signal.item_id === item.id) {
        signalScore += weights.item;
        if (signal.signal_type === 'purchase') hasPurchaseMatch = true;
        else if (signal.signal_type === 'search') hasSearchMatch = true;
        else if (signal.signal_type === 'view') hasViewMatch = true;
      } else if (signal.category) {
        const sigUnified = mapToUnifiedCategory(signal.category);
        if (sigUnified === item.unifiedCategory) {
          signalScore += weights.category * 0.35;
        }
      }
    } else {
      let matchedNoItemSignal = false;
      if (signal.category) {
        const sigUnified = mapToUnifiedCategory(signal.category);
        const rawMatch = signal.category.toLowerCase().trim() === item.category.toLowerCase().trim();
        const unifiedMatch = sigUnified === item.unifiedCategory;
        if (rawMatch) {
          signalScore += weights.category;
          matchedNoItemSignal = true;
        } else if (unifiedMatch) {
          signalScore += weights.category * 0.85;
          matchedNoItemSignal = true;
        }
      }

      if (signal.keyword) {
        const kw = signal.keyword.toLowerCase().trim();
        if (kw.length >= 2) {
          if (haystack.includes(kw)) {
            signalScore += weights.keyword;
            matchedNoItemSignal = true;
          } else {
            const kwTokens = tokenizeText(kw);
            if (kwTokens.length > 0) {
              const matchedCount = kwTokens.filter((token) => haystack.includes(token)).length;
              if (matchedCount > 0) {
                signalScore += weights.keyword * (matchedCount / kwTokens.length) * 0.8;
                matchedNoItemSignal = true;
              }
            }
          }
        }
      }

      if (matchedNoItemSignal) {
        if (signal.signal_type === 'purchase') hasPurchaseMatch = true;
        else if (signal.signal_type === 'search') hasSearchMatch = true;
        else if (signal.signal_type === 'view') hasViewMatch = true;
      }
    }

    if (signalScore > 0) {
      const weightedDelta = signalScore * decay;
      if (signal.signal_type === 'purchase') purchaseScore += weightedDelta;
      else if (signal.signal_type === 'search') searchScore += weightedDelta;
      else if (signal.signal_type === 'view') viewScore += weightedDelta;
    }
  }

  // Batasi skor search & view agar pencarian/lihat berulang tidak pernah mengalahkan skor pembelian nyata
  const cappedSearchScore = Math.min(85, searchScore);
  const cappedViewScore = Math.min(30, viewScore);
  const affinityScore = purchaseScore + cappedSearchScore + cappedViewScore;

  return {
    affinityScore,
    hasPurchaseMatch,
    hasSearchMatch,
    hasViewMatch
  };
}

export function rankCatalogItems<T extends CatalogRankableItem>(
  items: T[],
  signals: UserCatalogSignal[],
  baskets: TransactionBasket[],
  options: AprioriOptions = {}
): RankedCatalogEntry<T>[] {
  const nowMs = options.nowMs ?? Date.now();
  const realBaskets = baskets.filter((basket) => !basket.id.startsWith('supply-link:'));
  const supplyBaskets = baskets.filter((basket) => basket.id.startsWith('supply-link:'));
  const realRules = mineAprioriRules(realBaskets, {
    minSupport: options.minSupport ?? 0.05,
    minConfidence: options.minConfidence ?? 0.25
  });
  const supplyRules = mineAprioriRules(supplyBaskets, {
    minSupport: Math.min(options.minSupport ?? 0.05, 0.02),
    minConfidence: options.minConfidence ?? 0.25
  });
  const rules = [...realRules, ...supplyRules];

  // Bangun himpunan anchor dari riwayat beli & cari (purchase & search)
  const anchorWeights = new Map<string, number>();
  for (const signal of signals) {
    if (signal.signal_type === 'view') continue;
    const baseWeight = SIGNAL_WEIGHTS[signal.signal_type]?.anchor ?? 0;
    if (baseWeight <= 0) continue;
    const weighted = baseWeight * recencyMultiplier(signal.created_at, nowMs);
    if (signal.item_id) {
      const tok = itemToken(signal.item_id);
      anchorWeights.set(tok, Math.max(anchorWeights.get(tok) || 0, weighted));
    }
    if (signal.category) {
      const tok = categoryToken(signal.category);
      anchorWeights.set(tok, Math.max(anchorWeights.get(tok) || 0, weighted * 0.85));
    }
    if (!signal.item_id && signal.keyword) {
      const kwLower = signal.keyword.toLowerCase();
      for (const item of items) {
        if (item.searchText.toLowerCase().includes(kwLower) || item.title.toLowerCase().includes(kwLower)) {
          const itemTok = itemToken(item.id);
          anchorWeights.set(itemTok, Math.max(anchorWeights.get(itemTok) || 0, weighted * 0.8));
          const catTok = categoryToken(item.unifiedCategory);
          anchorWeights.set(catTok, Math.max(anchorWeights.get(catTok) || 0, weighted * 0.65));
        }
      }
    }
  }

  // Hitung skor rekomendasi pasangan dari Apriori rules (anchor -> consequent)
  const aprioriTargetScores = new Map<string, { score: number; rule: AprioriRule }>();
  for (const rule of rules) {
    const anchorWeight = anchorWeights.get(rule.antecedent);
    if (!anchorWeight) continue;
    // Jangan jadikan anchor utama yang sama sebagai consequent identik
    if (rule.antecedent === rule.consequent) continue;

    const ruleScore = anchorWeight * (rule.confidence * 36 + rule.support * 18 + Math.min(rule.lift, 3) * 2);
    const existing = aprioriTargetScores.get(rule.consequent);
    if (!existing || ruleScore > existing.score) {
      aprioriTargetScores.set(rule.consequent, { score: ruleScore, rule });
    }
  }

  const ranked = items.map((item): RankedCatalogEntry<T> => {
    const affinity = computeItemAffinity(item, signals, nowMs);

    const itemMatch = aprioriTargetScores.get(itemToken(item.id));
    const catMatch = aprioriTargetScores.get(categoryToken(item.unifiedCategory));
    const bestApriori =
      itemMatch && catMatch
        ? itemMatch.score >= catMatch.score
          ? itemMatch
          : catMatch
        : itemMatch || catMatch;

    const aprioriScore = bestApriori ? bestApriori.score : 0;

    // Penentuan tier agar urutannya konsisten dengan prioritas:
    // Tier 4: Cocok dengan riwayat dibeli (purchase) -> "Sering Dibeli"
    // Tier 3: Cocok dengan riwayat dicari (search)  -> "Sesuai Pencarian"
    // Tier 2: Rekomendasi pasangan Apriori          -> "Cocok Dibeli Bareng"
    // Tier 1: Pernah dilihat (view) tanpa badge dominan
    // Tier 0: Item lainnya
    let tier = 0;
    let badge: RecommendationBadge = null;

    if (affinity.hasPurchaseMatch) {
      tier = 4;
      badge = 'Sering Dibeli';
    } else if (affinity.hasSearchMatch) {
      tier = 3;
      badge = 'Sesuai Pencarian';
    } else if (bestApriori && aprioriScore > 0) {
      tier = 2;
      badge = 'Cocok Dibeli Bareng';
    } else if (affinity.hasViewMatch) {
      tier = 1;
      badge = null;
    }

    const totalScore = affinity.affinityScore + aprioriScore;

    return {
      item,
      score: totalScore,
      affinityScore: affinity.affinityScore,
      aprioriScore,
      tier,
      badge,
      matchedRule: bestApriori?.rule
    };
  });

  return ranked.sort((a, b) => {
    if (b.tier !== a.tier) return b.tier - a.tier;
    if (b.score !== a.score) return b.score - a.score;
    const distA = a.item.distanceKm ?? 99999;
    const distB = b.item.distanceKm ?? 99999;
    if (distA !== distB) return distA - distB;
    return new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime();
  });
}
