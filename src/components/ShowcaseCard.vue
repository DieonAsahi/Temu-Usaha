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
        class="absolute top-2 left-2 bg-emerald-900/85 backdrop-blur text-emerald-100 border border-emerald-500/30 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm"
      >
        ✨ {{ product.kategori_kreatif }}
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
        <!-- Badge Bahan Dasar Sisa (Highlight Sirkular) -->
        <div class="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold px-2.5 py-1 rounded-lg">
          <span class="text-amber-600 font-bold">Bahan Sisa Layak Pakai:</span>
          <span class="truncate max-w-[200px]">{{ product.bahan_dasar_sisa }}</span>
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
            <span class="text-xs text-slate-400">Harga: </span>
            <span class="text-base font-extrabold text-emerald-800 font-heading">
              Rp {{ (product.harga || 0).toLocaleString('id-ID') }}
            </span>
            <span class="text-xs font-medium text-slate-500"> / {{ product.satuan_jual }}</span>
          </div>
          <span class="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
            Min. {{ product.min_order }} {{ product.satuan_jual }}
          </span>
        </div>

        <!-- Identitas Pemilik & Toko -->
        <div class="bg-slate-50 rounded-xl p-2.5 flex items-center justify-between gap-2 border border-slate-100">
          <div class="min-w-0">
            <button
              type="button"
              @click="$emit('view-store', product.owner_slug || product.owner_id)"
              class="text-xs font-bold text-slate-800 hover:text-emerald-700 truncate block text-left transition"
            >
              🏪 {{ product.owner_toko || product.owner_nama }}
            </button>
            <p class="text-[11px] text-slate-500 flex items-center gap-1">
              <span>✅ {{ product.owner_transaksi_selesai || 0 }} deal sukses</span>
            </p>
          </div>

          <button
            v-if="product.owner_slug"
            type="button"
            @click="$emit('view-store', product.owner_slug)"
            class="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 underline shrink-0 min-h-[36px] px-2 flex items-center"
          >
            Katalog
          </button>
        </div>
      </div>

      <!-- Tombol Aksi Langsung (Public WA Chat - Tanpa Login) -->
      <div class="pt-2 flex flex-col gap-2">
        <a
          v-if="whatsappOrderUrl"
          :href="whatsappOrderUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="w-full bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-sm py-2.5 px-4 rounded-xl min-h-[44px] flex items-center justify-center gap-2 shadow-sm transition"
        >
          <span>💬</span>
          <span>Pesan via WhatsApp (Langsung)</span>
        </a>
        <p v-else class="rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">Nomor WhatsApp toko belum tersedia.</p>

        <div class="flex items-center justify-between text-[11px] text-slate-400 px-1">
          <span>100% Non-AI • Transaksi Terbuka</span>
          <button
            type="button"
            @click="$emit('report', product)"
            class="hover:text-rose-600 transition"
          >
            Laporkan
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { ShowcaseProduct } from '../types';

const props = defineProps<{
  product: ShowcaseProduct;
}>();

defineEmits<{
  (e: 'view-store', slugOrId: string): void;
  (e: 'report', product: ShowcaseProduct): void;
}>();

const whatsappOrderUrl = computed(() => {
  const rawWa = props.product.owner_wa || '';
  if (!rawWa) return '';
  let cleanWa = rawWa.replace(/\D/g, '');
  if (cleanWa.startsWith('0')) cleanWa = '62' + cleanWa.slice(1);
  if (!cleanWa.startsWith('62')) cleanWa = '62' + cleanWa;

  const msg = `Halo ${props.product.owner_toko || props.product.owner_nama}, saya tertarik memesan produk "${props.product.judul_produk}" (dibuat dari ${props.product.bahan_dasar_sisa}) di TemuUsaha seharga Rp ${(props.product.harga || 0).toLocaleString('id-ID')}/${props.product.satuan_jual}. Apakah masih tersedia?`;

  return `https://wa.me/${cleanWa}?text=${encodeURIComponent(msg)}`;
});
</script>
