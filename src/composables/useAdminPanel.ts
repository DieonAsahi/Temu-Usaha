import { ref } from 'vue';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { mapSafeErrorMessage } from '../lib/safeError';
import { loadNetworkAdmin, type NetworkKind, type NetworkReport } from './useP1Features';

/**
 * Data Panel Admin. Nama kolom dan nilai status mengikuti skema database:
 * - reports.status: terbuka | dalam_tinjauan | selesai | diabaikan
 * - reports.target_type: listing | profile | deal | product
 * - isi laporan ada di kolom `catatan`
 * - network_reports (komunitas, permintaan beli, pesanan bersama) dibaca lewat RPC admin_network_overview
 * - aduan transaksi tidak membuat baris reports: tersimpan di deals (status dalam_aduan, aduan_teks, aduan_oleh)
 */

export type AdminReportStatus = 'menunggu' | 'ditinjau' | 'selesai' | 'diabaikan';
export type AdminTargetKind = 'product' | 'listing' | 'profile' | 'deal' | NetworkKind | 'lainnya';
export type AdminReportSource = 'konten' | 'jejaring' | 'aduan';

/** Rincian transaksi untuk baris aduan (source 'aduan'). */
export interface AdminDealDetail {
  pencari_id: string;
  pencari_name: string;
  pemasok_id: string;
  pemasok_name: string;
  /** 'pembeli' atau 'pemasok', pihak yang mengajukan aduan. */
  pengadu: 'pembeli' | 'pemasok' | 'lainnya';
  jumlah_diminta: number;
  deal_status: string;
  catatan_admin: string;
  dibuat_pada: string;
}

export interface AdminReportRow {
  id: string;
  source: AdminReportSource;
  reporter_id: string;
  reporter_name: string;
  /** Nilai mentah dari database. */
  target_type: string;
  target_kind: AdminTargetKind;
  target_id: string;
  target_title: string;
  /** Pemilik konten (pemilik barang, pemilik toko, atau pemasok transaksi). */
  owner_id: string | null;
  owner_name: string;
  owner_status: string | null;
  owner_slug: string | null;
  /** Status konten saat ini (aktif, disembunyikan, ...), bila ada. */
  target_status: string | null;
  alasan: string;
  keterangan: string;
  foto_bukti: string;
  /** Semua foto bukti (foto_bukti + foto_bukti_tambahan bila kolomnya ada). */
  foto_bukti_list: string[];
  status: AdminReportStatus;
  tindakan_admin: string;
  ditangani_oleh_nama: string;
  ditangani_pada: string | null;
  dibuat_pada: string;
  deal?: AdminDealDetail;
}

export interface AdminAuditRow {
  id: string;
  admin_id: string;
  admin_nama: string;
  aksi: string;
  target_type: string;
  target_id: string;
  target_nama: string;
  /** Jenis konten target, mis. 'product' atau 'community'. Untuk baris putusan laporan, jenis konten yang dilaporkan. */
  target_jenis: string;
  alasan: string;
  waktu: string;
}

export interface AdminPlatformSummary {
  pengguna: number | null;
  komunitasAktif: number | null;
  itemKatalog: number | null;
  tokoAktif: number | null;
  tindakan30Hari: number | null;
}

/** Baris daftar pengguna di halaman Pengguna (admin). */
export interface AdminUserRow {
  id: string;
  nama: string;
  toko: string;
  label: string;
  slug: string | null;
  kota: string;
  jenis_usaha: string;
  peran: string;
  status: string;
  alasan_sanksi: string;
  transaksi_selesai: number;
  email_terverifikasi: boolean;
  lokasi_terverifikasi: boolean;
  dibuat_pada: string;
}
export interface AdminUserDetail {
  listings: { total: number; aktif: number; disembunyikan: number; lainnya: number };
  products: { total: number; aktif: number; disembunyikan: number; lainnya: number };
  reportsAgainst: AdminReportRow[];
  reportsMade: number;
  history: AdminAuditRow[];
}
export type AccountStatusChoice = 'aktif' | 'peringatan' | 'ditangguhkan' | 'diblokir';
export const ACCOUNT_STATUS_LABEL: Record<string, string> = {
  aktif: 'Aktif',
  peringatan: 'Peringatan',
  ditangguhkan: 'Ditangguhkan',
  diblokir: 'Diblokir'
};
const USER_LIST_MAX = 2000;

export type ModerationActionChoice = 'abaikan' | 'peringatkan' | 'sembunyikan' | 'hapus' | 'tangguhkan' | 'blokir' | 'tandai_selesai';
export type DisputeOutcome = 'selesai' | 'batal';

/** Laporan yang sudah diputus dan Log Audit dimuat per halaman; laporan yang belum diputus selalu dimuat semua. */
const HISTORY_PAGE = 500;
const OPEN_REPORT_MAX = 2000;
const DISPUTE_LIMIT = 200;

const DB_TO_UI_STATUS: Record<string, AdminReportStatus> = {
  terbuka: 'menunggu',
  dalam_tinjauan: 'ditinjau',
  selesai: 'selesai',
  diabaikan: 'diabaikan'
};

const NETWORK_TO_UI_STATUS: Record<string, AdminReportStatus> = {
  open: 'menunggu',
  resolved: 'selesai',
  dismissed: 'diabaikan'
};

export const ACTION_TITLES: Record<ModerationActionChoice, string> = {
  abaikan: 'Abaikan laporan',
  peringatkan: 'Peringatkan penjual',
  sembunyikan: 'Sembunyikan konten',
  hapus: 'Hapus barang permanen',
  tangguhkan: 'Tangguhkan akun',
  blokir: 'Blokir permanen',
  tandai_selesai: 'Tandai sudah ditangani'
};

export const DISPUTE_TITLES: Record<DisputeOutcome, string> = {
  selesai: 'Selesaikan transaksi',
  batal: 'Batalkan transaksi'
};

export function normalizeTargetKind(raw: string): AdminTargetKind {
  const t = (raw || '').toLowerCase().trim();
  if (['product', 'produk', 'barang', 'showcase_product'].includes(t)) return 'product';
  if (t === 'listing') return 'listing';
  if (['profile', 'toko', 'pengguna'].includes(t)) return 'profile';
  if (t === 'deal' || t === 'transaksi') return 'deal';
  if (t === 'community' || t === 'komunitas') return 'community';
  if (t === 'purchase_request' || t === 'permintaan_beli') return 'purchase_request';
  if (t === 'group_buy') return 'group_buy';
  return 'lainnya';
}

/** Tindakan yang masuk akal per jenis target laporan konten. */
export function actionsForKind(kind: AdminTargetKind): ModerationActionChoice[] {
  if (kind === 'product') return ['abaikan', 'peringatkan', 'sembunyikan', 'hapus', 'tangguhkan'];
  if (kind === 'listing') return ['abaikan', 'peringatkan', 'sembunyikan', 'tangguhkan'];
  if (kind === 'profile') return ['abaikan', 'peringatkan', 'tangguhkan', 'blokir'];
  return ['abaikan', 'tandai_selesai'];
}

interface ProfileInfo { id: string; name: string; label: string; status: string | null; slug: string | null }
interface ProductInfo { id: string; title: string; owner_id: string | null; status: string | null }
interface ListingInfo { id: string; title: string; owner_id: string | null; status: string | null }
interface DealInfo { id: string; pemasok_id: string | null; pencari_id: string | null; listing_id: string | null; product_id: string | null; status: string | null }

/** "Nama · Toko" seperti di Figma (mis. "Rina Marlina · Teras Kopi Rina"). */
function personLabel(p: Record<string, unknown>): string {
  const nama = str(p.nama_tampilan).trim();
  const toko = str(p.nama_toko_profesi).trim();
  if (nama && toko && nama.toLowerCase() !== toko.toLowerCase()) return `${nama} · ${toko}`;
  return nama || toko || 'Pengguna';
}

function str(v: unknown, fallback = ''): string {
  return v === null || v === undefined ? fallback : String(v);
}

function uniq(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.filter((v): v is string => !!v)));
}

function isUuid(v: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

export function useAdminPanel() {
  const isLoading = ref(false);
  const isSubmitting = ref(false);
  const reports = ref<AdminReportRow[]>([]);
  const auditLogs = ref<AdminAuditRow[]>([]);
  const networkError = ref('');
  const disputeError = ref('');
  const reportHistoryLimit = ref(HISTORY_PAGE);
  const auditHistoryLimit = ref(HISTORY_PAGE);
  const hasMoreReports = ref(false);
  const hasMoreAudits = ref(false);
  const summary = ref<AdminPlatformSummary>({
    pengguna: null,
    komunitasAktif: null,
    itemKatalog: null,
    tokoAktif: null,
    tindakan30Hari: null
  });

  const users = ref<AdminUserRow[]>([]);
  const usersLoading = ref(false);
  const usersError = ref('');
  const usersTruncated = ref(false);

  async function fetchProfiles(ids: string[]): Promise<Map<string, ProfileInfo>> {
    const map = new Map<string, ProfileInfo>();
    const clean = ids.filter(isUuid);
    if (!supabase || !clean.length) return map;
    // Admin boleh membaca tabel profiles (RLS is_current_user_admin), jadi akun yang disanksi tetap terbaca namanya.
    const { data } = await supabase
      .from('profiles')
      .select('id, nama_tampilan, nama_toko_profesi, slug_toko, status_akun')
      .in('id', clean);
    for (const p of (data || []) as Array<Record<string, unknown>>) {
      const id = str(p.id);
      map.set(id, {
        id,
        name: str(p.nama_toko_profesi) || str(p.nama_tampilan) || 'Pengguna',
        label: personLabel(p),
        status: p.status_akun ? str(p.status_akun) : null,
        slug: p.slug_toko ? str(p.slug_toko) : null
      });
    }
    // Cadangan bila tabel profiles tidak terbaca: view publik (hanya akun aktif).
    const missing = clean.filter((id) => !map.has(id));
    if (missing.length) {
      const { data: pub } = await supabase
        .from('public_profiles')
        .select('id, nama_tampilan, nama_toko_profesi, slug_toko, status_akun')
        .in('id', missing);
      for (const p of (pub || []) as Array<Record<string, unknown>>) {
        const id = str(p.id);
        map.set(id, {
          id,
          name: str(p.nama_toko_profesi) || str(p.nama_tampilan) || 'Pengguna',
          label: personLabel(p),
          status: p.status_akun ? str(p.status_akun) : null,
          slug: p.slug_toko ? str(p.slug_toko) : null
        });
      }
    }
    return map;
  }

  async function fetchProducts(ids: string[]): Promise<Map<string, ProductInfo>> {
    const map = new Map<string, ProductInfo>();
    const clean = ids.filter(isUuid);
    if (!supabase || !clean.length) return map;
    const { data } = await supabase
      .from('showcase_products')
      .select('id, judul_produk, owner_id, status')
      .in('id', clean);
    for (const p of (data || []) as Array<Record<string, unknown>>) {
      map.set(str(p.id), { id: str(p.id), title: str(p.judul_produk, 'Barang'), owner_id: p.owner_id ? str(p.owner_id) : null, status: p.status ? str(p.status) : null });
    }
    return map;
  }

  async function fetchListings(ids: string[]): Promise<Map<string, ListingInfo>> {
    const map = new Map<string, ListingInfo>();
    const clean = ids.filter(isUuid);
    if (!supabase || !clean.length) return map;
    const { data } = await supabase.from('listings').select('id, judul, user_id, status').in('id', clean);
    for (const l of (data || []) as Array<Record<string, unknown>>) {
      map.set(str(l.id), { id: str(l.id), title: str(l.judul, 'Postingan'), owner_id: l.user_id ? str(l.user_id) : null, status: l.status ? str(l.status) : null });
    }
    return map;
  }

  async function fetchDeals(ids: string[]): Promise<Map<string, DealInfo>> {
    const map = new Map<string, DealInfo>();
    const clean = ids.filter(isUuid);
    if (!supabase || !clean.length) return map;
    const { data } = await supabase
      .from('deals')
      .select('id, pemasok_id, pencari_id, listing_id, product_id, status')
      .in('id', clean);
    for (const d of (data || []) as Array<Record<string, unknown>>) {
      map.set(str(d.id), {
        id: str(d.id),
        pemasok_id: d.pemasok_id ? str(d.pemasok_id) : null,
        pencari_id: d.pencari_id ? str(d.pencari_id) : null,
        listing_id: d.listing_id ? str(d.listing_id) : null,
        product_id: d.product_id ? str(d.product_id) : null,
        status: d.status ? str(d.status) : null
      });
    }
    return map;
  }

  async function countOrNull(query: PromiseLike<{ count: number | null; error: unknown }>): Promise<number | null> {
    try {
      const res = await query;
      return res.error ? null : res.count ?? 0;
    } catch {
      return null;
    }
  }

  async function loadSummary() {
    if (!supabase) return;
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const [pengguna, komunitasAktif, itemKatalog, tokoAktif, tindakan30Hari] = await Promise.all([
      countOrNull(supabase.from('profiles').select('id', { count: 'exact', head: true }).neq('peran_sistem', 'admin')),
      countOrNull(supabase.from('community_groups').select('id', { count: 'exact', head: true }).eq('is_hidden', false)),
      countOrNull(supabase.from('showcase_products').select('id', { count: 'exact', head: true }).eq('status', 'aktif')),
      countOrNull(supabase.from('public_profiles').select('id', { count: 'exact', head: true }).eq('has_store', true).neq('peran_sistem', 'admin')),
      countOrNull(supabase.from('admin_actions').select('id', { count: 'exact', head: true }).gte('waktu', thirtyDaysAgo))
    ]);
    summary.value = { pengguna, komunitasAktif, itemKatalog, tokoAktif, tindakan30Hari };
  }

  async function loadDashboardData() {
    if (!isSupabaseConfigured || !supabase) return;
    isLoading.value = true;
    try {
      const [openRes, decidedRes, auditRes, networkRes, disputesRes] = await Promise.all([
        supabase.from('reports').select('*').in('status', ['terbuka', 'dalam_tinjauan']).order('dibuat_pada', { ascending: false }).limit(OPEN_REPORT_MAX),
        supabase.from('reports').select('*').in('status', ['selesai', 'diabaikan']).order('dibuat_pada', { ascending: false }).limit(reportHistoryLimit.value),
        supabase.from('admin_actions').select('*').order('waktu', { ascending: false }).limit(auditHistoryLimit.value),
        loadNetworkAdmin().then(
          (data) => ({ data, error: '' }),
          (err: unknown) => ({ data: null, error: mapSafeErrorMessage(err, 'Laporan jejaring belum dapat dimuat.') })
        ),
        // Aduan transaksi: semua deal yang pernah diadukan (yang masih berjalan dan yang sudah diputus).
        supabase
          .from('deals')
          .select('id, listing_id, product_id, pencari_id, pemasok_id, jumlah_diminta, status, aduan_teks, aduan_oleh, aduan_pada, catatan_admin, dibuat_pada, selesai_pada')
          .not('aduan_teks', 'is', null)
          .order('aduan_pada', { ascending: false })
          .limit(DISPUTE_LIMIT),
        loadSummary()
      ]);

      const reportsError = openRes.error || decidedRes.error;
      if (reportsError) {
        throw new Error(mapSafeErrorMessage(reportsError, 'Gagal memuat antrean laporan.'));
      }
      if (auditRes.error) {
        throw new Error(mapSafeErrorMessage(auditRes.error, 'Gagal memuat log audit admin.'));
      }
      networkError.value = networkRes.error;
      disputeError.value = disputesRes.error ? mapSafeErrorMessage(disputesRes.error, 'Aduan transaksi belum dapat dimuat.') : '';
      const rawDisputes = (disputesRes.error ? [] : disputesRes.data || []) as Array<Record<string, unknown>>;

      const decidedRows = (decidedRes.data || []) as Array<Record<string, unknown>>;
      const rawReports = [...((openRes.data || []) as Array<Record<string, unknown>>), ...decidedRows];
      const rawAudits = (auditRes.data || []) as Array<Record<string, unknown>>;
      hasMoreReports.value = decidedRows.length >= reportHistoryLimit.value;
      hasMoreAudits.value = rawAudits.length >= auditHistoryLimit.value;
      const networkReports = (networkRes.data?.reports || []) as NetworkReport[];

      // Kumpulkan id target per jenis, termasuk target yang muncul di Log Audit.
      const productIds: string[] = [];
      const listingIds: string[] = [];
      const profileIds: string[] = [];
      const dealIds: string[] = [];
      const pushTarget = (kind: AdminTargetKind, id: string) => {
        if (kind === 'product') productIds.push(id);
        else if (kind === 'listing') listingIds.push(id);
        else if (kind === 'profile') profileIds.push(id);
        else if (kind === 'deal') dealIds.push(id);
      };
      rawReports.forEach((r) => pushTarget(normalizeTargetKind(str(r.target_type)), str(r.target_id)));
      rawAudits.forEach((a) => pushTarget(normalizeTargetKind(str(a.target_type)), str(a.target_id)));

      const deals = await fetchDeals(uniq(dealIds));
      rawDisputes.forEach((d) => {
        deals.set(str(d.id), {
          id: str(d.id),
          pemasok_id: d.pemasok_id ? str(d.pemasok_id) : null,
          pencari_id: d.pencari_id ? str(d.pencari_id) : null,
          listing_id: d.listing_id ? str(d.listing_id) : null,
          product_id: d.product_id ? str(d.product_id) : null,
          status: d.status ? str(d.status) : null
        });
      });
      deals.forEach((d) => {
        if (d.product_id) productIds.push(d.product_id);
        if (d.listing_id) listingIds.push(d.listing_id);
      });
      const [products, listings] = await Promise.all([fetchProducts(uniq(productIds)), fetchListings(uniq(listingIds))]);

      const personIds = [
        ...profileIds,
        ...rawReports.map((r) => str(r.reporter_id)),
        ...rawReports.map((r) => str(r.ditangani_oleh)),
        ...rawAudits.map((a) => str(a.admin_id)),
        ...networkReports.map((r) => str((r as unknown as Record<string, unknown>).reporter_id)),
        ...Array.from(products.values()).map((p) => p.owner_id),
        ...Array.from(listings.values()).map((l) => l.owner_id),
        ...Array.from(deals.values()).flatMap((d) => [d.pemasok_id, d.pencari_id]),
        ...rawDisputes.map((d) => str(d.aduan_oleh))
      ];
      const people = await fetchProfiles(uniq(personIds));
      const personName = (id: string | null | undefined, fallback: string) => (id && people.get(id)?.name) || fallback;
      const personFull = (id: string | null | undefined, fallback: string) => (id && people.get(id)?.label) || fallback;

      const dealTitle = (dealId: string) => {
        const d = deals.get(dealId);
        const itemTitle = d?.product_id ? products.get(d.product_id)?.title : d?.listing_id ? listings.get(d.listing_id)?.title : '';
        return `Transaksi ${itemTitle ? `"${itemTitle}"` : dealId.slice(0, 8).toUpperCase()}`;
      };

      const contentRows: AdminReportRow[] = rawReports.map((r) => {
        const kind = normalizeTargetKind(str(r.target_type));
        const targetId = str(r.target_id);
        let title = '';
        let ownerId: string | null = null;
        let targetStatus: string | null = null;
        if (kind === 'product') {
          const p = products.get(targetId);
          title = p?.title || 'Barang (sudah dihapus)';
          ownerId = p?.owner_id || null;
          targetStatus = p?.status || null;
        } else if (kind === 'listing') {
          const l = listings.get(targetId);
          title = l?.title || 'Postingan (sudah dihapus)';
          ownerId = l?.owner_id || null;
          targetStatus = l?.status || null;
        } else if (kind === 'profile') {
          title = personName(targetId, 'Akun (sudah dihapus)');
          ownerId = targetId || null;
        } else if (kind === 'deal') {
          const d = deals.get(targetId);
          title = dealTitle(targetId);
          ownerId = d?.pemasok_id || null;
          targetStatus = d?.status || null;
        } else {
          title = str(r.target_type, 'Konten');
        }
        const owner = ownerId ? people.get(ownerId) : undefined;
        const reporterId = str(r.reporter_id);
        const handlerId = str(r.ditangani_oleh);
        return {
          id: str(r.id),
          source: 'konten',
          reporter_id: reporterId,
          reporter_name: personFull(reporterId, 'Pelapor (akun dihapus)'),
          target_type: str(r.target_type),
          target_kind: kind,
          target_id: targetId,
          target_title: title,
          owner_id: ownerId,
          owner_name: owner?.name || '',
          owner_status: owner?.status || null,
          owner_slug: owner?.slug || null,
          target_status: targetStatus,
          alasan: str(r.alasan, '-'),
          keterangan: str(r.catatan),
          foto_bukti: str(r.foto_bukti),
          foto_bukti_list: [str(r.foto_bukti), ...(Array.isArray(r.foto_bukti_tambahan) ? (r.foto_bukti_tambahan as unknown[]).map((x) => str(x)) : [])].filter(Boolean),
          status: DB_TO_UI_STATUS[str(r.status)] || 'menunggu',
          tindakan_admin: str(r.tindakan_admin),
          ditangani_oleh_nama: handlerId ? personName(handlerId, 'Admin') : '',
          ditangani_pada: r.ditangani_pada ? str(r.ditangani_pada) : null,
          dibuat_pada: str(r.dibuat_pada, new Date().toISOString())
        };
      });

      const networkRows: AdminReportRow[] = networkReports.map((r) => {
        const raw = r as unknown as Record<string, unknown>;
        const reporterId = str(raw.reporter_id);
        return {
          id: r.id,
          source: 'jejaring',
          reporter_id: reporterId,
          reporter_name: personFull(reporterId, 'Pelapor'),
          target_type: r.target_kind,
          target_kind: r.target_kind,
          target_id: r.target_id,
          target_title: r.target_title || 'Konten jejaring',
          owner_id: null,
          owner_name: '',
          owner_status: null,
          owner_slug: null,
          target_status: null,
          alasan: r.reason,
          keterangan: '',
          foto_bukti: '',
          foto_bukti_list: [],
          status: NETWORK_TO_UI_STATUS[r.status] || 'menunggu',
          tindakan_admin: r.action_note || '',
          ditangani_oleh_nama: '',
          ditangani_pada: str(raw.decided_at) || null,
          dibuat_pada: r.created_at
        };
      });

      const disputeRows: AdminReportRow[] = rawDisputes.map((d) => {
        const id = str(d.id);
        const pencariId = str(d.pencari_id);
        const pemasokId = str(d.pemasok_id);
        const pengaduId = str(d.aduan_oleh);
        const dealStatus = str(d.status);
        const open = dealStatus === 'dalam_aduan';
        const owner = people.get(pemasokId);
        const catatan = str(d.catatan_admin).trim();
        const adminNote = catatan.match(/\[Admin\][^\[]*/g)?.pop()?.replace('[Admin]', '').trim() || '';
        return {
          id,
          source: 'aduan',
          reporter_id: pengaduId,
          reporter_name: personFull(pengaduId, 'Pengadu'),
          target_type: 'deal',
          target_kind: 'deal',
          target_id: id,
          target_title: dealTitle(id),
          owner_id: pemasokId || null,
          owner_name: owner?.name || '',
          owner_status: owner?.status || null,
          owner_slug: owner?.slug || null,
          target_status: dealStatus || null,
          alasan: 'Aduan transaksi',
          keterangan: str(d.aduan_teks),
          foto_bukti: '',
          foto_bukti_list: [],
          status: open ? 'menunggu' : 'selesai',
          tindakan_admin: open ? '' : adminNote || (dealStatus === 'batal' ? 'Transaksi dibatalkan.' : 'Transaksi selesai.'),
          ditangani_oleh_nama: '',
          ditangani_pada: open ? null : str(d.selesai_pada) || null,
          dibuat_pada: str(d.aduan_pada) || str(d.dibuat_pada, new Date().toISOString()),
          deal: {
            pencari_id: pencariId,
            pencari_name: personFull(pencariId, 'Pembeli'),
            pemasok_id: pemasokId,
            pemasok_name: personFull(pemasokId, 'Pemasok'),
            pengadu: pengaduId === pencariId ? 'pembeli' : pengaduId === pemasokId ? 'pemasok' : 'lainnya',
            jumlah_diminta: Number(d.jumlah_diminta) || 0,
            deal_status: dealStatus,
            catatan_admin: catatan,
            dibuat_pada: str(d.dibuat_pada)
          }
        };
      });

      reports.value = [...contentRows, ...networkRows, ...disputeRows].sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada));

      // Nama target untuk Log Audit. Baris dari trigger memakai target_type 'report' dengan id laporan.
      const reportTitles = new Map(reports.value.map((r) => [r.id, r.target_title]));
      const reportKinds = new Map(reports.value.map((r) => [r.id, r.target_type]));
      const communityTitles = new Map<string, string>();
      if (networkRes.data) {
        networkRes.data.communities.forEach((c) => communityTitles.set(c.id, c.name || c.title || 'Komunitas'));
        networkRes.data.requests.forEach((c) => communityTitles.set(c.id, c.title || c.name || 'Permintaan beli'));
        networkRes.data.orders.forEach((c) => communityTitles.set(c.id, c.title || c.name || 'Pesanan bersama'));
      }
      const auditTargetName = (type: string, id: string) => {
        const kind = normalizeTargetKind(type);
        if (type === 'report') return reportTitles.get(id) || 'Laporan';
        if (kind === 'product') return products.get(id)?.title || 'Barang';
        if (kind === 'listing') return listings.get(id)?.title || 'Postingan';
        if (kind === 'profile') return personName(id, 'Akun');
        if (kind === 'deal') return deals.has(id) ? dealTitle(id) : `Transaksi ${id.slice(0, 8).toUpperCase()}`;
        return communityTitles.get(id) || reportTitles.get(id) || id.slice(0, 8);
      };

      auditLogs.value = rawAudits.map((a) => {
        const adminId = str(a.admin_id);
        return {
          id: str(a.id),
          admin_id: adminId,
          admin_nama: personName(adminId, 'Admin'),
          aksi: str(a.aksi),
          target_type: str(a.target_type),
          target_id: str(a.target_id),
          target_nama: auditTargetName(str(a.target_type), str(a.target_id)),
          target_jenis: str(a.target_type) === 'report' ? reportKinds.get(str(a.target_id)) || 'report' : str(a.target_type),
          alasan: str(a.alasan),
          waktu: str(a.waktu, new Date().toISOString())
        };
      });
    } finally {
      isLoading.value = false;
    }
  }

  /** Muat 500 laporan lama atau 500 catatan Log Audit lama berikutnya. */
  async function loadOlderHistory(kind: 'laporan' | 'audit') {
    if (kind === 'laporan') reportHistoryLimit.value += HISTORY_PAGE;
    else auditHistoryLimit.value += HISTORY_PAGE;
    await loadDashboardData();
  }

  async function getSignedEvidenceUrl(storagePath: string): Promise<string> {
    if (!storagePath) {
      throw new Error('Berkas bukti tidak tersedia.');
    }
    if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
      return storagePath;
    }
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Layanan penyimpanan privat belum tersedia.');
    }
    const { data, error } = await supabase.storage
      .from('report-evidence')
      .createSignedUrl(storagePath, 300);
    if (error || !data?.signedUrl) {
      throw new Error(mapSafeErrorMessage(error, 'Gagal membuat tautan bukti privat (5 menit).'));
    }
    return data.signedUrl;
  }

  /** Tautan bertanda tangan (5 menit) untuk beberapa bukti sekaligus, dipakai untuk pratinjau. */
  async function getSignedEvidenceUrls(paths: string[]): Promise<string[]> {
    const direct = paths.map((p) => (p.startsWith('http://') || p.startsWith('https://') ? p : ''));
    const privatePaths = paths.filter((p, i) => p && !direct[i]);
    if (!privatePaths.length || !supabase) return direct;
    const { data, error } = await supabase.storage.from('report-evidence').createSignedUrls(privatePaths, 300);
    if (error || !data) return direct;
    const byPath = new Map(data.map((d) => [d.path || '', d.signedUrl || '']));
    return paths.map((p, i) => direct[i] || byPath.get(p) || '');
  }

  /** Tandai laporan konten sedang ditinjau saat admin membukanya (tidak menulis Log Audit). */
  async function markReportInReview(report: AdminReportRow) {
    if (!supabase || report.source !== 'konten' || report.status !== 'menunggu') return;
    const { error } = await supabase
      .from('reports')
      .update({ status: 'dalam_tinjauan' })
      .eq('id', report.id)
      .eq('status', 'terbuka');
    if (!error) {
      const row = reports.value.find((r) => r.id === report.id);
      if (row) row.status = 'ditinjau';
    }
  }

  async function sanctionOwner(report: AdminReportRow, status: 'peringatan' | 'ditangguhkan' | 'diblokir' | 'aktif', notes: string) {
    if (!supabase) return;
    if (!report.owner_id) {
      throw new Error('Pemilik konten tidak ditemukan, jadi sanksi tidak bisa diterapkan.');
    }
    const { error } = await supabase.rpc('admin_set_account_sanction', {
      p_profile_id: report.owner_id,
      p_status: status,
      p_reason: notes
    });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal mengubah status akun pemilik.'));
  }

  async function setContentVisibility(report: AdminReportRow, visible: boolean, notes: string, adminId: string) {
    if (!supabase) return;
    if (report.target_kind === 'product') {
      const { data, error } = await supabase.rpc('admin_update_showcase_product_status', {
        p_product_id: report.target_id,
        p_status: visible ? 'aktif' : 'disembunyikan'
      });
      if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal mengubah status barang.'));
      if (data === false) throw new Error('Barang tidak ditemukan atau sudah dihapus.');
      return;
    }
    if (report.target_kind === 'listing') {
      const { data, error } = await supabase
        .from('listings')
        .update({ status: visible ? 'aktif' : 'disembunyikan' })
        .eq('id', report.target_id)
        .select('id');
      if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal mengubah status postingan.'));
      if (!data || !data.length) throw new Error('Postingan tidak ditemukan atau sudah dihapus.');
      // Listing tidak punya RPC yang mencatat audit, jadi pemulihan dicatat di sini.
      if (visible) {
        await supabase.from('admin_actions').insert({
          admin_id: adminId,
          aksi: 'pulihkan_listing',
          target_type: 'listing',
          target_id: report.target_id,
          alasan: notes
        });
      }
      return;
    }
    throw new Error('Konten jenis ini tidak bisa disembunyikan dari panel laporan.');
  }

  /**
   * Memutus laporan konten. Log Audit ditulis oleh database:
   * - trigger trg_report_admin_action mencatat putusan saat status jadi selesai/diabaikan;
   * - RPC sanksi dan RPC status barang mencatat tindakannya sendiri.
   * Jadi aplikasi tidak lagi menyisipkan baris admin_actions untuk putusan.
   */
  async function applyReportDecision(payload: {
    adminId: string;
    report: AdminReportRow;
    action: ModerationActionChoice;
    notes: string;
  }) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Layanan moderasi belum tersedia.');
    }
    const { report, action } = payload;
    const cleanNotes = payload.notes.trim();
    if (!cleanNotes) {
      throw new Error('Catatan internal wajib diisi.');
    }
    if (report.source !== 'konten') {
      throw new Error(report.source === 'aduan' ? 'Aduan transaksi diputus dari bagian Aduan transaksi.' : 'Laporan jejaring diputus dari bagian Jejaring.');
    }
    if (!actionsForKind(report.target_kind).includes(action)) {
      throw new Error('Tindakan ini tidak berlaku untuk jenis laporan tersebut.');
    }

    if (action === 'hapus') {
      await deleteProductPermanently({ adminId: payload.adminId, report, notes: cleanNotes });
      return;
    }

    isSubmitting.value = true;
    try {
      if (action === 'sembunyikan') {
        await setContentVisibility(report, false, cleanNotes, payload.adminId);
      } else if (action === 'peringatkan') {
        await sanctionOwner(report, 'peringatan', cleanNotes);
      } else if (action === 'tangguhkan') {
        await sanctionOwner(report, 'ditangguhkan', cleanNotes);
      } else if (action === 'blokir') {
        await sanctionOwner(report, 'diblokir', cleanNotes);
      }

      const { error: repErr } = await supabase
        .from('reports')
        .update({
          status: action === 'abaikan' ? 'diabaikan' : 'selesai',
          tindakan_admin: `${ACTION_TITLES[action]}: ${cleanNotes}`,
          ditangani_oleh: payload.adminId,
          ditangani_pada: new Date().toISOString()
        })
        .eq('id', report.id);
      if (repErr) {
        throw new Error(mapSafeErrorMessage(repErr, 'Gagal memperbarui status laporan.'));
      }

      await loadDashboardData();
    } finally {
      isSubmitting.value = false;
    }
  }

  /** Membatalkan tindakan: tampilkan lagi konten atau pulihkan akun pemilik ke status aktif. */
  async function restoreTarget(payload: { adminId: string; report: AdminReportRow; what: 'konten' | 'akun'; notes: string }) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Layanan moderasi belum tersedia.');
    }
    const cleanNotes = payload.notes.trim();
    if (cleanNotes.length < 5) {
      throw new Error('Tulis alasan pemulihan minimal 5 karakter.');
    }
    isSubmitting.value = true;
    try {
      let restoredPosts = 0;
      let skippedPosts = 0;
      if (payload.what === 'konten') {
        await setContentVisibility(payload.report, true, cleanNotes, payload.adminId);
      } else {
        const previous = payload.report.owner_status;
        await sanctionOwner(payload.report, 'aktif', cleanNotes);
        // Penangguhan/pemblokiran ikut menyembunyikan semua postingan (listings) pemilik. Tampilkan lagi.
        if (previous === 'ditangguhkan' || previous === 'diblokir') {
          ({ restored: restoredPosts, skipped: skippedPosts } = await restoreOwnerListings(payload.report.owner_id || '', cleanNotes, payload.adminId));
        }
      }
      await loadDashboardData();
      return { restoredPosts, skippedPosts };
    } finally {
      isSubmitting.value = false;
    }
  }

  /**
   * Menampilkan lagi postingan pemilik yang tersembunyi karena penangguhan.
   * Postingan yang disembunyikan admin satu per satu (lewat laporan) tetap tersembunyi.
   * Database membatasi 10 postingan aktif per akun, jadi sisanya dilewati.
   */
  async function restoreOwnerListings(ownerId: string, notes: string, adminId: string) {
    if (!supabase || !ownerId) return { restored: 0, skipped: 0 };
    const { data, error } = await supabase
      .from('listings')
      .select('id')
      .eq('user_id', ownerId)
      .eq('status', 'disembunyikan')
      .order('dibuat_pada', { ascending: false })
      .limit(50);
    if (error || !data?.length) return { restored: 0, skipped: 0 };
    const hiddenOnPurpose = new Set<string>([
      ...auditLogs.value.filter((a) => a.aksi === 'sembunyikan_listing').map((a) => a.target_id),
      ...reports.value
        .filter((r) => r.target_kind === 'listing' && r.status === 'selesai' && r.tindakan_admin.startsWith(`${ACTION_TITLES.sembunyikan}:`))
        .map((r) => r.target_id)
    ]);
    let restored = 0;
    let skipped = 0;
    for (const row of data as Array<{ id: string }>) {
      if (hiddenOnPurpose.has(row.id)) continue;
      const { error: upErr } = await supabase.from('listings').update({ status: 'aktif' }).eq('id', row.id).eq('status', 'disembunyikan');
      if (upErr) skipped += 1;
      else restored += 1;
    }
    if (restored > 0) {
      await supabase.from('admin_actions').insert({
        admin_id: adminId,
        aksi: 'pulihkan_postingan_akun',
        target_type: 'profile',
        target_id: ownerId,
        alasan: `${restored} postingan ditampilkan lagi. ${notes}`
      });
    }
    return { restored, skipped };
  }

  /**
   * Memutus aduan transaksi. Admin boleh mengubah deals (RLS) dan trigger database menangani sisanya:
   * - selesai: stok pemasok berkurang dan kedua pihak mendapat notifikasi "transaksi selesai";
   * - batal: kedua pihak mendapat notifikasi "transaksi dibatalkan".
   * Tidak ada trigger audit untuk deals, jadi putusan dicatat ke admin_actions di sini.
   */
  async function resolveDispute(payload: { adminId: string; report: AdminReportRow; outcome: DisputeOutcome; notes: string }) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Layanan moderasi belum tersedia.');
    }
    const { report, outcome } = payload;
    const cleanNotes = payload.notes.trim();
    if (cleanNotes.length < 5) {
      throw new Error('Tulis catatan keputusan minimal 5 karakter.');
    }
    if (report.source !== 'aduan' || !report.deal) {
      throw new Error('Data aduan transaksi tidak ditemukan.');
    }
    isSubmitting.value = true;
    try {
      const note = `[Admin] ${DISPUTE_TITLES[outcome]}: ${cleanNotes}`;
      const prevNote = report.deal.catatan_admin;
      const changes: Record<string, unknown> = {
        status: outcome,
        catatan_admin: prevNote ? `${prevNote} ${note}` : note
      };
      if (outcome === 'selesai') changes.selesai_pada = new Date().toISOString();
      const { data, error } = await supabase
        .from('deals')
        .update(changes)
        .eq('id', report.target_id)
        .eq('status', 'dalam_aduan')
        .select('id');
      if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal memutus aduan transaksi.'));
      if (!data || !data.length) throw new Error('Aduan ini sudah diputus atau transaksinya tidak ditemukan. Muat ulang data.');
      const { error: auditErr } = await supabase.from('admin_actions').insert({
        admin_id: payload.adminId,
        aksi: `putusan_aduan_${outcome}`,
        target_type: 'deal',
        target_id: report.target_id,
        alasan: cleanNotes
      });
      await loadDashboardData();
      if (auditErr) throw new Error('Aduan sudah diputus, tetapi catatan Log Audit gagal disimpan.');
    } finally {
      isSubmitting.value = false;
    }
  }

  /** Daftar semua akun untuk halaman Pengguna. Admin boleh membaca tabel profiles (RLS). */
  async function loadUsers() {
    if (!isSupabaseConfigured || !supabase) return;
    usersLoading.value = true;
    usersError.value = '';
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, nama_tampilan, nama_toko_profesi, slug_toko, area_kota, jenis_usaha, peran_sistem, status_akun, alasan_sanksi, jumlah_transaksi_selesai, email_terverifikasi, lokasi_terverifikasi, dibuat_pada')
        .order('dibuat_pada', { ascending: false })
        .limit(USER_LIST_MAX + 1);
      if (error) throw error;
      const rows = (data || []) as Array<Record<string, unknown>>;
      usersTruncated.value = rows.length > USER_LIST_MAX;
      users.value = rows.slice(0, USER_LIST_MAX).map((p) => ({
        id: str(p.id),
        nama: str(p.nama_tampilan) || 'Pengguna',
        toko: str(p.nama_toko_profesi),
        label: personLabel(p),
        slug: p.slug_toko ? str(p.slug_toko) : null,
        kota: str(p.area_kota),
        jenis_usaha: str(p.jenis_usaha),
        peran: str(p.peran_sistem, 'pengguna'),
        status: str(p.status_akun, 'aktif'),
        alasan_sanksi: str(p.alasan_sanksi),
        transaksi_selesai: Number(p.jumlah_transaksi_selesai) || 0,
        email_terverifikasi: p.email_terverifikasi === true,
        lokasi_terverifikasi: p.lokasi_terverifikasi === true,
        dibuat_pada: str(p.dibuat_pada)
      }));
    } catch (err) {
      usersError.value = mapSafeErrorMessage(err, 'Daftar pengguna belum dapat dimuat.');
    } finally {
      usersLoading.value = false;
    }
  }

  /** Ringkasan satu akun: jumlah postingan/barang, laporan terhadapnya, dan riwayat tindakan admin. */
  async function loadUserDetail(userId: string): Promise<AdminUserDetail> {
    const count = (rows: Array<{ status?: string | null }>) => ({
      total: rows.length,
      aktif: rows.filter((r) => r.status === 'aktif').length,
      disembunyikan: rows.filter((r) => r.status === 'disembunyikan').length,
      lainnya: rows.filter((r) => r.status !== 'aktif' && r.status !== 'disembunyikan').length
    });
    const empty = { total: 0, aktif: 0, disembunyikan: 0, lainnya: 0 };
    if (!supabase || !isUuid(userId)) {
      return { listings: empty, products: empty, reportsAgainst: [], reportsMade: 0, history: [] };
    }
    const [ls, ps, made, hist] = await Promise.all([
      supabase.from('listings').select('id, status').eq('user_id', userId).limit(500),
      supabase.from('showcase_products').select('id, status').eq('owner_id', userId).limit(500),
      supabase.from('reports').select('id', { count: 'exact', head: true }).eq('reporter_id', userId),
      supabase.from('admin_actions').select('id, admin_id, aksi, target_type, target_id, alasan, waktu').eq('target_id', userId).order('waktu', { ascending: false }).limit(50)
    ]);
    const admins = await fetchProfiles(uniq(((hist.data || []) as Array<Record<string, unknown>>).map((a) => str(a.admin_id))));
    return {
      listings: count((ls.data || []) as Array<{ status?: string | null }>),
      products: count((ps.data || []) as Array<{ status?: string | null }>),
      reportsAgainst: reports.value.filter((r) => r.owner_id === userId || (r.target_kind === 'profile' && r.target_id === userId)),
      reportsMade: made.count || 0,
      history: ((hist.data || []) as Array<Record<string, unknown>>).map((a) => ({
        id: str(a.id),
        admin_id: str(a.admin_id),
        admin_nama: admins.get(str(a.admin_id))?.label || 'Admin',
        aksi: str(a.aksi),
        target_type: str(a.target_type),
        target_id: str(a.target_id),
        target_nama: '',
        target_jenis: str(a.target_type),
        alasan: str(a.alasan),
        waktu: str(a.waktu)
      }))
    };
  }

  /**
   * Sanksi langsung dari halaman Pengguna (tanpa laporan). RPC admin_set_account_sanction
   * menyembunyikan postingan saat ditangguhkan/diblokir dan menulis Log Audit sendiri.
   * Memulihkan akun yang ditangguhkan/diblokir juga menampilkan lagi postingannya.
   */
  async function setAccountStatus(payload: { adminId: string; user: AdminUserRow; status: AccountStatusChoice; notes: string }) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan moderasi belum tersedia.');
    const cleanNotes = payload.notes.trim();
    if (cleanNotes.length < 5) throw new Error('Tulis alasan minimal 5 karakter.');
    if (payload.user.peran === 'admin') throw new Error('Akun admin tidak bisa diberi sanksi dari panel.');
    if (payload.user.id === payload.adminId) throw new Error('Anda tidak bisa memberi sanksi pada akun sendiri.');
    if (payload.user.status === payload.status) throw new Error('Status akun sudah sama.');
    isSubmitting.value = true;
    try {
      const previous = payload.user.status;
      const { error } = await supabase.rpc('admin_set_account_sanction', {
        p_profile_id: payload.user.id,
        p_status: payload.status,
        p_reason: cleanNotes
      });
      if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal mengubah status akun.'));
      let restoredPosts = 0;
      let skippedPosts = 0;
      if (payload.status === 'aktif' && (previous === 'ditangguhkan' || previous === 'diblokir')) {
        ({ restored: restoredPosts, skipped: skippedPosts } = await restoreOwnerListings(payload.user.id, cleanNotes, payload.adminId));
      }
      const row = users.value.find((u) => u.id === payload.user.id);
      if (row) {
        row.status = payload.status;
        row.alasan_sanksi = cleanNotes;
      }
      await loadDashboardData();
      return { restoredPosts, skippedPosts };
    } finally {
      isSubmitting.value = false;
    }
  }

  /** Hapus permanen barang etalase lewat RPC (RPC menulis Log Audit "hapus_produk_etalase" sendiri). */
  async function deleteProductPermanently(payload: { adminId: string; report: AdminReportRow; notes: string }) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan moderasi belum tersedia.');
    const { report } = payload;
    const cleanNotes = payload.notes.trim();
    if (cleanNotes.length < 5) throw new Error('Tulis alasan penghapusan minimal 5 karakter.');
    if (report.source !== 'konten' || report.target_kind !== 'product') throw new Error('Hanya barang etalase yang bisa dihapus permanen.');
    isSubmitting.value = true;
    try {
      const { data, error } = await supabase.rpc('admin_delete_showcase_product', { p_product_id: report.target_id });
      if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal menghapus barang.'));
      if (data === false) throw new Error('Barang tidak ditemukan atau sudah dihapus.');
      // Tutup laporan barang ini (semua pelapor) supaya tidak tertinggal di antrean.
      const open = reports.value.filter((r) => r.source === 'konten' && r.target_kind === 'product' && r.target_id === report.target_id && (r.status === 'menunggu' || r.status === 'ditinjau'));
      const ids = uniq([report.id, ...open.map((r) => r.id)]);
      const { error: repErr } = await supabase
        .from('reports')
        .update({
          status: 'selesai',
          tindakan_admin: `${ACTION_TITLES.hapus}: ${cleanNotes}`,
          ditangani_oleh: payload.adminId,
          ditangani_pada: new Date().toISOString()
        })
        .in('id', ids)
        .in('status', ['terbuka', 'dalam_tinjauan']);
      await loadDashboardData();
      if (repErr) throw new Error('Barang sudah dihapus, tetapi status laporan gagal diperbarui.');
    } finally {
      isSubmitting.value = false;
    }
  }

  return {
    isLoading,
    isSubmitting,
    reports,
    auditLogs,
    summary,
    networkError,
    disputeError,
    hasMoreReports,
    hasMoreAudits,
    loadOlderHistory,
    loadDashboardData,
    getSignedEvidenceUrl,
    getSignedEvidenceUrls,
    markReportInReview,
    applyReportDecision,
    restoreTarget,
    resolveDispute,
    users,
    usersLoading,
    usersError,
    usersTruncated,
    loadUsers,
    loadUserDetail,
    setAccountStatus,
    deleteProductPermanently
  };
}
