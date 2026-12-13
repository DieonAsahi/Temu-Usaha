# TemuUsaha

TemuUsaha membantu UMKM menemukan pasokan bahan baku lokal, bekerja sama dalam pengangkutan, dan memperluas pasar melalui etalase produk serta katalog toko.

## Fitur

- Direktori usaha di `/umkm` dan pencarian pasokan di beranda.
- Etalase produk dengan chat internal setelah login; WhatsApp publik tersedia hanya jika pemilik memilih menampilkannya.
- Katalog publik di `/toko/:slug`.
- Patungan angkut, kalkulator HPP, edukasi, dan ringkasan aktivitas.
- Panel pengelolaan di `/admin`.
- Autentikasi Google dan kode verifikasi email melalui Supabase; verifikasi database lokal menggunakan PGlite.

## Menjalankan proyek

```bash
npm install
npm run dev
```

Server lokal berjalan di `http://localhost:5173`. Salin `.env.example` menjadi `.env.local` untuk mengisi SUPABASE_URL dan SUPABASE_ANON_KEY. Tanpa kredensial nyata, aplikasi menampilkan peringatan backend belum terkonfigurasi.

## Panduan produksi

Siapkan proyek Supabase staging, Storage, autentikasi Google, SMTP, redirect URL, dan secret pergeseran koordinat di server. Jangan simpan service-role key atau secret koordinat di frontend. Cadangkan database produksi. Terapkan riwayat migrasi sesuai urutan, khususnya v2.4 lalu P0 → P1 → P2, dan deploy frontend setelah smoke test staging berhasil. Folder supabase di-ignore dari Git, sehingga migrasi harus dibagikan secara privat kepada rekan pengembang.

## P0 — Pembelian komunitas

Jalankan migrasi supabase/migrations/20261213_01_p0_group_buy_integrity.sql setelah migrasi v2.4, **sebelum deploy frontend yang baru**. Uji di staging dahulu dan backup database produksi. Rencana lama yang sudah terkunci harus dibuka kembali dan disetujui ulang atau dibatalkan karena belum memiliki reservasi; pesanan lama yang selesai tidak dicatat ulang.

Alur: penjual berbagi barang; peserta mengisi alokasi; pemasok mengatur harga grosir/negosiasi; ketua menentukan ongkir; semua peserta menyetujui quote terbaru; ketua mengunci stok; peserta mengonfirmasi pembayaran dan penerimaan; ketua menyelesaikan transaksi. Buku Kas peserta otomatis menerima satu pengeluaran termasuk ongkir. Pembayaran tetap di luar TemuUsaha. Rencana manual tidak mereservasi stok katalog.

Stok dikurangi saat kunci dan dikembalikan ketika buka ulang/pembatalan sebelum penerimaan. Jika pengaktifan kembali listing melebihi kuota, stok dipulihkan dengan status tersembunyi. Gunakan RPC P0, bukan DML langsung, untuk harga, alokasi, komitmen dan status. Entri Buku Kas otomatis tidak dapat diubah/dihapus oleh klien. Direktori supabase di-ignore dari Git; bagikan migrasi secara privat kepada rekan pengembang.

### Catatan progres — 13 Desember 2026

- P0.1–P0.5 selesai diimplementasikan pada source code lokal.
- Pengujian lokal: 137 lulus, 0 gagal; build dan typecheck berhasil.
- Migrasi P0 belum diterapkan ke Supabase produksi. Uji staging dan verifikasi alur pengguna nyata sebelum rilis.
- P1 dan P2 kemudian diimplementasikan; lihat catatan di bawah.

## P1 — Pengadaan dua arah, HPP, dan dampak

Tahap ini menambahkan migrasi supabase/migrations/20261213_02_p1_network_costing.sql. Terapkan **sesudah migrasi P0** pada staging, lalu verifikasi akun pembeli, pemasok dan admin sebelum deploy frontend. Kedua migrasi berada di folder project; folder supabase tetap di-ignore oleh Git sehingga bagikan secara privat.

- **Permintaan Beli**: buka Katalog UMKM → Permintaan Beli UMKM. Pembeli dapat membuat, mengedit, menutup, atau menandai terpenuhi; pemasok menawarkan pasokan melalui chat yang berbeda untuk setiap kebutuhan.
- **Negosiasi**: pilih Ajukan Beli Bareng pada barang pemasok, pilih komunitas. Pemasok menerima undangan dari halaman Komunitas tanpa harus menjadi anggota. Peserta belum dapat berkomitmen sebelum pemasok menerima. Ruang negosiasi dapat dibaca anggota; penulisan oleh pihak yang mewakili. Aturan reservasi P0 tetap berlaku.
- **HPP per produk**: Buku Kas & HPP → HPP per Produk. Catat persediaan manual atau gunakan pembelian patungan yang tercatat; masukkan bahan yang dipakai, biaya kemasan, tenaga kerja, overhead, dan output batch. Saldo persediaan tidak dapat digunakan dua kali di luar jumlah pembelian. HPP bersifat privat. Harga rekomendasi berupa markup atas biaya batch, hanya diterapkan ke katalog setelah konfirmasi.
- **Dampak**: agregat dari database. Transaksi moneter hanya dari pesanan selesai dengan konfirmasi penerimaan; penghematan harga dibandingkan dengan harga normal katalog. Referensi ongkir individual opsional diisi peserta dan ditampilkan sebagai perbandingan, bukan angka audit eksternal.
- **Moderasi**: panel admin → Moderasi Jejaring. Laporan privat, hide/pulihkan komunitas, permintaan dan rencana; pesanan bermasalah yang belum ada penerimaan dapat dibatalkan dan stok dikembalikan. Semua tindakan beralasan tercatat. Komunitas tersembunyi tidak menerima anggota/pesanan baru, peserta yang sudah terkunci tetap dapat menyelesaikan secara aman.

### Catatan progres P1 — 13 Desember 2026

- P1.1–P1.5 selesai diimplementasikan pada source code lokal; P0 dipertahankan.
- Verifikasi lokal: 175 lulus, 0 gagal; build dan typecheck berhasil.
- P0/P1 belum dimigrasikan ke Supabase produksi; uji staging dan alur nyata masih diperlukan.
- P2 kemudian diimplementasikan; lihat catatan di bawah.

## P2 - Personalisasi toko, promo, rekomendasi, dan pemeliharaan kode

Migrasi: supabase/migrations/20261213_03_p2_storefront_apriori.sql. Terapkan setelah P1. Data sinyal pembelian lama yang berasal dari klik atau minat akan diklasifikasi ulang menjadi intent, bukan dihapus. Harga promo yang ada tetap dipertahankan.

- **Toko publik**: Pengaturan profil → URL banner HTTPS, warna tema enam digit, pratinjau, dan izin tampilkan WhatsApp. Tema dipakai pada banner fallback, bingkai profil, tombol, dan tab. Warna teks mengikuti kontras. Katalog toko memakai sumber pasokan tersendiri, tidak dipengaruhi filter jarak atau pencarian beranda. QR memakai slug toko. Pengunjung dapat membuka WA hanya jika pemilik memberi izin, atau chat pada item dengan login.
- **Promo**: tambah/edit item katalog → harga promo opsional, lebih kecil daripada harga normal (boleh nol). Kartu produk menampilkan harga efektif, harga normal dicoret, dan label PROMO; filter harga, pengurutan, pesan chat, dan rencana beli bareng baru memakai harga efektif. Rencana lama tidak berubah karena menyimpan snapshot penawaran. Dari HPP per Produk, harga hasil markup dapat diterapkan sebagai promo tanpa mengganti harga normal apabila lebih rendah.
- **Apriori**: model memakai riwayat pembelian selesai bilateral untuk transaksi langsung, atau pesanan komunitas terkelola dengan penerimaan terkonfirmasi; transaksi otomatis satu pihak dan penjual sendiri dikecualikan. Pencarian, lihat, pertanyaan, dan niat beli hanya memengaruhi preferensi, bukan basket transaksi. Basket dipisah antara item dan kategori per hari WIB, termasuk pembelian tunggal untuk penyebut support. Aturan global hanya kategori anonim (180 hari; minimum tiga pembeli unik per pasangan; support ≥ 5%, confidence ≥ 25%, lift ≥ 1), tidak mengekspos kata kunci atau riwayat individu. Rekomendasi bahan terkait dipisahkan dari rekomendasi beli bareng. Badge Pernah Dibeli untuk satu event, Sering Dibeli untuk minimal dua, Diminati untuk pertanyaan/minat, Bahan Terkait untuk relasi semantik. Data lokal tidak diwariskan lintas akun.
- **Pemeliharaan**: 57 blok identik (171 deklarasi fungsi duplikat) di useWasteApp.ts dihapus. Integrasi usulan harga menjadi atomik, akses HPP mentah privat, pembaruan permintaan beli memeriksa baris hasil RLS.

### Checklist staging sebelum produksi

1. Jalankan migrasi P0, P1, P2 secara berurutan; periksa schema dan izin anon/authenticated.
2. Login sebagai dua atau tiga pembeli dan pemasok; buat rencana, negosiasi, commit, kunci, konfirmasi penerimaan, selesaikan. Cek stok, Buku Kas, HPP, dan dashboard.
3. Uji tema/banner, QR/slug, WA aktif/nonaktif sebagai tamu, serta URL banner rusak dan promo nol/invalid.
4. Pastikan chat dan minat tidak menjadi purchase. Uji pembelian selesai dan rekomendasi dengan dataset yang memenuhi ambang privasi.
5. Uji Google/email, Storage gambar, akses admin, dan tampilan mobile sesungguhnya sebelum rilis.

### Catatan progres P2 - 13 Desember 2026

- P2 selesai diimplementasikan pada source code lokal, bersama P0 dan P1.
- Hasil verifikasi lokal P0–P2: 200 lulus, 0 gagal; 24 pemeriksaan khusus P2 ditambahkan dan migrasi P2 berhasil dieksekusi.
- Migrasi Supabase produksi belum diterapkan; kredensial produksi tidak tersedia pada folder proyek.
- Verifikasi database lokal, typecheck dan build adalah pemeriksaan teknis; bukan pengganti smoke test Supabase staging.

## Pemeriksaan

```bash
npx vue-tsc --noEmit
npm run build
npm run test:local
```
