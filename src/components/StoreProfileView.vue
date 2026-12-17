<template>
  <!-- Toko Publik sesuai Figma DESAIN FIKS (8:2477): banner 280px, logo 96px menumpang banner,
       kolom kiri 8 (identitas + aksi) dan kanan 4 (Informasi Toko, Bagikan Toko), daftar produk 8/4 lalu 4/4/4. -->
  <div class="pb-6 pt-2 lg:pt-6" :style="themeVars">
    <!-- Skeleton saat memuat toko -->
    <div v-if="loading && !store" class="animate-pulse space-y-6" aria-busy="true" aria-label="Memuat profil toko">
      <div class="h-[180px] rounded-card border border-line bg-[#E3EBE8] sm:h-[280px]" />
      <div class="grid gap-6 lg:grid-cols-12">
        <div class="lg:col-span-8">
          <div class="relative z-10 -mt-12 ml-6 h-24 w-24 rounded-full border-4 border-white bg-[#D7E0DD]" />
          <div class="mt-6 h-9 w-64 rounded-lg bg-[#D7E0DD]" />
          <div class="mt-3 h-4 w-48 rounded bg-[#E3EBE8]" />
          <div class="mt-6 flex gap-3">
            <div class="h-10 w-32 rounded-[10px] bg-[#D7E0DD]" />
            <div class="h-10 w-28 rounded-[10px] bg-[#E3EBE8]" />
          </div>
        </div>
        <div class="lg:col-span-4">
          <div class="rounded-card border border-line bg-white p-6 space-y-3">
            <div class="h-3 w-28 rounded bg-[#D7E0DD]" />
            <div class="h-4 w-full rounded bg-[#E3EBE8]" />
            <div class="h-4 w-3/4 rounded bg-[#E3EBE8]" />
            <div class="h-4 w-2/3 rounded bg-[#E3EBE8]" />
          </div>
        </div>
      </div>
    </div>

    <template v-else-if="store">
      <!-- 1. Banner -->
      <div class="relative h-[180px] overflow-hidden rounded-card border border-line bg-mint-tint sm:h-[280px]">
        <img
          v-if="safeBannerUrl(store.store_banner_url) && !bannerFailed"
          :src="safeBannerUrl(store.store_banner_url)!"
          :alt="`Banner ${storeName}`"
          class="h-full w-full object-cover"
          @error="bannerFailed = true"
        />
        <div v-else class="flex h-full w-full items-center justify-center bg-[var(--store-tint)]" aria-hidden="true">
          <UiIcon name="store" :size="64" class="text-[var(--store-accent)] opacity-20" />
        </div>
      </div>

      <!-- 2. Profil toko -->
      <section class="grid gap-6 lg:grid-cols-12" :aria-label="`Profil toko ${storeName}`">
        <div class="min-w-0 lg:col-span-8">
          <div class="relative z-10 -mt-12 ml-6 h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-surface-soft">
            <img v-if="store.foto && !logoFailed" :src="store.foto" :alt="`Logo ${storeName}`" class="h-full w-full object-cover" @error="logoFailed = true" />
            <span v-else class="flex h-full w-full items-center justify-center bg-brand text-2xl font-semibold text-white">{{ initials }}</span>
          </div>

          <h1 class="mt-6 text-[32px] font-semibold leading-10 text-ink sm:text-[40px] sm:leading-[48px]">{{ storeName }}</h1>
          <p class="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-ink-2">
            <span>{{ store.jenis_usaha || 'UMKM' }}</span>
            <span aria-hidden="true">·</span>
            <span class="inline-flex items-center gap-1"><UiIcon name="map-pin" :size="14" />{{ store.area_kota || 'Area belum diatur' }}</span>
          </p>
          <p v-if="store.bio_toko" class="mt-4 max-w-[640px] text-base text-ink-2">{{ store.bio_toko }}</p>

          <div class="mt-4 flex flex-wrap gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium" :class="store.email_terverifikasi ? 'text-brand' : 'text-ink-3'">
              <UiIcon :name="store.email_terverifikasi ? 'check' : 'mail'" :size="14" />{{ store.email_terverifikasi ? 'Email terverifikasi' : 'Email belum terverifikasi' }}
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium" :class="store.lokasi_terverifikasi ? 'text-brand' : 'text-ink-3'">
              <UiIcon :name="store.lokasi_terverifikasi ? 'check' : 'map-pin'" :size="14" />{{ store.lokasi_terverifikasi ? 'Lokasi terverifikasi' : 'Lokasi belum terverifikasi' }}
            </span>
          </div>

          <!-- Baris aksi: 24px di bawah, jarak 12px -->
          <div class="mt-6 flex flex-wrap gap-3">
            <a
              v-if="waLink"
              :href="waLink"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex h-11 items-center gap-2 rounded-control bg-[var(--store-accent)] px-4 text-sm font-semibold text-[var(--store-on-accent)] hover:opacity-90"
            >
              <UiIcon name="message-square" :size="16" />Chat via WhatsApp
            </a>
            <UiButton v-else variant="primary" @click="scrollToProducts">
              <template #icon><UiIcon name="layout-grid" :size="16" /></template>
              Lihat Produk
            </UiButton>
            <UiButton
              v-if="store.id !== currentUserId"
              variant="secondary"
              @click="$emit('report-target', 'profile', store.id, storeName)"
            >
              <template #icon><UiIcon name="shield" :size="16" /></template>
              Laporkan Toko
            </UiButton>
          </div>
        </div>

        <!-- Kanan: dua kartu putih bertumpuk -->
        <aside class="space-y-6 lg:col-span-4 lg:pt-6">
          <div class="rounded-card border border-line bg-white p-6">
            <p class="micro-label text-ink-3">Informasi toko</p>
            <dl class="mt-4 text-sm">
              <div v-for="(row, index) in infoRows" :key="row.term" :class="['flex items-center justify-between gap-4 py-2', index ? 'border-t border-line' : '']">
                <dt class="text-ink-2">{{ row.term }}</dt>
                <dd class="text-right font-medium text-ink">{{ row.detail }}</dd>
              </div>
            </dl>
          </div>

          <div class="rounded-card border border-line bg-white p-6">
            <p class="micro-label text-ink-3">Bagikan toko</p>
            <div class="mt-4 flex items-center gap-4">
              <div class="shrink-0 rounded-control border border-line bg-white p-2">
                <svg v-if="qrMatrix.length" :viewBox="`0 0 ${qrSize} ${qrSize}`" role="img" :aria-label="`Kode QR ${storeName}`" class="h-[78px] w-[78px]">
                  <rect :width="qrSize" :height="qrSize" fill="white" />
                  <rect v-for="cell in qrCells" :key="`${cell.x}-${cell.y}`" :x="cell.x + 2" :y="cell.y + 2" width="1" height="1" fill="#0F2A24" />
                </svg>
                <span v-else class="flex h-[78px] w-[78px] items-center justify-center text-center text-xs text-ink-3">QR tidak tersedia</span>
              </div>
              <div class="flex min-w-0 flex-1 flex-col gap-2">
                <UiButton variant="secondary" size="sm" block @click="copyStoreLink">{{ copied ? 'Tautan Tersalin' : 'Salin Tautan' }}</UiButton>
                <UiButton variant="secondary" size="sm" block :disabled="!qrMatrix.length" @click="downloadQr">Unduh QR</UiButton>
              </div>
            </div>
            <p class="mt-3 truncate text-xs text-ink-3" :title="storeLink">{{ storeLinkLabel }}</p>
          </div>
        </aside>
      </section>

      <!-- 3. Daftar produk (96px di bawah profil) -->
      <section ref="productsSection" class="mt-16 scroll-mt-28 lg:mt-24" aria-labelledby="store-products-title">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="store-products-title" class="text-[28px] font-semibold leading-9 text-ink">Produk {{ storeName }}</h2>
          <div class="relative w-full sm:w-[365px]">
            <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input v-model="searchQuery" type="search" :class="[inputClass, 'pl-9']" placeholder="Cari di toko ini" aria-label="Cari produk di toko ini" />
          </div>
        </div>

        <div v-if="visibleProducts.length" class="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-12">
          <div
            v-for="(prod, index) in visibleProducts"
            :key="prod.id"
            :class="index === 0 && showFeatured ? 'md:col-span-2 lg:col-span-8' : 'lg:col-span-4'"
          >
            <ShowcaseCard
              :product="prod"
              :featured="index === 0 && showFeatured"
              :current-user-id="currentUserId"
              @view-store="() => {}"
              @open-detail="(p) => $emit('open-product', p)"
              @contact-product="(product) => $emit('contact-product', product)"
              @report="(p) => $emit('report-target', 'product', p.id, p.judul_produk)"
            />
          </div>
        </div>
        <div v-else class="mt-6 rounded-card border border-line bg-white px-6 py-12 text-center">
          <p class="text-base font-semibold text-ink">{{ searchQuery ? 'Produk tidak ditemukan' : 'Belum ada produk' }}</p>
          <p class="mt-1 text-sm text-ink-2">{{ searchQuery ? 'Coba kata kunci lain.' : 'Toko ini belum memajang produk.' }}</p>
        </div>

        <div v-if="filteredProducts.length > visibleProducts.length" class="mt-8 flex justify-center">
          <UiButton variant="secondary" @click="pageSize += 6">Muat lebih banyak</UiButton>
        </div>
      </section>

      <!-- Pasokan usaha (bila toko juga menawarkan bahan) -->
      <section v-if="storeListings.length" class="mt-16" aria-labelledby="store-supply-title">
        <h2 id="store-supply-title" class="text-xl font-semibold text-ink">Pasokan usaha</h2>
        <div class="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <ListingCard
            v-for="listing in storeListings"
            :key="listing.id"
            :listing="listing"
            @click-detail="(l) => $emit('click-listing', l)"
          />
        </div>
      </section>
    </template>

    <!-- Toko tidak ditemukan -->
    <div v-else class="mx-auto mt-10 max-w-[480px] rounded-card border border-line bg-white p-8 text-center">
      <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="store" :size="24" /></span>
      <h1 class="mt-4 text-xl font-semibold text-ink">Toko tidak ditemukan</h1>
      <p class="mt-2 text-sm text-ink-2">Tautan "{{ slug }}" tidak terdaftar atau tokonya belum dibuka.</p>
      <UiButton class="mt-6" @click="$emit('back-home')">Kembali ke Beranda</UiButton>
    </div>

    <!-- 4. Footer: selalu hijau TemuUsaha -->
    <footer class="mt-24 border-t border-line pt-8">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" class="flex items-center gap-2.5" @click="$emit('back-home')">
          <span class="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white"><UiIcon name="shopping-basket" :size="16" /></span>
          <span class="text-base font-semibold text-ink">TemuUsaha</span>
        </button>
        <div class="flex flex-wrap gap-6 text-sm">
          <button type="button" class="font-medium text-brand hover:underline" @click="$emit('back-home')">Buka toko gratis</button>
          <button
            v-if="store && store.id !== currentUserId"
            type="button"
            class="text-ink-2 hover:text-danger"
            @click="$emit('report-target', 'profile', store.id, storeName)"
          >
            Laporkan toko
          </button>
        </div>
      </div>
      <p class="mt-6 text-sm text-ink-3">© {{ year }} TemuUsaha. Seluruh hak cipta dilindungi.</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { safeBannerUrl } from '../lib/storefront';
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import { setStoreSeoMeta } from '../composables/useAppRouter';
import { UserProfile, ShowcaseProduct, WasteListing } from '../types';
import ShowcaseCard from './ShowcaseCard.vue';
import UiButton from './ui/UiButton.vue';
import UiIcon from './ui/UiIcon.vue';
import { inputClass } from './ui/inputClass';
import ListingCard from './ListingCard.vue';
import { createQrMatrix } from '../lib/qrCode';
import { storeThemeVars } from '../lib/storeTheme';
import { normalizeWhatsAppNumber } from '../lib/whatsapp';
import { showToast } from '../composables/useToast';

const props = defineProps<{
  slug: string;
  store: UserProfile | null;
  loading?: boolean;
  storeProducts: ShowcaseProduct[];
  storeListings: WasteListing[];
  currentUserId?: string | null;
}>();

watch(
  () => props.store,
  (s) => {
    if (s) {
      setStoreSeoMeta({
        name: s.nama_toko_profesi || s.nama_tampilan || null,
        bio: s.bio_toko || null
      });
    } else {
      setStoreSeoMeta(null);
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  setStoreSeoMeta(null);
});

defineEmits<{
  (e: 'back-home'): void;
  (e: 'edit-store'): void;
  (e: 'edit-product', product: ShowcaseProduct): void;
  (e: 'click-listing', listing: WasteListing): void;
  (e: 'contact-product', product: ShowcaseProduct): void;
  (e: 'open-product', product: ShowcaseProduct): void;
  (e: 'report-target', type: 'product' | 'profile' | 'listing', id: string, name: string): void;
}>();

const themeVars = computed(() => storeThemeVars(props.store?.store_theme_color));
const waLink = computed(() => {
  if (!props.store?.show_wa_public) return '';
  const number = normalizeWhatsAppNumber(props.store.public_wa);
  return number ? `https://wa.me/${number}` : '';
});
const copied = ref(false);
const bannerFailed = ref(false);
const logoFailed = ref(false);
const searchQuery = ref('');
const pageSize = ref(5);
const productsSection = ref<HTMLElement | null>(null);
const year = new Date().getFullYear();

const storeName = computed(() => props.store?.nama_toko_profesi || props.store?.nama_tampilan || 'Toko');
const initials = computed(() => {
  const parts = storeName.value.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'TU';
});
const infoRows = computed(() => [
  { term: 'Area', detail: props.store?.area_kota || '-' },
  { term: 'Bergabung', detail: formatJoinedDate(props.store?.dibuat_pada) },
  { term: 'Produk', detail: `${props.storeProducts.length} barang` },
  { term: 'Transaksi selesai', detail: String(props.store?.jumlah_transaksi_selesai || 0) }
]);

/** Produk unggulan: yang punya lencana rekomendasi lebih dulu, lalu urutan asli. */
const filteredProducts = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();
  const list = query
    ? props.storeProducts.filter((p) => `${p.judul_produk} ${p.kategori_kreatif} ${p.deskripsi || ''}`.toLowerCase().includes(query))
    : props.storeProducts;
  return [...list].sort((a, b) => Number(Boolean(b.recommendation_badge)) - Number(Boolean(a.recommendation_badge)));
});
const visibleProducts = computed(() => filteredProducts.value.slice(0, pageSize.value));
const showFeatured = computed(() => !searchQuery.value.trim() && visibleProducts.value.length > 1);
const storeLink = computed(() => `${window.location.origin}/toko/${encodeURIComponent(props.slug)}`);
const qrMatrix = computed(() => {
  try {
    return createQrMatrix(storeLink.value);
  } catch {
    return [];
  }
});
const qrSize = computed(() => (qrMatrix.value.length || 37) + 4);
const storeLinkLabel = computed(() => storeLink.value.replace(/^https?:\/\//, ''));
const qrCells = computed(() => qrMatrix.value.flatMap((row, y) => row.flatMap((dark, x) => dark ? [{ x, y }] : [])));

function scrollToProducts() {
  productsSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Unduh QR sebagai PNG 1024px (tepi putih 2 modul) agar mudah dicetak. */
function downloadQr() {
  const matrix = qrMatrix.value;
  if (!matrix.length) return;
  const modules = matrix.length + 4;
  const scale = Math.floor(1024 / modules);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = modules * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0F2A24';
  matrix.forEach((row, y) => row.forEach((dark, x) => { if (dark) ctx.fillRect((x + 2) * scale, (y + 2) * scale, scale, scale); }));
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `qr-toko-${props.slug || 'temuusaha'}.png`;
  link.click();
  showToast('QR toko diunduh.', 'success');
}

function formatJoinedDate(isoString?: string): string {
  if (!isoString) return '2026';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
  } catch {
    return '2026';
  }
}

async function copyStoreLink() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(storeLink.value);
    } else {
      const input = document.createElement('textarea');
      input.value = storeLink.value;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      const succeeded = document.execCommand('copy');
      input.remove();
      if (!succeeded) throw new Error('Browser menolak penyalinan tautan.');
    }
    copied.value = true;
    showToast('Tautan toko berhasil disalin.', 'success');
    window.setTimeout(() => { copied.value = false; }, 2500);
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Tautan gagal disalin.', 'error');
  }
}

</script>
