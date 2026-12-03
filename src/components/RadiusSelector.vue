<template>
  <div class="min-w-0 bg-white rounded-2xl p-3 sm:p-4 border border-[#D7E0DD] shadow-sm space-y-3">
    <button type="button" class="flex w-full items-center justify-between gap-2 text-left lg:hidden" @click="isExpanded = !isExpanded">
      <span class="min-w-0 text-xs font-semibold text-slate-700 truncate">Jangkauan: {{ radiusKm === null ? 'Semua Jarak' : `${radiusKm} km` }}</span>
      <span class="shrink-0 text-xs font-bold text-[#065F46]">{{ isExpanded ? 'Tutup' : 'Ubah' }}</span>
    </button>
    <div :class="isExpanded ? 'block space-y-3' : 'hidden lg:block lg:space-y-3'">
    <!-- Baris 1: Label & Tombol Lokasi Saya -->
    <div class="space-y-1">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
          Jangkauan Pencarian
        </span>
        <button
          type="button"
          @click="handleDetectGps"
          :disabled="isLocating"
          class="inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 bg-[#EEF2F1] hover:bg-slate-200 active:bg-slate-300 text-slate-800 text-xs font-semibold rounded-xl transition disabled:opacity-60 min-h-[44px]"
          title="Gunakan lokasi perangkat untuk memperkirakan jarak"
        >
          <svg v-if="!isLocating" class="w-4 h-4 text-[#065F46]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <svg v-else class="w-4 h-4 text-[#065F46] animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
          <span>{{ isLocating ? 'Membaca...' : 'Lokasi Saya' }}</span>
        </button>
      </div>
      <!-- Baris 2: Nilai Aktif Satu Baris Bersih -->
      <p class="text-base font-semibold text-[#065F46] truncate">
        {{ radiusKm === null ? 'Semua Jarak (Lintas Wilayah)' : `Dalam radius ${radiusKm} km` }}
      </p>
    </div>

    <!-- Presets Cepat: Semua Jarak penuh di atas + grid 2x2 simetris -->
    <div class="space-y-2">
      <button
        type="button"
        @click="selectPreset(null)"
        :class="[
          'w-full px-3 py-2 text-xs font-semibold rounded-xl transition min-h-[44px]',
          radiusKm === null
            ? 'bg-[#065F46] text-white shadow-sm'
            : 'bg-[#EEF2F1] text-slate-800 hover:bg-slate-200'
        ]"
      >
        Semua Jarak (Lintas Wilayah)
      </button>
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="item in distancePresets"
          :key="item.key"
          type="button"
          @click="selectPreset(item.value)"
          :class="[
            'px-3 py-2 text-xs font-semibold rounded-xl transition min-h-[44px]',
            radiusKm === item.value
              ? 'bg-[#065F46] text-white shadow-sm'
              : 'bg-[#EEF2F1] text-slate-800 hover:bg-slate-200'
          ]"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <!-- Input Jarak Bebas (Tanpa Batas Maksimal) -->
    <div class="space-y-1.5 pt-2 border-t border-[#D7E0DD]">
      <label class="block text-xs font-semibold text-slate-700" for="free-radius-input">
        Atur jarak bebas (km)
      </label>
      <div class="flex items-center gap-2">
        <input
          id="free-radius-input"
          v-model="radiusInput"
          type="number"
          min="1"
          step="1"
          placeholder="Contoh: 150, 500"
          @keyup.enter="applyRadiusInput"
          @change="applyRadiusInput"
          class="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-[#065F46] focus:bg-white"
        />
        <button
          type="button"
          @click="applyRadiusInput"
          class="min-h-[44px] shrink-0 rounded-xl border border-[#D7E0DD] bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-[#F7FAF9]"
        >
          Terapkan
        </button>
      </div>
      <p v-if="validationMessage" class="text-xs font-semibold text-[#B91C1C]" role="alert">{{ validationMessage }}</p>
    </div>

    <!-- Info Privasi Jarak -->
    <div class="p-2.5 bg-[#F7FAF9] border border-[#D7E0DD] rounded-xl text-[11px] text-slate-600">
      Jarak hanya perkiraan. Alamat tepat Anda tidak ditampilkan di katalog.
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { showToast } from '../composables/useToast';

const { radiusKm, viewerCoords } = useWasteApp();

const isLocating = ref(false);
const isExpanded = ref(false);

const distancePresets: Array<{ key: string; label: string; value: number }> = [
  { key: '5', label: '5 km', value: 5 },
  { key: '25', label: '25 km', value: 25 },
  { key: '100', label: '100 km', value: 100 },
  { key: '500', label: '500 km', value: 500 }
];

const radiusInput = ref(radiusKm.value === null ? '' : String(radiusKm.value));
const validationMessage = ref('');

function selectPreset(value: number | null) {
  validationMessage.value = '';
  radiusKm.value = value;
  radiusInput.value = value === null ? '' : String(value);
}

function applyRadiusInput() {
  const trimmed = String(radiusInput.value ?? '').trim();
  if (!trimmed) {
    validationMessage.value = '';
    radiusKm.value = null;
    return;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 1) {
    validationMessage.value = 'Jarak harus berupa angka minimal 1 km, atau kosongkan untuk Semua Jarak.';
    return;
  }
  validationMessage.value = '';
  const rounded = Math.round(value);
  radiusKm.value = rounded;
  radiusInput.value = String(rounded);
}

watch(radiusKm, (value) => {
  if (value === null) {
    radiusInput.value = '';
    validationMessage.value = '';
    return;
  }
  if (!Number.isFinite(value) || value < 1) {
    radiusKm.value = null;
    return;
  }
  radiusInput.value = String(Math.round(value));
});

async function handleDetectGps() {
  if (!navigator.geolocation) {
    showToast('Perangkat Anda tidak mendukung penggunaan lokasi.');
    return;
  }
  isLocating.value = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      viewerCoords.value = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude
      };
      isLocating.value = false;
      showToast('Lokasi pencarian berhasil diperbarui.');
    },
    () => {
      isLocating.value = false;
      showToast('Lokasi tidak dapat diakses. Periksa izin lokasi perangkat dan coba lagi.');
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}
</script>
