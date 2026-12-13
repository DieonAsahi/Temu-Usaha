<template>
  <div
    @click="$emit('click-detail', listing)"
    class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer flex flex-col group"
  >
    <!-- Foto Postingan (Foto 1 dengan indikator multi-foto) -->
    <div class="h-48 shrink-0 relative bg-slate-100 overflow-hidden">
      <img
        :src="mainPhoto"
        :alt="listing.judul"
        class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
        loading="lazy"
      />
      <!-- Badge Jumlah Foto -->
      <span
        v-if="listing.foto_urls && listing.foto_urls.length > 1"
        class="absolute bottom-2 left-2 bg-slate-900/80 backdrop-blur text-white text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
      >
        <span>{{ listing.foto_urls.length }} foto</span>
      </span>
      <span
        v-if="!listing.lokasi_terverifikasi"
        class="absolute top-10 left-2 bg-amber-100/95 text-amber-950 border border-amber-300 text-xs font-extrabold px-2 py-0.5 rounded-full"
      >
        Lokasi belum terverifikasi
      </span>

      <!-- Badge Jarak Perkiraan Aman (S2) -->
      <span
        class="absolute top-2 left-2 bg-white/95 text-slate-800 border border-slate-200 text-xs font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1"
      >
        <span>{{ listing.jarak_teks || 'Dekat Anda' }}</span>
      </span>
    </div>

    <!-- Konten Informasi Postingan -->
    <div class="p-4 flex-1 flex flex-col justify-between space-y-2">
      <div>
        <!-- Badge Rekomendasi (Riwayat / Apriori) -->
        <div v-if="listing.recommendation_badge" class="mb-1.5">
          <span
            :class="[
<<<<<<< HEAD
              'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold',
              listing.recommendation_badge === 'Sering Dibeli'
=======
              'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold',
              (listing.recommendation_badge === 'Sering Dibeli' || listing.recommendation_badge === 'Pernah Dibeli')
>>>>>>> integrasi-p0-p2
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : listing.recommendation_badge === 'Sesuai Pencarian'
                ? 'border-slate-300 bg-slate-100 text-slate-800'
                : 'border-slate-300 bg-white text-slate-700'
            ]"
          >
            <svg v-if="(listing.recommendation_badge === 'Sering Dibeli' || listing.recommendation_badge === 'Pernah Dibeli')" class="h-3 w-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="m5 12 4 4L19 7" />
            </svg>
            <svg v-else-if="listing.recommendation_badge === 'Sesuai Pencarian'" class="h-3 w-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">
              <circle cx="11" cy="11" r="6" /><path stroke-linecap="round" d="m19 19-3.5-3.5" />
            </svg>
            <svg v-else class="h-3 w-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 12h8M9 7H6a4 4 0 0 0 0 8h3m6-8h3a4 4 0 0 1 0 8h-3" />
            </svg>
            <span>{{ listing.recommendation_badge }}</span>
          </span>
        </div>

        <!-- Kategori & Jenis Harga -->
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
            <span>{{ listing.category_nama || 'Pasokan Usaha' }}</span>
          </span>

          <!-- Tag Harga / Barter / Gratis -->
          <span
            v-if="listing.jenis_harga === 'gratis'"
            class="text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800"
          >
            Gratis (Hibah)
          </span>
          <span
            v-else-if="listing.jenis_harga === 'barter'"
            class="text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900"
          >
            Barter
          </span>
          <span
            v-else
            class="text-xs font-extrabold px-2 py-0.5 rounded-full bg-brand-100 text-brand-900"
          >
            Rp{{ (listing.nominal_harga || 0).toLocaleString('id-ID') }} / {{ listing.satuan }}
          </span>
        </div>

        <!-- Judul -->
        <h3 class="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-brand-700 transition leading-snug line-clamp-1">
          {{ listing.judul }}
        </h3>

        <!-- Deskripsi singkat -->
        <p class="text-xs text-slate-500 font-medium line-clamp-2 mt-1 leading-relaxed">
          {{ listing.deskripsi }}
        </p>

        <!-- Stok Tersedia -->
        <div class="mt-2 flex items-center gap-2 text-xs">
          <span class="font-extrabold text-slate-800 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200">
            Stok: <strong class="text-emerald-900">{{ listing.stok }} {{ listing.satuan }}</strong>
            <span v-if="listing.berat_per_satuan_kg" class="text-slate-500 font-normal ml-1">
              (~{{ listing.berat_per_satuan_kg }} kg/{{ listing.satuan }})
            </span>
          </span>
          <span class="text-xs text-slate-600 font-medium">
            Pengambilan mandiri
          </span>
        </div>
      </div>

      <!-- Footer Kartu: Profil Pemasok & Tanda Kepercayaan -->
      <div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <div class="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700 shrink-0">
            {{ listing.nama_tampilan.charAt(0) }}
          </div>
          <div class="min-w-0 text-xs">
            <div class="font-bold text-slate-800 truncate">
              {{ listing.nama_tampilan }}
              <span v-if="listing.nama_toko_profesi" class="font-normal text-slate-500">
                ({{ listing.nama_toko_profesi }})
              </span>
            </div>
            <div class="text-xs text-emerald-800 font-semibold flex items-center gap-1">
              <span>{{ listing.transaksi_selesai || 0 }} transaksi selesai</span>
            </div>
          </div>
        </div>

        <!-- Tombol Ikuti Pemasok Cepat -->
        <button
          @click.stop="handleFollow"
          :class="[
            'min-h-[44px] min-w-[44px] px-3 py-1.5 text-xs font-bold rounded-xl border transition flex items-center justify-center gap-1 shrink-0',
            listing.is_following
              ? 'bg-amber-50 text-amber-900 border-amber-200'
              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
          ]"
          :title="listing.is_following ? 'Batal ikuti pemasok ini' : 'Ikuti pemasok ini untuk dapat notifikasi postingan baru'"
        >
          <span>{{ listing.is_following ? 'Diikuti' : 'Ikuti' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { WasteListing } from '../types';
import { useWasteApp } from '../composables/useWasteApp';

const props = defineProps<{
  listing: WasteListing;
}>();

defineEmits(['click-detail']);

const { toggleFollowSupplier } = useWasteApp();

const mainPhoto = computed(() => {
  if (props.listing.foto_urls && props.listing.foto_urls.length > 0) {
    return props.listing.foto_urls[0];
  }
  return 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80';
});

function handleFollow() {
  toggleFollowSupplier(props.listing.user_id);
}
</script>
