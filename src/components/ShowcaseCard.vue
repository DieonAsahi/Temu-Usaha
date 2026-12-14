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
        <p v-else class="text-sm text-ink-3">Belum tersedia</p>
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
