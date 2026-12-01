# TemuUsaha

TemuUsaha membantu UMKM menemukan pasokan bahan baku lokal, bekerja sama dalam pengangkutan, dan memperluas pasar melalui etalase produk serta katalog toko.

## Fitur

- Direktori usaha di `/umkm` dan pencarian pasokan di beranda.
- Etalase produk dengan pemesanan WhatsApp tanpa harus masuk.
- Katalog publik di `/toko/:slug`.
- Patungan angkut, kalkulator HPP, edukasi, dan ringkasan aktivitas.
- Panel pengelolaan di `/admin`.
- Autentikasi Google dan kode verifikasi email melalui Supabase; mode demo untuk uji coba.

## Menjalankan proyek

```bash
npm install
npm run dev
```

Server lokal berjalan di `http://localhost:5173`. Salin `.env.example` menjadi `.env.local` untuk mengatur mode demo atau kredensial Supabase.

## Panduan produksi

Ikuti [SETUP_PRODUKSI.md](./SETUP_PRODUKSI.md) untuk menyiapkan database, Storage, autentikasi Google, SMTP, variabel lingkungan, dan smoke test sebelum rilis.

## Pemeriksaan

```bash
npx vue-tsc --noEmit
npm run build
npm run test:local
```
