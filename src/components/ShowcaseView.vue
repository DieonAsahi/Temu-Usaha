<template>
  <div class="space-y-5 pb-12">
    <!-- Header banner produk UMKM -->
    <div class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div class="max-w-2xl space-y-2">
        <div class="text-xs font-bold text-emerald-800">
          Produk UMKM
        </div>
        <h1 class="text-xl sm:text-2xl font-extrabold font-heading tracking-tight text-slate-900">
          Produk Lokal, Langsung dari Pembuatnya
        </h1>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Jelajahi produk dari pelaku usaha lokal dan hubungi penjual secara langsung melalui WhatsApp.
        </p>
        
        <div class="pt-2 flex flex-wrap gap-2">
          <button
            type="button"
            @click="$emit('open-add-product')"
            class="bg-[#065F46] hover:bg-[#064E3B] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl min-h-[44px] transition"
          >
            <span>Pajang Produk Karya Anda</span>
          </button>
        </div>
      </div>

    </div>

    <!-- Filter & Pencarian -->
    <div class="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
      <!-- Search Input -->
      <div class="relative">
        <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path stroke-linecap="round" d="m20 20-4-4" />
          </svg>
        </span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari produk atau bahan dasar (mis: katun, maggot, jamur, kopi)..."
          class="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition min-h-[44px]"
        />
        <button
          type="button"
          aria-label="Hapus pencarian"
          v-if="searchQuery"
          @click="searchQuery = ''"
          class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <!-- Category Filter Pills (Horizontal scrollable) -->
      <div class="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1 pt-0.5">
        <button
          v-for="cat in categoryOptions"
          :key="cat"
          type="button"
          @click="selectedCategory = cat"
          :class="[
            'px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition min-h-[38px] flex items-center',
            selectedCategory === cat
              ? 'bg-[#065F46] text-white'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          ]"
        >
          <span>{{ cat }}</span>
        </button>
      </div>

      <!-- Sorting Options & Total Count -->
      <div class="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
        <span>Menampilkan <strong class="text-slate-800">{{ filteredProducts.length }}</strong> produk</span>
        
        <div class="flex items-center gap-2">
          <span>Urutkan:</span>
          <select
            v-model="sortOrder"
            class="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          >
            <option value="terbaru">Terbaru</option>
            <option value="termurah">Harga Termurah</option>
            <option value="termahal">Harga Tertinggi</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Product Grid -->
    <div v-if="filteredProducts.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="product in filteredProducts" :key="product.id" class="space-y-2">
        <ShowcaseCard
          :product="product"
          :current-user-id="currentUserId"
          @view-store="(slug) => $emit('view-store', slug)"
          @contact-product="(item) => $emit('contact-product', item)"
          @share-product="(item) => $emit('share-product', item)"
          @report="(prod) => $emit('report-product', prod)"
        />
        <div v-if="product.owner_id === currentUserId" class="flex gap-2">
          <button
            type="button"
            @click="$emit('edit-product', product)"
            class="min-h-10 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Edit
          </button>
          <button
            v-if="product.status !== 'disembunyikan'"
            type="button"
            @click="$emit('update-status', product.id, product.status === 'aktif' ? 'habis' : 'aktif')"
            class="min-h-10 flex-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
          >
            {{ product.status === 'aktif' ? 'Tandai Habis' : 'Aktifkan Kembali' }}
          </button>
          <span v-else class="flex-1 self-center text-xs font-semibold text-slate-500">Disembunyikan admin</span>
          <button
            type="button"
            @click="pendingDelete = product"
            class="min-h-10 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-800 hover:bg-rose-100"
          >
            Hapus
          </button>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 shadow-sm"
    >
      <h3 class="font-heading font-bold text-slate-800 text-base">Belum ada produk karya ditemukan</h3>
      <p class="text-xs text-slate-500 max-w-md mx-auto">
        Tidak ada produk olahan yang cocok dengan pencarian atau filter yang dipilih. Coba cari kata kunci lain atau jadilah yang pertama memajang karya UMKM Anda!
      </p>
      <button
        type="button"
        @click="resetFilter"
        class="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-3.5 py-2 rounded-xl"
      >
        <span>Reset Filter & Pencarian</span>
      </button>
    </div>

    <div v-if="pendingDelete" class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4" role="alertdialog" aria-modal="true" @click.self="pendingDelete = null">
      <div class="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-2xl">
        <h2 class="font-bold text-slate-900">Hapus produk karya?</h2>
        <p class="text-sm text-slate-600">{{ pendingDelete.judul_produk }}</p>
        <div class="flex justify-end gap-2">
          <button type="button" @click="pendingDelete = null" class="min-h-10 rounded-lg bg-slate-100 px-3 text-sm font-bold text-slate-700">Batal</button>
          <button type="button" @click="confirmDelete" class="min-h-10 rounded-lg bg-rose-700 px-3 text-sm font-bold text-white">Hapus Produk</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { ShowcaseProduct, KategoriKreatif, StatusShowcase } from '../types';
import ShowcaseCard from './ShowcaseCard.vue';
import { useModalDismiss } from '../composables/useModalDismiss';

const props = defineProps<{
  products: ShowcaseProduct[];
  currentUserId?: string | null;
}>();

const emit = defineEmits<{
  (e: 'view-store', slugOrId: string): void;
  (e: 'open-add-product'): void;
  (e: 'contact-product', product: ShowcaseProduct): void;
  (e: 'share-product', product: ShowcaseProduct): void;
  (e: 'edit-product', product: ShowcaseProduct): void;
  (e: 'report-product', product: ShowcaseProduct): void;
  (e: 'update-status', productId: string, status: StatusShowcase): void;
  (e: 'delete-product', productId: string): void;
}>();

const searchQuery = ref('');
const selectedCategory = ref('Semua');
const sortOrder = ref<'terbaru' | 'termurah' | 'termahal'>('terbaru');
const pendingDelete = ref<ShowcaseProduct | null>(null);
const isDeleteConfirmOpen = computed(() => pendingDelete.value !== null);
useModalDismiss(isDeleteConfirmOpen, () => { pendingDelete.value = null; });

const categoryOptions: string[] = [
  'Semua',
  'Kriya & Aksesoris',
  'Pakan Ternak & Maggot',
  'Pupuk & Media Tanam',
  'Briket & Bioenergi',
  'Material & Furnitur',
  'Kuliner & Jamur',
  'Kuliner',
  'Mode & Tekstil',
  'Kerajinan'
];

function resetFilter() {
  searchQuery.value = '';
  selectedCategory.value = 'Semua';
  sortOrder.value = 'terbaru';
}

function confirmDelete() {
  if (!pendingDelete.value) return;
  emit('delete-product', pendingDelete.value.id);
  pendingDelete.value = null;
}

const filteredProducts = computed(() => {
  let list = props.products.filter((product) =>
    product.status === 'aktif' || product.owner_id === props.currentUserId
  );

  // Filter Kategori
  if (selectedCategory.value !== 'Semua') {
    list = list.filter(p => p.kategori_kreatif === selectedCategory.value);
  }

  // Filter Search
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim();
    list = list.filter(p =>
      p.judul_produk.toLowerCase().includes(q) ||
      (p.bahan_dasar_sisa || '').toLowerCase().includes(q) ||
      p.kategori_kreatif.toLowerCase().includes(q) ||
      (p.owner_toko && p.owner_toko.toLowerCase().includes(q))
    );
  }

  // Sorting
  if (sortOrder.value === 'termurah') {
    list.sort((a, b) => (a.harga || 0) - (b.harga || 0));
  } else if (sortOrder.value === 'termahal') {
    list.sort((a, b) => (b.harga || 0) - (a.harga || 0));
  } else {
    list.sort((a, b) => new Date(b.dibuat_pada).getTime() - new Date(a.dibuat_pada).getTime());
  }

  return list;
});
</script>
