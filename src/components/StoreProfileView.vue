<template>
<<<<<<< HEAD
  <!-- Toko Publik sesuai Figma DESAIN FIKS (8:2477): banner 280px, logo 96px menumpang banner,
       kolom kiri 8 (identitas + aksi) dan kanan 4 (Informasi Toko, Bagikan Toko), daftar produk 8/4 lalu 4/4/4. -->
  <div class="pb-6 pt-2 lg:pt-6" :style="themeVars">
    <template v-if="store">
      <!-- 1. Banner -->
      <div class="relative h-[180px] overflow-hidden rounded-card border border-line bg-mint-tint sm:h-[280px]">
        <img
          v-if="store.store_banner_url && !bannerFailed"
          :src="store.store_banner_url"
          :alt="`Banner ${storeName}`"
          class="h-full w-full object-cover"
          @error="bannerFailed = true"
        />
        <div v-else class="flex h-full w-full items-center justify-center bg-[var(--store-tint)]" aria-hidden="true">
          <UiIcon name="store" :size="64" class="text-[var(--store-accent)] opacity-20" />
=======
  <div class="space-y-6 pb-16">
    <!-- Tombol Kembali & Bagikan -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        @click="$emit('back-home')"
        class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-emerald-700 bg-white border border-slate-200 px-3 py-2 rounded-xl transition min-h-[44px]"
      >
        <span>←</span>
        <span>Kembali ke Katalog</span>
      </button>
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-if="store"
          type="button"
          @click="isQrOpen = true"
          class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
        >
          QR Code Toko
        </button>

        <!-- Salin Link Toko -->
        <button
          type="button"
          @click="copyStoreLink"
          class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 px-3.5 py-2 rounded-xl transition min-h-[44px]"
        >
          <span>{{ copied ? 'Tautan Tersalin!' : 'Salin Tautan' }}</span>
        </button>
      </div>
    </div>

    <!-- Banner Profil Toko UMKM -->
    <div v-if="store" class="overflow-hidden bg-white rounded-3xl border border-slate-200 shadow-sm">
      <div class="relative h-32 sm:h-48 overflow-hidden" :style="{backgroundColor:themeColor}">
        <img v-if="bannerUrl && failedBanner !== bannerUrl" :src="bannerUrl" alt="Banner toko" referrerpolicy="no-referrer" class="h-full w-full object-cover" @error="failedBanner = bannerUrl" />
      </div>
      <div class="p-5 sm:p-6 space-y-4">
      <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <!-- Foto Profil Toko -->
        <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-slate-100 border-2 shrink-0" :style="{borderColor:themeColor}">
          <img
            :src="store.foto || 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=400&q=80'"
            :alt="store.nama_toko_profesi || store.nama_tampilan"
            class="w-full h-full object-cover"
          />
>>>>>>> integrasi-p0-p2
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

<<<<<<< HEAD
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
=======
          <p class="text-xs text-slate-500">
            Dikelola oleh <strong class="text-slate-700">{{ store.nama_tampilan }}</strong> • Bergabung sejak {{ formatJoinedDate(store.dibuat_pada) }}
          </p>

          <p v-if="store.bio_toko" class="text-xs text-slate-600 pt-1 leading-relaxed max-w-2xl">
            {{ store.bio_toko }}
          </p>
        </div>

      </div>

      <div class="flex flex-wrap gap-2">
        <button v-if="currentUserId === store.id" type="button" class="min-h-11 rounded-xl px-4 font-bold text-xs" :style="themeStyle" @click="$emit('edit-store')">Atur Toko</button>
        <a v-else-if="publicWhatsapp" :href="'https://wa.me/' + publicWhatsapp" target="_blank" rel="noopener noreferrer" class="inline-flex items-center min-h-11 rounded-xl px-4 font-bold text-xs" :style="themeStyle">Hubungi WhatsApp</a>
        <span v-else class="text-xs text-slate-600">Hubungi penjual melalui chat pada item katalog.</span>
      </div>
      <!-- 3 Lencana Kepercayaan (Trust Badges) -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-slate-100">
        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2.5 border border-slate-100">
          <div>
            <p class="text-xs font-bold text-slate-800">{{ store.email_terverifikasi ? 'Email terverifikasi' : 'Email belum terverifikasi' }}</p>
            <p class="text-[11px] text-slate-500">Alamat email akun</p>
>>>>>>> integrasi-p0-p2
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

<<<<<<< HEAD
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
=======
        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2.5 border border-slate-100">
          <div>
            <p class="text-xs font-bold text-slate-800">{{ store.jumlah_transaksi_selesai || 0 }} transaksi selesai</p>
            <p class="text-[11px] text-slate-500">Dikonfirmasi para pihak</p>
          </div>
        </div>
      </div>
      </div>
    </div>
    <!-- Toko Tidak Ditemukan -->
    <div v-else class="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
      <h2 class="text-base font-bold text-slate-800 font-heading">Toko UMKM Tidak Ditemukan</h2>
      <p class="text-xs text-slate-500">Slug toko "{{ slug }}" tidak terdaftar atau belum dibuat.</p>
      <button
        type="button"
        @click="$emit('back-home')"
        class="min-h-[44px] bg-[#065F46] text-white text-xs font-bold px-4 py-2 rounded-xl"
      >
        Kembali ke Katalog
      </button>
    </div>

    <!-- Tab katalog toko -->
    <div v-if="store" class="space-y-4">
      <div class="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          @click="activeSubTab = 'produk'" :style="activeSubTab === 'produk' ? themeStyle : {}"
          :class="[
            'text-xs font-bold px-4 py-2 rounded-xl transition min-h-[44px] flex items-center gap-1.5',
            activeSubTab === 'produk'
              ? 'font-bold'
              : 'text-slate-600 hover:bg-slate-100'
          ]"
        >
          <span>Produk ({{ storeProducts.length }})</span>
        </button>

        <button
          type="button"
          @click="activeSubTab = 'bahan'" :style="activeSubTab === 'bahan' ? themeStyle : {}"
          :class="[
            'text-xs font-bold px-4 py-2 rounded-xl transition min-h-[44px] flex items-center gap-1.5',
            activeSubTab === 'bahan'
              ? 'font-bold'
              : 'text-slate-600 hover:bg-slate-100'
          ]"
        >
          <span>Pasokan Usaha ({{ storeListings.length }})</span>
        </button>
      </div>

      <!-- Bagian Produk Karya -->
      <div v-if="activeSubTab === 'produk'">
        <div class="mb-3 max-w-xs">
          <label class="text-xs font-bold text-slate-600">
            Filter kategori kreatif
            <select v-model="selectedCreativeCategory" class="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900">
              <option value="Semua">Semua kategori</option>
              <option v-for="category in creativeCategories" :key="category" :value="category">{{ category }}</option>
            </select>
          </label>
          <label class="mt-2 flex gap-2 items-center text-xs font-bold"><input v-model="promoOnly" type="checkbox" /> Tampilkan promo saja ({{ storeProducts.filter(hasPromo).length }})</label>
        </div>
        <div v-if="filteredStoreProducts.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ShowcaseCard
            v-for="prod in filteredStoreProducts"
            :key="prod.id"
            :product="prod"
            :current-user-id="currentUserId"
            @view-store="(s) => {}"
            @edit-product="(p) => $emit('edit-product', p)"
            @contact-product="(product) => $emit('contact-product', product)"
            @share-product="(product) => $emit('share-product', product)"
            @report="(p) => $emit('report-target', 'product', p.id, p.judul_produk)"
          />
>>>>>>> integrasi-p0-p2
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
<<<<<<< HEAD
      </div>
      <p class="mt-6 text-sm text-ink-3">© {{ year }} TemuUsaha. Seluruh hak cipta dilindungi.</p>
    </footer>
=======
        <p class="text-xs text-slate-500">Pindai untuk membuka katalog toko di TemuUsaha.</p>
        <svg v-if="qrMatrix.length" viewBox="0 0 41 41" role="img" aria-label="QR Code untuk tautan katalog toko" class="mx-auto h-56 w-56 rounded-lg bg-white p-2">
          <rect width="41" height="41" fill="white" />
          <rect v-for="cell in qrCells" :key="`${cell.x}-${cell.y}`" :x="cell.x + 2" :y="cell.y + 2" width="1" height="1" fill="#0f172a" />
        </svg>
        <p v-else class="text-xs font-semibold text-rose-700">QR Code tidak dapat dibuat karena tautan terlalu panjang.</p>
        <p class="break-all rounded-xl bg-slate-50 p-2 text-[11px] text-slate-600">{{ storeLink }}</p>
        <button type="button" @click="copyStoreLink" class="min-h-11 w-full rounded-xl px-4 text-sm font-bold" :style="themeStyle">
          Salin Tautan Toko
        </button>
      </section>
    </div>
>>>>>>> integrasi-p0-p2
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
<<<<<<< HEAD
import { UserProfile, ShowcaseProduct, WasteListing } from '../types';
=======
import { safeThemeColor, contrastTextColor, safeBannerUrl, hasPromo } from '../lib/storefront';
import { normalizeWhatsAppNumber } from '../lib/whatsapp';
import { UserProfile, ShowcaseProduct, WasteListing, UnifiedCatalogCategory } from '../types';
import { UNIFIED_CATALOG_CATEGORIES, mapToUnifiedCategory } from '../lib/apriori';
>>>>>>> integrasi-p0-p2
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
  storeProducts: ShowcaseProduct[];
  storeListings: WasteListing[];
  currentUserId?: string | null;
}>();

defineEmits<{
  (e: 'back-home'): void;
  (e: 'edit-store'): void;
  (e: 'edit-product', product: ShowcaseProduct): void;
  (e: 'click-listing', listing: WasteListing): void;
  (e: 'contact-product', product: ShowcaseProduct): void;
<<<<<<< HEAD
  (e: 'open-product', product: ShowcaseProduct): void;
=======
  (e: 'share-product', product: ShowcaseProduct): void;
>>>>>>> integrasi-p0-p2
  (e: 'report-target', type: 'product' | 'profile' | 'listing', id: string, name: string): void;
}>();

const themeVars = computed(() => storeThemeVars(props.store?.store_theme_color));
const waLink = computed(() => {
  if (!props.store?.show_wa_public) return '';
  const number = normalizeWhatsAppNumber(props.store.public_wa);
  return number ? `https://wa.me/${number}` : '';
});
const copied = ref(false);
<<<<<<< HEAD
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
=======
const isQrOpen = ref(false);
useModalDismiss(isQrOpen, () => { isQrOpen.value = false; });
const selectedCreativeCategory = ref<'Semua' | UnifiedCatalogCategory>('Semua');
const creativeCategories = UNIFIED_CATALOG_CATEGORIES;
const themeColor = computed(()=>safeThemeColor(props.store?.store_theme_color));
const themeStyle = computed(()=>({backgroundColor:themeColor.value,color:contrastTextColor(themeColor.value)}));
const bannerUrl = computed(()=>safeBannerUrl(props.store?.store_banner_url));
const failedBanner = ref<string|null>(null);
const publicWhatsapp = computed(()=>props.store?.show_wa_public ? normalizeWhatsAppNumber(props.store.public_wa) : '');
const promoOnly = ref(false);
const filteredStoreProducts = computed(() => props.storeProducts.filter(product => (!promoOnly.value || hasPromo(product)) && (selectedCreativeCategory.value === 'Semua' || mapToUnifiedCategory(product.kategori_kreatif,'product') === selectedCreativeCategory.value)));
const storeLink = computed(() => `${window.location.origin}/toko/${encodeURIComponent(props.store?.slug_toko || props.slug)}`);
>>>>>>> integrasi-p0-p2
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
