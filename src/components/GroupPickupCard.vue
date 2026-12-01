<template>
  <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition p-4 sm:p-5 flex flex-col justify-between space-y-4">
    <!-- Header Kloter & Status -->
    <div class="space-y-2">
      <div class="flex items-start justify-between gap-2">
        <span class="text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
          Patungan Angkut
        </span>

        <span
          :class="[
            'text-[11px] font-extrabold px-2.5 py-0.5 rounded-full',
            pickup.status === 'terbuka'
              ? 'bg-emerald-100 text-emerald-800'
              : pickup.status === 'penuh'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-slate-100 text-slate-700'
          ]"
        >
          {{ pickup.status === 'terbuka' ? 'Terbuka' : pickup.status === 'penuh' ? 'Kuota Penuh' : pickup.status }}
        </span>
      </div>

      <!-- Judul Kloter -->
      <h3 class="font-heading font-bold text-base text-slate-900 leading-snug">
        {{ pickup.judul_kloter }}
      </h3>

      <!-- Bahan Baku Terkait -->
      <p class="text-xs text-slate-600 flex items-center gap-1.5">
        <span class="font-medium text-slate-700">Bahan: {{ pickup.listing_judul }}</span>
      </p>
    </div>

    <!-- Progress Kuota Patungan -->
    <div class="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-2">
      <div class="flex items-center justify-between text-xs font-bold">
        <span class="text-slate-600">Alokasi Terkumpul</span>
        <span class="text-emerald-700">
          {{ safeCollected }} / {{ safeTarget }} {{ pickup.satuan }} ({{ percentage }}%)
        </span>
      </div>

      <!-- Progress Bar -->
      <div class="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
        <div
          class="bg-emerald-600 h-2.5 rounded-full transition-all duration-500"
          :style="{ width: `${percentage}%` }"
        ></div>
      </div>

      <div class="flex items-center justify-between text-[11px] text-slate-500 pt-1">
        <span>Sisa kuota: <strong>{{ remainingVolume }} {{ pickup.satuan }}</strong></span>
        <span>{{ (pickup.members || []).length }} UMKM bergabung</span>
      </div>
      <ul v-if="pickup.members?.length" class="space-y-1 border-t border-slate-200 pt-2 text-[11px] text-slate-600">
        <li v-for="member in pickup.members" :key="member.id" class="flex justify-between gap-2">
          <span class="truncate">{{ member.user_nama || 'Anggota UMKM' }}</span>
          <strong class="shrink-0">{{ member.volume_diambil }} {{ pickup.satuan }}</strong>
        </li>
      </ul>
    </div>

    <!-- Detail Rencana & Biaya -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
      <div class="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
        <p class="text-[11px] text-slate-400">Rencana Pengambilan:</p>
        <p class="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
          <span>{{ formatDate(pickup.tanggal_rencana) }}</span>
        </p>
      </div>

      <div class="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
        <p class="text-[11px] text-slate-400">Estimasi Patungan:</p>
        <p class="font-extrabold text-slate-800 flex items-center gap-1 mt-0.5 font-heading">
          <span>Rp {{ (pickup.estimasi_patungan_per_orang || 0).toLocaleString('id-ID') }} / orang</span>
        </p>
      </div>
    </div>

    <!-- Area Kumpul & Penggagas -->
    <div class="text-xs text-slate-600 space-y-1">
      <p class="flex items-start gap-1">
        <span class="shrink-0 text-slate-500">Area:</span>
        <span class="font-medium text-slate-800">{{ pickup.area_kumpul }}</span>
      </p>
      <p class="flex items-center gap-1">
        <span class="shrink-0 text-slate-500">Inisiator:</span>
        <span class="font-medium text-slate-800">{{ pickup.creator_toko || pickup.creator_nama }}</span>
      </p>
    </div>

    <!-- Tombol Aksi -->
    <div class="pt-2 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
      <!-- Jika sudah tergabung -->
      <template v-if="pickup.is_joined">
        <div class="flex-1 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 min-h-[44px]">
          <span>Anda Tergabung di Kloter Ini</span>
        </div>
        <a
          :href="whatsappCreatorUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="bg-[#065F46] hover:bg-[#064E3B] text-white font-bold text-xs py-2 px-4 rounded-xl flex items-center justify-center gap-1.5 min-h-[44px] transition shrink-0"
        >
          <span>Hubungi Inisiator</span>
        </a>
        <button
          type="button"
          @click="$emit('leave-kloter', pickup.id)"
          class="min-h-[44px] shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-800 hover:bg-rose-100"
        >
          Batalkan Keikutsertaan
        </button>
      </template>

      <!-- Jika kuota penuh -->
      <template v-else-if="pickup.status === 'penuh'">
        <button
          type="button"
          disabled
          class="w-full bg-slate-100 text-slate-400 font-bold text-xs py-2.5 px-4 rounded-xl min-h-[44px] cursor-not-allowed"
        >
          Kuota kloter sudah penuh
        </button>
      </template>

      <!-- Jika masih terbuka -->
      <template v-else>
        <button
          type="button"
          @click="$emit('join-kloter', pickup)"
          class="w-full bg-[#065F46] hover:bg-[#064E3B] text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl min-h-[44px] flex items-center justify-center gap-2 transition"
        >
          <span>Gabung Kloter Patungan</span>
        </button>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { GroupPickup } from '../types';

const props = defineProps<{
  pickup: GroupPickup;
}>();

defineEmits<{
  (e: 'join-kloter', pickup: GroupPickup): void;
  (e: 'leave-kloter', pickupId: string): void;
}>();

const percentage = computed(() => {
  const target = Number(props.pickup.target_volume);
  const collected = Number(props.pickup.volume_terkumpul);
  if (!Number.isFinite(target) || !Number.isFinite(collected) || target <= 0) return 0;
  const pct = Math.round((collected / target) * 100);
  return Math.min(100, Math.max(0, pct));
});
const safeCollected = computed(() => {
  const value = Number(props.pickup.volume_terkumpul);
  return Number.isFinite(value) ? Math.max(0, value) : 0;
});
const safeTarget = computed(() => {
  const value = Number(props.pickup.target_volume);
  return Number.isFinite(value) ? Math.max(0, value) : 0;
});
const remainingVolume = computed(() => Math.max(0, safeTarget.value - safeCollected.value));

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

const whatsappCreatorUrl = computed(() => {
  const rawWa = props.pickup.creator_wa || '6281234567001';
  let cleanWa = rawWa.replace(/\D/g, '');
  if (cleanWa.startsWith('0')) cleanWa = '62' + cleanWa.slice(1);
  if (!cleanWa.startsWith('62')) cleanWa = '62' + cleanWa;

  const msg = `Halo ${props.pickup.creator_nama}, saya peserta di kloter patungan "${props.pickup.judul_kloter}" di TemuUsaha. Ingin konfirmasi koordinasi penjemputan tanggal ${props.pickup.tanggal_rencana}.`;
  return `https://wa.me/${cleanWa}?text=${encodeURIComponent(msg)}`;
});
</script>
