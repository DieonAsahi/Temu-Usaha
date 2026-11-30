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
  ShowcaseProduct,
  GroupPickup,
  HppComparison,
  DictionaryItem
} from '../types';

// ============================================================================
// 1. DATA PENGGUNA (PROFILES)
// Tanda kepercayaan: nama toko/profesi, slug toko, tanggal bergabung, transaksi selesai
// ============================================================================
export const MOCK_ADMIN_USER: UserProfile = {
  id: 'a0000000-0000-0000-0000-000000000001',
  email: 'admin@bursa.id',
  nama_tampilan: 'Admin Pengawas',
  nama_toko_profesi: 'Pusat Moderasi TemuUsaha',
  slug_toko: 'admin-temuusaha',
  area_kota: 'Surabaya',
  jenis_usaha: 'Pengolah/Kreatif',
  bio_toko: 'Pusat moderasi resmi TemuUsaha untuk kurasi bahan baku & etalase karya UMKM.',
  no_wa: '6281100000001',
  foto: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=400&q=80',
  peran_sistem: 'admin',
  status_akun: 'aktif',
  jumlah_transaksi_selesai: 45,
  dibuat_pada: '2026-08-15T08:00:00Z'
};

export const MOCK_REGULAR_USER: UserProfile = {
  id: 'b1000000-0000-0000-0000-000000000001',
  email: 'mebel.cakmul@umkm.id',
  nama_tampilan: 'Cak Mulyono',
  nama_toko_profesi: 'Bengkel Kayu Berkah',
  slug_toko: 'bengkel-kayu-berkah',
  area_kota: 'Surabaya',
  jenis_usaha: 'Penghasil',
  bio_toko: 'Pengrajin mebel kayu jati & trembesi Jepara di Surabaya. Rutin menghasilkan serbuk gergaji kayu murni tanpa paku.',
  no_wa: '6281234567001',
  foto: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=400&q=80',
  peran_sistem: 'pengguna',
  status_akun: 'aktif',
  jumlah_transaksi_selesai: 8,
  dibuat_pada: '2026-09-01T10:00:00Z'
};

export const MOCK_SEEKER_USER: UserProfile = {
  id: 'b1000000-0000-0000-0000-000000000004',
  email: 'jamur.organik@umkm.id',
  nama_tampilan: 'Pak Budianto',
  nama_toko_profesi: 'Petani Jamur Tiram Sejahtera',
  slug_toko: 'jamur-sejahtera',
  area_kota: 'Surabaya',
  jenis_usaha: 'Keduanya',
  bio_toko: 'Budidaya jamur tiram putih & produsen olahan jamur crispy renyah. Siap menampung serbuk kayu berkualitas.',
  no_wa: '6281234567004',
  foto: 'https://images.unsplash.com/photo-1591857177580-dc82b9ac4e1e?auto=format&fit=crop&w=400&q=80',
  peran_sistem: 'pengguna',
  status_akun: 'aktif',
  jumlah_transaksi_selesai: 6,
  dibuat_pada: '2026-09-12T07:30:00Z'
};

export const MOCK_SUSPENDED_USER: UserProfile = {
  id: 'b1000000-0000-0000-0000-000000000006',
  email: 'pelanggar@umkm.id',
  nama_tampilan: 'Gudang Rusak',
  nama_toko_profesi: 'Pengepul Liar',
  slug_toko: 'pengepul-liar',
  bio_toko: 'Akun ditangguhkan karena pelanggaran ketentuan lingkungan.',
  no_wa: '6281999999999',
  peran_sistem: 'pengguna',
  status_akun: 'ditangguhkan',
  alasan_sanksi: 'Memposting limbah B3 aki bekas yang dilarang dan tidak merespons aduan pembeli.',
  jumlah_transaksi_selesai: 0,
  dibuat_pada: '2026-10-01T12:00:00Z'
};

export const INITIAL_PROFILES: UserProfile[] = [
  MOCK_ADMIN_USER,
  MOCK_REGULAR_USER,
  {
    id: 'b1000000-0000-0000-0000-000000000002',
    email: 'kopi.senja@umkm.id',
    nama_tampilan: 'Siti Rahma',
    nama_toko_profesi: 'Kopi Senja Ruang Temu',
    slug_toko: 'kopi-senja',
    area_kota: 'Surabaya',
    jenis_usaha: 'Keduanya',
    bio_toko: 'Kedai kopi nusantara dan lilin aromaterapi daur ulang. Menyediakan ampas kopi segar harian.',
    no_wa: '6281234567002',
    foto: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=400&q=80',
    peran_sistem: 'pengguna',
    status_akun: 'aktif',
    jumlah_transaksi_selesai: 12,
    dibuat_pada: '2026-09-20T09:15:00Z'
  },
  {
    id: 'b1000000-0000-0000-0000-000000000003',
    email: 'konveksi.citra@umkm.id',
    nama_tampilan: 'Ibu Citra',
    nama_toko_profesi: 'Konveksi Citra Mandiri',
    slug_toko: 'konveksi-citra',
    area_kota: 'Surabaya',
    jenis_usaha: 'Pengolah/Kreatif',
    bio_toko: 'Konveksi garmen katun anak dan home decor. Memanfaatkan kain sisa perca menjadi aneka karya tenun dan kerajinan.',
    no_wa: '6281234567003',
    foto: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=400&q=80',
    peran_sistem: 'pengguna',
    status_akun: 'aktif',
    jumlah_transaksi_selesai: 3,
    dibuat_pada: '2026-10-05T14:20:00Z'
  },
  MOCK_SEEKER_USER,
  {
    id: 'b1000000-0000-0000-0000-000000000005',
    email: 'ternak.maggot@umkm.id',
    nama_tampilan: 'Rian Kurniawan',
    nama_toko_profesi: 'Ternak Maggot BSF',
    slug_toko: 'maggot-bsf-sby',
    area_kota: 'Surabaya',
    jenis_usaha: 'Pengolah/Kreatif',
    bio_toko: 'Sentra biokonversi organik dengan budidaya larva BSF dan produsen pelet maggot kaya protein.',
    no_wa: '6281234567005',
    foto: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=400&q=80',
    peran_sistem: 'pengguna',
    status_akun: 'aktif',
    jumlah_transaksi_selesai: 15,
    dibuat_pada: '2026-08-25T11:00:00Z'
  },
  MOCK_SUSPENDED_USER
];

// ============================================================================
// 2. SLOT LOKASI PENGGUNA (USER_LOCATIONS)
// Maksimal 3 slot; Koordinat lat/lng presisi TIDAK PERNAH dikirim ke browser
// ============================================================================
export const INITIAL_LOCATIONS: UserLocation[] = [
  {
    id: 'd0000000-0000-0000-0000-000000000001',
    user_id: 'b1000000-0000-0000-0000-000000000001',
    label: 'Bengkel Mebel Tegalsari',
    slot_nomor: 1
  },
  {
    id: 'd0000000-0000-0000-0000-000000000002',
    user_id: 'b1000000-0000-0000-0000-000000000002',
    label: 'Kedai Kopi Mulyorejo',
    slot_nomor: 1
  },
  {
    id: 'd0000000-0000-0000-0000-000000000003',
    user_id: 'b1000000-0000-0000-0000-000000000003',
    label: 'Workshop Garmen Waru',
    slot_nomor: 1
  },
  {
    id: 'd0000000-0000-0000-0000-000000000004',
    user_id: 'b1000000-0000-0000-0000-000000000004',
    label: 'Kumbung Jamur Gayungan',
    slot_nomor: 1
  },
  {
    id: 'd0000000-0000-0000-0000-000000000005',
    user_id: 'b1000000-0000-0000-0000-000000000005',
    label: 'Biopond BSF Rungkut',
    slot_nomor: 1
  }
];

// ============================================================================
// 3. KATEGORI SISA (WASTE_CATEGORIES)
// Masa tayang dalam JAM (sisa dapur 24 jam, kayu 336 jam)
// ============================================================================
export const INITIAL_CATEGORIES: WasteCategory[] = [
  {
    id: 'c1000000-0000-0000-0000-000000000001',
    nama: 'Sisa Dapur & Sayuran',
    kelompok: 'Organik Basah',
    masa_tayang_jam: 24, // 24 jam (cepat rusak)
    boleh_diposting: true,
    satuan_default: 'kg',
    faktor_ke_kg: 1.0,
    slug: 'sisa-dapur-sayuran',
    ikon: 'Apple',
    deskripsi: 'Sisa kulit buah, sayuran afkir pasar, sisa racikan dapur bersih untuk pakan maggot BSF & ternak.',
    contoh_produk_kreatif: ['Pakan Maggot BSF', 'Kompos Organik Cair', 'Pupuk Kasgot']
  },
  {
    id: 'c1000000-0000-0000-0000-000000000002',
    nama: 'Ampas Tahu & Kedelai',
    kelompok: 'Organik Olahan',
    masa_tayang_jam: 48,
    boleh_diposting: true,
    satuan_default: 'kg',
    faktor_ke_kg: 1.0,
    slug: 'ampas-tahu-kedelai',
    ikon: 'Egg',
    deskripsi: 'Ampas perasan tahu basah kaya protein untuk pakan ternak sapi, bebek, dan fermentasi.',
    contoh_produk_kreatif: ['Pakan Fermentasi Ternak', 'Tempe Menjes Gurih', 'Keripik Ampas Kedelai']
  },
  {
    id: 'c1000000-0000-0000-0000-000000000003',
    nama: 'Ampas Kopi & Kulit Kopi',
    kelompok: 'Organik Olahan',
    masa_tayang_jam: 72,
    boleh_diposting: true,
    satuan_default: 'kg',
    faktor_ke_kg: 1.0,
    slug: 'ampas-kopi',
    ikon: 'Coffee',
    deskripsi: 'Ampas seduhan espresso harian warkop & kafe untuk pupuk kompos kaya nitrogen & lilin aromaterapi.',
    contoh_produk_kreatif: ['Lilin Aromaterapi Kopi', 'Briket Kopi Rendah Asap', 'Scrub Organik Kopi']
  },
  {
    id: 'c1000000-0000-0000-0000-000000000004',
    nama: 'Serbuk Kayu & Potongan',
    kelompok: 'Kayu & Biomassa',
    masa_tayang_jam: 336, // 14 hari
    boleh_diposting: true,
    satuan_default: 'karung',
    faktor_ke_kg: 15.0,
    slug: 'serbuk-kayu-potongan',
    ikon: 'Trees',
    deskripsi: 'Serbuk gergaji mesin serut mebel dan potongan kayu bersih untuk media baglog jamur & briket biomassa.',
    contoh_produk_kreatif: ['Baglog Jamur Tiram', 'Briket Biomassa Kayu', 'Hiasan Resin Serbuk']
  },
  {
    id: 'c1000000-0000-0000-0000-000000000005',
    nama: 'Kain Perca & Sisa Tekstil',
    kelompok: 'Tekstil & Serat',
    masa_tayang_jam: 336, // 14 hari
    boleh_diposting: true,
    satuan_default: 'karung',
    faktor_ke_kg: 20.0,
    slug: 'kain-perca-tekstil',
    ikon: 'Scissors',
    deskripsi: 'Potongan kain katun/rayon sisa konveksi untuk pengrajin keset tenun, dompet perca, dan isian boneka.',
    contoh_produk_kreatif: ['Keset Anyam Estetik', 'Pouch & Tote Bag Patchwork', 'Bantal Isi Perca']
  },
  {
    id: 'c1000000-0000-0000-0000-000000000006',
    nama: 'Kardus & Kertas Bekas',
    kelompok: 'Kertas & Karton',
    masa_tayang_jam: 168, // 7 hari
    boleh_diposting: true,
    satuan_default: 'ikat',
    faktor_ke_kg: 10.0,
    slug: 'kardus-kertas-bekas',
    ikon: 'Box',
    deskripsi: 'Kardus box bersih dan potongan kertas layak pakai untuk kemasan paket olshop.',
    contoh_produk_kreatif: ['Box Kemasan Ramah Lingkungan', 'Paper Bag Daur Ulang', 'Pulp Kertas Seni']
  },
  {
    id: 'c1000000-0000-0000-0000-000000000007',
    nama: 'Barang Terlarang (B3 & Makanan Matang)',
    kelompok: 'Dilarang Keras',
    masa_tayang_jam: 24,
    boleh_diposting: false, // Dilarang di platform!
    satuan_default: 'unit',
    slug: 'barang-terlarang',
    ikon: 'AlertTriangle',
    deskripsi: 'DILARANG: Limbah B3, aki/baterai, obat-obatan, elektronik rusak, daging mentah, dan makanan matang konsumsi manusia.'
  }
];

// ============================================================================
// 4. POSTINGAN SISA (LISTINGS)
// Jarak terformat "kurang dari 2 km", koordinat TIDAK PERNAH dikirim ke browser
// Status: 'aktif' | 'habis' | 'kedaluwarsa' | 'disembunyikan'
// ============================================================================
export const INITIAL_LISTINGS: WasteListing[] = [
  {
    id: 'e1000000-0000-0000-0000-000000000001',
    user_id: 'b1000000-0000-0000-0000-000000000001',
    category_id: 'c1000000-0000-0000-0000-000000000004',
    category_nama: 'Serbuk Kayu & Potongan',
    category_ikon: 'Trees',
    location_slot_id: 'd0000000-0000-0000-0000-000000000001',
    judul: 'Serbuk Gergaji Kayu Jati Halus Bersih',
    deskripsi: 'Sisa pasah serut kayu jati murni tanpa paku atau kawat. Sangat bagus untuk media baglog jamur tiram atau alas kandang ayam.',
    foto_urls: [
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=600&q=80'
    ],
    stok: 15,
    satuan: 'karung',
    berat_per_satuan_kg: 15.0,
    jenis_harga: 'gratis',
    nominal_harga: 0,
    metode_pengambilan: 'diambil_pencari',
    status: 'aktif',
    dibuat_pada: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    masa_tayang_jam: 336,
    nama_tampilan: 'Cak Mulyono',
    nama_toko_profesi: 'Bengkel Kayu Berkah',
    no_wa: '6281234567001',
    transaksi_selesai: 8,
    jarak_km: undefined,
    jarak_teks: 'kurang dari 2 km',
    is_following: true
  },
  {
    id: 'e1000000-0000-0000-0000-000000000002',
    user_id: 'b1000000-0000-0000-0000-000000000002',
    category_id: 'c1000000-0000-0000-0000-000000000003',
    category_nama: 'Ampas Kopi & Kulit Kopi',
    category_ikon: 'Coffee',
    location_slot_id: 'd0000000-0000-0000-0000-000000000002',
    judul: 'Ampas Kopi Espresso Kering Emberan',
    deskripsi: 'Ampas kopi seduhan harian warung kopi, dikumpulkan higienis dalam ember bersih tertutup. Bebas puntung rokok.',
    foto_urls: [
      'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=600&q=80'
    ],
    stok: 25,
    satuan: 'kg',
    berat_per_satuan_kg: 1.0,
    jenis_harga: 'gratis',
    nominal_harga: 0,
    metode_pengambilan: 'diambil_pencari',
    status: 'aktif',
    dibuat_pada: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    masa_tayang_jam: 72,
    nama_tampilan: 'Siti Rahma',
    nama_toko_profesi: 'Kopi Senja Ruang Temu',
    no_wa: '6281234567002',
    transaksi_selesai: 12,
    jarak_km: 5,
    jarak_teks: '5 km',
    is_following: false
  },
  {
    id: 'e1000000-0000-0000-0000-000000000003',
    user_id: 'b1000000-0000-0000-0000-000000000003',
    category_id: 'c1000000-0000-0000-0000-000000000005',
    category_nama: 'Kain Perca & Sisa Tekstil',
    category_ikon: 'Scissors',
    location_slot_id: 'd0000000-0000-0000-0000-000000000003',
    judul: 'Kain Perca Katun Motif Campur',
    deskripsi: 'Sisa potongan kain garmen bersih, mayoritas bahan katun rayon adem. Cocok untuk kerajinan keset atau sarung bantal.',
    foto_urls: [
      'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80'
    ],
    stok: 8,
    satuan: 'karung',
    berat_per_satuan_kg: 20.0,
    jenis_harga: 'barter',
    nominal_harga: 0,
    keterangan_barter: 'Barter dengan kardus box packing atau benang jahit putih.',
    metode_pengambilan: 'diambil_pencari',
    status: 'aktif',
    dibuat_pada: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    masa_tayang_jam: 336,
    nama_tampilan: 'Ibu Citra',
    nama_toko_profesi: 'Konveksi Citra Mandiri',
    no_wa: '6281234567003',
    transaksi_selesai: 3,
    jarak_km: 8,
    jarak_teks: '8 km',
    is_following: false
  },
  {
    id: 'e1000000-0000-0000-0000-000000000004',
    user_id: 'b1000000-0000-0000-0000-000000000005',
    category_id: 'c1000000-0000-0000-0000-000000000001',
    category_nama: 'Sisa Dapur & Sayuran',
    category_ikon: 'Apple',
    location_slot_id: 'd0000000-0000-0000-0000-000000000005',
    judul: 'Sisa Sayuran Afkir Pasar & Kulit Buah',
    deskripsi: 'Kulit pepaya, melon, dan sayuran sawi sortiran pasar pagi. Masih segar dan basah, siap masuk bio-pond pakan maggot.',
    foto_urls: [
      'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=600&q=80'
    ],
    stok: 50,
    satuan: 'kg',
    berat_per_satuan_kg: 1.0,
    jenis_harga: 'uang',
    nominal_harga: 500,
    metode_pengambilan: 'diambil_pencari',
    status: 'aktif',
    dibuat_pada: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    masa_tayang_jam: 24,
    nama_tampilan: 'Rian Kurniawan',
    nama_toko_profesi: 'Ternak Maggot BSF',
    no_wa: '6281234567005',
    transaksi_selesai: 15,
    jarak_km: 6,
    jarak_teks: '6 km',
    is_following: false
  }
];

// ============================================================================
// 5. TRANSAKSI (DEALS)
// ============================================================================
export const INITIAL_DEALS: Deal[] = [
  {
    id: 'd1000000-0000-0000-0000-000000000001',
    listing_id: 'e1000000-0000-0000-0000-000000000001',
    listing_judul: 'Serbuk Gergaji Kayu Jati Halus Bersih',
    category_nama: 'Serbuk Kayu & Potongan',
    pencari_id: 'b1000000-0000-0000-0000-000000000004',
    pencari_nama: 'Pak Budianto (Petani Jamur)',
    pencari_wa: '6281234567004',
    pemasok_id: 'b1000000-0000-0000-0000-000000000001',
    pemasok_nama: 'Cak Mulyono (Bengkel Kayu)',
    pemasok_wa: '6281234567001',
    jumlah_diminta: 5,
    jumlah_akhir: 5,
    satuan: 'karung',
    berat_per_satuan_kg: 15.0,
    status: 'selesai',
    konfirmasi_pencari_pada: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
    konfirmasi_pemasok_pada: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
    dibuat_pada: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
    selesai_pada: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'd1000000-0000-0000-0000-000000000002',
    listing_id: 'e1000000-0000-0000-0000-000000000002',
    listing_judul: 'Ampas Kopi Espresso Kering Emberan',
    category_nama: 'Ampas Kopi & Kulit Kopi',
    pencari_id: 'b1000000-0000-0000-0000-000000000001',
    pencari_nama: 'Cak Mulyono',
    pencari_wa: '6281234567001',
    pemasok_id: 'b1000000-0000-0000-0000-000000000002',
    pemasok_nama: 'Siti Rahma (Kopi Senja)',
    pemasok_wa: '6281234567002',
    jumlah_diminta: 10,
    satuan: 'kg',
    berat_per_satuan_kg: 1.0,
    status: 'berjalan',
    dibuat_pada: new Date(Date.now() - 4 * 3600 * 1000).toISOString()
  }
];

// ============================================================================
// 6. IKUTI PEMASOK (FOLLOWS)
// ============================================================================
export const INITIAL_FOLLOWS: Follow[] = [
  {
    id: 'f1000000-0000-0000-0000-000000000001',
    follower_id: 'b1000000-0000-0000-0000-000000000001',
    supplier_id: 'b1000000-0000-0000-0000-000000000002',
    supplier_nama: 'Siti Rahma',
    supplier_toko: 'Kopi Senja Ruang Temu',
    dibuat_pada: '2026-10-10T10:00:00Z'
  }
];

// ============================================================================
// 7. NOTIFIKASI DALAM APLIKASI (NOTIFICATIONS - FR-NOT-JENIS)
// ============================================================================
export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'e0000000-0000-0000-0000-000000000001',
    user_id: 'b1000000-0000-0000-0000-000000000001',
    tipe: 'deal_baru',
    jenis: 'deal_baru',
    judul: 'Kontak Penawaran Baru',
    isi: 'Seorang pencari telah menghubungi Anda via WhatsApp untuk postingan serbuk kayu.',
    link_target: '/aktivitas',
    dibaca: true,
    dibuat_pada: new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'e0000000-0000-0000-0000-000000000002',
    user_id: 'b1000000-0000-0000-0000-000000000001',
    tipe: 'listing_baru_supplier',
    jenis: 'listing_baru_supplier',
    judul: 'Postingan Baru dari Pemasok',
    isi: 'Postingan sisa baru telah diunggah oleh Kopi Senja Ruang Temu.',
    link_target: '/cari',
    dibaca: false,
    dibuat_pada: new Date(Date.now() - 2 * 3600 * 1000).toISOString()
  }
];

// ============================================================================
// 8. LAPORAN PENGADUAN (REPORTS)
// Wajib foto bukti; diurutkan berdasarkan jumlah laporan terbanyak di admin
// ============================================================================
export const INITIAL_REPORTS: ReportItem[] = [
  {
    id: 'f0000000-0000-0000-0000-000000000001',
    reporter_id: 'b1000000-0000-0000-0000-000000000004',
    reporter_nama: 'Pak Budianto',
    target_type: 'listing',
    target_id: 'e1000000-0000-0000-0000-000000000003',
    target_judul: 'Kain Perca Katun Motif Campur',
    terlapor_id: 'b1000000-0000-0000-0000-000000000003',
    terlapor_nama: 'Ibu Citra (Konveksi Citra Mandiri)',
    alasan: 'Barang bercampur sampah plastik kotor',
    catatan: 'Kain perca di karung kedua basah dan bercampur sampah bungkus makanan yang bau.',
    foto_bukti: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=400&q=80',
    status: 'terbuka',
    dibuat_pada: new Date(Date.now() - 18 * 3600 * 1000).toISOString()
  }
];

// ============================================================================
// 9. LOG TINDAKAN ADMIN (ADMIN_ACTIONS)
// Bersifat immutable (hanya append-only)
// ============================================================================
export const INITIAL_ADMIN_ACTIONS: AdminAction[] = [
  {
    id: 'act-0000000-0000-0000-0000-000000000001',
    admin_id: 'a0000000-0000-0000-0000-000000000001',
    admin_nama: 'Admin Pengawas',
    aksi: 'tangguhkan_akun',
    target_type: 'profile',
    target_id: 'b1000000-0000-0000-0000-000000000006',
    alasan: 'Terbukti mengunggah limbah B3 aki bekas yang melanggar syarat penggunaan.',
    waktu: '2026-10-20T14:30:00Z'
  }
];

// ============================================================================
// 10. ARTIKEL EDUKASI (EDUCATION_ARTICLES)
// Dapat dibaca tamu; wajib mencantumkan sumber resmi dan url_sumber nyata
// ============================================================================
export const INITIAL_ARTICLES: EducationArticle[] = [
  {
    id: 'ed100000-0000-0000-0000-000000000001',
    judul: 'Biokonversi Sisa Dapur Menjadi Pakan Ternak Maggot BSF',
    slug: 'biokonversi-maggot-bsf',
    ringkasan: '10.000 larva Black Soldier Fly mampu mereduksi hingga 2 kg sampah organik basah per hari dan bernilai gizi protein 40%.',
    konten: 'Lalat tentara hitam (Hermetia illucens) bukan vektor penyakit dan tidak memiliki mulut saat dewasa. Larvanya sangat rakus memakan sisa sayur, buah, dan ampas dapur. Residu biokonversi berupa kasgot (bekas maggot) menjadi pupuk organik bermutu tinggi tanpa aroma busuk menyengat.',
    category_id: 'c1000000-0000-0000-0000-000000000001',
    category_nama: 'Sisa Dapur & Sayuran',
    sumber: 'Sistem Informasi Pengelolaan Sampah Nasional (SIPSN) KLHK RI',
    url_sumber: 'https://sipsn.menlhk.go.id/',
    perlu_verifikasi: false,
    ikon: 'Apple',
    dibuat_pada: '2026-10-01T08:00:00Z'
  },
  {
    id: 'ed100000-0000-0000-0000-000000000002',
    judul: 'Formulasi Serbuk Kayu untuk Baglog Jamur Tiram Berdaya Hasil Tinggi',
    slug: 'baglog-serbuk-kayu-jamur',
    ringkasan: 'Kandungan lignin dan selulosa pada serbuk kayu sengon dan jati menjadi nutrisi ideal bagi pertumbuhan miselium jamur.',
    konten: 'Serbuk gergaji kayu sengon atau jati yang telah diayak bersih dicampur dedak bekatul 15% dan kalsium karbonat 1.5%. Kadar air dijaga pada kisaran 60-65% sebelum disterilisasi uap selama 8 jam. Pastikan serbuk gergaji bebas dari serbuk cat sintetis atau sisa pelitur kimia.',
    category_id: 'c1000000-0000-0000-0000-000000000004',
    category_nama: 'Serbuk Kayu & Potongan',
    sumber: 'Pusat Riset Mikrobiologi Terapan - Badan Riset dan Inovasi Nasional (BRIN)',
    url_sumber: 'https://www.brin.go.id/',
    perlu_verifikasi: false,
    ikon: 'Trees',
    dibuat_pada: '2026-10-05T09:00:00Z'
  },
  {
    id: 'ed100000-0000-0000-0000-000000000003',
    judul: 'Ampas Kopi: Dari Kompos Kaya Nitrogen Hingga Briket Rendah Asap',
    slug: 'ampas-kopi-kompos-briket',
    ringkasan: 'Ampas kopi memiliki nilai kalor 5.000 kkal/kg dan rasio C/N seimbang (20:1) yang sangat baik untuk perbaikan struktur tanah.',
    konten: 'Pengeringan ampas kopi dan pemadatan menggunakan perekat tapioka menghasilkan briket arang aromaterapi dengan nyala bara stabil. Dalam pembuatan kompos, ampas kopi bertindak sebagai materi hijau yang mempercepat penguraian daun kering cokelat.',
    category_id: 'c1000000-0000-0000-0000-000000000003',
    category_nama: 'Ampas Kopi & Kulit Kopi',
    sumber: 'Jurnal Pengelolaan Sumberdaya Alam dan Lingkungan - IPB University',
    url_sumber: 'https://journal.ipb.ac.id/index.php/jpsl',
    perlu_verifikasi: false,
    ikon: 'Coffee',
    dibuat_pada: '2026-10-10T10:00:00Z'
  }
];

// ============================================================================
// 11. METRIK DAMPAK LINGKUNGAN (SDG 12)
// Dihitung dari transaksi berstatus 'selesai': jumlah x berat per satuan
// ============================================================================
export const INITIAL_IMPACT: ImpactMetrics = {
  total_kg_dialihkan: 75.0, // 5 karung x 15 kg dari deal selesai Cak Mulyono
  total_transaksi_selesai: 1,
  total_postingan_aktif: 4,
  total_laporan_terbuka: 1
};

// ============================================================================
// 12. ETALASE KARYA UMKM (SHOWCASE_PRODUCTS)
// Produk bernilai tambah hasil daur ulang; WA Langsung Aktif Tanpa Login
// ============================================================================
export const INITIAL_SHOWCASE_PRODUCTS: ShowcaseProduct[] = [
  {
    id: 'b2000000-0000-0000-0000-000000000001',
    owner_id: 'b1000000-0000-0000-0000-000000000003',
    owner_nama: 'Ibu Citra',
    owner_toko: 'Konveksi Citra Mandiri',
    owner_slug: 'konveksi-citra',
    owner_wa: '6281234567003',
    owner_transaksi_selesai: 3,
    owner_bergabung_pada: '2026-10-05T14:20:00Z',
    judul_produk: 'Keset Tenun Estetik Katun',
    kategori_kreatif: 'Kriya & Aksesoris',
    bahan_dasar_sisa: 'Kain Perca Katun Rayon',
    harga: 25000,
    satuan_jual: 'pcs',
    min_order: 1,
    foto_produk: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80',
    deskripsi: 'Keset anyam tenun manual tebal dari perca katun garmen. Daya serap tinggi, empuk, dan motif warna eksklusif ramah lingkungan.',
    status: 'aktif',
    dibuat_pada: '2026-11-20T10:00:00Z'
  },
  {
    id: 'b2000000-0000-0000-0000-000000000002',
    owner_id: 'b1000000-0000-0000-0000-000000000005',
    owner_nama: 'Rian Kurniawan',
    owner_toko: 'Ternak Maggot BSF',
    owner_slug: 'maggot-bsf-sby',
    owner_wa: '6281234567005',
    owner_transaksi_selesai: 15,
    owner_bergabung_pada: '2026-08-25T11:00:00Z',
    judul_produk: 'Pakan Maggot Kering Oven 42% Protein',
    kategori_kreatif: 'Pakan Ternak & Maggot',
    bahan_dasar_sisa: 'Sisa Sayuran & Buah Pasar',
    harga: 35000,
    satuan_jual: 'kg',
    min_order: 2,
    foto_produk: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=600&q=80',
    deskripsi: 'Larva BSF kering oven steril. Sangat kaya asam amino esensial untuk mempercepat warna dan pertumbuhan ikan koi, arwana, dan burung ocehan.',
    status: 'aktif',
    dibuat_pada: '2026-11-22T08:30:00Z'
  },
  {
    id: 'b2000000-0000-0000-0000-000000000003',
    owner_id: 'b1000000-0000-0000-0000-000000000004',
    owner_nama: 'Pak Budianto',
    owner_toko: 'Petani Jamur Tiram Sejahtera',
    owner_slug: 'jamur-sejahtera',
    owner_wa: '6281234567004',
    owner_transaksi_selesai: 6,
    owner_bergabung_pada: '2026-09-12T07:30:00Z',
    judul_produk: 'Jamur Tiram Putih Segar Super',
    kategori_kreatif: 'Kuliner & Jamur',
    bahan_dasar_sisa: 'Serbuk Kayu Jati Halus Bersih',
    harga: 18000,
    satuan_jual: 'kg',
    min_order: 1,
    foto_produk: 'https://images.unsplash.com/photo-1591857177580-dc82b9ac4e1e?auto=format&fit=crop&w=600&q=80',
    deskripsi: 'Dipetik segar setiap pagi dari kumbung alami menggunakan baglog serbuk kayu sengon/jati pilihan tanpa pestisida kimia.',
    status: 'aktif',
    dibuat_pada: '2026-11-25T06:00:00Z'
  },
  {
    id: 'b2000000-0000-0000-0000-000000000004',
    owner_id: 'b1000000-0000-0000-0000-000000000002',
    owner_nama: 'Siti Rahma',
    owner_toko: 'Kopi Senja Ruang Temu',
    owner_slug: 'kopi-senja',
    owner_wa: '6281234567002',
    owner_transaksi_selesai: 12,
    owner_bergabung_pada: '2026-09-20T09:15:00Z',
    judul_produk: 'Lilin Aromaterapi Ampas Kopi Java',
    kategori_kreatif: 'Kriya & Aksesoris',
    bahan_dasar_sisa: 'Ampas Seduhan Kopi Espresso',
    harga: 28000,
    satuan_jual: 'pcs',
    min_order: 1,
    foto_produk: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=600&q=80',
    deskripsi: 'Lilin soy wax dipadu ampas kopi murni dan essential oil vanila. Mengeliminasi bau apek ruangan dan memberikan nuansa rileks kafe.',
    status: 'aktif',
    dibuat_pada: '2026-11-26T14:00:00Z'
  }
];

// ============================================================================
// 13. PATUNGAN ANGKUT (GROUP_PICKUPS)
// ============================================================================
export const INITIAL_GROUP_PICKUPS: GroupPickup[] = [
  {
    id: 'c2000000-0000-0000-0000-000000000001',
    listing_id: 'e1000000-0000-0000-0000-000000000001',
    listing_judul: 'Serbuk Gergaji Kayu Jati Halus Bersih',
    category_nama: 'Serbuk Kayu & Potongan',
    creator_id: 'b1000000-0000-0000-0000-000000000004',
    creator_nama: 'Pak Budianto',
    creator_toko: 'Petani Jamur Tiram Sejahtera',
    creator_wa: '6281234567004',
    judul_kloter: 'Patungan Angkut Serbuk Kayu Jati 15 Karung',
    target_volume: 15,
    satuan: 'karung',
    volume_terkumpul: 7,
    tanggal_rencana: '2026-12-02',
    area_kumpul: 'Kecamatan Gayungan / Titik temu Workshop Tegalsari',
    estimasi_patungan_per_orang: 35000,
    status: 'terbuka',
    dibuat_pada: '2026-11-28T09:00:00Z',
    members: [
      {
        id: 'cf000000-0000-0000-0000-000000000001',
        group_pickup_id: 'c2000000-0000-0000-0000-000000000001',
        user_id: 'b1000000-0000-0000-0000-000000000004',
        user_nama: 'Pak Budianto',
        user_wa: '6281234567004',
        volume_diambil: 7,
        catatan: 'Untuk kebutuhan 500 baglog jamur',
        dibuat_pada: '2026-11-28T09:00:00Z'
      }
    ],
    is_joined: false
  }
];

// ============================================================================
// 14. KALKULATOR HPP (HPP_COMPARISONS) - Non-AI
// ============================================================================
export const INITIAL_HPP_COMPARISONS: HppComparison[] = [
  {
    nama_bahan: 'Serbuk Kayu Sengon / Jati untuk Baglog Jamur',
    kebutuhan_bulanan: 100,
    satuan: 'karung',
    harga_konvensional_per_satuan: 22000,
    harga_sirkular_per_satuan: 6000,
    biaya_konvensional: 2200000,
    biaya_sirkular: 600000,
    hemat_nominal: 1600000,
    hemat_persen: 72.7
  },
  {
    nama_bahan: 'Bahan Pakan Protein Ternak Unggas (Maggot vs Pur Pabrikan)',
    kebutuhan_bulanan: 80,
    satuan: 'kg',
    harga_konvensional_per_satuan: 14500,
    harga_sirkular_per_satuan: 4000,
    biaya_konvensional: 1160000,
    biaya_sirkular: 320000,
    hemat_nominal: 840000,
    hemat_persen: 72.4
  },
  {
    nama_bahan: 'Kain Katun Rayon untuk Pengrajin Keset & Patchwork',
    kebutuhan_bulanan: 40,
    satuan: 'kg',
    harga_konvensional_per_satuan: 45000,
    harga_sirkular_per_satuan: 12000,
    biaya_konvensional: 1800000,
    biaya_sirkular: 480000,
    hemat_nominal: 1320000,
    hemat_persen: 73.3
  }
];

// ============================================================================
// 15. KAMUS SISA USAHA (DICTIONARY_ITEMS) - Non-AI
// ============================================================================
export const INITIAL_DICTIONARY: DictionaryItem[] = [
  {
    id: 'dict-01',
    istilah: 'Baglog Jamur',
    kategori: 'Agrikultur & Jamur',
    definisi: 'Silinder plastik berisi media serbuk kayu, bekatul, dan kapur tempat spora jamur tiram tumbuh subur.',
    contoh_aplikasi: 'Memanfaatkan serbuk gergaji kayu mebel non-kimia sebagai pengganti media tanah.',
    potensi_hemat: 'Menghemat hingga 70% biaya media budidaya jamur dibanding membeli baglog instan jadi.'
  },
  {
    id: 'dict-02',
    istilah: 'Kasgot (Bekas Maggot)',
    kategori: 'Pupuk & Organik',
    definisi: 'Kotoran dan residu media biokonversi larva BSF yang telah terfermentasi sempurna.',
    contoh_aplikasi: 'Dijadikan pupuk organik padat tanpa aroma menyengat untuk tanaman hias dan sayuran polybag.',
    potensi_hemat: 'Nol biaya pupuk kimia NPK sintetis untuk kebun hidroponik / organik.'
  },
  {
    id: 'dict-03',
    istilah: 'Upcycling Perca',
    kategori: 'Kriya & Tekstil',
    definisi: 'Proses mengubah sisa potongan kain konveksi menjadi produk fungsional dengan nilai ekonomi lebih tinggi.',
    contoh_aplikasi: 'Pembuatan keset tenun, sarung bantal patchwork, masker kain, dan pouch serbaguna.',
    potensi_hemat: 'Menurunkan biaya bahan baku kain baru hingga 80% per unit karya.'
  },
  {
    id: 'dict-04',
    istilah: 'Briket Ampas Kopi',
    kategori: 'Bioenergi & Bahan Bakar',
    definisi: 'Bahan bakar padat dari ampas seduhan kopi kering yang dipadatkan dengan sedikit perekat tapioka.',
    contoh_aplikasi: 'Pengganti arang kayu untuk pembakaran sate atau penghangat ruangan dengan aroma sedap alami.',
    potensi_hemat: 'Biaya bahan bakar panggangan hemat 50% dibanding arang batok kelapa komersial.'
  }
];
