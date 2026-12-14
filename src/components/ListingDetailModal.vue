<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-4" @click.self="emit('close')">
    <div
      class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl"
    >
      <!-- Header Modal -->
      <div class="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <div class="flex items-center gap-2">
          <span class="text-xs font-black uppercase tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
            {{ listing.category_nama || 'Pasokan Usaha' }}
          </span>
          <span class="text-xs text-slate-500 font-semibold">•</span>
          <span class="text-xs font-bold text-emerald-800 flex items-center gap-1">
            <span>{{ listing.jarak_teks || 'Dekat Anda' }}</span>
          </span>
        </div>
        <button
          type="button"
          aria-label="Tutup detail bahan"
          @click="$emit('close')"
          class="min-h-[44px] min-w-[44px] rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 flex items-center justify-center text-sm font-bold transition"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <!-- Body Modal -->
      <div class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
        <!-- Galeri Foto (1-3 foto) -->
        <div class="space-y-2">
          <div class="w-full h-60 sm:h-72 rounded-2xl overflow-hidden bg-slate-100 relative">
            <img
              :src="activePhoto"
              :alt="listing.judul"
              class="w-full h-full object-cover"
            />
            <!-- Indikator Jarak -->
            <div class="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur px-3 py-1 rounded-xl text-white text-xs font-bold flex items-center gap-1.5">
              <span>Perkiraan Jarak:</span>
              <span class="text-emerald-300 font-black">{{ listing.jarak_teks || 'dekat' }}</span>
            </div>
          </div>

          <!-- Thumbnails jika lebih dari 1 foto -->
          <div v-if="listing.foto_urls && listing.foto_urls.length > 1" class="flex gap-2 overflow-x-auto pb-1">
            <button
              v-for="(photo, idx) in listing.foto_urls"
              :key="idx"
              @click="activePhotoIdx = idx"
              :class="[
                'w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition',
                activePhotoIdx === idx ? 'border-brand-600 scale-105' : 'border-transparent opacity-70 hover:opacity-100'
              ]"
            >
              <img :src="photo" class="w-full h-full object-cover" />
            </button>
          </div>
        </div>

        <!-- Judul & Harga / Skema -->
        <div>
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <span
              v-if="listing.jenis_harga === 'gratis'"
              class="text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800"
            >
              Gratis (Hibah)
            </span>
            <span
              v-else-if="listing.jenis_harga === 'barter'"
              class="text-xs font-extrabold px-3 py-1 rounded-full bg-amber-100 text-amber-900"
            >
              Skema Barter
            </span>
            <span
              v-else
              class="text-xs font-extrabold px-3 py-1 rounded-full bg-brand-100 text-brand-900"
            >
              Rp {{ (listing.nominal_harga || 0).toLocaleString('id-ID') }} / {{ listing.satuan }}
            </span>

            <span class="text-xs font-bold text-slate-500">
              Stok Tersedia: <strong class="text-slate-900">{{ listing.stok }} {{ listing.satuan }}</strong>
            </span>
          </div>

          <h2 class="text-lg sm:text-xl font-black text-slate-900 leading-snug">
            {{ listing.judul }}
          </h2>

          <div v-if="listing.keterangan_barter" class="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-medium">
            <strong>Keterangan Barter:</strong> {{ listing.keterangan_barter }}
          </div>
        </div>

        <!-- Deskripsi -->
        <div class="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-1">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-600">Keterangan Pasokan</h4>
          <p class="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed whitespace-pre-line">
            {{ listing.deskripsi }}
          </p>
        </div>

        <!-- Rincian Pengambilan & Satuan -->
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div class="text-slate-400 font-bold uppercase text-[10px]">Metode Ambil</div>
            <div class="font-extrabold text-slate-800 mt-0.5">Pencari Ambil Sendiri</div>
          </div>
          <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div class="text-slate-400 font-bold uppercase text-[10px]">Estimasi Berat</div>
            <div class="font-extrabold text-slate-800 mt-0.5">
              {{ listing.berat_per_satuan_kg ? `~${listing.berat_per_satuan_kg} kg/${listing.satuan}` : 'Sesuai kesepakatan' }}
            </div>
          </div>
        </div>

        <!-- Profil pemasok dan informasi kepercayaan -->
        <div class="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-black text-sm shrink-0">
                {{ listing.nama_tampilan.charAt(0) }}
              </div>
              <div>
                <div class="font-black text-slate-900 text-sm">
                  {{ listing.nama_tampilan }}
                </div>
                <div v-if="listing.nama_toko_profesi" class="text-xs font-bold text-emerald-900">
                  {{ listing.nama_toko_profesi }}
                </div>
              </div>
            </div>

            <!-- Tombol Ikuti Pemasok -->
            <button
              @click="handleToggleFollow"
              :class="[
                'min-h-[44px] px-3 py-1.5 text-xs font-bold rounded-xl border transition flex items-center gap-1',
                listing.is_following
                  ? 'bg-amber-50 text-amber-900 border-amber-200'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              ]"
            >
              <span>{{ listing.is_following ? 'Mengikuti' : 'Ikuti Pemasok' }}</span>
            </button>
          </div>

          <!-- Tanda Kepercayaan -->
          <TrustBadge
            :nama-toko-profesi="listing.nama_toko_profesi"
            :jumlah-transaksi-selesai="listing.transaksi_selesai"
            :tanggal-bergabung="listing.dibuat_pada"
          />
        </div>

        <!-- Kotak Permintaan Jumlah Sebelum Chat -->
        <div class="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="text-xs font-bold text-slate-700">Jumlah yang Dibutuhkan:</label>
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                @click="requestedQty = Math.max(1, requestedQty - 1)"
                class="min-h-[44px] min-w-[44px] bg-white border border-slate-300 rounded-lg font-bold text-slate-700 hover:bg-slate-100"
              >
                -
              </button>
              <input
                type="number"
                min="1"
                :max="listing.stok"
                v-model.number="requestedQty"
                aria-label="Jumlah yang dibutuhkan"
                class="min-h-[44px] w-16 text-center text-xs font-extrabold bg-white border border-slate-300 rounded-lg py-1 text-slate-900 outline-none"
              />
              <button
                type="button"
                aria-label="Tambah jumlah"
                @click="requestedQty = Math.min(listing.stok, requestedQty + 1)"
                class="min-h-[44px] min-w-[44px] bg-white border border-slate-300 rounded-lg font-bold text-slate-700 hover:bg-slate-100"
              >
                +
              </button>
              <span class="text-xs font-bold text-slate-600">{{ listing.satuan }}</span>
            </div>
          </div>
          <p class="text-[11px] text-slate-600 leading-relaxed">
            Menekan tombol <strong>Hubungi Pemasok</strong> akan membuka ruang chat di TemuUsaha untuk menyepakati detail pesanan, harga, dan jadwal penjemputan.
          </p>
        </div>

        <!-- Action Buttons -->
        <div class="space-y-2 pt-1">
          <button
            v-if="listing.status === 'aktif' && listing.stok > 0 && listing.jenis_harga !== 'barter'"
            type="button"
            @click="$emit('share-listing', listing)"
            class="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            {{ listing.user_id === currentUserId ? 'Bagikan ke Komunitas' : 'Ajukan Beli Bareng' }}
          </button>
          <!-- Tanya jawab melalui chat sebelum koordinasi lanjutan -->
          <button
            @click="$emit('contact-chat', { listing, quantity: requestedQty })"
            class="w-full min-h-[44px] py-3 px-4 bg-[#065F46] hover:bg-[#064E3B] text-white font-bold text-xs sm:text-sm rounded-xl transition flex items-center justify-center gap-2"
          >
            <span>Hubungi Pemasok</span>
            <span>({{ requestedQty }} {{ listing.satuan }})</span>
          </button>

          <!-- Tombol Laporkan Postingan -->
          <div class="flex flex-wrap justify-between items-center gap-2 pt-2">
            <span class="text-[11px] text-slate-600">
              Menemukan Bahan Kimia Berbahaya / Medis atau pelanggaran?
            </span>
            <button
              @click="$emit('open-report', listing)"
              class="min-h-[44px] px-2 text-xs text-[#B91C1C] hover:underline font-bold flex items-center gap-1"
            >
              <span>Laporkan Postingan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { WasteListing } from '../types';
import { useWasteApp } from '../composables/useWasteApp';
import TrustBadge from './TrustBadge.vue';
import { useModalDismiss } from '../composables/useModalDismiss';

const props = defineProps<{
  listing: WasteListing;
  currentUserId?: string | null;
}>();

const emit = defineEmits(['close', 'open-report', 'contact-chat', 'share-listing']);
const isOpen = ref(true);
useModalDismiss(isOpen, () => emit('close'));

const { toggleFollowSupplier } = useWasteApp();

const activePhotoIdx = ref(0);
const requestedQty = ref(1);

const activePhoto = computed(() => {
  if (props.listing.foto_urls && props.listing.foto_urls.length > 0) {
    return props.listing.foto_urls[activePhotoIdx.value] || props.listing.foto_urls[0];
  }
  return 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80';
});

function handleToggleFollow() {
  toggleFollowSupplier(props.listing.user_id);
}
</script>
