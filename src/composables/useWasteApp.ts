import { ref, computed, onMounted, watch } from 'vue';
import {
  UserProfile,
  UserLocation,
  WasteCategory,
  WasteListing,
  Deal,
  Follow,
  AppNotification,
  ReportItem,
  AdminAction,
  EducationArticle,
  ImpactMetrics,
  JenisHarga,
  TargetLaporan,
  JenisNotifikasi,
  ShowcaseProduct,
  KategoriKreatif,
  StatusShowcase,
  GroupPickup,
  GroupPickupMember,
  StatusGroupPickup,
  HppComparison,
  DictionaryItem,
  AppNavTab,
  PurchaseRequest,
  PurchaseRequestStatus,
  UnifiedCatalogCategory
} from '../types';
import { supabase, isSupabaseConfigured, uploadImageToStorage } from '../lib/supabase';
import { normalizeWhatsAppNumber } from '../lib/whatsapp';
import { normalizeStoreSlug } from '../lib/slug';
import { showToast } from './useToast';
import { mapSafeErrorMessage } from '../lib/safeError';
import { mapToUnifiedCategory } from '../lib/apriori';
import { useCatalogSignals } from './useCatalogSignals';
import { useAppRouter } from './useAppRouter';

// Format teks jarak aman: di bawah 2 km tampil 'kurang dari 2 km' (S2)
export function formatSafeDistance(distanceKm: number): string {
  if (distanceKm < 2.0) {
    return 'kurang dari 2 km';
  }
  return `${Math.round(distanceKm)} km`;
}

// Global Reactive States (Single Store Pattern)
const currentUser = ref<UserProfile | null>(null);
const userLocations = ref<UserLocation[]>([]);
const profiles = ref<UserProfile[]>([]);
const categories = ref<WasteCategory[]>([]);
const listings = ref<WasteListing[]>([]);
const deals = ref<Deal[]>([]);
const follows = ref<Follow[]>([]);
const notifications = ref<AppNotification[]>([]);
const reports = ref<ReportItem[]>([]);
const adminActions = ref<AdminAction[]>([]);
const educationArticles = ref<EducationArticle[]>([]);
const impactMetrics = ref<ImpactMetrics>({
  total_kg_dialihkan: 0, total_transaksi_selesai: 0,
  total_postingan_aktif: 0, total_laporan_terbuka: 0
});

// 12. TABEL TEMUUSAHA (Etalase, Patungan, Kalkulator HPP, Kamus)
const showcaseProducts = ref<ShowcaseProduct[]>([]);
const groupPickups = ref<GroupPickup[]>([]);
const hppComparisons = ref<HppComparison[]>([]);
const dictionaryItems = ref<DictionaryItem[]>([]);
const purchaseRequests = ref<PurchaseRequest[]>([]);

// Tab Navigasi Aktif
const activeNavTab = ref<AppNavTab>('katalog');

// Acuan lokasi pencari saat membuka aplikasi (Default: Surabaya Pusat)
// Koordinat ini hanya dipakai saat query RPC jarak ke server dan tidak bocor ke publik
const viewerCoords = ref<{ lat: number; lng: number }>({
  lat: -7.2655,
  lng: 112.7480
});

// Pencarian Jarak Bebas: null = Semua Jarak (Lintas Wilayah), atau angka km positif tanpa batas 100 km
const radiusKm = ref<number | null>(null);
const searchQuery = ref<string>('');
const selectedCategoryId = ref<string>('semua');
const selectedPriceType = ref<'semua' | JenisHarga>('semua');
const sortBy = ref<'relevan' | 'jarak' | 'terbaru'>('relevan');
const { loadUserCatalogSignals, recordCatalogSignal } = useCatalogSignals();

// Auth Modal state
const isAuthModalOpen = ref<boolean>(false);
const isProfileModalOpen = ref<boolean>(false);
const authModalMessage = ref<string>('Masuk untuk melanjutkan tindakan ini.');
const completedContextualAction = ref<{ type: string; payload?: unknown; sequence: number } | null>(null);
let contextualActionSequence = 0;
let authSubscription: { unsubscribe: () => void } | null = null;
let authSessionInitPromise: Promise<void> | null = null;
let authSyncSequence = 0;
let authProfileSyncPromise: Promise<void> | null = null;
let authProfileSyncUserId = '';
const pendingContextualAction = ref<{
  type: 'contact_listing' | 'contact_product' | 'open_post' | 'open_report' | 'follow_supplier' | 'submit_report' | 'join_pickup' | 'create_pickup';
  payload?: any;
} | null>(null);

export function useWasteApp() {
  const { navigateTo } = useAppRouter(() => currentUser.value);
  const isAuthenticated = computed(() => currentUser.value !== null);
  const isAdmin = computed(() => currentUser.value?.peran_sistem === 'admin');

  // Akun disanksi (peringatan/ditangguhkan/diblokir)
  const isAccountSanctioned = computed(() => {
    return (
      currentUser.value?.status_akun === 'ditangguhkan' ||
      currentUser.value?.status_akun === 'diblokir'
    );
  });

  // Kategori yang diizinkan untuk posting (non-B3)
  const allowedCategories = computed(() =>
    categories.value.filter((c) => c.boleh_diposting)
  );

  // Kategori terlarang untuk edukasi & pencegahan
  const prohibitedCategories = computed(() =>
    categories.value.filter((c) => !c.boleh_diposting)
  );

  // Slot lokasi milik pengguna saat ini (Maksimal 3 slot)
  const myLocations = computed(() => {
    if (!currentUser.value) return [];
    return userLocations.value
      .filter((loc) => loc.user_id === currentUser.value?.id)
      .sort((a, b) => a.slot_nomor - b.slot_nomor);
  });

  // Postingan aktif milik pengguna saat ini (Batas maksimal 10)
  const myListings = computed(() => {
    if (!currentUser.value) return [];
    return listings.value.filter((l) => l.user_id === currentUser.value?.id);
  });

  const myActiveListingsCount = computed(() => {
    return myListings.value.filter((l) => l.status === 'aktif').length;
  });

  // Transaksi aktif milik pengguna saat ini (Batas maksimal 5 berjalan)
  const myActiveDeals = computed(() => {
    if (!currentUser.value) return [];
    return deals.value.filter(
      (d) =>
        (d.pencari_id === currentUser.value?.id || d.pemasok_id === currentUser.value?.id) &&
        (d.status === 'berjalan' || d.status === 'menunggu_otomatis')
    );
  });

  // Riwayat transaksi selesai milik pengguna saat ini
  const myCompletedDeals = computed(() => {
    if (!currentUser.value) return [];
    return deals.value.filter(
      (d) =>
        (d.pencari_id === currentUser.value?.id || d.pemasok_id === currentUser.value?.id) &&
        (d.status === 'selesai' || d.status === 'batal')
    );
  });

  // Notifikasi untuk pengguna saat ini
  const myNotifications = computed(() => {
    if (!currentUser.value) return [];
    return notifications.value.filter((n) => n.user_id === currentUser.value?.id);
  });

  const unreadNotificationsCount = computed(() => {
    return myNotifications.value.filter((n) => !n.dibaca).length;
  });

  // Postingan terfilter pada halaman Cari (TIDAK MENGANDUNG KOORDINAT)
  const filteredListings = computed(() => {
    return listings.value
      .filter((l) => {
        // 1. Status harus aktif & stok > 0
        if (l.status !== 'aktif' || l.stok <= 0) return false;

        // 2. Filter kategori
        if (
          selectedCategoryId.value !== 'semua' &&
          l.category_id !== selectedCategoryId.value
        ) {
          return false;
        }

        // 3. Filter jenis harga
        if (
          selectedPriceType.value !== 'semua' &&
          l.jenis_harga !== selectedPriceType.value
        ) {
          return false;
        }

        // 4. Filter teks pencarian
        if (searchQuery.value.trim()) {
          const q = searchQuery.value.toLowerCase();
          const matchTitle = l.judul.toLowerCase().includes(q);
          const matchDesc = l.deskripsi.toLowerCase().includes(q);
          const matchCat =
            (l.category_nama || '').toLowerCase().includes(q) ||
            mapToUnifiedCategory(l.category_nama, 'listing').toLowerCase().includes(q);
          const matchOwner =
            l.nama_tampilan.toLowerCase().includes(q) ||
            (l.nama_toko_profesi || '').toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchCat && !matchOwner) return false;
        }

        // 5. Filter radius bebas (null = Semua Jarak / Lintas Wilayah)
        if (radiusKm.value !== null) {
          if (radiusKm.value <= 0) {
            if (l.jarak_km !== undefined && l.jarak_km !== null && l.jarak_km > 2) return false;
          } else if (l.jarak_km !== undefined && l.jarak_km !== null && l.jarak_km > radiusKm.value) {
            return false;
          }
        }

        return true;
      })
      .map((listing) => ({
        ...listing,
        lokasi_terverifikasi: profiles.value.find((profile) => profile.id === listing.user_id)?.lokasi_terverifikasi ?? false
      }))
      .sort((a, b) => {
        if (a.lokasi_terverifikasi !== b.lokasi_terverifikasi) {
          return a.lokasi_terverifikasi ? -1 : 1;
        }
        if (sortBy.value === 'terbaru') {
          return new Date(b.dibuat_pada).getTime() - new Date(a.dibuat_pada).getTime();
        }
        const distA = a.jarak_km ?? (a.jarak_teks === 'kurang dari 2 km' ? 1 : 9999);
        const distB = b.jarak_km ?? (b.jarak_teks === 'kurang dari 2 km' ? 1 : 9999);
        return distA - distB;
      });
  });

  const myPersonalImpact = computed(() => {
    if (!currentUser.value) return { total_kg: 0, total_transaksi: 0, deals_selesai: 0, active_listings: 0 };
    const myDeals = deals.value.filter(
      (d) =>
        (d.pencari_id === currentUser.value?.id || d.pemasok_id === currentUser.value?.id) &&
        d.status === 'selesai'
    );

    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return {
      total_kg: 0,
      deals_selesai: myDeals.length,
      total_transaksi: myDeals.length,
      active_listings: myActiveListingsCount.value
    };
  });

  // Antrean Laporan untuk Admin (Urut dari target dengan laporan terbanyak - A3)
  const reportQueueGrouped = computed(() => {
    const map = new Map<string, { target_id: string; target_type: TargetLaporan; target_judul?: string; reports: ReportItem[]; count: number }>();
    reports.value
      .filter((r) => r.status === 'terbuka' || r.status === 'dalam_tinjauan')
      .forEach((r) => {
        const key = `${r.target_type}:${r.target_id}`;
        if (!map.has(key)) {
          map.set(key, {
            target_id: r.target_id,
            target_type: r.target_type,
            target_judul: r.target_judul,
            reports: [],
            count: 0
          });
        }
        const item = map.get(key)!;
        item.reports.push(r);
        item.count += 1;
      });

    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  });

  const adminReportsQueue = computed(() => {
    return reports.value.filter((r) => r.status === 'terbuka' || r.status === 'dalam_tinjauan');
  });

  // ============================================================================
  // SINKRONISASI DATA SUPABASE
  // ============================================================================
  async function fetchCategories() {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('waste_categories')
          .select('*')
          .order('nama');
        if (error) throw error;
        categories.value = (data || []) as WasteCategory[];
      } catch (err: any) {
        categories.value = [];
        showToast(mapSafeErrorMessage(err, 'Kategori bahan belum dapat dimuat.'), 'error');
      }
    }
  }

  async function fetchPublicProfiles() {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('public_profiles')
        .select('id,nama_tampilan,nama_toko_profesi,slug_toko,bio_toko,foto,peran_sistem,status_akun,jumlah_transaksi_selesai,dibuat_pada,area_kota,jenis_usaha,email_terverifikasi,lokasi_terverifikasi,store_theme_color,show_wa_public,store_banner_url,public_wa')
        .eq('status_akun', 'aktif')
        .eq('has_store', true)
        .not('slug_toko', 'is', null)
        .neq('peran_sistem', 'admin')
        .order('nama_tampilan');
      if (error) {
        profiles.value = [];
        showToast(mapSafeErrorMessage(error, 'Direktori UMKM belum dapat dimuat.'), 'error');
        return;
      }
      profiles.value = (data || []) as UserProfile[];
    }
  }

  async function fetchEducationArticles() {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('education_articles')
          .select('*')
          .order('dibuat_pada', { ascending: false });
        if (error) throw error;
        educationArticles.value = (data || []) as EducationArticle[];
      } catch (err: any) {
        educationArticles.value = [];
        showToast(mapSafeErrorMessage(err, 'Artikel edukasi belum dapat dimuat.'), 'error');
      }
    }
  }

  async function fetchPublicListings() {
    if (isSupabaseConfigured && supabase) {
      try {
        // Panggil auto_complete_deals_and_expire_listings() melalui RPC search_public_listings
        const { data, error } = await supabase.rpc('search_public_listings', {
          p_viewer_lat: viewerCoords.value.lat,
          p_viewer_lng: viewerCoords.value.lng,
          p_category_id: selectedCategoryId.value !== 'semua' ? selectedCategoryId.value : null,
          p_jenis_harga: selectedPriceType.value !== 'semua' ? selectedPriceType.value : null,
          p_search: searchQuery.value.trim() || null,
          p_radius_km: radiusKm.value
        });

        if (error) {
          listings.value = [];
          showToast('Pencarian katalog belum dapat dilakukan. Silakan coba lagi.', 'error');
        } else if (data) {
          listings.value = data as WasteListing[];
        }
      } catch (err: any) {
        listings.value = [];
        showToast('Katalog belum dapat dimuat. Silakan coba lagi.', 'error');
      }
    }
  }

  async function fetchImpactMetrics() {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.rpc('get_public_impact_metrics');
        if (error) throw error;
        const metrics = Array.isArray(data) ? data[0] : data;

        impactMetrics.value = {
          total_kg_dialihkan: Number(metrics?.total_kg_dialihkan) || 0,
          total_transaksi_selesai: Number(metrics?.total_transaksi_selesai) || 0,
          total_postingan_aktif: Number(metrics?.total_postingan_aktif) || 0,
          total_laporan_terbuka: Number(metrics?.total_laporan_terbuka) || 0
        };
      } catch (err: any) {
        impactMetrics.value = {
          total_kg_dialihkan: 0,
          total_transaksi_selesai: 0,
          total_postingan_aktif: 0,
          total_laporan_terbuka: 0
        };
        showToast(mapSafeErrorMessage(err, 'Metrik dampak belum dapat dimuat.'), 'error');
      }
    }
  }

  async function resolveReportPhotoUrls(items: any[]): Promise<ReportItem[]> {
    const client = supabase;
    if (!client) return items as ReportItem[];
    return Promise.all(items.map(async (report) => {
      const photoPath = report.foto_bukti;
      if (typeof photoPath !== 'string' || !photoPath.startsWith('reports/')) {
        return report as ReportItem;
      }

      const { data, error } = await client.storage
        .from('report-evidence')
        .createSignedUrl(photoPath, 3600);
      if (error) {
        console.warn(`Gagal membuat tautan foto bukti laporan ${report.id}:`, error.message);
        return report as ReportItem;
      }
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { ...report, foto_bukti: data.signedUrl } as ReportItem;
    }));
  }

  async function fetchUserData(userId: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        // 1. Slot Lokasi
        const { data: locData } = await supabase
          .from('user_locations')
          .select('id, user_id, label, slot_nomor, dibuat_pada, diperbarui_pada')
          .eq('user_id', userId)
          .order('slot_nomor');
        if (locData) userLocations.value = locData as UserLocation[];

        // 2. Transaksi Deals
        const { data: dealsData, error: dealsError } = await supabase
          .from('deals')
          .select(`
            *,
            listing:listings (judul, satuan, berat_per_satuan_kg, category:waste_categories(nama)),
            seeker:profiles!deals_pencari_id_fkey (nama_tampilan, no_wa),
            supplier:profiles!deals_pemasok_id_fkey (nama_tampilan, no_wa)
          `)
          .or(`pencari_id.eq.${userId},pemasok_id.eq.${userId}`)
          .order('dibuat_pada', { ascending: false });
        if (dealsError) throw dealsError;
        if (dealsData) deals.value = dealsData.map((deal: any) => ({
          ...deal,
          listing_judul: deal.listing?.judul || 'Pasokan usaha',
          satuan: deal.listing?.satuan || 'kg',
          berat_per_satuan_kg: deal.listing?.berat_per_satuan_kg,
          category_nama: deal.listing?.category?.nama || '',
          pencari_nama: deal.seeker?.nama_tampilan || 'Pengguna',
          pencari_wa: deal.seeker?.no_wa || '',
          pemasok_nama: deal.supplier?.nama_tampilan || 'Pemasok',
          pemasok_wa: deal.supplier?.no_wa || ''
        })) as Deal[];

        // 3. Notifikasi
        const { data: notifData } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', userId)
          .order('dibuat_pada', { ascending: false });
        if (notifData) notifications.value = notifData as AppNotification[];

        // 4. Follows
        const { data: followData } = await supabase
          .from('follows')
          .select('*')
          .eq('follower_id', userId);
        if (followData) follows.value = followData as Follow[];
        await fetchGroupPickups();

        // 5. Reports & Admin Actions
        if (currentUser.value?.peran_sistem === 'admin') {
          const { data: allReports } = await supabase
            .from('reports')
            .select('*')
            .order('dibuat_pada', { ascending: false });
          if (allReports) reports.value = await resolveReportPhotoUrls(allReports);

          const { data: allActions } = await supabase
            .from('admin_actions')
            .select('*')
            .order('waktu', { ascending: false });
          if (allActions) adminActions.value = allActions as AdminAction[];
        } else {
          const { data: myReports } = await supabase
            .from('reports')
            .select('*')
            .eq('reporter_id', userId)
            .order('dibuat_pada', { ascending: false });
          if (myReports) reports.value = await resolveReportPhotoUrls(myReports);
        }
      } catch (err: any) {
        console.warn('Gagal memuat data pengguna dari Supabase:', err.message);
      }
    }
  }

  async function syncUserProfile(userId: string, email?: string) {
    if (!supabase) return;
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (error) throw error;

      if (profile) {
        currentUser.value = { ...profile, email: email || '' } as UserProfile;
        const profileIndex = profiles.value.findIndex((item) => item.id === profile.id);
        if (profileIndex === -1) profiles.value.push(profile as UserProfile);
        else profiles.value[profileIndex] = profile as UserProfile;
        if (!profile.nama_toko_profesi?.trim() || !profile.no_wa?.trim()) {
          isProfileModalOpen.value = true;
        }
        const { data: emailVerified, error: verificationError } = await supabase.rpc('sync_my_email_verification');
        if (verificationError) throw verificationError;
        if (currentUser.value) currentUser.value.email_terverifikasi = Boolean(emailVerified);
        await fetchUserData(userId);
        await loadUserCatalogSignals(userId);
      } else {
        const defaultProfile: UserProfile = {
          id: userId,
          email: email || '',
          nama_tampilan: email ? email.split('@')[0] : 'Pengguna Baru',
          no_wa: '',
          peran_sistem: 'pengguna',
          status_akun: 'aktif',
          jumlah_transaksi_selesai: 0,
          dibuat_pada: new Date().toISOString()
        };
        const { error: insertError } = await supabase.from('profiles').insert({
          id: defaultProfile.id,
          nama_tampilan: defaultProfile.nama_tampilan,
          no_wa: defaultProfile.no_wa,
          peran_sistem: 'pengguna',
          status_akun: defaultProfile.status_akun,
          jumlah_transaksi_selesai: defaultProfile.jumlah_transaksi_selesai,
          dibuat_pada: defaultProfile.dibuat_pada
        });
        if (insertError) throw insertError;
        currentUser.value = defaultProfile;
        profiles.value.push(defaultProfile);
        isProfileModalOpen.value = true;
        const { data: emailVerified, error: verificationError } = await supabase.rpc('sync_my_email_verification');
        if (verificationError) throw verificationError;
        currentUser.value.email_terverifikasi = Boolean(emailVerified);
      }
    } catch (err: any) {
      console.warn('Gagal sinkronisasi profil pengguna:', err.message);
      throw err;
    }
  }

  async function syncAuthSessionUser(user?: { id: string; email?: string }) {
    const requestId = ++authSyncSequence;
    if (!user) {
      userLocations.value = [];
      deals.value = [];
      follows.value = [];
      notifications.value = [];
      reports.value = [];
      adminActions.value = [];
      await loadUserCatalogSignals(null);
      currentUser.value = null;
      isProfileModalOpen.value = false;
      authProfileSyncUserId = '';
      authProfileSyncPromise = null;
      return;
    }

    if (currentUser.value?.id === user.id) return;
    if (currentUser.value && currentUser.value.id !== user.id) {
      userLocations.value = [];
      deals.value = [];
      follows.value = [];
      notifications.value = [];
      reports.value = [];
      adminActions.value = [];
    }
    if (authProfileSyncUserId === user.id && authProfileSyncPromise) {
      await authProfileSyncPromise;
      if (requestId === authSyncSequence && currentUser.value?.id === user.id && !isProfileModalOpen.value) {
        await executePendingAction();
      }
      return;
    }

    authProfileSyncUserId = user.id;
    authProfileSyncPromise = syncUserProfile(user.id, user.email);
    try {
      await authProfileSyncPromise;
      if (requestId === authSyncSequence && currentUser.value?.id === user.id && !isProfileModalOpen.value) {
        await executePendingAction();
      }
    } finally {
      if (authProfileSyncUserId === user.id) authProfileSyncPromise = null;
    }
  }

  async function initSession() {
    if (isSupabaseConfigured && supabase) {
      if (authSessionInitPromise) return authSessionInitPromise;
      authSessionInitPromise = (async () => {
        if (!authSubscription) {
          const { data } = supabase.auth.onAuthStateChange((_event, session) => {
            void Promise.resolve()
              .then(() => syncAuthSessionUser(session?.user
                ? { id: session.user.id, email: session.user.email }
                : undefined))
              .catch((err: Error) => {
                console.warn('Gagal memproses perubahan sesi:', err.message);
                showToast(mapSafeErrorMessage(err, 'Profil akun belum dapat dimuat.'), 'error');
              });
          });
          authSubscription = data.subscription;
        }
        const { data: { session } } = await supabase.auth.getSession();
        await syncAuthSessionUser(session?.user
          ? { id: session.user.id, email: session.user.email }
          : undefined);
      })();
      try {
        await authSessionInitPromise;
      } catch (err: any) {
        console.warn('Gagal membaca sesi Supabase:', err.message);
        showToast(mapSafeErrorMessage(err, 'Sesi masuk belum dapat dibaca.'), 'error');
      } finally {
        authSessionInitPromise = null;
      }
    }
  }

  // ============================================================================
  // PEMBERSIHAN NOTIFIKASI SECARA BERKALA (FR-NOT-JENIS)
  // Perubahan status transaksi otomatis & kedaluwarsa HANYA dijalankan oleh fungsi
  // database (SECURITY DEFINER), bukan di klien.
  // ============================================================================
  function cleanOldNotifications() {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 3600 * 1000;
    notifications.value = notifications.value.filter(
      (n) => new Date(n.dibuat_pada).getTime() >= thirtyDaysAgo
    );
  }

  let radiusRefetchTimer: ReturnType<typeof setTimeout> | null = null;
  watch([radiusKm, viewerCoords], () => {
    if (!isSupabaseConfigured || !supabase) return;
    if (radiusRefetchTimer) clearTimeout(radiusRefetchTimer);
    radiusRefetchTimer = setTimeout(() => {
      void fetchPublicListings();
    }, 200);
  }, { deep: true });

  // Jalankan pembersihan notifikasi dan fetch data Supabase saat mount
  onMounted(async () => {
    cleanOldNotifications();
    if (isSupabaseConfigured && supabase) {
      await Promise.allSettled([
        fetchCategories(),
        fetchEducationArticles(),
        fetchPublicProfiles(),
        fetchPublicListings(),
        fetchShowcaseProducts(),
        fetchGroupPickups(),
        fetchImpactMetrics(),
        initSession()
      ]);
    }
  });

  // ============================================================================
  // GERBANG LOGIN KONTEKSTUAL (G6)
  // ============================================================================
  function requireAuth(
    actionName: string,
    action?: { type: 'contact_listing' | 'contact_product' | 'open_post' | 'open_report' | 'follow_supplier' | 'submit_report' | 'join_pickup' | 'create_pickup'; payload?: any }
  ): boolean {
    if (!isAuthenticated.value) {
      const msg = `Silakan masuk terlebih dahulu untuk ${actionName}.`;
      authModalMessage.value = msg;
      if (action) {
        pendingContextualAction.value = action;
      }
      showToast(msg, 'info');
      navigateTo('/login');
      return false;
    }
    return true;
  }

  async function executePendingAction() {
    if (!pendingContextualAction.value) return;
    const action = pendingContextualAction.value;
    pendingContextualAction.value = null;

    if (action.type === 'contact_listing' && action.payload) {
      completedContextualAction.value = {
        type: 'contact_listing_chat',
        payload: action.payload,
        sequence: ++contextualActionSequence
      };
    } else if (action.type === 'contact_product' && action.payload) {
      completedContextualAction.value = {
        type: 'contact_product_chat',
        payload: action.payload,
        sequence: ++contextualActionSequence
      };
    } else if (action.type === 'follow_supplier' && action.payload) {
      await toggleFollowSupplier(action.payload.supplierId);
    } else if (action.type === 'open_post' || action.type === 'open_report') {
      completedContextualAction.value = {
        type: action.type,
        payload: action.payload,
        sequence: ++contextualActionSequence
      };
    } else if (action.type === 'submit_report' && action.payload) {
      const result = await submitReport(action.payload);
      if (result.success) {
        completedContextualAction.value = { type: action.type, sequence: ++contextualActionSequence };
      }
    } else if (action.type === 'join_pickup' && action.payload) {
      const result = await joinGroupPickup(action.payload.pickupId, action.payload.volume, action.payload.catatan);
      showToast(result.message, result.success ? 'success' : 'error');
    } else if (action.type === 'create_pickup' && action.payload) {
      const result = await createGroupPickup(action.payload);
      showToast(result.message, result.success ? 'success' : 'error');
    }
  }

  // ============================================================================
  // AUTENTIKASI OTP EMAIL (U1)
  // ============================================================================
  async function sendOtpEmail(email: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: true
          }
        });
        if (error) throw error;
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true };
      } catch (err: any) {
        throw new Error(mapSafeErrorMessage(err, 'Kode verifikasi belum dapat dikirim.'));
      }
    }
    throw new Error('Layanan autentikasi belum tersedia. Silakan coba lagi nanti.');
  }

  async function verifyOtp(email: string, code: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.verifyOtp({
          email,
          token: code,
          type: 'email'
        });
        if (error) throw error;
        if (data?.user) {
          await syncUserProfile(data.user.id, data.user.email || email);
          isAuthModalOpen.value = false;
          if (!isProfileModalOpen.value) await executePendingAction();
          // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true };
        }
      } catch (err: any) {
        throw new Error(mapSafeErrorMessage(err, 'Kode verifikasi tidak valid.'));
      }
    }

    throw new Error('Kode verifikasi tidak valid atau telah kedaluwarsa.');
  }

  async function continueWithGoogle() {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase belum dikonfigurasi untuk masuk dengan Google.');
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal masuk dengan Google.'));
  }

  async function loginWithPassword(email: string, password: string) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Layanan autentikasi belum tersedia. Silakan coba lagi nanti.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Email atau kata sandi tidak sesuai.'));
    if (data?.user) {
      await syncUserProfile(data.user.id, data.user.email || email.trim());
    }
    return { success: true };
  }

  async function checkStoreAvailability(storeName?: string, slug?: string, excludeUserId?: string) {
    if (!isSupabaseConfigured || !supabase) {
      return { nameAvailable: true, slugAvailable: true };
    }
    const { data, error } = await supabase.rpc('is_store_availability', {
      p_store_name: storeName?.trim() || null,
      p_slug: slug?.trim() || null,
      p_exclude_user_id: excludeUserId || null
    });
    if (error) {
      throw new Error(mapSafeErrorMessage(error, 'Gagal memeriksa ketersediaan nama/slug toko.'));
    }
    const res = (data || {}) as { name_available?: boolean; slug_available?: boolean };
    return {
      nameAvailable: res.name_available !== false,
      slugAvailable: res.slug_available !== false
    };
  }

  async function registerWithPassword(payload: {
    name: string;
    username?: string;
    email: string;
    password: string;
    isUmkmStore?: boolean;
    storeName?: string;
  }) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Layanan pendaftaran belum tersedia. Silakan coba lagi nanti.');
    }
    const cleanEmail = payload.email.trim();
    const cleanName = payload.name.trim() || payload.username?.trim() || cleanEmail.split('@')[0];
    const isUmkm = Boolean(payload.isUmkmStore);
    const cleanStoreName = isUmkm ? (payload.storeName?.trim() || '') : '';
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: payload.password,
      options: {
        data: {
          nama_tampilan: cleanName,
          username: payload.username?.trim() || null,
          is_umkm_store: isUmkm,
          store_name: isUmkm ? cleanStoreName : null,
          nama_toko_profesi: isUmkm ? cleanStoreName : null
        }
      }
    });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Pendaftaran akun belum dapat diproses.'));
    if (data?.user && data?.session) {
      await syncUserProfile(data.user.id, data.user.email || cleanEmail);
    }
    return { success: true, needsEmailVerification: !data?.session };
  }

  async function completeOnboardingProfile(payload: { storeName?: string; areaKota?: string }) {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    const storeName = payload.storeName?.trim() || '';
    const areaKota = payload.areaKota?.trim() || '';
    const update: Record<string, string | null> = { diperbarui_pada: new Date().toISOString() };
    if (areaKota) update.area_kota = areaKota;
    if (storeName) {
      update.nama_toko_profesi = storeName;
      if (!currentUser.value.slug_toko) {
        const base = normalizeStoreSlug(storeName) || 'umkm';
        update.slug_toko = `${base.slice(0, 49).replace(/-+$/g, '')}-${currentUser.value.id.replace(/-/g, '').slice(0, 12)}`;
      }
    }
    const { error } = await supabase.from('profiles').update(update).eq('id', currentUser.value.id);
    if (error) throw new Error(mapSafeErrorMessage(error, 'Profil usaha belum dapat disimpan.'));
    await syncUserProfile(currentUser.value.id, currentUser.value.email);
    return true;
  }

  async function verifyEmailOtp(email: string, code: string) {
    return verifyOtp(email, code);
  }

  async function logout() {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session) {
          await supabase.auth.signOut();
        }
      } catch (err: any) {
        console.warn('Gagal logout Supabase:', err.message);
      }
    }
    await loadUserCatalogSignals(null);
    currentUser.value = null;
    isAuthModalOpen.value = false;
    isProfileModalOpen.value = false;
    return true;
  }

  async function updateProfile(data: Omit<Partial<UserProfile>, 'slug_toko'> & { slug_toko?: string | null }) {
    if (!currentUser.value) return false;
    if (isProfileModalOpen.value && (!data.nama_toko_profesi?.trim() || !data.no_wa?.trim())) {
      showToast('Nama usaha dan nomor WhatsApp wajib diisi untuk melanjutkan.', 'error');
      return false;
    }
    const rawPhone = data.no_wa || currentUser.value.no_wa;
    const normalizedPhone = normalizeWhatsAppNumber(rawPhone);
    if (!normalizedPhone) {
      showToast('Masukkan nomor WhatsApp Indonesia yang valid, misalnya 081234567890 atau +6281234567890.', 'error');
      return false;
    }
    const requestedSlug = data.slug_toko === undefined ? currentUser.value.slug_toko : data.slug_toko;
    let normalizedSlug = requestedSlug ? normalizeStoreSlug(requestedSlug) : '';
    if (!normalizedSlug && isProfileModalOpen.value) {
      const base = normalizeStoreSlug(data.nama_toko_profesi || currentUser.value.nama_toko_profesi || '') || 'umkm';
      normalizedSlug = `${base.slice(0, 49).replace(/-+$/g, '')}-${currentUser.value.id.replace(/-/g, '').slice(0, 12)}`;
    }
    if (requestedSlug && !normalizedSlug) {
      showToast('Slug toko harus memiliki setidaknya satu huruf atau angka.', 'error');
      return false;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: updatedProfile, error } = await supabase
          .from('profiles')
          .update({
            nama_tampilan: data.nama_tampilan || currentUser.value.nama_tampilan,
            nama_toko_profesi: data.nama_toko_profesi !== undefined ? data.nama_toko_profesi : currentUser.value.nama_toko_profesi,
            area_kota: data.area_kota !== undefined ? data.area_kota : currentUser.value.area_kota,
            jenis_usaha: data.jenis_usaha !== undefined ? data.jenis_usaha : currentUser.value.jenis_usaha,
            slug_toko: normalizedSlug || null,
            bio_toko: data.bio_toko !== undefined ? data.bio_toko : currentUser.value.bio_toko,
            no_wa: normalizedPhone,
            foto: data.foto || currentUser.value.foto,
            store_theme_color: data.store_theme_color !== undefined ? data.store_theme_color : currentUser.value.store_theme_color,
            show_wa_public: data.show_wa_public !== undefined ? data.show_wa_public : currentUser.value.show_wa_public,
            store_banner_url: data.store_banner_url !== undefined ? data.store_banner_url : currentUser.value.store_banner_url,
            diperbarui_pada: new Date().toISOString()
          })
          .eq('id', currentUser.value.id)
          .select('id')
          .maybeSingle();

        if (error) {
          showToast(mapSafeErrorMessage(error, 'Profil belum dapat diperbarui.'), 'error');
          return false;
        }
        if (!updatedProfile) {
          showToast('Profil tidak ditemukan atau tidak dapat diperbarui.', 'error');
          return false;
        }
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Profil belum dapat diperbarui.'), 'error');
        return false;
      }
    }

    const profileChanges: Partial<UserProfile> = {
      ...data,
      slug_toko: normalizedSlug || undefined,
      no_wa: normalizedPhone
    };
    currentUser.value = {
      ...currentUser.value,
      ...profileChanges,
      nama_tampilan: data.nama_tampilan || currentUser.value.nama_tampilan,
      nama_toko_profesi: data.nama_toko_profesi !== undefined ? data.nama_toko_profesi : currentUser.value.nama_toko_profesi,
      bio_toko: data.bio_toko !== undefined ? data.bio_toko : currentUser.value.bio_toko,
      no_wa: normalizedPhone,
      foto: data.foto || currentUser.value.foto,
      diperbarui_pada: new Date().toISOString()
    };
    const updatedUser = currentUser.value;
    const profileIndex = profiles.value.findIndex((profile) => profile.id === updatedUser.id);
    if (profileIndex === -1) profiles.value.push(updatedUser);
    else profiles.value[profileIndex] = updatedUser;
    showcaseProducts.value = showcaseProducts.value.map((product) =>
      product.owner_id === updatedUser.id
        ? {
            ...product,
            owner_nama: updatedUser.nama_tampilan,
            owner_toko: updatedUser.nama_toko_profesi || 'Toko Kreatif',
            owner_slug: updatedUser.slug_toko || '',
            owner_wa: updatedUser.no_wa
          }
        : product
    );
    isProfileModalOpen.value = false;
    await executePendingAction();
    return true;
  }

  // ============================================================================
  // MANAJEMEN SLOT LOKASI (U3, S1, S2)
  // Koordinat presisi HANYA dikirim sekali ke fungsi RPC database lewat HTTPS.
  // Database melakukan penggeseran deterministik dan hanya menyimpan titik acak.
  // Klien SAMA SEKALI TIDAK menyimpan atau menampilkan koordinat presisi!
  // ============================================================================
  async function saveLocationSlot(
    slotNomor: 1 | 2 | 3,
    label: string,
    rawLat: number,
    rawLng: number
  ): Promise<UserLocation> {
    if (!currentUser.value) throw new Error('Harap login untuk menyimpan lokasi.');

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.rpc('save_user_location_shifted', {
          p_label: label,
          p_slot_nomor: slotNomor,
          p_raw_lat: rawLat,
          p_raw_lng: rawLng
        });
        if (error) throw error;
        await fetchUserData(currentUser.value.id);
        const { error: verifyLocationError } = await supabase.rpc('verify_my_location');
        if (verifyLocationError) throw verifyLocationError;
        currentUser.value.lokasi_terverifikasi = true;
        const verifiedProfileIndex = profiles.value.findIndex((profile) => profile.id === currentUser.value?.id);
        if (verifiedProfileIndex !== -1) profiles.value[verifiedProfileIndex] = currentUser.value;
        const loc = userLocations.value.find((l) => l.slot_nomor === slotNomor);
        if (loc) return loc;
      } catch (err: any) {
        console.warn('RPC save_user_location_shifted Supabase error:', err.message);
        throw err;
      }
    }

    const existingIdx = userLocations.value.findIndex(
      (loc) => loc.user_id === currentUser.value?.id && loc.slot_nomor === slotNomor
    );

    // Klien hanya mencatat label dan slot nomor tanpa menyimpan koordinat lat/lng
    const updatedLoc: UserLocation = {
      id: existingIdx >= 0 ? userLocations.value[existingIdx].id : 'loc-' + Date.now(),
      user_id: currentUser.value.id,
      label: label.trim() || `Lokasi ${slotNomor}`,
      slot_nomor: slotNomor,
      diperbarui_pada: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      userLocations.value[existingIdx] = updatedLoc;
    } else {
      userLocations.value.push(updatedLoc);
    }
    currentUser.value.lokasi_terverifikasi = true;
    const profileIndex = profiles.value.findIndex((profile) => profile.id === currentUser.value?.id);
    if (profileIndex === -1) profiles.value.push(currentUser.value);
    else profiles.value[profileIndex] = currentUser.value;

    return updatedLoc;
  }

  async function deleteAccount(): Promise<boolean> {
    if (!currentUser.value) return false;
    const uid = currentUser.value.id;
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) {
        showToast(mapSafeErrorMessage(error, 'Akun belum dapat dihapus. Silakan coba lagi.'), 'error');
        return false;
      }
      await supabase.auth.signOut();
    }
    listings.value = listings.value.filter((l) => l.user_id !== uid);
    deals.value = deals.value.filter((d) => d.pencari_id !== uid && d.pemasok_id !== uid);
    follows.value = follows.value.filter((f) => f.follower_id !== uid && f.supplier_id !== uid);
    notifications.value = notifications.value.filter((n) => n.user_id !== uid);
    userLocations.value = userLocations.value.filter((loc) => loc.user_id !== uid);
    profiles.value = profiles.value.filter((profile) => profile.id !== uid);
    currentUser.value = null;
    showToast('Akun dan data profil berhasil dihapus.', 'success');
    return true;
  }

  // ============================================================================
  // UNGGAH & KELOLA POSTINGAN (U4, U5)
  // Batas: 10 postingan aktif per akun
  // Notifikasi pengikut digabung jika dalam 1 jam (SRS FR-NOT-JENIS)
  // ============================================================================
  async function createListing(data: {
    category_id: string;
    location_slot_id: string;
    judul: string;
    deskripsi: string;
    foto_urls: string[]; // 1 - 3 foto (EXIF dibuang via Canvas)
    stok: number;
    satuan: string;
    berat_per_satuan_kg?: number;
    jenis_harga: JenisHarga;
    nominal_harga?: number;
    keterangan_barter?: string;
  }): Promise<{ success: boolean; message?: string }> {
    if (!requireAuth('mengunggah postingan pasokan')) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Harap masuk terlebih dahulu.' };
    }

    const activeLimit = currentUser.value!.jumlah_transaksi_selesai > 0 ? 10 : 3;
    if (myActiveListingsCount.value >= activeLimit) {
      const message = `Batas listing aktif akun Anda adalah ${activeLimit}. Selesaikan transaksi terkonfirmasi untuk meningkatkan batas.`;
      showToast(message, 'error');
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message };
    }

    const cat = categories.value.find((c) => c.id === data.category_id);
    if (!cat || !cat.boleh_diposting) {
      showToast('Kategori barang ini dilarang diposting di platform TemuUsaha.');
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Kategori terlarang.' };
    }

    if (!data.foto_urls || data.foto_urls.length < 1 || data.foto_urls.length > 3) {
      showToast('Wajib melampirkan minimal 1 dan maksimal 3 foto barang.');
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Foto harus 1-3.' };
    }

    if (isSupabaseConfigured && supabase) {
      try {
        // 1. Cek batas listing aktif di server
        const { count: activeCount } = await supabase
          .from('listings')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', currentUser.value!.id)
          .eq('status', 'aktif');

        if ((activeCount || 0) >= activeLimit) {
          const message = `Batas listing aktif akun Anda adalah ${activeLimit}. Selesaikan transaksi terkonfirmasi untuk meningkatkan batas.`;
          showToast(message, 'error');
          // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message };
        }

        // 2. Unggah foto ke bucket katalog publik.
        const uploadedUrls: string[] = [];
        for (let i = 0; i < data.foto_urls.length; i++) {
          const p = data.foto_urls[i];
          if (p.startsWith('data:') || p.startsWith('blob:')) {
            const path = `listings/${currentUser.value!.id}/${Date.now()}_${i}.jpg`;
            const uploadRes = await uploadImageToStorage(p, path);
            if (!uploadRes.url) throw uploadRes.error || new Error('Foto postingan gagal diunggah.');
            uploadedUrls.push(uploadRes.url);
          } else {
            uploadedUrls.push(p);
          }
        }

        // 3. Simpan baris ke tabel listings (area_point disalin otomatis oleh trigger trg_auto_fill_listing_location)
        const { error: insertErr } = await supabase.from('listings').insert({
          user_id: currentUser.value!.id,
          category_id: cat.id,
          location_slot_id: data.location_slot_id,
          judul: data.judul,
          deskripsi: data.deskripsi,
          foto_urls: uploadedUrls,
          stok: data.stok,
          satuan: data.satuan || cat.satuan_default || 'kg',
          berat_per_satuan_kg: data.berat_per_satuan_kg,
          jenis_harga: data.jenis_harga,
          nominal_harga: data.nominal_harga || 0,
          keterangan_barter: data.keterangan_barter,
          metode_pengambilan: 'diambil_pencari',
          status: 'aktif'
        });

        if (insertErr) {
          const safeMsg = mapSafeErrorMessage(insertErr, 'Postingan belum dapat diunggah.');
          showToast(safeMsg, 'error');
          // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: safeMsg };
        }

        await fetchPublicListings();
        await fetchImpactMetrics();
        await fetchUserData(currentUser.value!.id);
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true };
      } catch (err: any) {
        const safeMsg = mapSafeErrorMessage(err, 'Postingan belum dapat diunggah.');
        showToast(safeMsg, 'error');
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: safeMsg };
      }
    }

    // Konfigurasi Supabase wajib tersedia untuk menyimpan postingan.
    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Layanan katalog belum tersedia. Silakan coba lagi nanti.' };
  }

  async function updateListing(
    id: string,
    updates: Partial<Pick<WasteListing, 'judul' | 'deskripsi' | 'stok' | 'status' | 'nominal_harga' | 'keterangan_barter' | 'dibuat_pada' | 'masa_tayang_jam'>>
  ): Promise<boolean> {
    const item = listings.value.find((l) => l.id === id);
    if (!item) return false;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('listings').update(updates).eq('id', id);
      if (error) {
        showToast(mapSafeErrorMessage(error, 'Perubahan postingan belum dapat disimpan.'), 'error');
        return false;
      }
    }

    Object.assign(item, updates, { diperbarui_pada: new Date().toISOString() });
    await fetchPublicListings();
    return true;
  }

  // ============================================================================
  // HUBUNGI & ALUR TRANSAKSI DEALS (U8, U9)
  // Batas: maksimal 5 deal berjalan untuk pencari
  // ============================================================================
  async function contactSupplierViaWa(
    listing: WasteListing,
    requestedQty: number = 1
  ): Promise<{
    success: boolean;
    waUrl?: string;
    alamatPresisi?: string;
    latitude?: number;
    longitude?: number;
  }> {
    if (
      !requireAuth('menghubungi pemasok via WhatsApp', {
        type: 'contact_listing',
        payload: { listing, jumlah: requestedQty }
      })
    ) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false };
    }

    if (currentUser.value?.id === listing.user_id) {
      showToast('Ini adalah postingan Anda sendiri.');
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false };
    }
    if (!Number.isFinite(requestedQty) || requestedQty <= 0 || requestedQty > listing.stok) {
      showToast(`Jumlah harus lebih dari 0 dan tidak melebihi stok ${listing.stok} ${listing.satuan}.`, 'error');
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false };
    }

    const waWindow = window.open('about:blank', '_blank');
    if (!waWindow) {
      showToast('Izinkan pop-up untuk membuka WhatsApp dan mencatat kontak.', 'error');
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false };
    }

    let alamatPresisi: string | undefined;
    let latitude: number | undefined;
    let longitude: number | undefined;
    let waNumber = normalizeWhatsAppNumber(listing.no_wa);
    if (isSupabaseConfigured && supabase) {
      // 1. Cek batas 5 transaksi berjalan khusus pencari di server
      const { count: seekerActiveDeals } = await supabase
        .from('deals')
        .select('*', { count: 'exact', head: true })
        .eq('pencari_id', currentUser.value!.id)
        .in('status', ['berjalan', 'menunggu_otomatis']);

      if ((seekerActiveDeals || 0) >= 5) {
        waWindow.close();
        showToast('Batas Transaksi Berjalan: Anda telah memiliki 5 transaksi aktif yang belum diselesaikan.');
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false };
      }

      // 2. Buat deal jika belum ada
      const { data: existingDeal } = await supabase
        .from('deals')
        .select('id')
        .eq('listing_id', listing.id)
        .eq('pencari_id', currentUser.value!.id)
        .in('status', ['berjalan', 'menunggu_otomatis'])
        .maybeSingle();

      if (!existingDeal) {
        const { error: dealErr } = await supabase.from('deals').insert({
          listing_id: listing.id,
          pencari_id: currentUser.value!.id,
          pemasok_id: listing.user_id,
          jumlah_diminta: requestedQty,
          status: 'berjalan'
        });
        if (dealErr) {
          waWindow.close();
          showToast(mapSafeErrorMessage(dealErr, 'Transaksi belum dapat dimulai.'), 'error');
          // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false };
        }
        await fetchUserData(currentUser.value!.id);
      }
      const { data: contactDetails, error: contactError } = await supabase
        .rpc('get_supplier_contact_details', { p_listing_id: listing.id });
      if (contactError) {
        waWindow.close();
        showToast(mapSafeErrorMessage(contactError, 'Detail kontak pemasok belum dapat dimuat.'), 'error');
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false };
      }
      const details = contactDetails?.[0];
      waNumber = normalizeWhatsAppNumber(details?.no_wa);
      alamatPresisi = details?.alamat_presisi || undefined;
      latitude = details?.latitude ?? undefined;
      longitude = details?.longitude ?? undefined;
    } else {
      showToast('Layanan transaksi belum tersedia. Silakan coba lagi nanti.', 'error');
      waWindow!.close();
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false };
    }

    if (waNumber.startsWith('0')) waNumber = `62${waNumber.slice(1)}`;
    else if (waNumber.startsWith('8')) waNumber = `62${waNumber}`;
    if (!waNumber) {
      waWindow.close();
      showToast('Nomor WhatsApp pemasok belum tersedia.', 'error');
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false };
    }
    const priceText =
      listing.jenis_harga === 'gratis'
        ? 'Gratis'
        : listing.jenis_harga === 'barter'
        ? `Barter (${listing.keterangan_barter || ''})`
        : `Rp${listing.nominal_harga.toLocaleString('id-ID')}/${listing.satuan}`;

    const text = `Halo *${listing.nama_tampilan}*, saya tertarik memesan pasokan di TemuUsaha:
*${listing.judul}*
Jumlah yang dibutuhkan: ${requestedQty} ${listing.satuan}
Harga/Skema: ${priceText}
Perkiraan jarak kita: ${listing.jarak_teks || 'dekat'}.
Apakah masih tersedia untuk saya ambil? Terima kasih.`;

    void recordCatalogSignal({
      signal_type: 'purchase',
      item_id: listing.id,
      keyword: listing.judul,
      category: listing.category_nama || 'Bahan Baku Usaha'
    });

    const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
    waWindow.location.href = url;
    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true, waUrl: url, alamatPresisi, latitude, longitude };
  }

  // Konfirmasi penyelesaian transaksi
  // Berat dampak = jumlah x listings.berat_per_satuan_kg (bila diisi)
  async function confirmDealCompletion(
    dealId: string,
    actualQty: number
  ): Promise<boolean> {
    const deal = deals.value.find((d) => d.id === dealId);
    if (!deal || !currentUser.value) return false;
    if (deal.pencari_id !== currentUser.value.id && deal.pemasok_id !== currentUser.value.id) {
      showToast('Anda bukan pihak dalam transaksi ini.', 'error');
      return false;
    }
    if (!Number.isFinite(actualQty) || actualQty <= 0) {
      showToast('Jumlah serah terima harus lebih dari 0.', 'error');
      return false;
    }
    if (deal.status !== 'berjalan' && deal.status !== 'menunggu_otomatis') {
      showToast('Transaksi ini tidak sedang menunggu konfirmasi.', 'error');
      return false;
    }

    const isSeeker = currentUser.value?.id === deal.pencari_id;
    const nowStr = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      try {
        const updateData: any = {
          jumlah_akhir: actualQty
        };
        if (isSeeker) {
          updateData.konfirmasi_pencari_pada = nowStr;
          updateData.jumlah_akhir_pencari = actualQty;
        } else {
          updateData.konfirmasi_pemasok_pada = nowStr;
          updateData.jumlah_akhir_pemasok = actualQty;
        }

        const { data: updatedDeal, error } = await supabase
          .from('deals')
          .update(updateData)
          .eq('id', dealId)
          .select('id')
          .maybeSingle();
        if (error) {
          showToast(mapSafeErrorMessage(error, 'Konfirmasi transaksi belum dapat disimpan.'), 'error');
          return false;
        }
        if (!updatedDeal) {
          showToast('Konfirmasi tidak tersimpan. Periksa akses transaksi Anda.', 'error');
          return false;
        }

        await fetchUserData(currentUser.value!.id);
        await fetchPublicListings();
        await fetchImpactMetrics();
        void recordCatalogSignal({
          signal_type: 'purchase',
          item_id: deal.listing_id,
          keyword: deal.listing_judul || null,
          category: deal.category_nama || 'Bahan Baku Usaha'
        });
        return true;
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Konfirmasi transaksi belum dapat diproses.'), 'error');
        return false;
      }
    }

    return false;
  }

  async function disputeDeal(dealId: string, reasonText: string): Promise<boolean> {
    const deal = deals.value.find((d) => d.id === dealId);
    if (!deal) return false;

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('deals').update({
          status: 'dalam_aduan',
          aduan_teks: reasonText,
          aduan_oleh: currentUser.value?.id,
          aduan_pada: new Date().toISOString()
        }).eq('id', dealId);

        if (error) {
          showToast(mapSafeErrorMessage(error, 'Aduan transaksi belum dapat dikirim.'), 'error');
          return false;
        }
        await fetchUserData(currentUser.value!.id);
        showToast('Aduan Anda telah diajukan ke panel admin. Admin akan meninjau dan memutuskan status transaksi ini.');
        return true;
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Aduan transaksi belum dapat diproses.'), 'error');
        return false;
      }
    }

    deal.status = 'dalam_aduan';
    deal.aduan_teks = reasonText;
    deal.aduan_oleh = currentUser.value?.id;
    deal.aduan_pada = new Date().toISOString();

    const otherUserId =
      currentUser.value?.id === deal.pencari_id ? deal.pemasok_id : deal.pencari_id;
    notifications.value.unshift({
      id: 'notif-' + Date.now(),
      user_id: otherUserId,
      tipe: 'aduan_deal',
      jenis: 'aduan_deal',
      judul: 'Aduan Transaksi Diajukan',
      isi: `Terdapat pengaduan pada transaksi "${deal.listing_judul}". Kasus dialihkan ke panel pengawas admin.`,
      link_target: '/aktivitas',
      dibaca: false,
      dibuat_pada: new Date().toISOString()
    });

    showToast('Aduan Anda telah diajukan ke panel admin. Admin akan meninjau dan memutuskan status transaksi ini.');
    return true;
  }

  async function cancelDeal(dealId: string): Promise<boolean> {
    const deal = deals.value.find((d) => d.id === dealId);
    if (!deal) return false;

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('deals').update({ status: 'batal' }).eq('id', dealId);
        if (error) {
          showToast(mapSafeErrorMessage(error, 'Transaksi belum dapat dibatalkan.'), 'error');
          return false;
        }
        await fetchUserData(currentUser.value!.id);
        return true;
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Transaksi belum dapat dibatalkan.'), 'error');
        return false;
      }
    }

    deal.status = 'batal';
    const otherUserId =
      currentUser.value?.id === deal.pencari_id ? deal.pemasok_id : deal.pencari_id;
    notifications.value.unshift({
      id: 'notif-' + Date.now(),
      user_id: otherUserId,
      tipe: 'deal_batal',
      jenis: 'deal_batal',
      judul: 'Transaksi Dibatalkan',
      isi: `Transaksi untuk "${deal.listing_judul}" telah dibatalkan.`,
      link_target: '/aktivitas',
      dibaca: false,
      dibuat_pada: new Date().toISOString()
    });

    return true;
  }

  // ============================================================================
  // IKUTI PEMASOK (FOLLOWS) (U10)
  // "Favorit" hanya ikuti pemasok; tidak ada bookmark per barang
  // ============================================================================
  async function toggleFollowSupplier(supplierId: string): Promise<boolean> {
    if (!requireAuth('mengikuti pemasok', { type: 'follow_supplier', payload: { supplierId } })) {
      return false;
    }

    if (currentUser.value?.id === supplierId) {
      showToast('Anda tidak dapat mengikuti akun Anda sendiri.');
      return false;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const isFollowing = follows.value.some(
          (f) => f.follower_id === currentUser.value?.id && f.supplier_id === supplierId
        );
        if (isFollowing) {
          await supabase.from('follows').delete().eq('follower_id', currentUser.value!.id).eq('supplier_id', supplierId);
        } else {
          await supabase.from('follows').insert({
            follower_id: currentUser.value!.id,
            supplier_id: supplierId
          });
        }
        await fetchUserData(currentUser.value!.id);
        return true;
      } catch (err: any) {
        console.warn('Gagal mengubah follow di Supabase:', err.message);
        return false;
      }
    }

    const idx = follows.value.findIndex(
      (f) => f.follower_id === currentUser.value?.id && f.supplier_id === supplierId
    );

    if (idx >= 0) {
      follows.value.splice(idx, 1);
    } else {
      const supplierProf = profiles.value.find((p) => p.id === supplierId);
      follows.value.push({
        id: 'f-' + Date.now(),
        follower_id: currentUser.value!.id,
        supplier_id: supplierId,
        supplier_nama: supplierProf?.nama_tampilan || 'Pemasok Usaha',
        supplier_toko: supplierProf?.nama_toko_profesi,
        dibuat_pada: new Date().toISOString()
      });

      // Notifikasi ke pemasok (hanya jumlah pengikut baru, tanpa data pribadi)
      notifications.value.unshift({
        id: 'notif-' + Date.now(),
        user_id: supplierId,
        tipe: 'pengikut_baru',
        jenis: 'pengikut_baru',
        judul: 'Pengikut Baru',
        isi: 'Akun Anda mendapatkan pengikut baru yang berminat dengan pasokan usaha Anda.',
        link_target: '/akun',
        dibaca: false,
        dibuat_pada: new Date().toISOString()
      });
    }

    return true;
  }

  function isFollowingSupplier(supplierId: string): boolean {
    if (!currentUser.value) return false;
    return follows.value.some(
      (f) => f.follower_id === currentUser.value?.id && f.supplier_id === supplierId
    );
  }

  // ============================================================================
  // LAPORAN PENGADUAN (REPORTS) (U12)
  // 1 per pengguna per target; wajib melampirkan foto bukti
  // ============================================================================
  async function submitReport(data: {
    target_type: TargetLaporan;
    target_id: string;
    target_judul?: string;
    terlapor_id?: string;
    terlapor_nama?: string;
    alasan: string;
    catatan: string;
    foto_bukti: string; // Wajib foto bukti!
  }): Promise<{ success: boolean; message?: string }> {
    if (!requireAuth('mengirimkan laporan pengaduan', { type: 'submit_report', payload: data })) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Harap masuk terlebih dahulu.' };
    }

    if (!data.foto_bukti || data.foto_bukti.trim() === '') {
      showToast('Laporan Wajib Foto: Anda wajib melampirkan foto bukti barang / tempat untuk diverifikasi admin.');
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Foto bukti wajib dilampirkan.' };
    }

    if (isSupabaseConfigured && supabase) {
      try {
        // 1. Cek laporan ganda untuk target yang sama
        const { data: existing } = await supabase
          .from('reports')
          .select('id')
          .eq('reporter_id', currentUser.value!.id)
          .eq('target_type', data.target_type)
          .eq('target_id', data.target_id)
          .maybeSingle();

        if (existing) {
          showToast('Anda sudah pernah mengirimkan laporan untuk target ini. Tim pengawas sedang meninjaunya.');
          // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Sudah pernah dilaporkan.' };
        }

        // 2. Unggah bukti ke bucket privat agar tidak dapat diakses publik.
        let photoUrl = data.foto_bukti;
        if (photoUrl.startsWith('data:') || photoUrl.startsWith('blob:')) {
          const uploadRes = await uploadImageToStorage(
            photoUrl,
            `reports/${currentUser.value!.id}/${Date.now()}.jpg`,
            'report-evidence'
          );
          if (!uploadRes.path) throw uploadRes.error || new Error('Foto bukti gagal diunggah.');
          photoUrl = uploadRes.path;
        }

        // 3. Simpan baris laporan
        const { error: repErr } = await supabase.from('reports').insert({
          reporter_id: currentUser.value!.id,
          target_type: data.target_type,
          target_id: data.target_id,
          alasan: data.alasan,
          catatan: data.catatan,
          foto_bukti: photoUrl,
          status: 'terbuka'
        });

        if (repErr) {
          const safeMsg = mapSafeErrorMessage(repErr, 'Laporan belum dapat dikirim.');
          showToast(safeMsg, 'error');
          // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: safeMsg };
        }

        await fetchUserData(currentUser.value!.id);
        showToast('Laporan berhasil dikirim beserta foto bukti. Tim admin akan menindaklanjuti.');
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true };
      } catch (err: any) {
        const safeMsg = mapSafeErrorMessage(err, 'Laporan belum dapat diproses.');
        showToast(safeMsg, 'error');
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: safeMsg };
      }
    }

    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Layanan laporan belum tersedia. Silakan coba lagi nanti.' };
  }

  async function markNotificationRead(id: string) {
    const item = notifications.value.find((n) => n.id === id);
    if (item) item.dibaca = true;

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('notifications').update({ dibaca: true }).eq('id', id);
      } catch (err: any) {
        console.warn('Gagal menandai notifikasi dibaca:', err.message);
      }
    }
  }

  async function markAllNotificationsRead() {
    if (!currentUser.value) return;
    notifications.value.forEach((n) => {
      if (n.user_id === currentUser.value?.id) n.dibaca = true;
    });

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase
          .from('notifications')
          .update({ dibaca: true })
          .eq('user_id', currentUser.value.id);
      } catch (err: any) {
        console.warn('Gagal menandai semua notifikasi dibaca:', err.message);
      }
    }
  }

  // ============================================================================
  // FITUR ADMIN (A1 - A10, IMMUTABLE AUDIT LOG S8)
  // ============================================================================
  function recordAdminAction(aksi: string, target_type: string, target_id: string, alasan: string) {
    if (!isAdmin.value) return;
    adminActions.value.unshift({
      id: 'act-' + Date.now(),
      admin_id: currentUser.value!.id,
      admin_nama: currentUser.value!.nama_tampilan,
      aksi,
      target_type,
      target_id,
      alasan,
      waktu: new Date().toISOString()
    });
  }

  async function adminUpdateCategory(
    categoryId: string,
    changes: { boleh_diposting?: boolean; faktor_ke_kg?: number }
  ): Promise<boolean> {
    if (!isAdmin.value) return false;
    if (
      changes.faktor_ke_kg !== undefined &&
      (!Number.isFinite(changes.faktor_ke_kg) || changes.faktor_ke_kg <= 0)
    ) {
      showToast('Faktor ke kg harus berupa angka lebih besar dari 0.', 'error');
      return false;
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('waste_categories').update(changes).eq('id', categoryId);
      if (error) {
        showToast(mapSafeErrorMessage(error, 'Kategori belum dapat diperbarui.'), 'error');
        return false;
      }
      const { error: auditError } = await supabase.from('admin_actions').insert({
        admin_id: currentUser.value!.id,
        aksi: 'perbarui_kategori',
        target_type: 'waste_category',
        target_id: categoryId,
        alasan: JSON.stringify(changes)
      });
      if (auditError) {
        showToast(mapSafeErrorMessage(auditError, 'Kategori tersimpan, tetapi catatan audit gagal direkam.'), 'error');
        return false;
      }
      await fetchCategories();
      await fetchUserData(currentUser.value!.id);
      return true;
    }

    const category = categories.value.find((item) => item.id === categoryId);
    if (!category) return false;
    Object.assign(category, changes);
    recordAdminAction('perbarui_kategori', 'waste_category', categoryId, JSON.stringify(changes));
    return true;
  }

  async function adminDeleteListing(listingId: string, reason: string): Promise<{ success: boolean; message?: string }> {
    if (!isAdmin.value) return { success: false, message: 'Akses admin diperlukan.' };
    if (deals.value.some((deal) => deal.listing_id === listingId)) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Listing memiliki riwayat transaksi dan tidak dapat dihapus.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { count, error: countError } = await supabase
        .from('deals')
        .select('id', { count: 'exact', head: true })
        .eq('listing_id', listingId);
      if (countError) return { success: false, message: mapSafeErrorMessage(countError, 'Data transaksi gagal diperiksa.') };
      if ((count || 0) > 0) return { success: false, message: 'Listing memiliki riwayat transaksi dan tidak dapat dihapus.' };

      const { error: auditError } = await supabase.from('admin_actions').insert({
        admin_id: currentUser.value!.id,
        aksi: 'hapus_listing',
        target_type: 'listing',
        target_id: listingId,
        alasan: reason
      });
      if (auditError) return { success: false, message: mapSafeErrorMessage(auditError, 'Catatan audit gagal direkam.') };
      const { error } = await supabase.from('listings').delete().eq('id', listingId);
      if (error) return { success: false, message: mapSafeErrorMessage(error, 'Postingan belum dapat dihapus.') };
      await fetchUserData(currentUser.value!.id);
    } else {
      listings.value = listings.value.filter((listing) => listing.id !== listingId);
      recordAdminAction('hapus_listing', 'listing', listingId, reason);
    }
    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true };
  }

  async function adminDeleteShowcaseProduct(productId: string, reason: string): Promise<boolean> {
    if (!isAdmin.value || !reason.trim()) return false;
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.rpc('admin_delete_showcase_product', {
          p_product_id: productId,
          p_alasan: reason.trim()
        });
        if (error) throw error;
        if (!data) return false;
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Produk belum dapat dihapus.'), 'error');
        return false;
      }
    } else {
      recordAdminAction('hapus_produk_etalase', 'product', productId, reason);
    }
    showcaseProducts.value = showcaseProducts.value.filter((product) => product.id !== productId);
    return true;
  }

  async function adminModerateListing(listingId: string, action: 'sembunyikan' | 'pulihkan', writtenReason: string) {
    if (!isAdmin.value) return false;
    const l = listings.value.find((item) => item.id === listingId);
    if (l) l.status = action === 'sembunyikan' ? 'disembunyikan' : 'aktif';

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('listings').update({
          status: action === 'sembunyikan' ? 'disembunyikan' : 'aktif'
        }).eq('id', listingId);

        await supabase.from('admin_actions').insert({
          admin_id: currentUser.value!.id,
          aksi: action === 'sembunyikan' ? 'sembunyikan_listing' : 'pulihkan_listing',
          target_type: 'listing',
          target_id: listingId,
          alasan: writtenReason || 'Moderasi listing oleh admin'
        });
        await fetchUserData(currentUser.value!.id);
        await fetchPublicListings();
        return true;
      } catch (err: any) {
        console.warn('Gagal moderasi listing di Supabase:', err.message);
        return false;
      }
    }

    recordAdminAction(
      action === 'sembunyikan' ? 'sembunyikan_listing' : 'pulihkan_listing',
      'listing',
      listingId,
      writtenReason || 'Moderasi konten postingan oleh admin'
    );
    return true;
  }

  async function adminResolveReport(reportId: string, decision: 'selesai' | 'diabaikan', actionNote: string) {
    if (!isAdmin.value) return false;
    const r = reports.value.find((item) => item.id === reportId);

    if (isSupabaseConfigured && supabase) {
      try {
        const { error: reportError } = await supabase.from('reports').update({
          status: decision,
          tindakan_admin: actionNote,
          ditangani_oleh: currentUser.value!.id,
          ditangani_pada: new Date().toISOString()
        }).eq('id', reportId);
        if (reportError) throw reportError;

        if (decision === 'selesai' && r?.target_type === 'profile') {
          const { error: badgeError } = await supabase.rpc('admin_set_profile_location_verification', {
            p_profile_id: r.target_id,
            p_verified: false
          });
          if (badgeError) throw badgeError;
        }

        const { error: auditError } = await supabase.from('admin_actions').insert({
          admin_id: currentUser.value!.id,
          aksi: `putuskan_laporan_${decision}`,
          target_type: 'report',
          target_id: reportId,
          alasan: actionNote || 'Pemeriksaan laporan oleh admin'
        });
        if (auditError) throw auditError;
        await fetchUserData(currentUser.value!.id);
        return true;
      } catch (err: any) {
        console.warn('Gagal menyelesaikan laporan di Supabase:', err.message);
        return false;
      }
    }

    if (r) {
      r.status = decision;
      r.tindakan_admin = actionNote;
      r.ditangani_oleh = currentUser.value?.id;
      r.ditangani_pada = new Date().toISOString();
    }

    if (decision === 'selesai' && r?.target_type === 'profile') {
      const target = profiles.value.find((profile) => profile.id === r.target_id);
      if (target) target.lokasi_terverifikasi = false;
    }

    recordAdminAction(
      `putuskan_laporan_${decision}`,
      r ? r.target_type : 'report',
      r ? r.target_id : reportId,
      actionNote || 'Pemeriksaan laporan oleh admin'
    );

    // Kirim notifikasi hasil laporan ke pelapor
    if (r) {
      notifications.value.unshift({
        id: 'notif-' + Date.now(),
        user_id: r.reporter_id,
        tipe: 'laporan_diputuskan',
        jenis: 'laporan_diputuskan',
        judul: 'Laporan Anda Telah Ditinjau',
        isi: `Laporan Anda telah diputuskan oleh pengawas dengan status: ${decision}.`,
        link_target: '/aktivitas',
        dibaca: false,
        dibuat_pada: new Date().toISOString()
      });
    }

    return true;
  }

  async function adminSanctionAccount(
    targetUserId: string,
    sanction: 'peringatan' | 'ditangguhkan' | 'diblokir',
    mandatoryReason: string
  ) {
    if (!isAdmin.value) return false;
    const user = profiles.value.find((p) => p.id === targetUserId);

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.rpc('admin_set_account_sanction', {
          p_profile_id: targetUserId,
          p_status: sanction,
          p_reason: mandatoryReason
        });
        if (error) throw error;
        await fetchUserData(currentUser.value!.id);
      } catch (err: any) {
        console.warn('Gagal memberi sanksi akun di Supabase:', err.message);
        return false;
      }
    }

    if (user) {
      user.status_akun = sanction;
      user.alasan_sanksi = mandatoryReason;
    }
    if (currentUser.value?.id === targetUserId) {
      currentUser.value.status_akun = sanction;
      currentUser.value.alasan_sanksi = mandatoryReason;
    }
    if (sanction === 'ditangguhkan' || sanction === 'diblokir') {
      listings.value.forEach((listing) => {
        if (listing.user_id === targetUserId) listing.status = 'disembunyikan';
      });
    }

    recordAdminAction(
      `sanksi_akun_${sanction}`,
      'profile',
      targetUserId,
      mandatoryReason
    );

    // Notifikasi sanksi ke akun terkait
    notifications.value.unshift({
      id: 'notif-' + Date.now(),
      user_id: targetUserId,
      tipe: 'sanksi_admin',
      jenis: 'sanksi_admin',
      judul: 'Pemberitahuan Sanksi Akun',
      isi: `Akun Anda telah diberi status ${sanction.toUpperCase()}. Alasan: ${mandatoryReason}`,
      link_target: '/akun',
      dibaca: false,
      dibuat_pada: new Date().toISOString()
    });

    return true;
  }

  // =========================================================================
  // METODE ETALASE KARYA UMKM (SHOWCASE_PRODUCTS)
  // =========================================================================
  async function fetchShowcaseProducts() {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('public_showcase_products')
          .select('*')
          .order('dibuat_pada', { ascending: false });

        if (error) throw error;
        if (data) {
          showcaseProducts.value = data.map((item: any) => ({
            id: item.id,
            owner_id: item.owner_id,
            owner_nama: item.owner?.nama_tampilan || 'Pengrajin UMKM',
            owner_toko: item.owner?.nama_toko_profesi || 'Toko Kreatif',
            owner_slug: item.owner?.slug_toko || '',
            owner_transaksi_selesai: item.owner?.jumlah_transaksi_selesai || 0,
            owner_bergabung_pada: item.owner?.dibuat_pada || item.dibuat_pada,
            judul_produk: item.judul_produk,
            kategori_kreatif: item.kategori_kreatif,
            bahan_dasar: item.bahan_dasar,
            harga: Number(item.harga),
            available_stock: Number(item.available_stock ?? 0),
            satuan_jual: item.satuan_jual,
            min_order: item.min_order,
            foto_produk: item.foto_produk,
            deskripsi: item.deskripsi,
            status: item.status,
            dibuat_pada: item.dibuat_pada
          }));
        }
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Produk katalog belum dapat dimuat.'), 'error');
      }
    }
    return showcaseProducts.value;
  }

  async function createShowcaseProduct(payload: {
    judul_produk: string;
    kategori_kreatif: KategoriKreatif;
    bahan_dasar?: string | null;
    harga: number;
    available_stock: number;
    satuan_jual: string;
    min_order: number;
    foto_produk: string;
    deskripsi?: string;
  }): Promise<{ success: boolean; message: string; product?: ShowcaseProduct }> {
    if (!currentUser.value) {
      requireAuth('Masuk terlebih dahulu untuk menambahkan produk karya ke Etalase.', {
        type: 'open_post',
        payload: { mode: 'etalase' }
      });
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Harus login terlebih dahulu.' };
    }

    if (isAccountSanctioned.value) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Akun Anda sedang dalam masa sanksi.' };
    }

    const newId = 'p' + Date.now().toString(16).padStart(31, '0').slice(0, 31);
    let photoUrl = payload.foto_produk;
    if (!photoUrl) return { success: false, message: 'Foto produk wajib dipilih.' };
    const price = Number(payload.harga);
    const availableStock = Number(payload.available_stock);
    const minOrder = Number(payload.min_order);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(availableStock) || availableStock < 0 || !Number.isInteger(minOrder) || minOrder < 1) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Harga, stok, atau jumlah minimum pemesanan tidak valid.' };
    }

    const newProduct: ShowcaseProduct = {
      id: newId,
      owner_id: currentUser.value.id,
      owner_nama: currentUser.value.nama_tampilan,
      owner_toko: currentUser.value.nama_toko_profesi || 'Toko Kreatif',
      owner_slug: currentUser.value.slug_toko || '',
      owner_transaksi_selesai: currentUser.value.jumlah_transaksi_selesai || 0,
      owner_bergabung_pada: currentUser.value.dibuat_pada,
      judul_produk: payload.judul_produk.trim(),
      kategori_kreatif: payload.kategori_kreatif,
      bahan_dasar: payload.bahan_dasar?.trim() || null,
      harga: price,
      available_stock: availableStock,
      satuan_jual: payload.satuan_jual.trim() || 'pcs',
      min_order: minOrder,
      foto_produk: photoUrl,
      deskripsi: payload.deskripsi?.trim() || '',
      status: 'aktif',
      dibuat_pada: new Date().toISOString()
    };

    if (isSupabaseConfigured && supabase) {
      try {
        if (photoUrl.startsWith('data:') || photoUrl.startsWith('blob:')) {
          const upload = await uploadImageToStorage(
            photoUrl,
            `showcase/${currentUser.value.id}/${Date.now()}.jpg`
          );
          if (!upload.url) throw upload.error || new Error('Foto produk gagal diunggah.');
          photoUrl = upload.url;
          newProduct.foto_produk = photoUrl;
        }
        const { data, error } = await supabase
          .from('showcase_products')
          .insert({
            owner_id: currentUser.value.id,
            judul_produk: newProduct.judul_produk,
            kategori_kreatif: newProduct.kategori_kreatif,
            bahan_dasar: newProduct.bahan_dasar,
            harga: newProduct.harga,
            available_stock: newProduct.available_stock,
            satuan_jual: newProduct.satuan_jual,
            min_order: newProduct.min_order,
            foto_produk: photoUrl,
            deskripsi: newProduct.deskripsi,
            status: 'aktif'
          })
          .select()
          .single();

        if (error) throw error;
        if (data) newProduct.id = data.id;
      } catch (err: any) {
        console.warn('Gagal menyimpan showcase product ke Supabase:', err.message);
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: mapSafeErrorMessage(err, 'Produk katalog belum dapat disimpan.') };
      }
    }

    showcaseProducts.value.unshift(newProduct);
    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true, message: 'Produk berhasil ditambahkan.', product: newProduct };
  }

  async function updateShowcaseProduct(
    productId: string,
    payload: {
      judul_produk: string;
      kategori_kreatif: KategoriKreatif;
      bahan_dasar?: string | null;
      harga: number;
      available_stock: number;
      satuan_jual: string;
      min_order: number;
      foto_produk: string;
      deskripsi?: string;
    }
  ): Promise<{ success: boolean; message: string }> {
    const product = showcaseProducts.value.find((item) => item.id === productId);
    if (!currentUser.value || !product || product.owner_id !== currentUser.value.id) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Produk tidak ditemukan atau bukan milik akun ini.' };
    }
    if (isAccountSanctioned.value) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Akun Anda sedang dalam masa sanksi.' };
    }

    const price = Number(payload.harga);
    const availableStock = Number(payload.available_stock);
    const minOrder = Number(payload.min_order);
    if (
      !payload.judul_produk.trim() ||
      !payload.foto_produk ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(availableStock) ||
      availableStock < 0 ||
      !Number.isInteger(minOrder) ||
      minOrder < 1
    ) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Periksa kembali nama, bahan, foto, harga, dan jumlah minimum.' };
    }

    let photoUrl = payload.foto_produk;
    if (isSupabaseConfigured && supabase) {
      try {
        if (photoUrl.startsWith('data:') || photoUrl.startsWith('blob:')) {
          const upload = await uploadImageToStorage(
            photoUrl,
            `showcase/${currentUser.value.id}/${Date.now()}.jpg`
          );
          if (!upload.url) throw upload.error || new Error('Foto produk gagal diunggah.');
          photoUrl = upload.url;
        }

        const { data, error } = await supabase
          .from('showcase_products')
          .update({
            judul_produk: payload.judul_produk.trim(),
            kategori_kreatif: payload.kategori_kreatif,
            bahan_dasar: payload.bahan_dasar?.trim() || null,
            harga: price,
            available_stock: availableStock,
            satuan_jual: payload.satuan_jual.trim() || 'pcs',
            min_order: minOrder,
            foto_produk: photoUrl,
            deskripsi: payload.deskripsi?.trim() || ''
          })
          .eq('id', productId)
          .eq('owner_id', currentUser.value.id)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('Produk tidak ditemukan atau tidak dapat diperbarui.');
      } catch (err: any) {
        console.warn('Gagal memperbarui produk etalase:', err.message);
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: mapSafeErrorMessage(err, 'Perubahan produk belum dapat disimpan.') };
      }
    }

    Object.assign(product, {
      judul_produk: payload.judul_produk.trim(),
      kategori_kreatif: payload.kategori_kreatif,
      bahan_dasar: payload.bahan_dasar?.trim() || null,
      harga: price,
      available_stock: availableStock,
      satuan_jual: payload.satuan_jual.trim() || 'pcs',
      min_order: minOrder,
      foto_produk: photoUrl,
      deskripsi: payload.deskripsi?.trim() || ''
    });
    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true, message: 'Perubahan produk berhasil disimpan.' };
  }

  async function updateShowcaseProductStatus(productId: string, status: StatusShowcase) {
    const product = showcaseProducts.value.find((item) => item.id === productId);
    if (!product) return false;

    if (isAdmin.value) {
    if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase.rpc('admin_update_showcase_product_status', {
            p_product_id: productId,
            p_status: status
          });
          if (error) throw error;
          if (!data) return false;
        } catch (err: any) {
          showToast(mapSafeErrorMessage(err, 'Status produk belum dapat diperbarui.'), 'error');
          return false;
        }
      } else {
        recordAdminAction(
          status === 'aktif' ? 'pulihkan_produk_etalase' : 'sembunyikan_produk_etalase',
          'product',
          productId,
          'Moderasi produk oleh admin'
        );
      }
    } else {
      if (!currentUser.value || product.owner_id !== currentUser.value.id || (status !== 'aktif' && status !== 'habis')) {
        return false;
      }
    if (isSupabaseConfigured && supabase) {
          try {
            const { data, error } = await supabase
              .from('showcase_products')
              .update({ status })
              .eq('id', productId)
              .eq('owner_id', currentUser.value.id)
              .select('id')
              .maybeSingle();
            if (error) throw error;
            if (!data) {
              showToast('Produk tidak ditemukan atau bukan milik akun Anda.', 'error');
              return false;
            }
          } catch (err: any) {
            showToast(mapSafeErrorMessage(err, 'Status produk belum dapat diperbarui.'), 'error');
            return false;
        }
      }
    }

    product.status = status;
    return true;
  }

  async function deleteShowcaseProduct(productId: string) {
    const product = showcaseProducts.value.find((item) => item.id === productId);
    if (!currentUser.value || !product || product.owner_id !== currentUser.value.id) return false;
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('showcase_products')
          .delete()
          .eq('id', productId)
          .eq('owner_id', currentUser.value.id)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) {
          showToast('Produk tidak ditemukan atau bukan milik akun Anda.', 'error');
          return false;
        }
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Produk belum dapat dihapus.'), 'error');
        return false;
      }
    }
    showcaseProducts.value = showcaseProducts.value.filter(p => p.id !== productId);
    return true;
  }

  // =========================================================================
  // METODE PATUNGAN ANGKUT (GROUP_PICKUPS)
  // =========================================================================
  async function adminCancelGroupPickup(pickupId: string, reason: string): Promise<boolean> {
    if (!isAdmin.value || !reason.trim()) return false;
    const pickup = groupPickups.value.find((item) => item.id === pickupId);
    if (!pickup || pickup.status === 'batal' || pickup.status === 'selesai') return false;

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.rpc('admin_cancel_group_pickup', {
          p_group_pickup_id: pickupId,
          p_alasan: reason.trim()
        });
        if (error) throw error;
        if (!data) return false;
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Kloter patungan belum dapat dibatalkan.'), 'error');
        return false;
      }
    } else {
      recordAdminAction('batal_kloter_patungan', 'group_pickup', pickupId, reason.trim());
    }

    pickup.status = 'batal';
    return true;
  }

  async function fetchGroupPickups() {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('public_group_pickups')
          .select('*')
          .order('dibuat_pada', { ascending: false });

        if (error) throw error;
        if (data) {
          groupPickups.value = data.map((item: any) => {
            const members: GroupPickupMember[] = (item.members || []).map((m: any) => ({
              id: m.id,
              group_pickup_id: item.id,
              user_id: m.user_id,
              user_nama: m.user?.nama_tampilan || 'Anggota Kloter',
              user_wa: '',
              volume_diambil: Number(m.volume_diambil),
              catatan: m.catatan || '',
              dibuat_pada: m.dibuat_pada
            }));
            const volumeTerkumpul = members.reduce((sum, m) => sum + m.volume_diambil, 0);

            // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return {
              id: item.id,
              listing_id: item.listing_id,
              listing_judul: item.listing?.judul || 'Pasokan usaha',
              category_nama: item.listing?.category?.nama || 'Kategori',
              creator_id: item.creator_id,
              creator_nama: item.creator?.nama_tampilan || 'Penggagas',
              creator_toko: item.creator?.nama_toko_profesi || '',
              creator_wa: item.creator?.no_wa || '',
              judul_kloter: item.judul_kloter,
              target_volume: Number(item.target_volume),
              satuan: item.satuan,
              volume_terkumpul: volumeTerkumpul,
              tanggal_rencana: item.tanggal_rencana,
              area_kumpul: item.area_kumpul,
              estimasi_patungan_per_orang: Number(item.estimasi_patungan_per_orang),
              status: item.status,
              dibuat_pada: item.dibuat_pada,
              members,
              is_joined: currentUser.value ? members.some(m => m.user_id === currentUser.value?.id) : false
            };
          });
        }
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Patungan angkut belum dapat dimuat.'), 'error');
      }
    }
    return groupPickups.value;
  }

  async function createGroupPickup(payload: {
    listing_id: string;
    judul_kloter: string;
    target_volume: number;
    satuan: string;
    tanggal_rencana: string;
    area_kumpul: string;
    estimasi_patungan_per_orang: number;
    volume_pribadi: number;
    catatan_pribadi?: string;
  }): Promise<{ success: boolean; message: string; pickup?: GroupPickup }> {
    if (!currentUser.value) {
      requireAuth('Masuk terlebih dahulu untuk membuka kloter patungan angkut.', { type: 'create_pickup', payload });
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Harus login terlebih dahulu.' };
    }

    const listing = listings.value.find(l => l.id === payload.listing_id && l.status === 'aktif');
    const targetVolume = Number(payload.target_volume);
    const personalVolume = Number(payload.volume_pribadi);
    if (!listing || !Number.isFinite(targetVolume) || !Number.isFinite(personalVolume) ||
      targetVolume <= 0 || personalVolume <= 0 || personalVolume > targetVolume || targetVolume > listing.stok) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Target dan alokasi pribadi harus valid serta tidak melebihi stok listing.' };
    }
    const newId = 'g' + Date.now().toString(16).padStart(31, '0').slice(0, 31);
    const memberId = 'm' + Date.now().toString(16).padStart(31, '0').slice(0, 31);

    const creatorMember: GroupPickupMember = {
      id: memberId,
      group_pickup_id: newId,
      user_id: currentUser.value.id,
      user_nama: currentUser.value.nama_tampilan,
      user_wa: currentUser.value.no_wa,
      volume_diambil: Number(payload.volume_pribadi),
      catatan: payload.catatan_pribadi || 'Inisiator kloter',
      dibuat_pada: new Date().toISOString()
    };

    const newPickup: GroupPickup = {
      id: newId,
      listing_id: payload.listing_id,
      listing_judul: listing?.judul || 'Pasokan usaha',
      category_nama: listing?.category_nama || 'Pasokan usaha',
      creator_id: currentUser.value.id,
      creator_nama: currentUser.value.nama_tampilan,
      creator_toko: currentUser.value.nama_toko_profesi || '',
      creator_wa: currentUser.value.no_wa,
      judul_kloter: payload.judul_kloter.trim(),
      target_volume: Number(payload.target_volume),
      satuan: payload.satuan,
      volume_terkumpul: Number(payload.volume_pribadi),
      tanggal_rencana: payload.tanggal_rencana,
      area_kumpul: payload.area_kumpul.trim(),
      estimasi_patungan_per_orang: Math.max(0, Number(payload.estimasi_patungan_per_orang)),
      status: Number(payload.volume_pribadi) >= Number(payload.target_volume) ? 'penuh' : 'terbuka',
      dibuat_pada: new Date().toISOString(),
      members: [creatorMember],
      is_joined: true
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.rpc('create_group_pickup_with_member', {
          p_listing_id: payload.listing_id,
          p_judul_kloter: newPickup.judul_kloter,
          p_target_volume: newPickup.target_volume,
          p_satuan: newPickup.satuan,
          p_tanggal_rencana: newPickup.tanggal_rencana,
          p_area_kumpul: newPickup.area_kumpul,
          p_estimasi_patungan_per_orang: newPickup.estimasi_patungan_per_orang,
          p_volume_pribadi: payload.volume_pribadi,
          p_catatan_pribadi: payload.catatan_pribadi || null
        });
        if (error) throw error;
        if (typeof data !== 'string') throw new Error('ID kloter tidak diterima dari server.');
        newPickup.id = data;
        creatorMember.group_pickup_id = data;
        await fetchGroupPickups();
        if (!groupPickups.value.some((pickup) => pickup.id === data)) {
          groupPickups.value.unshift(newPickup);
        }
        void recordCatalogSignal({
          signal_type: 'purchase',
          item_id: payload.listing_id,
          keyword: listing.judul,
          category: listing.category_nama || 'Bahan Baku Usaha'
        });
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true, message: 'Kloter patungan angkut berhasil dibuat!', pickup: groupPickups.value.find((pickup) => pickup.id === data) || newPickup };
      } catch (err: any) {
        console.warn('Gagal membuat kloter di Supabase:', err.message);
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: mapSafeErrorMessage(err, 'Kloter patungan belum dapat dibuat.') };
      }
    }

    groupPickups.value.unshift(newPickup);
    void recordCatalogSignal({
      signal_type: 'purchase',
      item_id: payload.listing_id,
      keyword: listing.judul,
      category: listing.category_nama || 'Bahan Baku Usaha'
    });
    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true, message: 'Kloter patungan angkut berhasil dibuat!', pickup: newPickup };
  }

  async function joinGroupPickup(pickupId: string, volume: number, catatan?: string) {
    if (!currentUser.value) {
      requireAuth('Masuk terlebih dahulu untuk bergabung dalam kloter patungan.', {
        type: 'join_pickup',
        payload: { pickupId, volume, catatan }
      });
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Harus login terlebih dahulu.' };
    }

    const pickup = groupPickups.value.find(p => p.id === pickupId);
    if (!pickup) return { success: false, message: 'Kloter tidak ditemukan.' };
    const remaining = pickup.target_volume - pickup.volume_terkumpul;
    if (pickup.status !== 'terbuka' || !Number.isFinite(volume) || volume <= 0 || volume > remaining) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: `Volume harus lebih dari 0 dan tidak melebihi sisa kuota ${Math.max(0, remaining)} ${pickup.satuan}.` };
    }

    if (pickup.members?.some(m => m.user_id === currentUser.value?.id)) {
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Anda sudah tergabung dalam kloter ini.' };
    }

    const newMember: GroupPickupMember = {
      id: 'm' + Date.now().toString(16).padStart(31, '0').slice(0, 31),
      group_pickup_id: pickupId,
      user_id: currentUser.value.id,
      user_nama: currentUser.value.nama_tampilan,
      user_wa: currentUser.value.no_wa,
      volume_diambil: volume,
      catatan: catatan || '',
      dibuat_pada: new Date().toISOString()
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('group_pickup_members').insert({
          group_pickup_id: pickupId,
          user_id: currentUser.value.id,
          volume_diambil: volume,
          catatan: catatan || null
        });
        if (error) throw error;
      } catch (err: any) {
        console.warn('Gagal bergabung kloter di Supabase:', err.message);
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: mapSafeErrorMessage(err, 'Belum dapat bergabung ke kloter patungan.') };
      }
    }

    if (!pickup.members) pickup.members = [];
    pickup.members.push(newMember);
    pickup.volume_terkumpul = (pickup.volume_terkumpul || 0) + volume;
    pickup.is_joined = true;

    if (pickup.volume_terkumpul >= pickup.target_volume) {
      pickup.status = 'penuh';
    }

    void recordCatalogSignal({
      signal_type: 'purchase',
      item_id: pickup.listing_id,
      keyword: pickup.listing_judul || pickup.judul_kloter,
      category: pickup.category_nama || 'Bahan Baku Usaha'
    });

    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true, message: `Berhasil bergabung dengan alokasi ${volume} ${pickup.satuan}!` };
  }

  async function leaveGroupPickup(pickupId: string): Promise<{ success: boolean; message: string }> {
    if (!currentUser.value) {
      requireAuth('membatalkan keikutsertaan dalam kloter patungan.');
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: 'Harus login terlebih dahulu.' };
    }

    const pickup = groupPickups.value.find((item) => item.id === pickupId);
    if (!pickup) return { success: false, message: 'Kloter tidak ditemukan.' };
    const member = pickup.members?.find((item) => item.user_id === currentUser.value?.id);
    if (!member) return { success: false, message: 'Anda belum tergabung dalam kloter ini.' };

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('group_pickup_members')
          .delete()
          .eq('group_pickup_id', pickupId)
          .eq('user_id', currentUser.value.id)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) return { success: false, message: 'Keikutsertaan tidak ditemukan atau tidak dapat dihapus.' };
      } catch (err: any) {
        const safeMsg = mapSafeErrorMessage(err, 'Keikutsertaan belum dapat dibatalkan.');
        showToast(safeMsg, 'error');
        // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: false, message: safeMsg };
      }
      await fetchGroupPickups();
      // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true, message: 'Keikutsertaan berhasil dibatalkan dan kuota diperbarui.' };
    }

    pickup.members = (pickup.members || []).filter((item) => item.user_id !== currentUser.value?.id);
    pickup.volume_terkumpul = Math.max(0, pickup.volume_terkumpul - member.volume_diambil);
    pickup.is_joined = false;
    if (pickup.status === 'penuh' && pickup.volume_terkumpul < pickup.target_volume) {
      pickup.status = 'terbuka';
    }
    // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return { success: true, message: 'Keikutsertaan berhasil dibatalkan dan kuota diperbarui.' };
  }

  // =========================================================================
  // STORE PROFILE & TOKO MINI-KATALOG HELPERS
  // =========================================================================
  function getStoreBySlug(slug: string): UserProfile | null {
    const cleanSlug = slug.toLowerCase().trim();
    return profiles.value.find((p) => p.slug_toko?.toLowerCase() === cleanSlug || p.id === cleanSlug) || null;
  }

  async function fetchStoreProfile(slug: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const cleanSlug = decodeURIComponent(slug).trim();
    try {
      const profileFields = 'id,nama_tampilan,nama_toko_profesi,slug_toko,bio_toko,foto,area_kota,jenis_usaha,peran_sistem,status_akun,jumlah_transaksi_selesai,dibuat_pada,email_terverifikasi,lokasi_terverifikasi,store_theme_color,show_wa_public,store_banner_url,public_wa';
      const { data: slugData, error: slugError } = await supabase
        .from('public_profiles')
        .select(profileFields)
        .eq('slug_toko', cleanSlug)
        .eq('status_akun', 'aktif')
        .maybeSingle();
      if (slugError) throw slugError;
      let data = slugData;
      if (!data && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cleanSlug)) {
        const { data: idData, error: idError } = await supabase
          .from('public_profiles')
          .select(profileFields)
          .eq('id', cleanSlug)
          .maybeSingle();
        if (idError) throw idError;
        data = idData;
      }

      if (!data) return;
      const profile = { ...(data as UserProfile), no_wa: '' };
      const index = profiles.value.findIndex((item) => item.id === profile.id);
      if (index === -1) profiles.value.push(profile);
      else profiles.value[index] = { ...profiles.value[index], ...profile };
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Profil toko belum dapat dimuat.'), 'error');
    }
  }

  function getStoreProducts(ownerId: string): ShowcaseProduct[] {
    return showcaseProducts.value.filter(p => p.owner_id === ownerId && p.status === 'aktif');
  }

  function getStoreListings(ownerId: string): WasteListing[] {
    return listings.value.filter(l => l.user_id === ownerId && l.status === 'aktif');
  }

  // =========================================================================
  // PERMINTAAN BELI 2-ARAH (PURCHASE_REQUESTS - BLUEPRINT v2.3)
  // =========================================================================
  async function loadPurchaseRequests(statusFilter: PurchaseRequestStatus | 'all' = 'open'): Promise<PurchaseRequest[]> {
    if (!isSupabaseConfigured || !supabase) return purchaseRequests.value;
    try {
      let query = supabase
        .from('purchase_requests')
        .select('*, buyer:public_profiles!purchase_requests_buyer_id_fkey(nama_tampilan, nama_toko_profesi)')
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      purchaseRequests.value = (data || []).map((row: any) => ({
        ...row,
        qty: Number(row.qty) || 0,
        budget_min: row.budget_min !== null && row.budget_min !== undefined ? Number(row.budget_min) : null,
        budget_max: row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
        buyer_nama: row.buyer?.nama_tampilan || 'Pembeli UMKM',
        buyer_toko: row.buyer?.nama_toko_profesi || ''
      })) as PurchaseRequest[];
      return purchaseRequests.value;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Daftar permintaan beli belum dapat dimuat.'), 'error');
      return purchaseRequests.value;
    }
  }

  async function createPurchaseRequest(payload: {
    title: string;
    category: UnifiedCatalogCategory;
    qty: number;
    unit: string;
    area: string;
    budget_min?: number | null;
    budget_max?: number | null;
    deadline?: string | null;
    notes?: string;
  }): Promise<{ success: boolean; message: string; request?: PurchaseRequest }> {
    if (!currentUser.value) {
      return { success: false, message: 'Harap masuk terlebih dahulu untuk membuat permintaan beli.' };
    }
    const qty = Number(payload.qty);
    if (!payload.title.trim() || !payload.area.trim() || !Number.isFinite(qty) || qty <= 0) {
      return { success: false, message: 'Judul, area, dan jumlah permintaan harus diisi dengan benar.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: 'Layanan permintaan beli belum tersedia.' };
    }
    try {
      const { data, error } = await supabase
        .from('purchase_requests')
        .insert({
          buyer_id: currentUser.value.id,
          title: payload.title.trim(),
          category: payload.category,
          qty,
          unit: payload.unit.trim() || 'kg',
          area: payload.area.trim(),
          budget_min: payload.budget_min ?? null,
          budget_max: payload.budget_max ?? null,
          deadline: payload.deadline || null,
          notes: payload.notes?.trim() || '',
          status: 'open'
        })
        .select('*')
        .single();
      if (error) throw error;
      const created: PurchaseRequest = {
        ...(data as PurchaseRequest),
        qty: Number(data.qty) || qty,
        buyer_nama: currentUser.value.nama_tampilan,
        buyer_toko: currentUser.value.nama_toko_profesi || ''
      };
      purchaseRequests.value.unshift(created);
      return { success: true, message: 'Permintaan beli berhasil dipublikasikan.', request: created };
    } catch (err: unknown) {
      const msg = mapSafeErrorMessage(err, 'Permintaan beli belum dapat disimpan.');
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  }

  async function updatePurchaseRequestStatus(requestId: string, status: PurchaseRequestStatus): Promise<boolean> {
    if (!currentUser.value || !isSupabaseConfigured || !supabase) return false;
    try {
      const { error } = await supabase
        .from('purchase_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('buyer_id', currentUser.value.id);
      if (error) throw error;
      const target = purchaseRequests.value.find((item) => item.id === requestId);
      if (target) target.status = status;
      return true;
    } catch (err: unknown) {
      showToast(mapSafeErrorMessage(err, 'Status permintaan beli belum dapat diperbarui.'), 'error');
      return false;
    }
  }

  return {
    currentUser,
    profiles,
    fetchPublicProfiles,
    isAuthenticated,
    isAdmin,
    isAccountSanctioned,
    isAuthModalOpen,
    isProfileModalOpen,
    authModalMessage,
    categories,
    allowedCategories,
    prohibitedCategories,
    listings,
    filteredListings,
    myListings,
    myActiveListingsCount,
    userLocations,
    myLocations,
    myLocationSlots: myLocations,
    deals,
    myActiveDeals,
    myCompletedDeals,
    follows,
    notifications,
    myNotifications,
    unreadNotificationsCount,
    reports,
    reportQueueGrouped,
    adminReportsQueue,
    adminActions,
    educationArticles,
    impactMetrics,
    myPersonalImpact,
    viewerCoords,
    radiusKm,
    searchQuery,
    selectedCategoryId,
    selectedPriceType,
    sortBy,
    requireAuth,
    sendOtpEmail,
    verifyOtp,
    verifyEmailOtp,
    continueWithGoogle,
    loginWithPassword,
    registerWithPassword,
    completeOnboardingProfile,
    checkStoreAvailability,
    logout,
    updateProfile,
    saveLocationSlot,
    deleteAccount,
    createListing,
    updateListing,
    contactSupplierViaWa,
    confirmDealCompletion,
    disputeDeal,
    cancelDeal,
    toggleFollowSupplier,
    isFollowingSupplier,
    submitReport,
    markNotificationRead,
    markAllNotificationsRead,
    adminModerateListing,
    adminResolveReport,
    adminSanctionAccount,
    adminUpdateCategory,
    adminDeleteListing,
    adminDeleteShowcaseProduct,
    adminCancelGroupPickup,
    cleanOldNotifications,
    fetchCategories,
    fetchEducationArticles,
    fetchPublicListings,
    fetchImpactMetrics,
    fetchUserData,
    syncUserProfile,
    activeNavTab,
    completedContextualAction,
    showcaseProducts,
    groupPickups,
    hppComparisons,
    dictionaryItems,
    fetchShowcaseProducts,
    createShowcaseProduct,
    updateShowcaseProduct,
    updateShowcaseProductStatus,
    deleteShowcaseProduct,
    fetchGroupPickups,
    createGroupPickup,
    joinGroupPickup,
    leaveGroupPickup,
    getStoreBySlug,
    fetchStoreProfile,
    getStoreProducts,
    getStoreListings,
    purchaseRequests,
    loadPurchaseRequests,
    createPurchaseRequest,
    updatePurchaseRequestStatus
  };
}
