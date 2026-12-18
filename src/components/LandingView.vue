<template>
  <!-- Landing Page (Belum Login) sesuai Figma (8:2): hero 7/5, bento fitur, cara kerja, trust, CTA penutup, footer. -->
  <div class="mx-auto w-full min-w-0 max-w-content px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-16">
    <!-- 1. Hero -->
    <section class="grid items-start gap-10 lg:grid-cols-12 lg:gap-6">
      <div class="lg:col-span-7">
        <p class="hero-stagger micro-label text-ink-3" style="--delay: 0ms">PLATFORM PENGADAAN BERSAMA</p>
        <h1 class="hero-stagger mt-4 text-[40px] font-semibold leading-[48px] tracking-[-0.02em] text-ink sm:text-[56px] sm:leading-[64px]" style="--delay: 80ms">
          <span class="sr-only">TemuUsaha (Temu Usaha) — </span>Belanja bahan bareng.<br />Usaha tumbuh bareng.
        </h1>
        <p class="hero-stagger mt-5 max-w-[560px] text-base text-ink-2" style="--delay: 160ms">
          Gabungkan belanja bahan baku dengan UMKM lain, cek apakah patungan benar-benar lebih hemat, bagi ongkir secara adil, lalu catat otomatis ke Buku Kas dan HPP.
        </p>
        <div class="hero-stagger mt-8 flex flex-wrap gap-4" style="--delay: 240ms">
          <UiButton @click="$emit('register')">Daftar Gratis</UiButton>
          <UiButton variant="secondary" @click="$emit('catalog')">Lihat Katalog</UiButton>
        </div>
        <ul class="hero-stagger mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-2" style="--delay: 320ms">
          <li v-for="point in heroPoints" :key="point" class="inline-flex items-center gap-1.5"><UiIcon name="check" :size="16" class="text-brand" />{{ point }}</li>
        </ul>
      </div>

      <article class="hero-stagger rounded-card border border-line bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md lg:col-span-5" style="--delay: 180ms" aria-label="Contoh cek hemat patungan">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="micro-label text-ink-3">PATUNGAN TEPUNG TERIGU 10 KG</p>
            <h2 class="mt-1 text-xl font-semibold leading-7 text-ink">Smart Cost Check</h2>
          </div>
          <span class="shrink-0 rounded-full bg-spark px-3 py-1 text-xs font-semibold text-ink">Hemat Rp15.000</span>
        </div>
        <div class="mt-5 overflow-hidden rounded-control border border-line">
          <table class="w-full text-left text-sm">
            <thead class="bg-surface-soft text-ink-2">
              <tr><th scope="col" class="px-4 py-2 font-medium">Anggota</th><th scope="col" class="px-4 py-2 text-right font-medium">Porsi</th><th scope="col" class="px-4 py-2 text-right font-medium">Total Bayar</th></tr>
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
          Total grup Rp165.000 (sudah termasuk ongkir Rp20.000)
        </p>
      </article>
    </section>

    <!-- 1b. Bar statistik 4 kolom -->
    <section class="mt-12 rounded-card border border-line bg-white p-6 sm:p-8" aria-label="Statistik platform">
      <div class="grid grid-cols-2 gap-6 lg:grid-cols-4">
        <div v-for="stat in stats" :key="stat.label" class="flex flex-col gap-1">
          <UiIcon :name="stat.icon" :size="20" class="text-teal" />
          <p class="mt-2 text-[28px] font-semibold leading-9 text-ink sm:text-[32px]">{{ stat.value }}</p>
          <p class="text-sm text-ink-2">{{ stat.label }}</p>
        </div>
      </div>
    </section>

    <!-- 2. Fitur (bento) -->
    <section id="fitur" class="mt-24 scroll-mt-28" aria-labelledby="fitur-title">
      <p class="micro-label text-ink-3">Fitur</p>
      <h2 id="fitur-title" class="mt-2 max-w-[640px] text-[28px] font-semibold leading-9 text-ink sm:text-[40px] sm:leading-[48px]">Satu tempat untuk belanja, hitung, dan berjualan</h2>

      <div class="mt-10 grid gap-6 max-md:min-w-0 max-md:w-full max-md:max-w-full lg:grid-cols-12">
        <article v-reveal="240" class="rounded-card border border-line bg-white p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-md max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5 lg:col-span-7">
          <span class="flex h-10 w-10 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="users" :size="20" /></span>
          <h3 class="mt-5 text-xl font-semibold leading-7 text-ink">Belanja Bareng</h3>
          <p class="mt-2 text-sm text-ink-2">Gabung komunitas, isi porsimu, dan bagi ongkir secara adil. Harga grosir jadi terjangkau untuk usaha kecil.</p>
          <div class="mt-6 rounded-control bg-surface-soft p-4">
            <div class="flex items-center justify-between gap-2 text-sm">
              <span class="min-w-0 text-ink">Paket tepung terigu · 8 dari 10 kg</span>
              <span class="rounded-full bg-mint-tint px-2.5 py-0.5 text-xs font-medium text-brand max-md:shrink-0 max-md:whitespace-nowrap">Sisa 2 kg</span>
            </div>
            <div class="mt-3 h-2 overflow-hidden rounded-full bg-white"><div class="h-full w-4/5 rounded-full bg-mint" /></div>
          </div>
        </article>

        <article v-reveal="80" class="flex flex-col rounded-card bg-brand p-8 text-white transition-all duration-300 hover:-translate-y-1 hover:shadow-md max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5 lg:col-span-5">
          <p class="micro-label text-mint">HPP bahan per unit</p>
          <p class="mt-3 text-[40px] font-semibold leading-[48px]">Rp1.100</p>
          <p class="mt-2 text-sm text-mint-tint">Rp33.000 untuk 30 porsi. Saran harga jual margin 30%: Rp1.600</p>
          <div class="mt-auto border-t border-white/20 pt-6">
            <h3 class="text-xl font-semibold leading-7">Buku Kas &amp; HPP</h3>
            <p class="mt-2 text-sm text-mint-tint">Catat belanja bahan baku dan hitung harga pokok per unit otomatis.</p>
          </div>
        </article>

        <article v-reveal="160" class="flex flex-col rounded-card border border-line bg-white p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-md max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5 lg:col-span-5">
          <span class="flex h-10 w-10 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="layout-grid" :size="20" /></span>
          <h3 class="mt-5 text-xl font-semibold leading-7 text-ink">Katalog UMKM</h3>
          <p class="mt-2 text-sm text-ink-2">Cari bahan baku, kemasan, dan produk di sekitarmu.</p>
          <div class="mt-5">
            <div class="flex h-10 items-center gap-2 rounded-control border border-line bg-surface-soft px-3 text-sm text-ink-3 max-md:w-full max-md:min-w-0">
              <svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path stroke-linecap="round" d="m20 20-4-4" /></svg>
              <span class="truncate">Cari tepung, kardus, atau toko</span>
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              <span v-for="chip in ['Bahan Baku', 'Kemasan', 'Kuliner', 'Kerajinan']" :key="chip" class="rounded-full bg-mint-tint px-2.5 py-0.5 text-xs font-medium text-brand">{{ chip }}</span>
            </div>
          </div>
          <div class="mt-auto grid grid-cols-4 gap-2.5 pt-5 max-md:grid max-md:grid-cols-4 max-md:gap-2">
            <img src="/5%2C%20Row%202_%205/Tepung%20terigu.png" alt="Tepung terigu" class="aspect-square w-full rounded-xl border border-[#D7E0DD]/60 object-cover max-md:h-auto max-md:w-full max-md:aspect-square max-md:min-w-0" loading="lazy" />
            <img src="/5%2C%20Row%202_%205/Gula%20pasir.png" alt="Gula pasir" class="aspect-square w-full rounded-xl border border-[#D7E0DD]/60 object-cover max-md:h-auto max-md:w-full max-md:aspect-square max-md:min-w-0" loading="lazy" />
            <img src="/5%2C%20Row%202_%205/Biji%20kopi.png" alt="Biji kopi" class="aspect-square w-full rounded-xl border border-[#D7E0DD]/60 object-cover max-md:h-auto max-md:w-full max-md:aspect-square max-md:min-w-0" loading="lazy" />
            <img src="/5%2C%20Row%202_%205/Biji%20kopi-1.png" alt="Karung biji kopi" class="aspect-square w-full rounded-xl border border-[#D7E0DD]/60 object-cover max-md:h-auto max-md:w-full max-md:aspect-square max-md:min-w-0" loading="lazy" />
          </div>
        </article>

        <article v-reveal="240" class="rounded-card border border-line bg-white p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-md max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5 lg:col-span-7">
          <span class="flex h-10 w-10 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="store" :size="20" /></span>
          <h3 class="mt-5 text-xl font-semibold leading-7 text-ink">Toko Publik Gratis</h3>
          <p class="mt-2 text-sm text-ink-2">Halaman toko dengan tautan sendiri dan kode QR. Pembeli bisa menemukanmu lewat Google.</p>
          <div class="mt-6 rounded-control border border-line bg-surface-soft p-3">
            <div class="flex h-9 items-center rounded-control border border-line bg-white px-3 text-sm text-ink-2 max-md:min-w-0 max-md:truncate max-md:text-xs">temuusaha.id/toko/kopi-bu-sari</div>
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
    <section v-reveal="0" class="relative mt-24 grid items-end gap-8 overflow-hidden rounded-card bg-brand px-8 pt-10 pb-0 text-white lg:grid-cols-12 lg:px-12 lg:pt-12 lg:pb-0">
      <!-- Dekorasi dua garis busur lingkaran tipis halus di kanan atas -->
      <svg class="pointer-events-none absolute -top-10 -right-10 h-64 w-64 text-white/12 lg:h-80 lg:w-80" viewBox="0 0 320 320" fill="none" aria-hidden="true">
        <circle cx="240" cy="80" r="130" stroke="rgba(255,255,255,0.12)" stroke-width="1.5" />
        <circle cx="240" cy="80" r="185" stroke="rgba(255,255,255,0.10)" stroke-width="1.5" />
      </svg>

      <div class="relative z-10 pb-8 lg:col-span-6 lg:pb-12">
        <h2 class="text-[28px] font-semibold leading-9 sm:text-[40px] sm:leading-[48px]">Siap belanja bahan lebih hemat?</h2>
        <p class="mt-3 text-sm text-mint-tint">Gabung gratis, tanpa komisi transaksi.</p>
        <div class="mt-6 flex flex-wrap gap-3 max-md:mb-6 max-md:grid max-md:w-full max-md:grid-cols-2 max-md:gap-2.5">
          <button type="button" class="inline-flex h-[44px] items-center rounded-[10px] bg-white px-7 text-sm font-semibold text-[#065F46] transition hover:bg-mint-tint" @click="$emit('register')">Daftar Gratis</button>
          <button type="button" class="inline-flex h-[44px] items-center rounded-[10px] border border-white/35 px-7 text-sm font-semibold text-white transition hover:bg-white/10" @click="$emit('login')">Masuk</button>
        </div>
      </div>

      <div class="relative z-10 flex items-end justify-center self-end pb-0 lg:col-span-6 lg:justify-end">
        <!-- Bentuk oval/lengkungan lembut putih-kebiruan di belakang karakter -->
        <div class="pointer-events-none absolute bottom-0 left-1/2 h-[210px] w-[300px] -translate-x-1/2 rounded-t-[150px] bg-[#E3F1EC]/90 lg:left-auto lg:right-4 lg:translate-x-0 lg:h-[235px] lg:w-[340px]" aria-hidden="true"></div>
        <img src="/Kolaborasi_Ceria_di_Pasar_UMKM.png" alt="Kolaborasi UMKM TemuUsaha" class="landing-float relative z-10 block max-h-[260px] w-auto align-bottom object-contain max-md:h-auto max-md:max-h-none max-md:w-full max-md:max-w-full" />
      </div>
    </section>

    <!-- 6. Footer -->
    <footer class="mt-24 border-t border-[#D7E0DD] pt-10">
      <div class="grid gap-10 md:grid-cols-12">
        <div class="md:col-span-6">
          <div class="flex items-center gap-2.5">
            <img src="/Logo TemuUsaha.png" alt="Logo TemuUsaha" class="h-10 w-auto shrink-0 object-contain max-md:-my-3 max-md:h-16" />
            <p class="text-xl font-bold tracking-tight max-md:hidden">
              <span class="text-[#111827]">Temu</span><span class="text-[#065F46]">Usaha</span>
            </p>
          </div>
          <p class="mt-3 max-w-[320px] text-sm text-[#4B5563]">Belanja Bersama. Tumbuh Bersama.</p>
        </div>
        <nav v-for="column in footerColumns" :key="column.title" class="md:col-span-2" :aria-label="column.title">
          <p class="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">{{ column.title }}</p>
          <ul class="mt-3 space-y-2">
            <li v-for="link in column.links" :key="link.label">
              <button type="button" class="text-sm text-[#1F2937] transition hover:text-[#065F46]" @click="link.action()">{{ link.label }}</button>
            </li>
          </ul>
        </nav>
      </div>
      <p class="mt-10 border-t border-[#D7E0DD] pt-6 text-xs text-[#6B7280]">© {{ year }} TemuUsaha. Dibuat di Semarang.</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import UiButton from './ui/UiButton.vue';
import UiIcon from './ui/UiIcon.vue';

const emit = defineEmits<{
  (e: 'register'): void;
  (e: 'login'): void;
  (e: 'catalog'): void;
  (e: 'help'): void;
}>();

const vReveal = {
  mounted(el: HTMLElement, binding: { value?: number }) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const delay = binding.value ?? 0;
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = `opacity 650ms ease-out ${delay}ms, transform 650ms ease-out ${delay}ms`;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
            observer.unobserve(el);
          }
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
  }
};

const year = new Date().getFullYear();

const heroPoints = ['Gratis tanpa komisi', 'Chat transparan, nama asli', 'Halaman toko gratis'];

const statsLoading = ref(true);
const landingStats = ref<{
  umkm_count: number;
  community_count: number;
  product_count: number;
  completed_order_count: number;
} | null>(null);

function formatStat(val: number | undefined): string {
  if (statsLoading.value) return '...';
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  return val.toLocaleString('id-ID');
}

const stats = computed(() => [
  { value: formatStat(landingStats.value?.umkm_count), label: 'UMKM bergabung', icon: 'users' },
  { value: formatStat(landingStats.value?.community_count), label: 'komunitas aktif', icon: 'users' },
  { value: formatStat(landingStats.value?.product_count), label: 'barang di katalog', icon: 'package' },
  { value: formatStat(landingStats.value?.completed_order_count), label: 'pesanan selesai', icon: 'check-circle' }
]);

onMounted(async () => {
  if (!isSupabaseConfigured || !supabase) {
    statsLoading.value = false;
    return;
  }
  try {
    const { data, error } = await supabase.rpc('get_public_landing_stats');
    if (!error && data && typeof data === 'object') {
      const row = data as Record<string, unknown>;
      landingStats.value = {
        umkm_count: Number(row.umkm_count ?? 0),
        community_count: Number(row.community_count ?? 0),
        product_count: Number(row.product_count ?? 0),
        completed_order_count: Number(row.completed_order_count ?? 0)
      };
    }
  } catch {
    landingStats.value = null;
  } finally {
    statsLoading.value = false;
  }
});

const costRows = [
  { item: 'Kopi Bu Sari', qty: '1 kg', pay: 'Rp16.500' },
  { item: 'Roti Pak Dwi', qty: '2 kg', pay: 'Rp33.000' },
  { item: 'Batik Kencana', qty: '7 kg', pay: 'Rp115.500' }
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

<style scoped>
@keyframes heroFadeUp {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes landingFloat {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-6px);
  }
}

.hero-stagger {
  opacity: 0;
  animation: heroFadeUp 650ms ease-out var(--delay, 0ms) forwards;
}

.landing-float {
  animation: landingFloat 5s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .hero-stagger {
    opacity: 1;
    animation: none;
  }
  .landing-float {
    animation: none;
  }
}
</style>
