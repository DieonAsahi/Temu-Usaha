# TemuUsaha — Konsep, Alur Sistem, dan Langkah Lanjutan

**Dokumen diskusi tim | 13 Desember 2026**

## 1. Visi dan masalah

TemuUsaha adalah jejaring pengadaan dan kolaborasi UMKM. Fokusnya adalah mempertemukan kebutuhan bahan, pasokan, daya beli kelompok, pengendalian modal, dan pemasaran usaha dalam satu alur. TemuUsaha tidak dimaksudkan menggantikan WhatsApp, marketplace, atau pemasok langganan. Pemasok dan pembeli tetap dapat berkomunikasi dan menyelesaikan pembayaran di luar aplikasi, sementara TemuUsaha mengelola informasi, komitmen dan biaya yang telah disepakati.

Hipotesis masalah yang perlu divalidasi dengan calon pengguna:
- Pesanan eceran kecil membuat harga grosir sulit dicapai oleh satu UMKM.
- Di grup percakapan, jumlah pesanan, perubahan harga, dan pembagian ongkir harus direkap manual.
- Pelaku usaha kesulitan mengetahui biaya bahan setelah ongkir dan pengaruhnya terhadap harga jual.
- Tidak semua usaha memiliki katalog digital yang mudah dibagikan.
- Pemasok tidak selalu mengetahui permintaan yang sedang dicari oleh UMKM sekitar.

## 2. Proposisi nilai

**Cari atau ajukan kebutuhan, beli bersama, catat biaya, hitung HPP, kemudian jual kembali melalui katalog sendiri.**

TemuUsaha menyediakan ruang koordinasi tanpa mengambil alih proses pembayaran. Tidak ada pembayaran, escrow, dompet digital, layanan pengiriman otomatis atau pemungutan komisi transaksi yang terintegrasi dalam kode saat ini. Model pendapatan jangka panjang belum ditetapkan; jangan mengklaim model bisnis yang belum disepakati.

## 3. Aktor

| Aktor | Peran |
|---|---|
| Tamu | Melihat katalog, toko, permintaan publik dan dampak agregat; masuk untuk berpartisipasi. |
| Pembeli/UMKM | Mencari pasokan, membuka permintaan, berkomunikasi, berpartisipasi dalam pembelian bersama, mencatat biaya dan menghitung HPP. Pembeli tidak wajib memiliki toko. |
| Pemasok/penjual | Memasarkan bahan atau produk; memberi penawaran, menerima atau menolak pengajuan komunitas, negosiasi dan memastikan pasokan. |
| Ketua komunitas | Memproses anggota, mengatur ongkir, memimpin pembelian, mengunci dan menyelesaikan pesanan sesuai persetujuan. |
| Anggota komunitas | Mengisi alokasi, melihat rincian penawaran, menyetujui biaya, memastikan pembayaran dan penerimaan di luar aplikasi. |
| Admin/pengawas | Menangani laporan, barang terlarang, sanksi, moderasi katalog, komunitas, permintaan, dan rencana pembelian. |

Pembeli, pemasok, dan ketua adalah peran kontekstual, bukan tiga akun yang harus dibuat secara permanen oleh satu orang. Seorang pelaku usaha dapat menjadi pembeli bahan sekaligus penjual produk jadi.

## 4. Peta fitur aplikasi

| Modul | Yang dikerjakan | Hubungan ke tujuan TemuUsaha |
|---|---|---|
| Katalog barang dan direktori toko | Pencarian barang, kategori, harga, wilayah/jangkauan, produk dan toko | Menemukan sumber kebutuhan dan peluang pasar |
| Permintaan Beli | Mempublikasikan kebutuhan: jenis, kuantitas, satuan, area, kisaran anggaran, tenggat, catatan; pemasok membuka chat khusus; pembeli mengubah status | Menghubungkan permintaan dengan penawaran, bukan hanya menunggu barang diposting |
| Chat | Chat langsung sesuai konteks barang/permintaan, chat komunitas, ruang negosiasi; kontak WA sukarela dan pesan sematan sesuai izin | Menyepakati harga dan kebutuhan dengan jejak komunikasi |
| Komunitas | Membentuk grup, meminta/menyetujui anggota, ajukan pembelian sumber katalog atau rencana manual; pemasok eksternal dapat menerima undangan tanpa menjadi anggota | Menggabungkan daya beli UMKM |
| Beli bareng | Harga acuan, ambang grosir, negosiasi, ongkir, persetujuan, reservasi stok, penerimaan dan penutupan | Mengatur transaksi kelompok secara tertib |
| Patungan angkut/kloter | Target volume, jadwal pengambilan, estimasi biaya per orang dan partisipasi | Koordinasi logistik terpisah; bukan pemesanan ekspedisi otomatis dan tidak identik dengan pesanan kelompok terverifikasi |
| Buku Kas | Pemasukan/pengeluaran manual; pengeluaran pembelian kelompok selesai otomatis satu kali, termasuk ongkir | Mengubah kegiatan pengadaan menjadi data biaya |
| HPP per produk | Biaya bahan, kemasan, tenaga kerja, overhead, output batch, saldo pemakaian bahan, rekomendasi harga | Membantu menentukan harga jual berdasarkan biaya sendiri |
| Toko publik dan promo | Slug, QR, profil, tema, banner, kategori, profil kepercayaan, harga promo, kontrol WA | Membuat katalog usaha yang dapat dibagikan |
| Apriori | Riwayat pembelian terkonfirmasi, preferensi, pola kategori, bahan terkait | Membantu penemuan barang yang relevan tanpa menganggap klik sebagai penjualan |
| Aktivitas | Transaksi langsung yang telah terdaftar, konfirmasi, riwayat, notifikasi dan pengaduan | Tindak lanjut transaksi, bukan bukti pembayaran elektronik |
| Dampak | Adopsi jejaring, pembelian selesai, penghematan terukur, pembeli berulang, aktivitas pribadi | Memperlihatkan hasil kolaborasi berdasarkan data nyata |
| Akun dan privasi | Login Google/email OTP, profil, slot lokasi dan opsi privasi; akses bertingkat | Penggunaan tanpa mengekspos data privat secara tidak perlu |
| Bantuan dan admin | Pedoman barang terlarang, laporan dan moderasi dengan alasan tercatat | Menjaga keamanan dan kepercayaan |

Catatan tentang transaksi individu: jalur katalog sekarang membuka chat langsung. Modul database dan layar Aktivitas sudah memiliki mekanisme transaksi langsung, tetapi fungsi pembuatan deal lama melalui WhatsApp tidak tampak dipanggil dari alur UI chat saat ini. Karena itu, jangan mengasumsikan pesan atau klik menjadi deal. Sebelum rilis, perlu memastikan atau menyambungkan tindakan eksplisit "Sepakati pesanan/Buat transaksi" ke Aktivitas, stok, konfirmasi kedua pihak dan riwayat terverifikasi. Produk showcase yang hanya dikoordinasikan di chat luar aplikasi juga tidak otomatis menjadi penjualan tercatat.

## 5. Alur inti yang menjadi pembeda

```mermaid
flowchart TD
 A["Cari barang / ajukan kebutuhan"] --> B["Ajukan beli bersama"]
 B --> C["Pemasok menerima"]
 C --> D["Alokasi + penawaran + ongkir"]
 D --> E{"Semua setuju?"}
 E -- Belum --> D
 E -- Ya --> F["Kunci dan reservasi stok"]
 F --> G["Bayar di luar aplikasi"]
 G --> H["Konfirmasi penerimaan"]
 H --> I["Selesaikan pesanan"]
 I --> J["Buku Kas peserta"]
 J --> K["HPP dan harga jual"]
 K --> L["Katalog toko"]
 L --> A
```

Penjelasan:
1. Pelaku UMKM menemukan bahan dari katalog atau memposting permintaan beli.
2. Ketua/anggota berwenang membuat rencana beli bersama dari sumber barang; pemasok menerima pengajuan.
3. Peserta mengisi jumlah. Pemasok mengatur harga grosir/negosiasi; ketua mengatur biaya dan metode pembagian ongkir.
4. Semua peserta menyetujui revisi biaya yang sama. Perubahan harga, ongkir atau alokasi dapat meminta persetujuan ulang.
5. Ketua mengunci pesanan. Database memeriksa stok dan melakukan reservasi secara atomik.
6. Pembayaran, pengantaran, dan serah terima disepakati para pihak di luar TemuUsaha. Tidak ada verifikasi transfer dari bank dalam aplikasi.
7. Peserta menandai penerimaan setelah memastikan pembayaran dan barang sesuai. Ketua hanya dapat menyelesaikan setelah seluruh penerimaan terkonfirmasi.
8. Buku Kas peserta mendapat satu catatan pengeluaran sesuai alokasi dan ongkir; tidak bisa dicatat ulang hanya karena tombol ditekan berkali-kali.
9. Bahan yang dibeli dapat digunakan sebagai dasar HPP. Harga hasil simulasi dapat diterapkan pada produk atau promo setelah konfirmasi.

Jika pemasok menolak, rencana dibatalkan. Jika rencana terkunci perlu diubah dan belum ada penerimaan, pembukaan ulang/pembatalan mengembalikan stok sesuai aturan dan memerlukan persetujuan baru. Rencana manual tidak mereservasi stok katalog. Pesanan lama yang terkunci sebelum P0 tidak memiliki reservasi versi baru dan harus ditangani sebelum rilis.

## 6. Contoh skenario demo (data ilustrasi, bukan hasil lapangan)

Tiga UMKM makanan membutuhkan tepung. Harga acuan Rp12.000/kg; grosir Rp10.000/kg dengan minimum kelompok 30 kg. Total ongkir Rp60.000.

| Peserta | Jumlah | Biaya bahan | Ongkir proporsional jumlah | Total |
|---|---:|---:|---:|---:|
| A | 5 kg | Rp50.000 | Rp10.000 | Rp60.000 |
| B | 10 kg | Rp100.000 | Rp20.000 | Rp120.000 |
| C | 15 kg | Rp150.000 | Rp30.000 | Rp180.000 |
| Total | 30 kg | Rp300.000 | Rp60.000 | Rp360.000 |

Kuantitas mencapai minimum grosir. Selisih harga bahan adalah (Rp12.000 - Rp10.000) x 30 = Rp60.000 sebelum ongkir. Jangan menyebut ini penghematan total terhadap belanja individu tanpa biaya pengiriman pembanding yang valid.

Usaha B mencatat Rp120.000 untuk 10 kg sehingga biaya efektif tepung termasuk bagian ongkir = Rp12.000/kg. Pada batch 40 produk, B menggunakan 5 kg tepung:
- Bahan Rp60.000.
- Kemasan Rp15.000.
- Tenaga kerja Rp15.000.
- Overhead Rp10.000.
- Total biaya produksi Rp100.000.
- HPP = Rp100.000 / 40 = Rp2.500/unit.
- Contoh target markup 30% = Rp3.250/unit; margin kotor sekitar 23,08% dari harga jual.

Jika harga normal katalog Rp4.000, B dapat memilih menerapkan Rp3.250 sebagai promo (harga normal tetap), atau menerapkannya sebagai harga jual baru. Contoh ini adalah simulasi biaya untuk penjelasan, bukan jaminan laba; biaya lain yang relevan harus dimasukkan oleh pengguna.

## 7. Rekomendasi dan kepercayaan

Apriori tidak dilatih berdasarkan sesuatu yang dianggap pembelian hanya karena dilihat, dicari atau ditanyakan. Pembelian langsung harus selesai dengan konfirmasi kedua pihak; pembelian bersama harus selesai dengan reservasi terkelola dan penerimaan. Penjual yang bertransaksi dengan dirinya sendiri dikecualikan.

- Satu pembelian: Pernah Dibeli. Dua atau lebih: Sering Dibeli.
- Search: Sesuai Pencarian. Pertanyaan/minat: Diminati.
- Asosiasi pembelian: Cocok Dibeli Bareng.
- Hubungan semantik bahan/produk: Bahan Terkait (bukan bukti transaksi).

Aturan global menggunakan kategori, bukan identitas/kata kunci individu, periode 180 hari, minimal tiga pembeli berbeda untuk aturan pasangan, support minimal 5%, confidence minimal 25%, lift minimal 1. Bila belum ada cukup data, rekomendasi global harus terbatas/kosong; jangan membuat klaim akurasi yang belum diuji.

Privasi dan keamanan: profil publik terbatas, WA opt-in, lokasi perkiraan dan slot privat, Buku Kas/HPP privat, izin chat menurut keanggotaan, aturan RLS/RPC di database, validasi harga/stok dan moderasi. Mekanisme tersebut diuji lokal; konfigurasi nyata, penghapusan akun, autentikasi, Storage, dan penanganan laporan tetap harus diuji staging.

## 8. Dampak dan batas klaim

Dashboard memisahkan adopsi (toko/komunitas aktif, katalog, kebutuhan terbuka/terpenuhi), transaksi yang selesai, total belanja dan penghematan harga barang, pembeli berulang, peserta, serta aktivitas pribadi.

Penghematan harga dibandingkan dengan harga acuan yang disimpan ketika rencana dibuat (promo berlaku saat itu bila ada). Untuk ongkir, hanya peserta yang mengisi referensi biaya pengiriman individu memiliki selisih terukur; nilai negatif juga mungkin terjadi. Pesanan belum selesai, klik, atau chat tidak boleh menjadi klaim dampak moneter. Angka demo harus diberi label simulasi. Target dampak UMKM atau lingkungan masih perlu validasi lapangan, bukan klaim keberhasilan yang sudah terbukti.

## 9. Arsitektur dan status teknis

Frontend: Vue 3, TypeScript, Vite, Tailwind; aplikasi responsif dengan PWA. Backend: Supabase/PostgreSQL, Auth, Storage, RLS untuk akses sesuai peran dan RPC untuk operasi kritis. PGlite digunakan untuk pengujian SQL lokal. Chat, katalog, komunitas, buku kas, batch produksi dan sinyal rekomendasi terhubung melalui identitas pengguna serta relasi database.

| Tahap | Status implementasi lokal |
|---|---|
| P0 | Validasi alokasi, negosiasi/grosir, ongkir, persetujuan, reservasi stok, penerimaan dan Buku Kas |
| P1 | Pengadaan dua arah, pemasok eksternal, biaya batch/HPP, dampak dan moderasi |
| P2 | Tema dan banner toko, promo, Apriori terverifikasi, privasi, pembersihan kode |

Hasil terakhir: 200 pemeriksaan lokal lulus, 0 gagal; typecheck dan production build berhasil. Ini bukan sertifikat siap produksi atau hasil uji penggunaan riil. Migrasi P0-P2 belum diterapkan di Supabase produksi; konfigurasi nyata belum tersedia di folder proyek. Perubahan kode berada di working tree lokal dan belum dinyatakan telah disinkronkan dengan rekan.

## 10. Langkah setelah P2 — rencana kerja tim yang disarankan

| Urutan | Tindakan | Tanggung jawab yang disarankan | Kriteria selesai |
|---|---|---|---|
| 1 | Samakan versi source dan migrasi; tinjau perubahan P0-P2 dengan teman. | Kedua anggota | Versi yang sama, tidak ada perubahan rekan tertimpa; kode dan SQL dibagikan aman |
| 2 | Siapkan Supabase staging; periksa skema yang sudah terpasang, cadangkan data bila ada. | Pengembang backend | Staging terpisah, konfigurasi anon/Auth/Storage/redirect/secret server berfungsi |
| 3 | Terapkan migrasi sesuai histori, lalu P0, P1, P2. | Pengembang backend | Semua migrasi sukses; review data warisan, stok, kebijakan akses, dan rencana terkunci lama |
| 4 | Uji langsung seluruh alur, terutama chat individu sampai pembuatan transaksi. Sambungkan entry point bila belum ada. | Pengembang kedua + tester | Semua fitur demonstrasi dapat dicapai dari UI, dengan akun berbeda dan data konsisten |
| 5 | Uji negatif: akses akun lain, stok kurang, revisi persetujuan, pembatalan, input promo, latensi, WA opt-out, koneksi putus. | Kedua anggota | Bug kritis diselesaikan dan bukti uji tersimpan |
| 6 | Uji coba terbatas dengan beberapa UMKM target dan pemasok nyata. | PM/UX | Masalah dan kebutuhan dikonfirmasi, feedback dicatat, angka demo tidak dianggap hasil nyata |
| 7 | Persiapkan demo/presentasi lomba, satu narasi ujung ke ujung, data simulasi berlabel dan video cadangan. | Kedua anggota | Skenario stabil (pengadaan sampai HPP), pembeda dan batas sistem jelas |
| 8 | Setelah staging lolos, rilis versi produksi, monitor, dokumentasikan pemulihan, dan tanggapi pengguna. | Pengembang backend + PM | Deploy terverifikasi, pengujian ulang produksi minimal tanpa data palsu |

Urutan migrasi baru:
1. 20261213_01_p0_group_buy_integrity.sql
2. 20261213_02_p1_network_costing.sql
3. 20261213_03_p2_storefront_apriori.sql

Migrasi tersebut mensyaratkan riwayat skema sebelumnya (sampai 20261210_01_v24_promo_atomic_rpc_batch_recipe.sql). Jangan menerapkan ulang seluruh migrasi secara buta pada database yang sudah berjalan. Periksa migrasi yang telah diterapkan, latih di staging, dan backup produksi. Folder supabase di-ignore oleh Git, jadi perubahan SQL perlu dibagikan secara privat serta dicatat versi penerapannya. Jangan membagikan .env, service-role key atau secret koordinat. Jangan memakai data pelanggan aktif sebagai data demo.

Prioritas sekarang bukan memperbanyak fitur baru. Prioritas adalah menutup gap alur nyata, menyinkronkan versi tim, menghubungkan staging dengan konfigurasi benar, dan membuktikan alur inti dapat dioperasikan dari UI.

## 11. Narasi singkat untuk teman atau juri

"TemuUsaha adalah platform kolaborasi pengadaan dan pengembangan usaha UMKM. Kami menggabungkan katalog bahan dan produk, permintaan beli, negosiasi komunitas, serta pembelian bersama agar pelaku usaha dapat memperoleh daya tawar kolektif. Setiap anggota mengetahui jumlah barang, harga dan ongkirnya sebelum berkomitmen. Ketika pesanan terkonfirmasi selesai, pengeluaran otomatis masuk ke Buku Kas peserta dan dapat dipakai menghitung HPP per produk. UMKM kemudian dapat memasarkan produknya melalui toko digital dan QR Code. Rekomendasi dibangun dari pembelian yang betul-betul terverifikasi, bukan sekadar klik. TemuUsaha tidak memproses pembayaran atau mengambil komisi dari transaksi; pembayaran tetap disepakati para pengguna. Fokus kami adalah menyatukan proses pengadaan, efisiensi biaya, dan perluasan pasar — bukan membuat marketplace biasa."

## 12. Checklist diskusi dengan teman

- Setuju bahwa fitur unggulan adalah alur pengadaan bersama sampai HPP dan pemasaran, bukan sekadar katalog?
- Siapa yang punya akses mengelola proyek Supabase, kredensial staging, dan deployment?
- Bagaimana pesanan individu disepakati secara eksplisit dari chat menjadi transaksi, tanpa mencatat pertanyaan sebagai pembelian?
- Apakah target awal UMKM menggunakan jenis bahan umum yang sama dan mudah melakukan pembelian kelompok?
- Bagaimana membuktikan pembanding harga dan ongkir tanpa melebih-lebihkan manfaat?
- Siapa bertanggung jawab terhadap moderasi, dukungan, dan pengujian sebelum pengguna nyata masuk?
- Model pendapatan apa yang ingin diteliti setelah pembuktian manfaat? Jangan berkomitmen pada monetisasi yang belum diputuskan.

