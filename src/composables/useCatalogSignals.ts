import { ref } from 'vue';
import { CatalogSignalType, UserCatalogSignal } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const STORAGE_KEY = 'temuusaha_catalog_signals_v1';
const MAX_LOCAL_SIGNALS = 150;

function readLocalSignals(): UserCatalogSignal[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is UserCatalogSignal =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        (entry.signal_type === 'purchase' || entry.signal_type === 'search' || entry.signal_type === 'view') &&
        typeof entry.created_at === 'string'
    );
  } catch {
    return [];
  }
}

function writeLocalSignals(items: UserCatalogSignal[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_LOCAL_SIGNALS)));
  } catch {
    // Abaikan jika penyimpanan browser penuh atau dibatasi
  }
}

const catalogSignals = ref<UserCatalogSignal[]>(readLocalSignals());
let activeUserId: string | null = null;
let lastRecordedFingerprint = '';
let lastRecordedAtMs = 0;

export function useCatalogSignals() {
  async function loadUserCatalogSignals(userId: string | null) {
    activeUserId = userId;
    if (!userId) {
      catalogSignals.value = [];
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Abaikan jika penyimpanan browser dibatasi
        }
      }
      return catalogSignals.value;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('user_catalog_signals')
          .select('id, user_id, signal_type, item_id, keyword, category, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(MAX_LOCAL_SIGNALS);

        if (!error && Array.isArray(data)) {
          catalogSignals.value = data as UserCatalogSignal[];
          writeLocalSignals(catalogSignals.value);
          return catalogSignals.value;
        }
      } catch (err) {
        console.warn('Gagal memuat sinyal katalog pengguna:', err);
      }
    }

    catalogSignals.value = readLocalSignals();
    return catalogSignals.value;
  }

  async function recordCatalogSignal(payload: {
    signal_type: CatalogSignalType;
    item_id?: string | null;
    keyword?: string | null;
    category?: string | null;
  }) {
    const cleanKeyword = payload.keyword?.trim().slice(0, 160) || null;
    const cleanCategory = payload.category?.trim().slice(0, 100) || null;
    const cleanItemId = payload.item_id?.trim() || null;

    if (!cleanItemId && !cleanKeyword && !cleanCategory) return;

    const fingerprint = `${payload.signal_type}|${cleanItemId || ''}|${(cleanKeyword || '').toLowerCase()}|${(cleanCategory || '').toLowerCase()}`;
    const nowMs = Date.now();
    if (fingerprint === lastRecordedFingerprint && nowMs - lastRecordedAtMs < 5000) {
      return;
    }
    lastRecordedFingerprint = fingerprint;
    lastRecordedAtMs = nowMs;

    const localEntry: UserCatalogSignal = {
      id: typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sig-${nowMs}-${Math.random().toString(16).slice(2, 10)}`,
      user_id: activeUserId || undefined,
      signal_type: payload.signal_type,
      item_id: cleanItemId,
      keyword: cleanKeyword,
      category: cleanCategory,
      created_at: new Date(nowMs).toISOString()
    };

    catalogSignals.value = [localEntry, ...catalogSignals.value].slice(0, MAX_LOCAL_SIGNALS);
    writeLocalSignals(catalogSignals.value);

    if (isSupabaseConfigured && supabase && activeUserId) {
      try {
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const dbItemId = cleanItemId && uuidPattern.test(cleanItemId) ? cleanItemId : null;
        if (!dbItemId && !cleanKeyword && !cleanCategory) return;

        const { data, error } = await supabase
          .from('user_catalog_signals')
          .insert({
            user_id: activeUserId,
            signal_type: payload.signal_type,
            item_id: dbItemId,
            keyword: cleanKeyword,
            category: cleanCategory
          })
          .select('id, user_id, signal_type, item_id, keyword, category, created_at')
          .single();

        if (!error && data) {
          const idx = catalogSignals.value.findIndex((entry) => entry.id === localEntry.id);
          if (idx !== -1) {
            catalogSignals.value[idx] = data as UserCatalogSignal;
            writeLocalSignals(catalogSignals.value);
          }
        }
      } catch (err) {
        console.warn('Gagal mencatat sinyal katalog ke Supabase:', err);
      }
    }
  }

  return {
    catalogSignals,
    loadUserCatalogSignals,
    recordCatalogSignal
  };
}
