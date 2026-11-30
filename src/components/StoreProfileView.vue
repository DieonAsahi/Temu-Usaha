<template>
  <div class="space-y-6 pb-16">
    <!-- Tombol Kembali -->
    <div class="flex items-center justify-between">
      <button
        type="button"
        @click="$emit('back-home')"
        class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-700 bg-white border border-slate-200 px-3 py-2 rounded-xl transition min-h-[44px]"
      >
        <span>←</span>
        <span>Kembali ke Beranda TemuUsaha</span>
      </button>
      <button
        v-if="store"
        type="button"
        @click="isQrOpen = true"
        class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-900 hover:bg-indigo-100"
      >
        ◼ Tampilkan QR Code Toko
      </button>

      <!-- Salin Link Toko -->
      <button
        type="button"
        @click="copyStoreLink"
        class="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition min-h-[44px]"
      >
        <span>{{ copied ? '✅' : '🔗' }}</span>
        <span>{{ copied ? 'Link Toko Tersalin!' : 'Salin Link Toko' }}</span>
      </button>
    </div>

    <!-- Banner Profil Toko UMKM -->
    <div v-if="store" class="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
      <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <!-- Foto Profil Toko -->
        <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-slate-100 border-2 border-emerald-600 shrink-0">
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

        <!-- Tombol Chat WA Toko (Langsung Aktif Tanpa Login) -->
        <div class="w-full sm:w-auto shrink-0 pt-2 sm:pt-0">
          <a
            v-if="whatsappStoreUrl"
            :href="whatsappStoreUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl min-h-[44px] flex items-center justify-center gap-2 shadow-sm transition"
          >
            <span>💬</span>
            <span>Chat WhatsApp Penjual</span>
          </a>
        </div>
      </div>

      <!-- 3 Lencana Kepercayaan (Trust Badges) -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-slate-100">
        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2.5 border border-slate-100">
          <span class="text-xl">🏆</span>
          <div>
            <p class="text-xs font-bold text-slate-800">{{ store.email_terverifikasi ? 'Email terverifikasi' : 'Email belum terverifikasi' }}</p>
            <p class="text-[11px] text-slate-500">Identitas masuk via OTP</p>
          </div>
        </div>

        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2.5 border border-slate-100">
          <span class="text-xl">🌿</span>
          <div>
            <p class="text-xs font-bold text-slate-800">{{ store.lokasi_terverifikasi ? 'Lokasi terverifikasi' : 'Lokasi belum terverifikasi' }}</p>
            <p class="text-[11px] text-slate-500">Lokasi fisik presisi tetap tersembunyi</p>
          </div>
        </div>

        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2.5 border border-slate-100">
          <span class="text-xl">🛡️</span>
          <div>
            <p class="text-xs font-bold text-slate-800">{{ store.jumlah_transaksi_selesai || 0 }} transaksi selesai</p>
            <p class="text-[11px] text-slate-500">Dikonfirmasi para pihak</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Toko Tidak Ditemukan -->
    <div v-else class="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
      <div class="text-4xl">🔍</div>
      <h2 class="text-base font-bold text-slate-800 font-heading">Toko UMKM Tidak Ditemukan</h2>
      <p class="text-xs text-slate-500">Slug toko "{{ slug }}" tidak terdaftar atau belum dibuat.</p>
      <button
        type="button"
        @click="$emit('back-home')"
        class="bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl"
      >
        Kembali ke Beranda
      </button>
    </div>

    <!-- Tabs Katalog Toko: Produk Olahan vs Bahan Baku -->
    <div v-if="store" class="space-y-4">
      <div class="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          @click="activeSubTab = 'produk'"
          :class="[
            'text-xs font-bold px-4 py-2 rounded-xl transition min-h-[40px] flex items-center gap-1.5',
            activeSubTab === 'produk'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          ]"
        >
          <span>✨ Produk Karya ({{ storeProducts.length }})</span>
        </button>

        <button
          type="button"
          @click="activeSubTab = 'bahan'"
          :class="[
            'text-xs font-bold px-4 py-2 rounded-xl transition min-h-[40px] flex items-center gap-1.5',
            activeSubTab === 'bahan'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          ]"
        >
          <span>📦 Bahan Sisa Ditawarkan ({{ storeListings.length }})</span>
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
        </div>
        <div v-if="filteredStoreProducts.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ShowcaseCard
            v-for="prod in filteredStoreProducts"
            :key="prod.id"
            :product="prod"
            @view-store="(s) => {}"
            @report="(p) => $emit('report-target', 'product', p.id, p.judul_produk)"
          />
        </div>
        <div v-else class="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
          Tidak ada produk dalam kategori ini.
        </div>
      </div>

      <!-- Bagian Bahan Sisa Ditawarkan -->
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
          Toko ini sedang tidak memiliki listing bahan sisa aktif.
        </div>
      </div>
    </div>

    <div v-if="isQrOpen" class="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="store-qr-title" class="w-full max-w-sm space-y-4 rounded-3xl bg-white p-5 text-center shadow-2xl">
        <div class="flex items-center justify-between">
          <h2 id="store-qr-title" class="font-extrabold text-slate-900">QR Code Toko</h2>
          <button type="button" aria-label="Tutup QR Code" @click="isQrOpen = false" class="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100">✕</button>
        </div>
        <p class="text-xs text-slate-500">Pindai untuk membuka katalog toko di TemuUsaha.</p>
        <svg v-if="qrMatrix.length" viewBox="0 0 41 41" role="img" aria-label="QR Code untuk tautan katalog toko" class="mx-auto h-56 w-56 rounded-lg bg-white p-2">
          <rect width="41" height="41" fill="white" />
          <rect v-for="cell in qrCells" :key="`${cell.x}-${cell.y}`" :x="cell.x + 2" :y="cell.y + 2" width="1" height="1" fill="#0f172a" />
        </svg>
        <p v-else class="text-xs font-semibold text-rose-700">QR Code tidak dapat dibuat karena tautan terlalu panjang.</p>
        <p class="break-all rounded-xl bg-slate-50 p-2 text-[11px] text-slate-600">{{ storeLink }}</p>
        <button type="button" @click="copyStoreLink" class="min-h-11 w-full rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800">
          Salin Tautan Toko
        </button>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { UserProfile, ShowcaseProduct, WasteListing, KategoriKreatif } from '../types';
import ShowcaseCard from './ShowcaseCard.vue';
import ListingCard from './ListingCard.vue';
import { createQrMatrix } from '../lib/qrCode';
import { showToast } from '../composables/useToast';

const props = defineProps<{
  slug: string;
  store: UserProfile | null;
  storeProducts: ShowcaseProduct[];
  storeListings: WasteListing[];
}>();

defineEmits<{
  (e: 'back-home'): void;
  (e: 'click-listing', listing: WasteListing): void;
  (e: 'report-target', type: 'product' | 'profile' | 'listing', id: string, name: string): void;
}>();

const activeSubTab = ref<'produk' | 'bahan'>('produk');
const copied = ref(false);
const isQrOpen = ref(false);
const selectedCreativeCategory = ref('Semua');
const creativeCategories: KategoriKreatif[] = [
  'Kriya & Aksesoris',
  'Pakan Ternak & Maggot',
  'Pupuk & Media Tanam',
  'Briket & Bioenergi',
  'Material & Furnitur',
  'Kuliner & Jamur'
];
const filteredStoreProducts = computed(() => selectedCreativeCategory.value === 'Semua'
  ? props.storeProducts
  : props.storeProducts.filter((product) => product.kategori_kreatif === selectedCreativeCategory.value));
const storeLink = computed(() => `${window.location.origin}/toko/${encodeURIComponent(props.slug)}`);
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

const whatsappStoreUrl = computed(() => {
  const rawWa = props.store?.no_wa || '';
  if (!rawWa) return '';
  let cleanWa = rawWa.replace(/\D/g, '');
  if (cleanWa.startsWith('0')) cleanWa = '62' + cleanWa.slice(1);
  if (!cleanWa.startsWith('62')) cleanWa = '62' + cleanWa;

  const msg = `Halo ${props.store?.nama_toko_profesi || props.store?.nama_tampilan}, saya melihat katalog toko Anda di TemuUsaha dan ingin berdiskusi mengenai produk atau bahan baku yang tersedia.`;
  return `https://wa.me/${cleanWa}?text=${encodeURIComponent(msg)}`;
});
</script>
