<template>
  <!-- Detail Barang sesuai Figma DESAIN FIKS (8:1445, stok habis 8:1747): galeri 7 kolom, panel harga 5 kolom,
       deskripsi + tabel spesifikasi, lalu "Barang lain dari toko". -->
  <div class="pt-4 lg:pt-8">
    <!-- Breadcrumb -->
    <div class="flex flex-wrap items-center justify-between gap-3 text-sm">
      <nav aria-label="Breadcrumb" class="flex min-w-0 flex-wrap items-center gap-1.5 text-ink-2">
        <button type="button" class="hover:text-brand" @click="$emit('back')">Katalog</button>
        <UiIcon name="chevron-right" :size="14" />
        <span>{{ categoryLabel }}</span>
        <UiIcon name="chevron-right" :size="14" />
        <span class="truncate font-medium text-ink" aria-current="page">{{ product.judul_produk }}</span>
      </nav>
      <button type="button" class="inline-flex items-center gap-1.5 text-ink-2 hover:text-brand" @click="$emit('back')">
        <UiIcon name="arrow-left" :size="14" />Kembali ke Katalog
      </button>
    </div>

    <div class="mt-6 grid gap-6 lg:grid-cols-12">
      <!-- Kiri: galeri + deskripsi -->
      <div class="min-w-0 space-y-6 lg:col-span-7">
        <div>
          <div class="aspect-[4/3] overflow-hidden rounded-card border border-line bg-surface-soft">
            <img :src="activePhoto" :alt="product.judul_produk" class="h-full w-full object-cover" />
          </div>
          <div v-if="photos.length > 1" class="mt-3 flex gap-3">
            <button
              v-for="(photo, index) in photos"
              :key="photo + index"
              type="button"
              :aria-label="`Foto ${index + 1}`"
              :class="['h-20 w-20 overflow-hidden rounded-control border-2', activeIndex === index ? 'border-brand' : 'border-transparent opacity-80 hover:opacity-100']"
              @click="activeIndex = index"
            >
              <img :src="photo" alt="" class="h-full w-full object-cover" />
            </button>
          </div>
        </div>

        <section class="rounded-card border border-line bg-white p-6 max-md:p-4" aria-labelledby="pd-desc">
          <p id="pd-desc" class="micro-label text-ink-3">Deskripsi</p>
          <p class="mt-3 whitespace-pre-line text-base text-ink-2">{{ product.deskripsi || 'Penjual belum menulis deskripsi.' }}</p>
          <dl class="mt-6 overflow-hidden rounded-control border border-line text-sm">
            <div v-for="(row, index) in specRows" :key="row.term" :class="['grid grid-cols-2', index ? 'border-t border-line' : '']">
              <dt class="bg-surface-soft px-4 py-2.5 text-ink-2">{{ row.term }}</dt>
              <dd class="px-4 py-2.5 font-medium text-ink">{{ row.detail }}</dd>
            </div>
          </dl>
        </section>
      </div>

      <!-- Kanan: panel harga & aksi -->
      <aside class="lg:col-span-5">
        <div class="rounded-card border border-line bg-white p-6 max-md:p-4 lg:sticky lg:top-28">
          <UiChip>{{ categoryLabel }}</UiChip>
          <h1 class="mt-3 text-[32px] font-semibold leading-10 text-ink max-md:text-xl max-md:leading-snug">{{ product.judul_produk }}</h1>

          <div class="mt-5 rounded-control bg-surface-soft p-4">
            <template v-if="product.group_price">
              <div class="flex items-center justify-between text-sm">
                <span class="text-ink-2">Harga satuan</span>
                <span class="text-ink-3 line-through">{{ formatRupiah(product.harga) }}/{{ product.satuan_jual }}</span>
              </div>
              <div class="mt-3 flex flex-wrap items-baseline justify-between gap-4">
                <span class="text-sm text-[#4B5F59]">Harga grosir</span>
                <span class="text-[28px] font-semibold leading-[36px] text-[#065F46] max-md:text-2xl max-md:leading-8">{{ formatRupiah(product.group_price) }}/{{ product.satuan_jual }}</span>
              </div>
              <div v-if="!isSoldOut && savings > 0" class="mt-2 flex justify-end">
                <span class="rounded-full bg-spark px-3 py-1 text-xs font-semibold text-ink">Hemat {{ formatRupiah(savings) }}/{{ product.satuan_jual }}</span>
              </div>
              <p v-if="product.min_group_qty" class="mt-4 flex gap-1.5 border-t border-line pt-3 text-sm text-ink-2">
                <UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />
                Harga grosir berlaku bila total pesanan grup minimal {{ product.min_group_qty }} {{ product.satuan_jual }}.
              </p>
            </template>
            <template v-else>
              <div class="flex flex-wrap items-end justify-between gap-2">
                <span class="text-sm font-medium text-ink">Harga satuan</span>
                <span class="text-[32px] font-semibold leading-10 text-ink max-md:text-2xl max-md:leading-8">{{ formatRupiah(product.harga) }}/{{ product.satuan_jual }}</span>
              </div>
              <p class="mt-3 text-sm text-ink-3">Harga grosir belum tersedia untuk barang ini.</p>
            </template>
          </div>

          <!-- Stok -->
          <div class="mt-5">
            <div class="flex items-center justify-between text-sm">
              <span class="text-ink-2">Stok tersedia</span>
              <span :class="isSoldOut ? 'font-semibold text-danger' : 'font-semibold text-ink'">{{ isSoldOut ? 'Habis' : `${product.available_stock} ${product.satuan_jual}` }}</span>
            </div>
            <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
              <div class="h-full rounded-full bg-mint" :style="{ width: `${stockPct}%` }" />
            </div>
            <p v-if="!isSoldOut && communityQty > 0" class="mt-2 text-sm text-ink-2">Sudah dipesan komunitas: {{ communityQty }} {{ product.satuan_jual }}</p>
          </div>

          <p v-if="isSoldOut" class="mt-4 flex gap-2 rounded-control bg-warning-bg px-4 py-3 text-sm text-warning">
            <UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />Barang tidak dapat dipesan ketika stok barang sedang kosong.
          </p>

          <!-- Aksi -->
          <div class="mt-5 space-y-3">
            <template v-if="!isOwner">
              <UiButton block @click="$emit('contact', product)">
                <template #icon><UiIcon name="message-square" :size="16" /></template>Hubungi Penjual
              </UiButton>
              <UiButton block variant="secondary" :disabled="isSoldOut" @click="$emit('share', product)">
                <template #icon><UiIcon name="users" :size="16" /></template>Bagikan ke Komunitas
              </UiButton>
            </template>
            <template v-else>
              <UiButton block @click="$emit('edit', product)">
                <template #icon><UiIcon name="file-text" :size="16" /></template>Edit Barang
              </UiButton>
              <UiButton block variant="secondary" @click="$emit('share', product)">
                <template #icon><UiIcon name="users" :size="16" /></template>Bagikan ke Komunitas
              </UiButton>
            </template>
          </div>

          <!-- Penjual -->
          <div class="mt-6 flex items-start gap-3 border-t border-line pt-5">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface-soft text-brand"><UiIcon name="store" :size="20" /></span>
            <div class="min-w-0 flex-1">
              <p class="text-lg font-semibold text-ink">{{ storeName }}</p>
              <p class="text-sm text-ink-2">{{ sellerMeta }}</p>
            </div>
            <button type="button" class="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand hover:underline" @click="$emit('view-store', product.owner_slug || product.owner_id)">
              Lihat Toko<UiIcon name="arrow-up-right" :size="14" />
            </button>
          </div>
          <p v-if="!isSoldOut" class="mt-4 flex gap-1.5 text-sm text-ink-2">
            <UiIcon name="lock" :size="16" class="mt-0.5 shrink-0" />Nomor WhatsApp hanya dibagikan jika penjual memilih membagikannya di chat.
          </p>
          <div v-if="!isOwner" class="mt-4 border-t border-[#D7E0DD] pt-4">
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-[10px] border border-[#B42318] bg-white px-3.5 py-2 text-[13px] font-medium text-[#B42318] transition hover:bg-[#FEF0EE]"
              @click="$emit('report', product)"
            >
              Laporkan barang ini
            </button>
          </div>
        </div>
      </aside>
    </div>

    <!-- Barang lain dari toko -->
    <section v-if="otherProducts.length" class="mt-16 lg:mt-20" aria-labelledby="pd-others">
      <div class="flex items-center justify-between gap-4">
        <h2 id="pd-others" class="text-[28px] font-semibold leading-9 text-ink">Barang lain dari {{ storeName }}</h2>
        <button type="button" class="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline" @click="$emit('view-store', product.owner_slug || product.owner_id)">
          Lihat semua<UiIcon name="arrow-right" :size="14" />
        </button>
      </div>
      <div class="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <ShowcaseCard
          v-for="other in otherProducts"
          :key="other.id"
          :product="other"
          :current-user-id="currentUserId"
          @open-detail="$emit('open', $event)"
          @view-store="(s) => $emit('view-store', s)"
          @contact-product="(p) => $emit('contact', p)"
          @report="(p) => $emit('report', p)"
          @edit-product="(p) => $emit('edit', p)"
          @share-product="(p) => $emit('share', p)"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ShowcaseProduct, UserProfile } from '../types';
import { mapToUnifiedCategory } from '../lib/apriori';
import { formatRupiah } from '../lib/format';
import ShowcaseCard from './ShowcaseCard.vue';
import UiButton from './ui/UiButton.vue';
import UiChip from './ui/UiChip.vue';
import UiIcon from './ui/UiIcon.vue';

const props = defineProps<{
  product: ShowcaseProduct;
  allProducts: ShowcaseProduct[];
  seller?: UserProfile | null;
  currentUserId?: string | null;
  /** Jumlah yang sudah dipesan komunitas lewat paket beli bareng (bila diketahui). */
  communityQty?: number;
}>();

defineEmits<{
  (e: 'back'): void;
  (e: 'open', product: ShowcaseProduct): void;
  (e: 'contact', product: ShowcaseProduct): void;
  (e: 'share', product: ShowcaseProduct): void;
  (e: 'edit', product: ShowcaseProduct): void;
  (e: 'report', product: ShowcaseProduct): void;
  (e: 'view-store', slugOrId: string): void;
}>();

const activeIndex = ref(0);
watch(() => props.product.id, () => { activeIndex.value = 0; });

const photos = computed(() => [props.product.foto_produk].filter(Boolean));
const activePhoto = computed(() => photos.value[activeIndex.value] || props.product.foto_produk);
const categoryLabel = computed(() => mapToUnifiedCategory(props.product.kategori_kreatif, 'product'));
const isOwner = computed(() => Boolean(props.currentUserId) && props.product.owner_id === props.currentUserId);
const isSoldOut = computed(() => props.product.status === 'habis' || Number(props.product.available_stock) <= 0);
const savings = computed(() => (props.product.group_price ? Math.max(0, props.product.harga - props.product.group_price) : 0));
const communityQty = computed(() => Math.max(0, Number(props.communityQty) || 0));
const stockPct = computed(() => {
  if (isSoldOut.value) return 0;
  const stock = Number(props.product.available_stock) || 0;
  const total = stock + communityQty.value;
  return total > 0 ? Math.max(4, Math.round((stock / total) * 100)) : 100;
});
const storeName = computed(() => props.product.owner_toko || props.seller?.nama_toko_profesi || props.product.owner_nama || 'Toko UMKM');
const sellerMeta = computed(() => {
  const parts = [props.seller?.area_kota, `${props.product.owner_transaksi_selesai ?? props.seller?.jumlah_transaksi_selesai ?? 0} transaksi selesai`].filter(Boolean);
  return parts.join(' · ');
});
function formatUnitLabel(unit?: string): string {
  const raw = (unit || '').trim();
  const key = raw.toLowerCase();
  const map: Record<string, string> = {
    kg: 'Kilogram (kg)',
    g: 'Gram (g)',
    gram: 'Gram (g)',
    l: 'Liter (L)',
    liter: 'Liter (L)',
    ml: 'Mililiter (ml)',
    pcs: 'Pieces (pcs)',
    pack: 'Pack (pack)',
    dus: 'Dus / Box',
    box: 'Dus / Box',
    karung: 'Karung',
    jerigen: 'Jerigen',
    lembar: 'Lembar'
  };
  return map[key] || raw || '-';
}

const specRows = computed(() => [
  { term: 'Kategori', detail: categoryLabel.value },
  { term: 'Bahan dasar', detail: props.product.bahan_dasar || '-' },
  { term: 'Satuan', detail: formatUnitLabel(props.product.satuan_jual) },
  { term: 'Stok tersedia', detail: isSoldOut.value ? 'Habis' : `${props.product.available_stock} ${props.product.satuan_jual}` },
  { term: 'Minimum pesanan', detail: `${props.product.min_order || 1} ${props.product.satuan_jual}` },
  { term: 'Minimum pesanan grup', detail: props.product.min_group_qty ? `${props.product.min_group_qty} ${props.product.satuan_jual}` : '-' }
]);
const otherProducts = computed(() =>
  props.allProducts
    .filter((p) => p.owner_id === props.product.owner_id && p.id !== props.product.id && p.status === 'aktif')
    .slice(0, 3)
);
</script>
