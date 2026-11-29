# TemuUsaha — Ekspansi & Efisiensi UMKM (SDG 8)

> **Lomba 2: Web Ekspansi & Efisiensi UMKM (100% Non-AI)**  
> Platform mobile-first kolaboratif untuk mempercepat rantai pasok bahan baku sirkular/sisa bernilai antar-UMKM lokal, membagi biaya logistik lewat *Patungan Angkut*, dan membuka akses pasar langsung untuk produk olahan kreatif melalui *Etalase Karya* & *Mini-Katalog Toko* (`/toko/:slug`) yang dapat dipesan langsung via WhatsApp tanpa perlu login.

---

## 1. Keunggulan Solusi & Keselarasan Sub-Tema 2 SDG 8 (100% Non-AI)

TemuUsaha dirancang murni berbasis logika web deterministik, struktur basis data relasional ternormalisasi, dan komputasi geospasial PostGIS tanpa modul, endpoint, maupun skor AI halusinatif.

1. **Efisiensi Biaya Bahan Baku (HPP)**:
   - Kalkulator HPP interaktif deterministik untuk membandingkan biaya pengadaan bahan konvensional vs bahan sirkular lokal.
   - Sisa produksi berkualitas (serbuk kayu mebel, ampas kopi kafe, perca tekstil garmen) dialihkan menjadi input bernilai tambah sebelum menjadi sampah.
2. **Ekspansi Pasar Produk Olahan Kreatif (*Etalase Karya*)**:
   - Etalase publik produk bernilai tambah buatan pengrajin lokal (Kriya, Pakan Ternak/Maggot, Pupuk/Media Tanam, Briket, Material/Furnitur, Jamur/Kuliner).
   - **Pesan via WhatsApp Aktif Langsung Tanpa Login**: Memudahkan calon pembeli retail maupun korporat untuk langsung memesan karya UMKM.
3. **Mini-Katalog Toko Unik (`/toko/:slug`)**:
   - Halaman profil toko publik dengan tautan ramah media sosial (`/toko/konveksi-citra`, `/toko/jamur-sejahtera`, dll).
   - Dilengkapi 3 Lencana Kepercayaan (*Mitra Terverifikasi, Transaksi Selesai 2 Pihak, Bahan Sirkular Lokal*) dan tombol *Salin Link Toko*.
4. **Logistik Kolektif (*Patungan Angkut*)**:
   - Fitur inisiasi kloter pengambilan bersama untuk membagi biaya sewa armada/logistik antar-UMKM di rute yang berdekatan.
5. **Keamanan & Privasi Geospasial Geometris**:
   - Tidak ada peta visual atau pin koordinat presisi di sisi publik.
   - Pergeseran titik acak tetap ($\le 1\text{ km}$) dihitung aman di server PostGIS; klien hanya menerima perkiraan jarak yang dibulatkan (*"kurang dari 2 km"* atau *"5 km"*).

---

## 2. Navigasi 4 Tab Utama & Rute Aplikasi

- **Rute `/` (Beranda & Tab)**:
  1. `📦 Bahan Baku`: Pencarian bahan sisa non-B3 dengan slider radius (0–100 km), filter kategori, dan skema harga (gratis, uang, barter).
  2. `✨ Etalase Karya`: Produk jadi bernilai tambah hasil olahan sisa dengan pemesanan langsung via WhatsApp.
  3. `🚚 Patungan Angkut`: Kloter pengangkutan bersama untuk efisiensi ongkos angkut bahan baku.
  4. `🧮 Kalkulator HPP & Kamus`: Simulasi matematis penghematan biaya bulanan/tahunan dan ensiklopedia pemanfaatan sisa usaha.
  - Plus: `🔔 Aktivitas` (transaksi & 14 tipe notifikasi resmi FR-NOT-JENIS), `📖 Edukasi`, `🌱 Dampak Lingkungan`, dan `👤 Akun`.
- **Rute `/toko/:slug`**: Mini-katalog etalase publik profil dan produk UMKM terkait.
- **Rute `/admin`**: Panel Pengawas & Moderasi terlindungi RLS (kurasi etalase, monitoring patungan angkut, penanganan laporan dengan foto bukti fisik wajib, dan log audit immutable append-only).

---

## 3. Sistem Desain & Antarmuka PRD

- **Palet Warna**:
  - Primary: `#047857` (*Emerald Deep*), Hover: `#065F46`
  - Secondary: `#D97706` (*Warm Amber* — highlight *Etalase Karya*, *Patungan Angkut*)
  - Background: `#F8FAF7` (*Warm Off-White*), Card: `#FFFFFF` (border `#E2E8F0`, `rounded-2xl`)
  - Text Primary: `#0F172A`, Text Muted: `#475569`, Danger: `#B91C1C`
- **Tipografi**:
  - Headings: `Plus Jakarta Sans` (Bold/ExtraBold)
  - Body & Angka: `Inter`
  - Body $\ge 14\text{px}$, Label $\ge 12\text{px}$, Touch targets $\ge 44\text{px}$ (`min-h-[44px]`).

---

## 4. Struktur Database (12 Tabel Inti Non-AI)

1. `profiles`: Profil pengguna/UMKM dengan `slug_toko` unik, `bio_toko`, nama toko/profesi, dan riwayat transaksi.
2. `user_locations`: Maksimal 3 slot lokasi per akun; hanya menyimpan titik acak bergeser tetap ($\le 1\text{ km}$); koordinat asli dibuang.
3. `waste_categories`: Kategori sisa resmi non-B3 dengan masa tayang (jam) dan `contoh_produk_kreatif`.
4. `listings`: Postingan pasokan sisa usaha (maksimal 10 postingan aktif per akun ditegakkan di server).
5. `deals`: Transaksi 2 pihak dengan konfirmasi jumlah, batas otomatis 3 hari, dan proteksi status `dalam_aduan`.
6. `follows`: Relasi langganan pemasok untuk notifikasi postingan baru.
7. `notifications`: 14 jenis notifikasi in-app resmi terisolasi RLS dan bebas kebocoran kontak pribadi.
8. `reports`: Laporan pengaduan wajib menyertakan foto bukti fisik (mendukung target `listing`, `profile`, `deal`, `product`).
9. `admin_actions`: Log audit tindakan admin bersifat immutable append-only (dilarang `UPDATE` dan `DELETE`).
10. `education_articles`: Artikel edukasi pemanfaatan bersumber resmi (BRIN, KLHK, SIPSN, IPB).
11. `showcase_products`: Etalase produk karya kreatif UMKM dengan akses baca publik 100% tanpa login.
12. `group_pickups` & `group_pickup_members`: Kloter patungan angkut antar-UMKM dengan kuota progresif.

---

## 5. Cara Menjalankan & Verifikasi

### Mode Pengembangan Lokal
```bash
npm install
npm run dev
```

### Verifikasi Nyata Secara Lokal (WASM PostgreSQL & PostGIS)
```bash
npm run test:local
```
*Menguji 39 skenario RLS, batas server, determinisme geospasial, dan 14 notifikasi secara nyata dengan role non-superuser.*

### Pemeriksaan Tipe & Build Produksi
```bash
npx vue-tsc --noEmit
npm run build
```
