<template>
  <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col group">
    <!-- Foto Produk -->
    <div class="h-48 relative bg-slate-100 overflow-hidden shrink-0">
      <img
        :src="product.foto_produk"
        :alt="product.judul_produk"
        class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
        loading="lazy"
      />
      <!-- Kategori Kreatif Badge -->
      <span
        class="absolute top-2 left-2 bg-white/95 text-slate-800 border border-slate-200 text-[11px] font-bold px-2.5 py-1 rounded-full"
      >
        {{ product.kategori_kreatif }}
      </span>

      <!-- Status Habis jika ada -->
      <span
        v-if="product.status === 'habis'"
        class="absolute top-2 right-2 bg-rose-600/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm"
      >
        Stok Habis
      </span>
    </div>

    <!-- Konten Informasi Produk -->
    <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
      <div class="space-y-2">
        <!-- Badge Rekomendasi (Riwayat / Apriori) -->
        <div v-if="product.recommendation_badge" class="flex flex-wrap gap-1.5">
          <span
            :class="[
              'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold',
              (product.recommendation_badge === 'Sering Dibeli' || product.recommendation_badge === 'Pernah Dibeli')
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : product.recommendation_badge === 'Sesuai Pencarian'
                ? 'border-slate-300 bg-slate-100 text-slate-800'
                : 'border-slate-300 bg-white text-slate-700'
            ]"
          >
            <svg v-if="(product.recommendation_badge === 'Sering Dibeli' || product.recommendation_badge === 'Pernah Dibeli')" class="h-3 w-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="m5 12 4 4L19 7" />
            </svg>
            <svg v-else-if="product.recommendation_badge === 'Sesuai Pencarian'" class="h-3 w-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">
              <circle cx="11" cy="11" r="6" /><path stroke-linecap="round" d="m19 19-3.5-3.5" />
            </svg>
            <svg v-else class="h-3 w-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 12h8M9 7H6a4 4 0 0 0 0 8h3m6-8h3a4 4 0 0 1 0 8h-3" />
            </svg>
            <span>{{ product.recommendation_badge }}</span>
          </span>
        </div>

        <!-- Badge Bahan Dasar (Highlight Sirkular) -->
        <div v-if="product.bahan_dasar" class="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold px-2.5 py-1 rounded-lg">
          <span class="text-emerald-800 font-bold">Bahan dasar:</span>
          <span class="truncate max-w-[200px]">{{ product.bahan_dasar }}</span>
        </div>

        <!-- Judul Produk -->
        <h3 class="font-heading font-bold text-base text-slate-900 line-clamp-2 leading-snug">
          {{ product.judul_produk }}
        </h3>

        <!-- Deskripsi Ringkas -->
        <p v-if="product.deskripsi" class="text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {{ product.deskripsi }}
        </p>

        <!-- Harga & Min Order -->
        <div class="flex items-baseline justify-between pt-1 border-t border-slate-100">
          <div>
            <span class="text-xs text-slate-600">Harga: </span>
            <span class="text-base font-extrabold text-emerald-800 font-heading">
              Rp {{ effectiveProductPrice(product).toLocaleString('id-ID') }}
            </span>
            <span class="text-xs font-medium text-slate-600"> / {{ product.satuan_jual }}</span>
            <div v-if="hasPromo(product)" class="flex flex-wrap gap-1 items-center"><span class="text-xs text-slate-500 line-through">Rp {{ product.harga.toLocaleString('id-ID') }}</span><span class="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">PROMO</span></div>
          </div>
          <span class="text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
            Min. {{ product.min_order }} {{ product.satuan_jual }}
          </span>
        </div>

        <!-- Identitas Pemilik & Toko -->
        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center justify-between gap-2 border border-slate-100">
          <div class="min-w-0">
            <button
              type="button"
              @click="$emit('view-store', product.owner_slug || product.owner_id)"
              class="text-xs font-bold text-slate-800 hover:text-emerald-700 truncate block text-left transition min-h-[32px]"
            >
              {{ product.owner_toko || product.owner_nama }}
            </button>
            <p class="text-[11px] text-slate-600 flex items-center gap-1">
              <span>{{ product.owner_transaksi_selesai || 0 }} transaksi selesai</span>
            </p>
          </div>

          <button
            v-if="product.owner_slug"
            type="button"
            @click="$emit('view-store', product.owner_slug)"
            class="text-[11px] font-bold text-emerald-800 hover:text-emerald-900 underline shrink-0 min-h-[44px] min-w-[44px] px-2 flex items-center justify-center"
          >
            Katalog
          </button>
        </div>
      </div>

      <!-- Tombol Aksi Langsung -->
      <div class="pt-2 flex flex-col gap-2">
        <div v-if="product.owner_id === currentUserId" class="flex gap-2">
          <button
            type="button"
            @click="$emit('edit-product', product)"
            class="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Edit
          </button>
          <button
            type="button"
            @click="$emit('share-product', product)"
            class="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Bagikan ke Komunitas
          </button>
        </div>
        <button v-else-if="product.status === 'aktif' && product.available_stock > 0" type="button" @click="$emit('share-product', product)" class="min-h-[44px] rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-900">Ajukan Beli Bareng</button>
        <button
          type="button"
          @click="$emit('contact-product', product)"
          class="w-full bg-[#065F46] hover:bg-[#064E3B] text-white font-bold text-sm py-2.5 px-4 rounded-xl min-h-[44px] flex items-center justify-center gap-2 transition"
        >
          <span>Hubungi Penjual</span>
        </button>

        <div class="flex items-center justify-between text-[11px] text-slate-600 px-1">
          <span>Hubungi penjual lewat chat aplikasi</span>
          <button
            type="button"
            @click="$emit('report', product)"
            class="min-h-[44px] px-2 hover:text-[#B91C1C] transition font-semibold"
          >
            Laporkan
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { effectiveProductPrice, hasPromo } from '../lib/storefront';
import { ShowcaseProduct } from '../types';

defineProps<{
  product: ShowcaseProduct;
  currentUserId?: string | null;
}>();

defineEmits<{
  (e: 'view-store', slugOrId: string): void;
  (e: 'edit-product', product: ShowcaseProduct): void;
  (e: 'report', product: ShowcaseProduct): void;
  (e: 'contact-product', product: ShowcaseProduct): void;
  (e: 'share-product', product: ShowcaseProduct): void;
}>();
</script>
