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
            <span class="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              Mitra Terverifikasi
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
            <p class="text-xs font-bold text-slate-800">{{ store.jumlah_transaksi_selesai || 0 }} Deal Sukses</p>
            <p class="text-[11px] text-slate-500">Riwayat transaksi 2 pihak</p>
          </div>
        </div>

        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2.5 border border-slate-100">
          <span class="text-xl">🌿</span>
          <div>
            <p class="text-xs font-bold text-slate-800">Bahan Baku Sirkular</p>
            <p class="text-[11px] text-slate-500">Pemberdayaan potensi lokal</p>
          </div>
        </div>

        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2.5 border border-slate-100">
          <span class="text-xl">🛡️</span>
          <div>
            <p class="text-xs font-bold text-slate-800">Bebas B3 Terlarang</p>
            <p class="text-[11px] text-slate-500">Kepatuhan lingkungan</p>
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
        <div v-if="storeProducts.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ShowcaseCard
            v-for="prod in storeProducts"
            :key="prod.id"
            :product="prod"
            @view-store="(s) => {}"
            @report="(p) => $emit('report-target', 'product', p.id, p.judul_produk)"
          />
        </div>
        <div v-else class="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
          Toko ini belum memajang produk olahan di Etalase Karya.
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
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { UserProfile, ShowcaseProduct, WasteListing } from '../types';
import ShowcaseCard from './ShowcaseCard.vue';
import ListingCard from './ListingCard.vue';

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

function formatJoinedDate(isoString?: string): string {
  if (!isoString) return '2026';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
  } catch {
    return '2026';
  }
}

function copyStoreLink() {
  if (typeof window !== 'undefined') {
    const url = window.location.origin + '/toko/' + props.slug;
    navigator.clipboard.writeText(url).then(() => {
      copied.value = true;
      setTimeout(() => {
        copied.value = false;
      }, 2500);
    });
  }
}

const whatsappStoreUrl = computed(() => {
  const rawWa = props.store?.no_wa || '6281234567001';
  let cleanWa = rawWa.replace(/\D/g, '');
  if (cleanWa.startsWith('0')) cleanWa = '62' + cleanWa.slice(1);
  if (!cleanWa.startsWith('62')) cleanWa = '62' + cleanWa;

  const msg = `Halo ${props.store?.nama_toko_profesi || props.store?.nama_tampilan}, saya melihat katalog toko Anda di TemuUsaha dan ingin berdiskusi mengenai produk atau bahan baku yang tersedia.`;
  return `https://wa.me/${cleanWa}?text=${encodeURIComponent(msg)}`;
});
</script>
