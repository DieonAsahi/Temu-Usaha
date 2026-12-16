<template>
  <!-- Kartu Rekomendasi Horizontal (Gambar 3) -->
  <article
    v-if="featured"
    class="flex cursor-pointer flex-col rounded-[16px] border border-[#D7E0DD] bg-white p-6 transition hover:border-mint"
    @click="$emit('open-detail', product)"
  >
    <div>
      <p class="mb-4 text-[11px] font-medium uppercase leading-[16px] tracking-[0.05em] text-[#7A8C86]">REKOMENDASI UNTUK USAHAMU</p>
      <div class="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-[236px_1fr]">
        <div class="relative aspect-square w-full overflow-hidden rounded-[12px] bg-[#F7FAF9]">
          <img
            :src="product.foto_produk"
            :alt="product.judul_produk"
            class="h-full w-full object-cover"
            loading="lazy"
          />
          <span
            v-if="product.group_price && product.harga > product.group_price"
            class="absolute bottom-2.5 right-2.5 rounded-full bg-[#FBBF24] px-3 py-1 text-xs font-semibold text-[#0F2A24]"
          >
            Hemat {{ formatRupiah(product.harga - product.group_price) }}/{{ product.satuan_jual }}
          </span>
        </div>

        <div class="flex min-w-0 flex-col justify-between py-0.5">
          <div>
            <h3 class="line-clamp-2 text-[18px] font-semibold leading-[26px] text-[#0F2A24]">{{ product.judul_produk }}</h3>
            <span class="mt-2 inline-block self-start rounded-full bg-[#E3F1EC] px-3 py-1 text-[12px] font-medium leading-[16px] text-[#065F46]">
              {{ product.kategori_kreatif }}
            </span>

            <div class="mt-3.5 flex items-center gap-3 text-[13px] leading-[20px]">
              <span class="font-normal text-[#4B5F59]">Harga satuan</span>
              <span :class="product.group_price ? 'font-normal line-through text-[#7A8C86]' : 'font-medium text-[#0F2A24]'">
                {{ formatRupiah(product.harga) }}/{{ product.satuan_jual }}
              </span>
            </div>

            <div class="mt-2.5">
              <p class="text-[12px] font-medium leading-[16px] text-[#4B5F59]">Harga grosir</p>
              <p v-if="product.group_price" class="text-[22px] font-semibold leading-[30px] text-[#065F46]">
                {{ formatRupiah(product.group_price) }}/{{ product.satuan_jual }}
              </p>
              <p v-else class="text-xs text-[#7A8C86]">Belum tersedia</p>
            </div>
          </div>

          <p class="mt-3 text-[13px] font-normal leading-[20px] text-[#4B5F59]">
            Stok {{ product.status === 'habis' ? 'Habis' : `${product.available_stock ?? 0} ${product.satuan_jual}` }}
          </p>
        </div>
      </div>
    </div>

    <div class="mt-4">
      <p v-if="product.min_group_qty" class="flex items-center gap-1.5 text-[13px] font-normal text-[#4B5F59]">
        <svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-1a4 4 0 0 0-5-3.87M9 20H4v-1a4 4 0 0 1 5-3.87m6-4.13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm6 1a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        </svg>
        Patungan minimal {{ product.min_group_qty }} {{ product.satuan_jual }} per grup
      </p>
      <div class="my-3 border-t border-[#D7E0DD]" />
      <p class="truncate text-[13px] font-normal text-[#4B5F59]">
        {{ product.owner_toko || product.owner_nama }}
      </p>
    </div>
  </article>

  <!-- Kartu Produk Standar (Gambar 1) -->
  <article
    v-else
    class="flex h-full cursor-pointer flex-col overflow-hidden rounded-[16px] border border-[#D7E0DD] bg-white transition hover:border-mint"
    @click="$emit('open-detail', product)"
  >
    <div class="aspect-[4/3] w-full overflow-hidden bg-[#F7FAF9]">
      <img
        :src="product.foto_produk"
        :alt="product.judul_produk"
        class="h-full w-full object-cover"
        loading="lazy"
      />
    </div>

    <div class="flex flex-1 flex-col p-5 sm:p-6">
      <h3 class="line-clamp-2 text-[16px] font-semibold leading-[24px] text-[#0F2A24]">{{ product.judul_produk }}</h3>
      <span class="mt-2.5 self-start rounded-full bg-[#E3F1EC] px-3 py-1 text-[12px] font-medium leading-[16px] text-[#065F46]">
        {{ product.kategori_kreatif }}
      </span>

      <div class="mt-4 space-y-2">
        <div class="flex items-baseline justify-between gap-2 text-[13px] leading-[20px]">
          <span class="whitespace-nowrap font-normal text-[#4B5F59]">Harga satuan</span>
          <span :class="product.group_price ? 'whitespace-nowrap font-normal line-through text-[#7A8C86]' : 'whitespace-nowrap font-medium text-[#0F2A24]'">
            {{ formatRupiah(product.harga) }}/{{ product.satuan_jual }}
          </span>
        </div>
        <div>
          <p class="text-[12px] font-medium leading-[16px] text-[#4B5F59]">Harga grosir</p>
          <p v-if="product.group_price" class="text-[18px] font-semibold leading-[26px] text-[#065F46]">
            {{ formatRupiah(product.group_price) }}/{{ product.satuan_jual }}
          </p>
          <p v-else class="text-xs text-[#7A8C86]">Belum tersedia</p>
        </div>
      </div>

      <div class="mt-4 border-t border-[#D7E0DD] pt-3.5 text-[13px] font-normal leading-[20px] text-[#4B5F59]">
        <p class="truncate">
          {{ product.owner_toko || product.owner_nama }} · Stok {{ product.status === 'habis' ? 'Habis' : `${product.available_stock ?? 0} ${product.satuan_jual}` }}
        </p>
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
