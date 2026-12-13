// ============================================================================
// Definisi tipe data inti TemuUsaha.
// ============================================================================

export type PeranSistem = 'pengguna' | 'admin';
export type StatusAkun = 'aktif' | 'peringatan' | 'ditangguhkan' | 'diblokir';
export type JenisHarga = 'gratis' | 'uang' | 'barter';
export type StatusListing = 'aktif' | 'habis' | 'kedaluwarsa' | 'disembunyikan';
export type StatusDeal = 'berjalan' | 'menunggu_otomatis' | 'selesai' | 'dalam_aduan' | 'batal';
export type TargetLaporan = 'listing' | 'profile' | 'deal' | 'product';
export type StatusLaporan = 'terbuka' | 'dalam_tinjauan' | 'selesai' | 'diabaikan';

export type AppNavTab = 'katalog' | 'pesan' | 'patungan' | 'kalkulator-kamus' | 'aktivitas' | 'akun';
export type UnifiedCatalogCategory =
  | 'Bahan Baku Usaha'
  | 'Kemasan & Perlengkapan'
  | 'Kuliner'
  | 'Fesyen & Batik'
  | 'Kerajinan';

export type CatalogSignalType = 'purchase' | 'search' | 'view' | 'inquiry' | 'intent';
export type RecommendationBadge = 'Sering Dibeli' | 'Pernah Dibeli' | 'Sesuai Pencarian' | 'Diminati' | 'Cocok Dibeli Bareng' | 'Bahan Terkait' | null;

export interface UserCatalogSignal {
  id: string;
  user_id?: string;
  signal_type: CatalogSignalType;
  item_id?: string | null;
  keyword?: string | null;
  category?: string | null;
  created_at: string;
}

// SRS FR-NOT-JENIS (Daftar tipe resmi notifikasi)
export type JenisNotifikasi =
  | 'listing_baru_supplier'
  | 'deal_baru'
  | 'konfirmasi_diminta'
  | 'selesai_otomatis_segera'
  | 'deal_selesai'
  | 'deal_batal'
  | 'aduan_deal'
  | 'keputusan_aduan'
  | 'laporan_diputuskan'
  | 'sanksi_admin'
  | 'listing_hampir_kedaluwarsa'
  | 'listing_kedaluwarsa'
  | 'stok_habis'
  | 'pengikut_baru';

// 1. PROFILES (Satu jenis akun untuk mencari & mengunggah)
export interface UserProfile {
  id: string; // Auth UUID
  email?: string;
  nama_tampilan: string;
  nama_toko_profesi?: string; // Tanda kepercayaan: nama toko / profesi
  slug_toko?: string; // Tautan publik unik toko: /toko/:slug
  bio_toko?: string;
  no_wa: string; // Format 628xxxxxxxxxx
  foto?: string;
  area_kota?: string;
  jenis_usaha?: string;
  email_terverifikasi?: boolean;
  lokasi_terverifikasi?: boolean;
  store_theme_color?: string;
  show_wa_public?: boolean;
  store_banner_url?: string | null;
  public_wa?: string | null;
  peran_sistem: PeranSistem;
  status_akun: StatusAkun;
  alasan_sanksi?: string;
  jumlah_transaksi_selesai: number; // Tanda kepercayaan
  dibuat_pada: string; // Tanda kepercayaan: tanggal bergabung
  diperbarui_pada?: string;
}

// 2. USER_LOCATIONS (Maksimal 3 slot lokasi per akun)
// Koordinat asli dibuang; tidak ada lat/lng presisi di klien
export interface UserLocation {
  id: string;
  user_id: string;
  label: string; // Misal: 'Bengkel', 'Dapur Rumah', 'Gudang'
  slot_nomor: 1 | 2 | 3;
  dibuat_pada?: string;
  diperbarui_pada?: string;
}

// 3. WASTE_CATEGORIES
export interface WasteCategory {
  id: string;
  nama: string;
  kelompok: string;
  masa_tayang_jam: number; // Masa tayang maksimum dalam jam.
  boleh_diposting: boolean;
  satuan_default: string;
  faktor_ke_kg?: number; // Nilai awal isian di form pengunggah
  ikon: string;
  slug: string;
  deskripsi?: string;
  contoh_produk_kreatif?: string[]; // Contoh produk bernilai tambah
  dibuat_pada?: string;
}

// 4. LISTINGS (Postingan sisa)
// Klien SAMA SEKALI TIDAK menerima koordinat lat/lng
export interface WasteListing {
  id: string;
  user_id: string;
  category_id: string;
  category_nama?: string;
  category_ikon?: string;
  location_slot_id?: string;
  judul: string;
  deskripsi: string;
  foto_urls: string[]; // 1 - 3 foto (EXIF dihapus)
  stok: number; // Berkurang saat transaksi selesai
  satuan: string;
  berat_per_satuan_kg?: number; // Digunakan untuk menghitung dampak kg (jumlah x berat_per_satuan_kg)
  jenis_harga: JenisHarga; // 'gratis' | 'uang' | 'barter'
  nominal_harga: number; // Jika jenis_harga === 'uang'
  keterangan_barter?: string; // Jika jenis_harga === 'barter'
  metode_pengambilan: string; // Default: 'diambil_pencari'
  status: StatusListing; // 'aktif' | 'habis' | 'kedaluwarsa' | 'disembunyikan'
  dibuat_pada: string;
  diperbarui_pada?: string;
  masa_tayang_jam?: number;

  // Metadata pemilik & jarak (tanpa pernah membocorkan koordinat)
  nama_tampilan: string;
  nama_toko_profesi?: string;
  no_wa?: string;
  transaksi_selesai: number;
  jarak_km?: number; // Jarak bulat dalam kilometer (null jika < 2 km)
  jarak_teks?: string; // "kurang dari 2 km", "5 km", "sekitar saya"
  is_following?: boolean;
  lokasi_terverifikasi?: boolean;
  recommendation_badge?: RecommendationBadge;
}

// 5. DEALS (Transaksi antar-pengguna)
export interface Deal {
  id: string;
  listing_id: string;
  listing_judul?: string;
  category_nama?: string;
  pencari_id: string;
  pencari_nama?: string;
  pencari_wa?: string;
  pemasok_id: string;
  pemasok_nama?: string;
  pemasok_wa?: string;
  jumlah_diminta: number;
  jumlah_akhir?: number;
  jumlah_akhir_pencari?: number;
  jumlah_akhir_pemasok?: number;
  satuan?: string;
  berat_per_satuan_kg?: number;
  status: StatusDeal; // 'berjalan' | 'menunggu_otomatis' | 'selesai' | 'dalam_aduan' | 'batal'
  konfirmasi_pencari_pada?: string;
  konfirmasi_pemasok_pada?: string;
  batas_otomatis_pada?: string; // 3 hari setelah 1 pihak konfirmasi
  aduan_teks?: string;
  aduan_oleh?: string;
  aduan_pada?: string;
  catatan_admin?: string;
  dibuat_pada: string;
  selesai_pada?: string;
}

// 6. FOLLOWS (Ikuti pemasok)
export interface Follow {
  id: string;
  follower_id: string;
  supplier_id: string;
  supplier_nama?: string;
  supplier_toko?: string;
  dibuat_pada: string;
}

// 7. NOTIFICATIONS (Notifikasi in-app realtime)
export interface AppNotification {
  id: string;
  user_id: string;
  tipe: JenisNotifikasi;
  jenis?: JenisNotifikasi; // Kompatibilitas alias
  judul: string;
  isi: string;
  link_target?: string;
  dibaca: boolean;
  dibuat_pada: string;
}

// 8. REPORTS (Laporan Pengaduan - wajib foto bukti)
export interface ReportItem {
  id: string;
  reporter_id: string;
  reporter_nama?: string;
  target_type: TargetLaporan;
  target_id: string;
  target_judul?: string;
  terlapor_id?: string;
  terlapor_nama?: string;
  alasan: string;
  catatan: string;
  foto_bukti: string; // Wajib foto
  status: StatusLaporan;
  tindakan_admin?: string;
  ditangani_oleh?: string;
  ditangani_pada?: string;
  dibuat_pada: string;
}

// 9. ADMIN_ACTIONS (Catatan Tindakan Admin - Immutable)
export interface AdminAction {
  id: string;
  admin_id: string;
  admin_nama?: string;
  aksi: string;
  target_type: string;
  target_id: string;
  alasan: string;
  waktu: string;
}

// 10. EDUCATION_ARTICLES (Artikel edukasi pemanfaatan bersumber resmi)
export interface EducationArticle {
  id: string;
  judul: string;
  slug: string;
  ringkasan: string;
  konten: string;
  category_id?: string;
  category_nama?: string;
  sumber: string; // Wajib bersumber
  url_sumber: string; // URL resmi nyata
  perlu_verifikasi?: boolean;
  terverifikasi_manual?: boolean; // Bernilai true hanya setelah pemeriksaan manual.
  ikon: string;
  dibuat_pada: string;
}

// Metrik Dampak Lingkungan (Kg dialihkan dari transaksi selesai)
export interface ImpactMetrics {
  total_kg_dialihkan: number;
  total_transaksi_selesai: number;
  total_postingan_aktif: number;
  total_laporan_terbuka: number;
}

// 11. SHOWCASE_PRODUCTS (Etalase Produk Olahan Kreatif UMKM)
export type KategoriKreatif =
  | 'Bahan Baku Usaha'
  | 'Kemasan & Perlengkapan'
  | 'Kuliner'
  | 'Fesyen & Batik'
  | 'Kerajinan'
  | 'Kriya & Aksesoris'
  | 'Pakan Ternak & Maggot'
  | 'Pupuk & Media Tanam'
  | 'Briket & Bioenergi'
  | 'Material & Furnitur'
  | 'Kuliner & Jamur'
  | 'Mode & Tekstil';

export type StatusShowcase = 'aktif' | 'habis' | 'disembunyikan';

export interface ShowcaseProduct {
  id: string;
  owner_id: string;
  owner_nama?: string;
  owner_toko?: string;
  owner_slug?: string;
  owner_transaksi_selesai?: number;
  owner_bergabung_pada?: string;
  judul_produk: string;
  kategori_kreatif: KategoriKreatif;
  bahan_dasar?: string | null;
  harga: number;
  promo_price?: number | null;
<<<<<<< HEAD
  hpp_unit?: number | null;
=======
  effective_price?: number;
>>>>>>> integrasi-p0-p2
  group_price?: number | null;
  min_group_qty?: number | null;
  available_stock: number;
  satuan_jual: string;
  min_order: number;
  foto_produk: string;
  deskripsi?: string;
  status: StatusShowcase;
  dibuat_pada: string;
  recommendation_badge?: RecommendationBadge;
}

// 12. GROUP_PICKUPS & GROUP_PICKUP_MEMBERS (Patungan Angkut Antar-UMKM)
export type StatusGroupPickup = 'terbuka' | 'penuh' | 'selesai' | 'batal';

export interface GroupPickupMember {
  id: string;
  group_pickup_id: string;
  user_id: string;
  user_nama?: string;
  user_wa?: string;
  volume_diambil: number;
  catatan?: string;
  dibuat_pada: string;
}

export interface GroupPickup {
  id: string;
  listing_id: string;
  listing_judul?: string;
  category_nama?: string;
  creator_id: string;
  creator_nama?: string;
  creator_toko?: string;
  creator_wa?: string;
  judul_kloter: string;
  target_volume: number;
  satuan: string;
  volume_terkumpul: number;
  tanggal_rencana: string;
  area_kumpul: string;
  estimasi_patungan_per_orang: number;
  status: StatusGroupPickup;
  dibuat_pada: string;
  members?: GroupPickupMember[];
  is_joined?: boolean;
}

// 13. KALKULATOR HPP & KAMUS USAHA
export interface HppComparison {
  nama_bahan: string;
  kebutuhan_bulanan: number;
  satuan: string;
  harga_konvensional_per_satuan: number;
  harga_sirkular_per_satuan: number;
  biaya_konvensional: number;
  biaya_sirkular: number;
  hemat_nominal: number;
  hemat_persen: number;
}

export interface DictionaryItem {
  id: string;
  istilah: string;
  kategori: string;
  definisi: string;
  contoh_aplikasi: string;
  potensi_hemat: string;
}

export type ChatRoomType = 'direct' | 'community' | 'order_negotiation';
export interface ChatRoom {
  id: string;
  type: ChatRoomType;
  listing_id?: string | null;
  product_id?: string | null;
  purchase_request_id?: string | null;
  community_id?: string | null;
  group_buy_id?: string | null;
  sharer_id?: string | null;
  is_archived?: boolean;
  participant_one_id?: string | null;
  participant_two_id?: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  message: string;
  shared_wa_number?: string | null;
  is_pinned?: boolean;
  created_at: string;
}

export type CommunityMemberStatus = 'pending' | 'approved' | 'rejected' | 'invited';
export interface CommunityGroup {
  id: string;
  name: string;
  description: string;
  leader_id: string;
  is_hidden?: boolean;
  created_at: string;
}

export interface CommunityMember {
  id: string;
  community_id: string;
  user_id: string;
  status: CommunityMemberStatus;
  user_name?: string;
  created_at: string;
}

export type ShippingSplitMode = 'proportional_qty' | 'proportional_value' | 'equal';
export type GroupBuyStatus = 'open' | 'locked' | 'completed' | 'cancelled';

export interface CommunityGroupBuy {
  id: string;
  community_id: string;
  title: string;
  product_name: string;
  unit: string;
  unit_price: number;
  listing_id?: string | null;
  product_id?: string | null;
  seller_id?: string | null;
  sharer_id?: string | null;
  shipping_cost?: number;
  shipping_split_mode?: ShippingSplitMode;
  retail_ref_price?: number | null;
  group_price?: number | null;
  min_group_qty?: number | null;
  negotiated_price?: number | null;
  quote_revision?: number;
  managed_lock?: boolean;
  seller_accepted?: boolean;
  seller_accepted_at?: string | null;
  is_hidden?: boolean;
  reserved_qty?: number;
  completed_at?: string | null;
  status?: GroupBuyStatus;
  available_stock?: number | null;
  is_finalized?: boolean;
  created_by: string;
  created_at: string;
}

export interface CommunityGroupBuyItem {
  id: string;
  group_buy_id: string;
  user_id: string;
  user_name?: string;
  quantity: number;
  is_committed?: boolean;
  committed_at?: string | null;
  committed_total_amount?: number | null;
  quoted_subtotal?: number;
  quoted_shipping?: number;
  quoted_total?: number;
  commitment_revision?: number | null;
  received_at?: string | null;
  individual_shipping_quote?: number | null;
  created_at: string;
}

export type CashbookEntryType = 'pemasukan' | 'pengeluaran';
export type CashbookCostScope = 'belanja_bahan' | 'pemakaian_batch' | 'operasional' | 'penjualan';
export interface CashbookEntry {
  id: string;
  user_id: string;
  entry_type: CashbookEntryType;
  cost_scope?: CashbookCostScope;
  group_buy_id?: string | null;
  title: string;
  amount: number;
  units_produced: number;
  qty_purchased?: number | null;
  purchase_unit?: string | null;
  unit_effective_cost?: number | null;
  entry_date: string;
}

export type PurchaseRequestStatus = 'open' | 'fulfilled' | 'closed';
export interface PurchaseRequest {
  id: string;
  buyer_id: string;
  buyer_nama?: string;
  buyer_toko?: string;
  title: string;
  category: UnifiedCatalogCategory;
  qty: number;
  unit: string;
  area: string;
  budget_min?: number | null;
  budget_max?: number | null;
  deadline?: string | null;
  notes?: string;
  status: PurchaseRequestStatus;
  is_hidden?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface DailySalesLog {
  id: string;
  user_id: string;
  product_id?: string | null;
  product_name: string;
  qty_sold: number;
  selling_price: number;
  unit_hpp: number;
  sale_date: string;
  notes?: string;
  created_at: string;
}

<<<<<<< HEAD
export type PricingProposalStatus = 'pending' | 'approved' | 'applied' | 'dismissed';
export type PricingProposalKind = 'price_adjust' | 'promo';
=======
export type PricingProposalStatus = 'pending' | 'approved' | 'dismissed' | 'applied';
>>>>>>> integrasi-p0-p2
export interface PricingProposal {
  id: string;
  user_id: string;
  product_id?: string | null;
  proposal_kind?: PricingProposalKind;
  product_name: string;
  current_price: number;
  unit_hpp: number;
  margin_pct: number;
  status_category: string;
  suggested_price: number;
  recommendation_text: string;
  status: PricingProposalStatus;
  created_at: string;
  decided_at?: string | null;
}

export interface BatchRecipeItem {
  id: string;
  user_id: string;
  product_id?: string | null;
  cashbook_entry_id?: string | null;
  material_name: string;
  used_qty: number;
  unit_cost: number;
  packaging_cost: number;
  units_produced: number;
  created_at: string;
}

export interface GlobalAprioriPair {
  item_a: string;
  item_b: string;
  support: number;
  pair_count: number;
}

