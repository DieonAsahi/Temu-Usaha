<template>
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
        </div>

        <!-- Info Toko -->
        <div class="flex-1 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-lg sm:text-xl font-extrabold font-heading text-slate-900">
              {{ store.nama_toko_profesi || store.nama_tampilan }}
            </h1>
            <span class="bg-slate-100 text-slate-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              {{ store.jenis_usaha || 'UMKM Terdaftar' }}
            </span>
          </div>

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
          </div>
        </div>

        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2.5 border border-slate-100">
          <div>
            <p class="text-xs font-bold text-slate-800">{{ store.lokasi_terverifikasi ? 'Lokasi terverifikasi' : 'Lokasi belum terverifikasi' }}</p>
            <p class="text-[11px] text-slate-500">Alamat tepat tidak ditampilkan</p>
          </div>
        </div>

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
        </div>
        <div v-else class="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
          Tidak ada produk dalam kategori ini.
        </div>
      </div>

      <!-- Bagian pasokan usaha -->
      <div v-if="activeSubTab === 'bahan'">
        <div v-if="storeListings.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ListingCard
            v-for="listing in storeListings"
            :key="listing.id"
            :listing="listing"
            @click-detail="(l) => $emit('click-listing', l)"
          />
        </div>
        <div v-else class="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
          Toko ini sedang tidak memiliki pasokan aktif.
        </div>
      </div>
    </div>

    <div v-if="isQrOpen" class="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4" @click.self="isQrOpen = false">
      <section role="dialog" aria-modal="true" aria-labelledby="store-qr-title" class="w-full max-w-sm space-y-4 rounded-3xl bg-white p-5 text-center shadow-2xl">
        <div class="flex items-center justify-between">
          <h2 id="store-qr-title" class="font-extrabold text-slate-900">QR Code Toko</h2>
          <button type="button" aria-label="Tutup QR Code" @click="isQrOpen = false" class="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl p-2 text-slate-600 hover:bg-slate-100">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
              <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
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
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { safeThemeColor, contrastTextColor, safeBannerUrl, hasPromo } from '../lib/storefront';
import { normalizeWhatsAppNumber } from '../lib/whatsapp';
import { UserProfile, ShowcaseProduct, WasteListing, UnifiedCatalogCategory } from '../types';
import { UNIFIED_CATALOG_CATEGORIES, mapToUnifiedCategory } from '../lib/apriori';
import ShowcaseCard from './ShowcaseCard.vue';
import ListingCard from './ListingCard.vue';
import { createQrMatrix } from '../lib/qrCode';
import { showToast } from '../composables/useToast';
import { onBeforeUnmount, watch } from 'vue';
import { setStoreSeoMeta } from '../composables/useAppRouter';
import { useModalDismiss } from '../composables/useModalDismiss';

const props = defineProps<{
  slug: string;
  store: UserProfile | null;
  storeProducts: ShowcaseProduct[];
  storeListings: WasteListing[];
  currentUserId?: string | null;
}>();

watch(
  () => [props.slug, props.store] as const,
  ([, store]) => {
    if (store) {
      setStoreSeoMeta({
        name: store.nama_toko_profesi || store.nama_tampilan,
        bio: store.bio_toko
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
  (e: 'share-product', product: ShowcaseProduct): void;
  (e: 'report-target', type: 'product' | 'profile' | 'listing', id: string, name: string): void;
}>();

const activeSubTab = ref<'produk' | 'bahan'>('produk');
const copied = ref(false);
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
const qrMatrix = computed(() => {
  try {
    return createQrMatrix(storeLink.value);
  } catch {
    return [];
  }
});
const qrCells = computed(() => qrMatrix.value.flatMap((row, y) => row.flatMap((dark, x) => dark ? [{ x, y }] : [])));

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
