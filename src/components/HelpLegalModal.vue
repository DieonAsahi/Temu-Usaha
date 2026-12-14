<template>
  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-4" @click.self="$emit('close')">
    <div
      class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl"
    >
      <!-- Header Modal -->
      <div class="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <div>
          <h2 class="text-base sm:text-lg font-black text-slate-900">
            Syarat Penggunaan & Panduan Keamanan
          </h2>
          <p class="text-[11px] text-slate-500 font-medium">
            Pedoman keselamatan, barang terlarang, dan batasan tanggung jawab
          </p>
        </div>
        <button
          type="button"
          aria-label="Tutup syarat penggunaan"
          @click="$emit('close')"
          class="min-h-[44px] min-w-[44px] rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 flex items-center justify-center text-sm font-bold transition"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <!-- Content -->
      <div class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 text-xs font-medium leading-relaxed text-slate-700 sm:px-5">
        <!-- 1. Barang terlarang -->
        <div class="p-4 bg-red-50 border border-red-200 rounded-2xl space-y-2">
          <div class="flex items-center gap-1.5 text-red-950 font-black text-sm">
            <span>Daftar Barang Terlarang (Dilarang Keras Diposting)</span>
          </div>
          <p class="text-red-900 text-[11px]">
            Platform TemuUsaha secara tegas melarang posting dan transaksi barang berbahaya berikut:
          </p>
          <ul class="list-disc list-inside space-y-1 text-red-900 text-[11px] pl-1 font-semibold">
            <li><strong>Bahan Kimia Berbahaya / Medis:</strong> Oli bekas, aki, bahan kimia industri beracun, dan jarum medis.</li>
            <li><strong>Elektronik & Baterai:</strong> Baterai lithium, PCB elektronik bekas rusak.</li>
            <li><strong>Obat-obatan & Farmasi:</strong> Obat kedaluwarsa, kosmetik kimia berbahaya.</li>
            <li><strong>Daging Mentah & Bangkai:</strong> Potongan daging mentah hewan atau kotoran infeksius.</li>
            <li><strong>Makanan Konsumsi Manusia:</strong> Platform tidak memfasilitasi makanan untuk manusia; hanya bahan organik afkir untuk pakan larva maggot / ternak.</li>
          </ul>
        </div>

        <!-- 2. BATASAN TANGGUNG JAWAB PLATFORM -->
        <div class="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-2">
          <div class="flex items-center gap-1.5 text-amber-950 font-black text-sm">
            <span>Batasan Tanggung Jawab Platform</span>
          </div>
          <ul class="list-disc list-inside space-y-1 text-amber-900 text-[11px] pl-1">
            <li>Platform hanya mempertemukan pengguna dan tidak memeriksa fisik barang.</li>
            <li>Platform tidak menjamin mutu/kualitas pasokan dan tidak memfasilitasi pertemuan.</li>
            <li>Pengambilan barang dilakukan mandiri oleh pencari pasokan atas kesepakatan bersama via chat atau WhatsApp.</li>
            <li>Tidak ada sistem pembayaran di dalam aplikasi; transaksi uang atau barter disepakati langsung oleh kedua pihak.</li>
          </ul>
        </div>

        <!-- 3. PANDUAN KESELAMATAN PERTEMUAN -->
        <div class="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
          <div class="flex items-center gap-1.5 text-slate-900 font-black text-sm">
            <span>Panduan Keselamatan Serah Terima Pasokan</span>
          </div>
          <ul class="list-disc list-inside space-y-1 text-slate-600 text-[11px] pl-1">
            <li>Bertemu di tempat terang pada siang hari.</li>
            <li>Bawa rekan saat mengambil barang dalam jumlah atau volume besar.</li>
            <li>Ambil sampel kecil terlebih dahulu untuk menguji kesesuaian bahan baku.</li>
            <li><strong>Jangan pernah mentransfer uang di muka</strong> kepada pihak yang belum Anda kenal.</li>
          </ul>
        </div>

        <!-- 4. KEBIJAKAN PRIVASI LOKASI (UU PDP) -->
        <div class="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-1.5">
          <div class="flex items-center gap-1.5 text-emerald-950 font-black text-sm">
            <span>Privasi Lokasi (UU Perlindungan Data Pribadi)</span>
          </div>
          <p class="text-emerald-900 text-[11px] leading-relaxed">
            Lokasi yang terlihat oleh orang lain hanya perkiraan. Alamat dan posisi tepat Anda tidak ditampilkan kepada publik.
          </p>
        </div>

        <button
          @click="$emit('close')"
          class="w-full min-h-[44px] py-3 bg-[#065F46] hover:bg-[#064E3B] text-white font-extrabold text-xs rounded-xl transition"
        >
          Saya Mengerti & Setuju dengan Aturan Platform
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { toRef } from 'vue';
import { useModalDismiss } from '../composables/useModalDismiss';

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits(['close']);
useModalDismiss(toRef(props, 'isOpen'), () => emit('close'));
</script>
