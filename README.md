# TemuUsaha

Jejaring pasokan lokal dan etalase digital untuk UMKM.

<p align="center">
  <img src="public/Logo%20TemuUsaha.png" alt="Logo TemuUsaha" width="160">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Techcomfest-2027-0A7A57?style=flat-square" alt="Techcomfest 2027">
  <img src="https://img.shields.io/badge/Subtema-2-2D6A4F?style=flat-square" alt="Sub-Tema 2">
  <img src="https://img.shields.io/badge/SDG-8-EB1C2D?style=flat-square" alt="SDG 8">
  <img src="https://img.shields.io/badge/Vue-3-42B883?style=flat-square&logo=vuedotjs&logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Supabase-Backend-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/Vercel-Deploy-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel">
</p>

> **Judul Karya:** TemuUsaha<br>
> **Tim:** Kata Fahri Mending Login — Universitas Harkat Negeri Tegal<br>
> **Kompetisi:** Web Application Competition — Techcomfest 2027 (UKM PCC Politeknik Negeri Semarang)<br>
> **Tema Utama:** *Champions of the Deep: Pioneer of Ultimate Tech Core*<br>
> **Tema Lomba:** *Dive into the Ultimate Tech Core of Digital Innovation*<br>
> **Sub-Tema:** Sub-Tema 2 — *Economy & Digital Empowerment (UMKM/Ekonomi Kreatif)*<br>
> **Tujuan Pembangunan Berkelanjutan:** SDG 8 — *Decent Work and Economic Growth*

## Tautan Penting

| Sumber | Tautan |
|---|---|
| Live App | [temuusaha-eta.vercel.app](https://temuusaha-eta.vercel.app) |
| Sitemap Publik | [api/sitemap.xml](https://temuusaha-eta.vercel.app/api/sitemap.xml) |
| Repositori GitHub | [DieonAsahi/Temu-Usaha](https://github.com/DieonAsahi/Temu-Usaha) |
| Video Demo (Google Drive) | [Folder Video Demo TemuUsaha](https://drive.google.com/drive/folders/19HS8Nyr657PFQO1ORjzFGUs8-qWmb9gH?usp=drive_link) |

## Daftar Isi

- [Latar Belakang dan Solusi](#latar-belakang-dan-solusi)
- [Fitur Utama](#fitur-utama)
- [Akun Demo untuk Juri](#akun-demo-untuk-juri)
- [Arsitektur dan Tech Stack](#arsitektur-dan-tech-stack)
- [Keamanan dan Perlindungan Data](#keamanan-dan-perlindungan-data)
- [Struktur Repositori](#struktur-repositori)
- [Menjalankan Secara Lokal](#menjalankan-secara-lokal)
- [Hasil Verifikasi Teknis](#hasil-verifikasi-teknis)
- [Deklarasi AI, Aset, dan Pustaka](#deklarasi-ai-aset-dan-pustaka)
- [Tim Pengembang](#tim-pengembang)

## Latar Belakang dan Solusi

UMKM dapat menghadapi kesulitan menemukan pasokan lokal, mengoordinasikan pembelian bersama, dan menjangkau pelanggan melalui kanal digital yang mudah ditemukan. TemuUsaha menyediakan katalog publik, etalase per toko, permintaan beli, dan ruang komunitas untuk mendukung proses tersebut dalam satu aplikasi.

Alur transaksi, pencatatan biaya, dan informasi dampak dirancang agar pelaku usaha dapat mengelola kegiatan usahanya dengan lebih terstruktur. Pendekatan ini selaras dengan SDG 8 melalui dukungan terhadap aktivitas ekonomi produktif dan pemberdayaan usaha kecil; aplikasi tidak mengklaim dampak ekonomi tertentu tanpa data transaksi yang terverifikasi.

## Fitur Utama

| Area | Ringkasan |
|---|---|
| Katalog dan etalase | Katalog publik untuk menemukan produk dan kebutuhan; halaman toko di `/toko/:slug` menampilkan etalase, tema toko, dan QR Code. Metadata halaman toko dan katalog disediakan untuk kebutuhan SEO. |
| Permintaan Beli | Pengguna dapat memasang kebutuhan pasokan dan pemasok dapat merespons melalui percakapan yang terkait dengan permintaan. |
| Komunitas dan Beli Bareng | Komunitas mendukung koordinasi anggota dan rencana pembelian bersama, termasuk penawaran, alokasi, ongkir, komitmen peserta, dan pengelolaan stok melalui alur yang divalidasi. |
| Pesan dan negosiasi transaksi | Chat mendukung komunikasi pengguna dan negosiasi transaksi, termasuk pembahasan harga atau ongkir sesuai alur transaksi. |
| Buku Kas dan dampak | Buku Kas membantu pencatatan transaksi; fitur HPP menghitung biaya batch produk. Dasbor dampak menampilkan metrik yang bersumber dari data transaksi yang memenuhi ketentuan aplikasi. |
| Notifikasi dan email | Notifikasi aplikasi mencakup aktivitas jejaring. Email notifikasi dikirim melalui fungsi server bila konfigurasi tersedia dan preferensi email pengguna diaktifkan. |
| Panel admin dan moderasi | Panel admin menyediakan peninjauan laporan serta moderasi konten/aktivitas jejaring dan pengelolaan sanksi. |
| Privasi, akun, dan PWA | Pengaturan menyediakan kontrol privasi dan permintaan penghapusan akun. Aplikasi memiliki manifest PWA, service worker untuk cache aset/aplikasi, serta video pembuka dengan opsi lewati dan kontrol suara. |

---

## Akun Demo untuk Juri

Halaman berikut dapat dijelajahi tanpa login:

- `/` — halaman utama.
- `/katalog` — katalog publik.
- `/toko/<slug>` — etalase publik (contoh: `/toko/kopi-nusantara`, `/toko/toko-farhan`).

Akun demo yang dapat digunakan untuk menguji fitur yang memerlukan autentikasi:

| Peran | Akses / Keterangan | Email | Password |
|---|---|---|---|
| Pembeli / Demo Utama (`pengguna`) | Alur belanja, Permintaan Beli, komunitas, pesan, dan Buku Kas | `temuusaha@gmail.com` | `temuinyuk` |
| Toko — Kopi Nusantara (`pengguna`) | Pengelolaan etalase toko, produk, dan respons penawaran | `kopinusantara@gmail.com` | `kopinusantara` |
| Admin (`admin`) | Peninjauan laporan, moderasi konten, dan sanksi di `/admin` | `admintemuusaha@gmail.com` | `admintemuusaha` |

> **Catatan:** Seluruh akun di atas hanya diperuntukkan bagi keperluan pengujian dan penjurian demo lomba.

## Arsitektur dan Tech Stack

TemuUsaha merupakan aplikasi web yang dibangun secara kustom menggunakan kode proyek ini, bukan website builder seperti Wix/WordPress dan bukan template jadi.

| Lapisan | Teknologi dan peran |
|---|---|
| Frontend | Vue 3, TypeScript, Vite, Tailwind CSS |
| Backend dan database | Supabase Auth, PostgreSQL, Row Level Security (RLS), dan Storage |
| Serverless dan hosting | Vercel untuk hosting frontend dan fungsi API |
| Utilitas | `@supabase/supabase-js`, `qrcode-generator`, Nodemailer |
| Pengujian dan pemeriksaan | PGlite untuk verifikasi lokal, `vue-tsc` untuk pemeriksaan tipe, Vite untuk build |

```mermaid
flowchart LR
    U[Pengguna] --> F[Frontend Vue 3 / Vite]
    F -->|Halaman dan aset| V[Vercel Hosting]
    F -->|/api dan rewrite SEO| VF[Vercel Functions]
    F -->|Auth, query, dan Storage| S[Supabase]
    VF -->|Operasi server| S
    S --> A[Supabase Auth]
    S --> D[PostgreSQL + RLS]
    S --> B[Supabase Storage]
```

Konfigurasi Vercel mengarahkan `/toko/:slug` dan `/katalog` ke fungsi SEO, serta mengarahkan halaman aplikasi ke `index.html` sesuai aturan rewrite.

## Keamanan dan Perlindungan Data

- Kebijakan RLS membatasi akses baris data; skenario isolasi akses juga diperiksa oleh verifikasi lokal.
- Sejumlah fungsi database `SECURITY DEFINER` pada migrasi terkait menggunakan `search_path` eksplisit `public, pg_temp`.
- Penulisan yang terkait sanksi dan moderasi divalidasi di sisi database, bukan hanya mengandalkan kontrol tampilan.
- Bucket `report-evidence` dikonfigurasi privat. Bukti laporan dibuka melalui signed URL, bukan URL publik permanen.
- `src/lib/safeError.ts` memetakan kesalahan backend ke pesan yang aman dan ramah pengguna.
- Konten dinamis di-escape saat membentuk HTML, XML sitemap, dan JSON-LD.
- `safeBannerUrl` hanya menerima URL HTTPS yang lolos validasi sebelum digunakan sebagai banner.
- Webhook email memeriksa secret dengan perbandingan `constantTimeEqual`; isi email di-escape sebelum dirender sebagai HTML.
- Header Vercel mencakup `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, dan `Strict-Transport-Security`.
- Service worker melewatkan rute `/api/` dan `/toko/`; permintaan lintas origin—termasuk endpoint Supabase Auth dan Storage—tidak diintersep oleh cache service worker.

## Struktur Repositori

Frontend, fungsi serverless, dan migrasi database berada dalam satu repositori.

```text
TemuUsaha/
├── api/                         # 5 fungsi/API serverless
├── desain/                      # 22 aset rancangan antarmuka
├── public/                      # Aset web, ikon, manifest, dan video
│   └── video/
├── scripts/
│   └── verify_local.js           # Verifikasi lokal berbasis PGlite
├── src/
│   ├── assets/
│   ├── components/              # Komponen dan tampilan Vue
│   ├── composables/
│   ├── lib/
│   └── types/
├── supabase/
│   ├── legacy_migrations/
│   ├── migrations/              # 32 file migrasi
│   ├── tests/
│   ├── seed.sql
│   └── seed_demo.sql
├── package.json
├── vercel.json
└── vite.config.ts
```

Folder `src/` berisi 94 file dan `api/` berisi lima fungsi serverless. Migrasi aktif berada di `supabase/migrations/`; direktori `legacy_migrations/` disimpan terpisah.

## Menjalankan Secara Lokal

### Prasyarat

- Node.js dan npm.
- Proyek Supabase yang telah dikonfigurasi untuk menjalankan fitur yang membutuhkan backend.

### Instalasi dan konfigurasi

```bash
git clone [https://github.com/DieonAsahi/Temu-Usaha.git](https://github.com/DieonAsahi/Temu-Usaha.git)
cd Temu-Usaha
npm install
```

Salin `.env.example` menjadi `.env` (PowerShell: `Copy-Item .env.example .env`). Isi konfigurasi lokal sesuai proyek Supabase; jangan menaruh nilai rahasia server di frontend atau mengirimkannya ke repositori.

Nama variabel yang tercantum sebagai konfigurasi klien di `.env.example`:

| Variabel | Kegunaan |
|---|---|
| `SUPABASE_URL` | URL proyek Supabase |
| `SUPABASE_ANON_KEY` | Kunci publik/anon Supabase untuk klien |
| `GOOGLE_CLIENT_ID` | Client ID untuk alur Google Auth |

### Migrasi dan perintah

Terapkan file SQL di `supabase/migrations/` ke proyek Supabase sesuai urutan nama/timestamp dan dependensi migrasinya. Uji pada lingkungan pengembangan atau staging terlebih dahulu. `supabase/legacy_migrations/` bukan direktori migrasi aktif.

| Tujuan | Perintah |
|---|---|
| Menjalankan server pengembangan | `npm run dev` |
| Memeriksa tipe Vue/TypeScript | `npx vue-tsc --noEmit` |
| Membuat build produksi | `npm run build` |
| Menjalankan verifikasi lokal | `npm run test:local` |

Perintah typecheck dijalankan langsung melalui `npx`; `package.json` saat ini tidak mendefinisikan script bernama `typecheck`.

## Hasil Verifikasi Teknis

Pemeriksaan dijalankan pada sesi penyusunan README ini:

| Pemeriksaan | Hasil |
|---|---|
| `npx vue-tsc --noEmit` | Berhasil, tanpa diagnostik |
| `npm run build` | Berhasil |
| `npm run test:local` | Berhasil — 217 PASS, 0 FAIL |

Verifikasi lokal dan build tidak menggantikan pengujian integrasi pada proyek Supabase/Vercel yang akan digunakan untuk rilis.

## Deklarasi AI, Aset, dan Pustaka

AI digunakan sebagai asisten pengembangan dan penyusunan dokumentasi. Tim pengembang tetap bertanggung jawab untuk memahami, memeriksa, menguji, dan menyetujui seluruh kode serta memastikan perlindungan data pengguna sebelum verifikasi dan pengumpulan final.

Logo dan video pembuka yang disertakan merupakan aset proyek yang disediakan tim. Tim bertanggung jawab memastikan kepemilikan atau izin penggunaan aset tersebut. Proyek menggunakan pustaka open-source yang tercantum pada `package.json`, antara lain Vue, Supabase JavaScript client, Nodemailer, `qrcode-generator`, Vite, TypeScript, Tailwind CSS, PostCSS, dan PGlite.

## Tim Pengembang

- **Nama Tim:** Kata Fahri Mending Login
- **Instansi:** Universitas Harkat Negeri Tegal