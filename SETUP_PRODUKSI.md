# Panduan Setup Produksi TemuUsaha

Panduan ini untuk proyek Supabase baru dan deployment Vercel. Siapkan URL serta kunci publik Supabase, lalu jalankan langkah secara berurutan.

## 1. Database dan PostGIS

1. Buat proyek Supabase baru dan buka **SQL Editor**.
2. Jalankan isi lima file di `supabase/migrations/` dalam urutan berikut. Tunggu setiap query selesai tanpa error sebelum melanjutkan:

   1. `20261123_migrate_to_prd_baru.sql`
   2. `20261123_storage_triggers_and_sync.sql`
   3. `20261129_sirkulaloka_showcase_group_pickups.sql`
   4. `20261130_01_umkm_directory_profile_fields.sql`
   5. `20261130_02_functional_workflows.sql`

   Migrasi pertama mengaktifkan PostGIS dan membuat skema inti. Migrasi berikutnya menyiapkan trigger profil dan Storage, etalase serta patungan angkut, kolom direktori, kemudian alur kerja server.

> **Peringatan:** Jangan jalankan file apa pun dari `supabase/legacy_migrations/` pada proyek baru. File tersebut berisi skema lama yang dapat bertentangan dengan migrasi aktif.

3. Data contoh bersifat opsional. Setelah kelima migrasi selesai, jalankan `supabase/seed.sql` melalui SQL Editor untuk mengisi kategori bahan dan artikel edukasi bawaan. Aplikasi dapat dijalankan tanpa data contoh tersebut.
4. Buat akun pertama dengan Google atau kode email dari aplikasi. Setelah akun tercatat di `auth.users`, naikkan akun itu menjadi admin melalui SQL Editor, dengan alamat email yang tepat:

   ```sql
   UPDATE public.profiles
   SET peran_sistem = 'admin'
   WHERE id = (
     SELECT id
     FROM auth.users
     WHERE email = 'admin@domain-anda.id'
   );
   ```

   Pastikan query memperbarui tepat satu baris. Jangan berikan hak admin dari klien aplikasi.

## 2. Supabase Storage

Migrasi kedua membuat bucket berikut secara otomatis. Periksa di **Storage** bahwa nama dan aksesnya sesuai:

| Bucket | Akses baca | Unggah | Penggunaan |
| --- | --- | --- | --- |
| `catalog-images` | Publik | Pengguna yang sudah masuk; folder harus sesuai ID pemilik | Foto listing (`listings/<user_id>/`) dan etalase (`showcase/<user_id>/`) |
| `report-evidence` | Privat; pemilik laporan dan admin dapat membuat tautan sementara | Pengguna yang sudah masuk; folder `reports/<user_id>/` | Foto bukti laporan |

Kedua bucket membatasi ukuran foto sampai 5 MB dan jenis berkas JPEG, PNG, atau WebP. Jangan mengubah `report-evidence` menjadi publik. Aplikasi menampilkan bukti melalui tautan bertanda tangan yang berlaku sementara.

Jika bucket tidak dibuat otomatis, pastikan layanan Storage aktif di proyek Supabase, lalu jalankan ulang bagian Storage dari migrasi kedua di SQL Editor.

## 3. Google OAuth dan pengiriman email

### Google Sign-In

1. Di Google Cloud Console, buat OAuth Client ID bertipe **Web application**. Tambahkan `http://localhost:5173` serta domain produksi Vercel atau domain sendiri pada **Authorized JavaScript origins**.
2. Salin callback Supabase berikut ke bagian **Authorized redirect URIs** di Google Cloud:

   ```text
   https://<project-ref>.supabase.co/auth/v1/callback
   ```

3. Di Supabase, buka **Authentication → Providers → Google**, aktifkan provider, lalu isi Client ID dan Client Secret dari Google Cloud.
4. Di **Authentication → URL Configuration**, set **Site URL** ke domain produksi, misalnya `https://temuusaha.vercel.app`, dan tambahkan daftar **Redirect URLs**:

   ```text
   http://localhost:5173/**
   https://*.vercel.app/**
   https://domain-produksi-anda.id/**
   ```

   Gunakan domain produksi sendiri bila tersedia. Supabase memakai daftar ini untuk memvalidasi URL tujuan setelah login.

### Custom SMTP untuk kode verifikasi email

1. Siapkan akun Resend, Brevo, atau layanan SMTP lain dan verifikasi domain pengirim.
2. Di Supabase buka **Project Settings → Authentication → SMTP Settings** (nama menu dapat sedikit berbeda), aktifkan custom SMTP, lalu isi host, port TLS yang disarankan penyedia, nama pengguna, kata sandi/API key, serta alamat dan nama pengirim yang telah diverifikasi.
3. Simpan pengaturan dan kirim kode verifikasi uji. Periksa kotak masuk, spam, dan log pengiriman Supabase sebelum rilis.

## 4. Environment variables

Salin `.env.example` menjadi `.env.local` untuk pengembangan lokal. Di Vercel, masukkan variabel yang sama pada **Project Settings → Environment Variables** untuk environment yang dipakai.

| Variabel | Contoh | Keterangan |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Project URL dari Supabase |
| `VITE_SUPABASE_ANON_KEY` | Kunci `anon`/publishable dari Supabase | Kunci klien publik; jangan gunakan `service_role` |
| `VITE_DEMO_MODE` | `true` atau `false` | `true` memakai data dan login simulasi. `false` mengaktifkan alur Supabase produksi; isi dua variabel Supabase di atas. |

Contoh `.env.local` untuk pengembangan dengan Supabase:

```dotenv
VITE_DEMO_MODE=false
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
```

Untuk mode demo, gunakan `VITE_DEMO_MODE=true`. Jangan menyimpan `service_role`, SMTP password, Google Client Secret, atau rahasia server pada variabel `VITE_*` maupun di Git. Atur nilai produksi dan preview sebagai `false` di Vercel, kecuali environment preview memang sengaja digunakan sebagai demo terisolasi.

## 5. Smoke test pra-rilis

Jalankan build dengan `VITE_DEMO_MODE=false` dan kredensial proyek produksi/staging, lalu uji:

- [ ] Masuk dengan Google, kembali ke aplikasi, dan lengkapi nama usaha serta nomor WhatsApp pada akun baru.
- [ ] Masuk dengan kode verifikasi email dan pastikan kode diterima melalui SMTP yang dikonfigurasi.
- [ ] Buat satu listing beserta foto. Pastikan upload berhasil dan foto yang diproses aplikasi tidak membawa EXIF sebelum diunggah.
- [ ] Buka Etalase tanpa login, lalu pesan produk melalui WhatsApp.
- [ ] Buat patungan angkut, bergabung, lalu batalkan keikutsertaan dan pastikan kuota diperbarui.
- [ ] Buka `/umkm`, buka salah satu profil, lalu salin tautan dan pindai QR di `/toko/:slug`.
- [ ] Login sebagai admin dan periksa halaman `/admin`, moderasi, serta akses foto bukti laporan.
- [ ] Muat ulang `/umkm`, `/toko/:slug`, dan `/admin`; pastikan halaman tetap terbuka pada rute yang benar.
- [ ] Periksa tampilan desktop 1280 px dan ponsel 390 px, konsol browser, serta banner instalasi PWA.

Jika semua pemeriksaan lulus dan autentikasi, Storage, serta domain produksi sudah dikonfigurasi, aplikasi siap dirilis.
