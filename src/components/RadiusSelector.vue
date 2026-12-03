<template>
  <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
    <!-- Jangkauan Pencarian -->
    <div class="flex items-center justify-between gap-2 mb-3">
      <div>
        <label class="text-xs font-bold uppercase tracking-wider text-slate-500">
          Jangkauan Pencarian
        </label>
        <div class="flex items-baseline gap-1.5 mt-0.5">
          <template v-if="radiusKm === null">
            <span class="text-xl font-black text-emerald-800">
              Semua Jarak
            </span>
            <span class="text-xs font-bold text-slate-600">
              (Lintas Wilayah)
            </span>
          </template>
          <template v-else>
            <span class="text-2xl font-black text-emerald-800">
              {{ radiusKm }}
            </span>
            <span class="text-sm font-bold text-slate-600">
              Kilometer
            </span>
          </template>
        </div>
      </div>

      <!-- Gunakan lokasi saya -->
      <button
        type="button"
        @click="handleDetectGps"
        :disabled="isLocating"
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition disabled:opacity-60 min-h-[44px]"
        title="Gunakan lokasi perangkat untuk memperkirakan jarak"
      >
        <svg v-if="!isLocating" class="w-4 h-4 text-emerald-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <svg v-else class="w-4 h-4 text-emerald-700 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
        <span>{{ isLocating ? 'Membaca lokasi...' : 'Lokasi Saya' }}</span>
      </button>
    </div>

    <!-- Presets Cepat termasuk Semua Jarak (Lintas Wilayah) -->
    <div class="flex flex-wrap gap-1.5 mb-3">
      <button
        v-for="item in presets"
        :key="item.key"
        type="button"
        @click="selectPreset(item.value)"
        :class="[
          'px-2.5 py-1.5 text-xs font-bold rounded-xl transition min-h-[44px]',
          radiusKm === item.value
            ? 'bg-[#065F46] text-white shadow-sm'
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
        ]"
      >
        {{ item.label }}
      </button>
    </div>

    <!-- Input Jarak Bebas (Tanpa Batas Maksimal) -->
    <div class="space-y-2 pt-2 border-t border-slate-100">
      <label class="block text-xs font-bold text-slate-600">
        Atur jarak bebas (km)
        <div class="mt-1 flex gap-2">
          <input
            v-model="radiusInput"
            type="number"
            min="1"
            step="1"
            placeholder="Bebas (contoh: 150, 500, 1200)"
            @keyup.enter="applyRadiusInput"
            @change="applyRadiusInput"
            class="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <button
            type="button"
            @click="applyRadiusInput"
            class="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Terapkan
          </button>
        </div>
      </label>
      <p v-if="validationMessage" class="text-xs font-bold text-rose-700" role="alert">{{ validationMessage }}</p>
    </div>

    <!-- Info Privasi Jarak -->
    <div class="mt-3 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 flex items-center gap-2">
      <span>Jarak antar-pengguna hanya perkiraan. Lokasi dan alamat tepat Anda tidak ditampilkan.</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { showToast } from '../composables/useToast';

const { radiusKm, viewerCoords } = useWasteApp();

const isLocating = ref(false);

const presets: Array<{ key: string; label: string; value: number | null }> = [
  { key: 'all', label: 'Semua Jarak (Lintas Wilayah)', value: null },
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
