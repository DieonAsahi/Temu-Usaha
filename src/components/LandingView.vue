<template>
  <!-- Landing Page (Belum Login) sesuai Figma (8:2): hero 7/5, bento fitur, cara kerja, trust, CTA penutup, footer. -->
  <div class="mx-auto w-full min-w-0 max-w-content px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-16">
    <!-- 1. Hero -->
    <section class="grid items-start gap-10 lg:grid-cols-12 lg:gap-6">
      <div class="lg:col-span-7">
        <p class="micro-label text-ink-3">Platform belanja bareng untuk UMKM</p>
        <h1 class="mt-4 text-[40px] font-semibold leading-[48px] tracking-[-0.02em] text-ink sm:text-[56px] sm:leading-[64px]">
          Belanja bahan bareng.<br />Usaha tumbuh bareng.
        </h1>
        <p class="mt-5 max-w-[560px] text-base text-ink-2">
          Patungan bahan baku dengan UMKM sekitarmu, hitung HPP dan harga jual dengan rapi, lalu jualan lewat toko publik gratis.
        </p>
        <div class="mt-8 flex flex-wrap gap-4">
          <UiButton @click="$emit('register')">Daftar Gratis</UiButton>
          <UiButton variant="secondary" @click="$emit('catalog')">Lihat Katalog</UiButton>
        </div>
        <ul class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-2">
          <li v-for="point in heroPoints" :key="point" class="inline-flex items-center gap-1.5"><UiIcon name="check" :size="16" class="text-brand" />{{ point }}</li>
        </ul>
      </div>

      <article class="rounded-card border border-line bg-white p-6 lg:col-span-5" aria-label="Contoh cek hemat patungan">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="micro-label text-ink-3">Cek hemat patungan</p>
            <h2 class="mt-1 text-xl font-semibold leading-7 text-ink">Smart Cost Check</h2>
          </div>
          <span class="shrink-0 rounded-full bg-spark px-3 py-1 text-xs font-semibold text-ink">Hemat Rp15.000</span>
        </div>
        <div class="mt-5 overflow-hidden rounded-control border border-line">
          <table class="w-full text-left text-sm">
            <thead class="bg-surface-soft text-ink-2">
              <tr><th scope="col" class="px-4 py-2 font-medium">Barang</th><th scope="col" class="px-4 py-2 text-right font-medium">Porsi</th><th scope="col" class="px-4 py-2 text-right font-medium">Bayar</th></tr>
            </thead>
            <tbody class="divide-y divide-line">
              <tr v-for="row in costRows" :key="row.item">
                <td class="px-4 py-3 text-ink">{{ row.item }}</td>
                <td class="px-4 py-3 text-right text-ink-2">{{ row.qty }}</td>
                <td class="px-4 py-3 text-right font-medium text-brand">{{ row.pay }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="mt-4 flex items-start gap-2 rounded-control bg-mint-tint px-4 py-3 text-sm text-brand">
          <UiIcon name="check" :size="16" class="mt-0.5 shrink-0" />
          Lebih hemat Rp15.000 dibanding beli eceran, sudah termasuk bagian ongkir.
        </p>
      </article>
    </section>

    <!-- 2. Fitur (bento) -->
    <section id="fitur" class="mt-24 scroll-mt-28" aria-labelledby="fitur-title">
      <p class="micro-label text-ink-3">Fitur</p>
      <h2 id="fitur-title" class="mt-2 max-w-[640px] text-[28px] font-semibold leading-9 text-ink sm:text-[40px] sm:leading-[48px]">Satu tempat untuk belanja, hitung, dan berjualan</h2>

      <div class="mt-10 grid gap-6 lg:grid-cols-12">
        <article class="rounded-card border border-line bg-white p-8 lg:col-span-7">
          <span class="flex h-10 w-10 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="users" :size="20" /></span>
          <h3 class="mt-5 text-xl font-semibold leading-7 text-ink">Belanja Bareng</h3>
          <p class="mt-2 text-sm text-ink-2">Gabung komunitas, isi porsimu, dan bagi ongkir secara adil. Harga grosir jadi terjangkau untuk usaha kecil.</p>
          <div class="mt-6 rounded-control bg-surface-soft p-4">
            <div class="flex items-center justify-between text-sm">
              <span class="text-ink">Paket tepung terigu · 8 dari 10 kg</span>
              <span class="rounded-full bg-mint-tint px-2.5 py-0.5 text-xs font-medium text-brand">Sisa 2 kg</span>
            </div>
            <div class="mt-3 h-2 overflow-hidden rounded-full bg-white"><div class="h-full w-4/5 rounded-full bg-mint" /></div>
          </div>
        </article>

        <article class="flex flex-col rounded-card bg-brand p-8 text-white lg:col-span-5">
          <p class="micro-label text-mint">HPP bahan per unit</p>
          <p class="mt-3 text-[40px] font-semibold leading-[48px]">Rp1.100</p>
          <p class="mt-2 text-sm text-mint-tint">Rp33.000 untuk 30 porsi. Saran harga jual margin 30%: Rp1.600</p>
          <div class="mt-auto border-t border-white/20 pt-6">
            <h3 class="text-xl font-semibold leading-7">Buku Kas &amp; HPP</h3>
            <p class="mt-2 text-sm text-mint-tint">Catat belanja bahan baku dan hitung harga pokok per unit otomatis.</p>
          </div>
        </article>

        <article class="flex flex-col rounded-card border border-line bg-white p-8 lg:col-span-5">
          <span class="flex h-10 w-10 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="layout-grid" :size="20" /></span>
          <h3 class="mt-5 text-xl font-semibold leading-7 text-ink">Katalog UMKM</h3>
          <p class="mt-2 text-sm text-ink-2">Cari bahan baku, kemasan, dan produk di sekitarmu.</p>
          <div class="mt-auto pt-6">
            <div class="flex h-10 items-center gap-2 rounded-control border border-line bg-surface-soft px-3 text-sm text-ink-3">
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path stroke-linecap="round" d="m20 20-4-4" /></svg>
              Cari tepung, kemasan, kopi
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              <span v-for="chip in ['Bahan baku', 'Kemasan', 'Kuliner', 'Kerajinan']" :key="chip" class="rounded-full bg-mint-tint px-2.5 py-0.5 text-xs font-medium text-brand">{{ chip }}</span>
            </div>
          </div>
        </article>

        <article class="rounded-card border border-line bg-white p-8 lg:col-span-7">
          <span class="flex h-10 w-10 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="store" :size="20" /></span>
          <h3 class="mt-5 text-xl font-semibold leading-7 text-ink">Toko Publik Gratis</h3>
          <p class="mt-2 text-sm text-ink-2">Halaman toko dengan tautan sendiri dan kode QR. Pembeli bisa menemukanmu lewat Google.</p>
          <div class="mt-6 rounded-control border border-line bg-surface-soft p-3">
            <div class="flex h-9 items-center rounded-control border border-line bg-white px-3 text-sm text-ink-2">temuusaha.id/toko/kopi-bu-sari</div>
            <div class="mt-3 flex items-center gap-3 rounded-control bg-white p-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="store" :size="18" /></span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-ink">Kopi Bu Sari</p>
                <p class="truncate text-xs text-ink-2">Semarang Tengah · 12 barang</p>
              </div>
              <span class="flex h-9 w-9 items-center justify-center rounded-control border border-line text-ink-2" aria-hidden="true">
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4" /></svg>
              </span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 3. Cara kerja -->
    <section id="cara-kerja" class="mt-24 grid scroll-mt-28 gap-10 lg:grid-cols-12 lg:gap-6" aria-labelledby="cara-title">
      <div class="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
        <p class="micro-label text-ink-3">Cara kerja</p>
        <h2 id="cara-title" class="mt-2 text-[28px] font-semibold leading-9 text-ink">Dari cari bahan sampai tahu untung</h2>
        <p class="mt-3 text-sm text-ink-2">Empat langkah yang menyambung belanja bersama dengan hitungan usahamu.</p>
        <UiButton class="mt-6" variant="secondary" @click="$emit('register')">Mulai Sekarang</UiButton>
      </div>
      <ol class="divide-y divide-line border-y border-line lg:col-span-8">
        <li v-for="(step, index) in steps" :key="step.title" class="flex items-start gap-6 py-6">
          <span class="text-xl font-semibold text-brand">{{ String(index + 1).padStart(2, '0') }}</span>
          <div class="min-w-0 flex-1">
            <h3 class="text-base font-semibold text-ink">{{ step.title }}</h3>
            <p class="mt-1 text-sm text-ink-2">{{ step.text }}</p>
          </div>
          <UiIcon :name="step.icon" :size="20" class="shrink-0 text-teal" />
        </li>
      </ol>
    </section>

    <!-- 4. Trust -->
    <section class="mt-24 grid gap-6 lg:grid-cols-12" aria-labelledby="trust-title">
      <div class="flex flex-col rounded-card bg-mint-tint p-8 lg:col-span-5">
        <h2 id="trust-title" class="text-[28px] font-semibold leading-9 text-ink">Transparan sejak awal, supaya semua anggota percaya.</h2>
        <p class="mt-auto pt-10 text-sm text-ink-2">Setiap anggota memakai identitas usaha asli dan semua angka pembagian terbuka di grup.</p>
      </div>
      <ul class="space-y-4 lg:col-span-7">
        <li v-for="item in trustItems" :key="item.title" class="flex items-start gap-4 rounded-card border border-line bg-white p-6">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon :name="item.icon" :size="18" /></span>
          <div>
            <h3 class="text-base font-semibold text-ink">{{ item.title }}</h3>
            <p class="mt-1 text-sm text-ink-2">{{ item.text }}</p>
          </div>
        </li>
      </ul>
    </section>

    <!-- 5. CTA penutup -->
    <section class="mt-24 flex flex-col gap-6 rounded-card bg-mint-tint px-8 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-12">
      <div>
        <h2 class="text-[28px] font-semibold leading-9 text-ink sm:text-[40px] sm:leading-[48px]">Siap belanja bahan lebih hemat?</h2>
        <p class="mt-2 text-sm text-ink-2">Gratis selamanya. Tanpa komisi transaksi.</p>
      </div>
      <div class="flex shrink-0 gap-4">
        <UiButton @click="$emit('register')">Daftar Gratis</UiButton>
        <UiButton variant="secondary" @click="$emit('login')">Masuk</UiButton>
      </div>
    </section>

    <!-- 6. Footer -->
    <footer class="mt-24 border-t border-line pt-10">
      <div class="grid gap-10 md:grid-cols-12">
        <div class="md:col-span-6">
          <div class="flex items-center gap-2.5">
            <span class="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white"><UiIcon name="shopping-basket" :size="18" /></span>
            <span class="text-base font-semibold text-ink">TemuUsaha</span>
          </div>
          <p class="mt-3 max-w-[320px] text-sm text-ink-2">Belanja bersama, tumbuh bersama. Platform kolaborasi pengadaan untuk UMKM.</p>
        </div>
        <nav v-for="column in footerColumns" :key="column.title" class="md:col-span-2" :aria-label="column.title">
          <p class="micro-label text-ink-3">{{ column.title }}</p>
          <ul class="mt-3 space-y-2">
            <li v-for="link in column.links" :key="link.label">
              <button type="button" class="text-sm text-ink-2 hover:text-brand" @click="link.action()">{{ link.label }}</button>
            </li>
          </ul>
        </nav>
      </div>
      <p class="mt-10 border-t border-line pt-6 text-sm text-ink-3">© {{ year }} TemuUsaha. Dibuat di Semarang.</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import UiButton from './ui/UiButton.vue';
import UiIcon from './ui/UiIcon.vue';

const emit = defineEmits<{
  (e: 'register'): void;
  (e: 'login'): void;
  (e: 'catalog'): void;
  (e: 'help'): void;
}>();

const year = new Date().getFullYear();

const heroPoints = ['Gratis tanpa komisi', 'Lokasi tepat dikaburkan', 'Chat teks di aplikasi'];

const costRows = [
  { item: 'Tepung terigu', qty: '10 kg', pay: 'Rp125.000' },
  { item: 'Gula pasir', qty: '5 kg', pay: 'Rp79.000' },
  { item: 'Kardus kue', qty: '100 pcs', pay: 'Rp180.000' }
];

const steps = [
  { title: 'Cari dan bandingkan', text: 'Temukan bahan di katalog dan bandingkan harga satuan dengan harga grosir.', icon: 'layout-grid' },
  { title: 'Kumpulkan porsi dan ongkir', text: 'Anggota komunitas mengisi porsi. Ongkir dibagi otomatis sesuai metode yang dipilih.', icon: 'users' },
  { title: 'Kunci dan negosiasi bersama', text: 'Ketua mengunci paket lalu bernegosiasi dengan penjual di ruang chat sementara.', icon: 'message-square' },
  { title: 'Catat ke Buku Kas', text: 'Satu klik mencatat harga efektif per satuan, lalu HPP dan harga jual dihitung.', icon: 'book-open' }
];

const trustItems = [
  { title: 'Chat murni teks, tanpa spam', text: 'Tanpa foto, voice note, atau lampiran. Nomor WhatsApp hanya dibagikan jika kamu memilih.', icon: 'message-square' },
  { title: 'Komitmen anggota tercatat', text: 'Hanya anggota yang menekan Setuju & Siap Bayar yang masuk rekap pesanan.', icon: 'shield' },
  { title: 'Rekap pembagian terbuka', text: 'Porsi, harga, dan bagian ongkir setiap anggota bisa dilihat semua anggota grup.', icon: 'file-text' }
];

const footerColumns = [
  {
    title: 'Produk',
    links: [
      { label: 'Katalog', action: () => emit('catalog') },
      { label: 'Komunitas', action: () => emit('login') },
      { label: 'Buku Kas', action: () => emit('login') }
    ]
  },
  {
    title: 'Bantuan',
    links: [
      { label: 'Cara Kerja', action: () => document.getElementById('cara-kerja')?.scrollIntoView({ behavior: 'smooth' }) },
      { label: 'Bantuan & Privasi', action: () => emit('help') },
      { label: 'Laporkan Konten', action: () => emit('help') }
    ]
  },
  {
    title: 'Akun',
    links: [
      { label: 'Masuk', action: () => emit('login') },
      { label: 'Daftar Gratis', action: () => emit('register') }
    ]
  }
];
</script>
