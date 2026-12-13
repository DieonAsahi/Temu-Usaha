<template>
  <!-- Kartu barang katalog sesuai Figma "Katalog UMKM" (8:822): standar 3 kolom, featured 6 kolom horizontal. -->
  <article
    :class="[
      'group flex h-full overflow-hidden rounded-card border border-line bg-white transition hover:border-mint',
      featured ? 'flex-col gap-6 p-6 sm:flex-row' : 'flex-col'
    ]"
  >
    <!-- Foto -->
    <button
      type="button"
      :aria-label="`Lihat detail ${product.judul_produk}`"
      @click="$emit('open-detail', product)"
      :class="[
        'relative block shrink-0 overflow-hidden bg-surface-soft text-left',
        featured ? 'aspect-square w-full self-start rounded-control sm:w-[200px]' : 'aspect-[4/3] w-full'
      ]"
    >
      <img
        :src="product.foto_produk"
        :alt="product.judul_produk"
        class="h-full w-full object-cover"
        loading="lazy"
      />
      <span class="absolute left-3 top-3 rounded-full border border-line bg-white px-2.5 py-0.5 text-xs font-medium text-ink-2">
        {{ product.kategori_kreatif }}
      </span>
      <span
        v-if="product.status === 'habis'"
        class="absolute right-3 top-3 rounded-full border border-line bg-white px-2.5 py-0.5 text-xs font-medium text-ink-2"
      >
        Stok Habis
      </span>
    </button>

<<<<<<< HEAD
    <!-- Isi -->
    <div :class="['flex min-w-0 flex-1 flex-col', featured ? '' : 'p-5']">
      <span
        v-if="featured && product.recommendation_badge"
        class="mb-2 inline-flex w-fit items-center rounded-full bg-spark px-3 py-1 text-xs font-semibold text-ink"
      >
        {{ product.recommendation_badge }}
      </span>
      <span
        v-else-if="product.recommendation_badge"
        class="mb-2 inline-flex w-fit items-center rounded-full bg-mint-tint px-2.5 py-0.5 text-xs font-medium text-brand"
      >
        {{ product.recommendation_badge }}
      </span>
=======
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
>>>>>>> integrasi-p0-p2

      <h3 :class="['line-clamp-2 font-semibold text-ink', featured ? 'text-[28px] leading-9' : 'text-xl leading-7']">
        <button type="button" class="text-left hover:text-brand" @click="$emit('open-detail', product)">{{ product.judul_produk }}</button>
      </h3>

      <p class="mt-2 text-xl font-semibold leading-7 text-ink">
        {{ formatRupiah(product.harga) }}<span class="text-sm font-normal text-ink-2">/{{ product.satuan_jual }}</span>
      </p>

      <div class="mt-2 rounded-control bg-surface-soft px-3 py-2">
        <p class="text-xs text-ink-3">Harga grosir</p>
        <p v-if="product.group_price" class="text-sm font-semibold text-brand">
          {{ formatRupiah(product.group_price) }}/{{ product.satuan_jual }}
          <span v-if="product.min_group_qty" class="font-normal text-ink-2"> · min. {{ product.min_group_qty }} {{ product.satuan_jual }}</span>
        </p>
<<<<<<< HEAD
        <p v-else class="text-sm text-ink-3">Belum tersedia</p>
=======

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
>>>>>>> integrasi-p0-p2
      </div>

      <p v-if="featured && product.deskripsi" class="mt-3 line-clamp-3 text-sm text-ink-2">{{ product.deskripsi }}</p>

      <!-- Footer: toko + aksi -->
      <div class="mt-auto pt-4">
        <div class="flex items-center justify-between gap-3 border-t border-line pt-4">
          <button
            type="button"
            class="min-w-0 text-left"
            @click="$emit('view-store', product.owner_slug || product.owner_id)"
          >
            <span class="block truncate text-sm font-medium text-ink hover:text-brand">{{ product.owner_toko || product.owner_nama }}</span>
            <span class="block text-xs text-ink-3">{{ product.owner_transaksi_selesai || 0 }} transaksi selesai</span>
          </button>
          <button
            v-if="product.owner_id !== currentUserId"
            type="button"
            class="inline-flex h-9 shrink-0 items-center rounded-control border border-line bg-white px-3 text-sm font-medium text-brand hover:bg-surface-soft"
            @click="$emit('contact-product', product)"
          >
            Chat
          </button>
        </div>

        <div v-if="product.owner_id === currentUserId" class="mt-3 flex gap-2">
          <button
            type="button"
            class="h-9 rounded-control border border-line bg-white px-3 text-sm font-medium text-ink hover:bg-surface-soft"
            @click="$emit('edit-product', product)"
          >
            Edit
          </button>
          <button
            type="button"
            class="h-9 flex-1 rounded-control border border-line bg-white px-3 text-sm font-medium text-ink hover:bg-surface-soft"
            @click="$emit('share-product', product)"
          >
            Bagikan ke Komunitas
          </button>
        </div>
        <button v-else-if="product.status === 'aktif' && product.available_stock > 0" type="button" @click="$emit('share-product', product)" class="min-h-[44px] rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-900">Ajukan Beli Bareng</button>
        <button
          v-else
          type="button"
          class="mt-2 text-xs text-ink-3 hover:text-danger"
          @click="$emit('report', product)"
        >
          Laporkan
        </button>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { effectiveProductPrice, hasPromo } from '../lib/storefront';
import { ShowcaseProduct } from '../types';
import { formatRupiah } from '../lib/format';

withDefaults(
  defineProps<{
    product: ShowcaseProduct;
    currentUserId?: string | null;
    featured?: boolean;
  }>(),
  { featured: false }
);

defineEmits<{
  (e: 'view-store', slugOrId: string): void;
  (e: 'edit-product', product: ShowcaseProduct): void;
  (e: 'report', product: ShowcaseProduct): void;
  (e: 'contact-product', product: ShowcaseProduct): void;
  (e: 'share-product', product: ShowcaseProduct): void;
  (e: 'open-detail', product: ShowcaseProduct): void;
}>();
</script>
