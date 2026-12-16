<template>
  <!-- Sidebar filter Katalog sesuai Figma (8:822): Kategori, Jangkauan Jarak, Harga, Reset. -->
  <aside class="rounded-card border border-line bg-white p-6" aria-label="Filter katalog">
    <button
      type="button"
      class="flex w-full items-center justify-between text-sm font-medium text-ink lg:hidden"
      :aria-expanded="isOpen"
      @click="isOpen = !isOpen"
    >
      Filter
      <UiIcon name="chevron-down" :size="20" :class="['transition', isOpen ? 'rotate-180' : '']" />
    </button>

    <div :class="[isOpen ? 'mt-5 block' : 'hidden', 'space-y-5 lg:mt-0 lg:block']">
      <!-- Kategori -->
      <section>
        <h3 class="micro-label text-ink-3">Kategori</h3>
        <ul class="mt-3 space-y-1">
          <li v-for="cat in categories" :key="cat">
            <button
              type="button"
              :aria-pressed="category === cat"
              :class="[
                'flex w-full items-center justify-between gap-3 rounded-[10px] px-3.5 py-2.5 text-left text-[14px] leading-[22px] transition',
                category === cat ? 'bg-[#E3F1EC] font-semibold text-[#065F46]' : 'font-normal text-[#0F2A24] hover:bg-surface-soft'
              ]"
              @click="$emit('update:category', cat)"
            >
              <span class="flex min-w-0 items-center gap-2.5">
                <img :src="getCategoryIcon(cat)" :alt="cat" class="h-5 w-5 shrink-0 object-contain" />
                <span class="truncate">{{ cat === 'Semua' ? 'Semua kategori' : cat }}</span>
              </span>
              <span
                v-if="categoryCounts && categoryCounts[cat] !== undefined"
                :class="['shrink-0 text-[13px] font-medium tabular-nums', category === cat ? 'text-[#065F46]' : 'text-[#7A8C86]']"
              >
                {{ categoryCounts[cat] }}
              </span>
            </button>
          </li>
        </ul>
      </section>

      <!-- Jangkauan jarak -->
      <section class="border-t border-[#D7E0DD] pt-5">
        <div class="flex items-center justify-between gap-2">
          <h3 class="micro-label text-ink-3">Jangkauan Jarak</h3>
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline disabled:text-ink-3"
            :disabled="isLocating"
            @click="detectLocation"
          >
            <UiIcon name="map-pin" :size="14" />
            {{ isLocating ? 'Membaca...' : 'Lokasi saya' }}
          </button>
        </div>
        <p class="mt-3 text-sm font-medium text-ink">{{ radiusLabel }}</p>
        <input
          v-model.number="sliderValue"
          type="range"
          min="1"
          :max="SLIDER_MAX"
          step="1"
          aria-label="Jangkauan jarak dalam km"
          class="mt-3 w-full accent-[#065F46]"
        />
        <div class="mt-1 flex justify-between text-xs text-ink-3">
          <span>1 km</span>
          <span>Semua jarak</span>
        </div>
      </section>

      <!-- Harga -->
      <section class="border-t border-[#D7E0DD] pt-5">
        <h3 class="micro-label text-ink-3">Harga</h3>
        <div class="mt-3 grid grid-cols-2 gap-3">
          <label class="block">
            <span class="micro-label text-ink-3">Min</span>
            <input
              :value="priceMin ?? ''"
              type="number"
              min="0"
              inputmode="numeric"
              placeholder="Rp0"
              :class="[inputClass, 'mt-1']"
              @change="emitPrice('update:priceMin', $event)"
            />
          </label>
          <label class="block">
            <span class="micro-label text-ink-3">Maks</span>
            <input
              :value="priceMax ?? ''"
              type="number"
              min="0"
              inputmode="numeric"
              placeholder="Rp∞"
              :class="[inputClass, 'mt-1']"
              @change="emitPrice('update:priceMax', $event)"
            />
          </label>
        </div>
      </section>

      <button type="button" class="text-sm font-medium text-brand hover:underline" @click="$emit('reset')">
        Reset semua filter
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { showToast } from '../composables/useToast';
import UiIcon from './ui/UiIcon.vue';
import { inputClass } from './ui/inputClass';

defineProps<{
  categories: string[];
  category: string;
  categoryCounts?: Record<string, number>;
  priceMin: number | null;
  priceMax: number | null;
}>();

const emit = defineEmits<{
  (e: 'update:category', value: string): void;
  (e: 'update:priceMin', value: number | null): void;
  (e: 'update:priceMax', value: number | null): void;
  (e: 'reset'): void;
}>();

const { radiusKm, viewerCoords } = useWasteApp();
const isOpen = ref(false);
const isLocating = ref(false);

/** Posisi paling kanan slider berarti Semua Jarak (lintas wilayah). */
function getCategoryIcon(cat: string): string {
  const normalized = cat.toLowerCase();
  if (normalized === 'semua') return '/TemuUsaha%20(1)/SVG.png';
  if (normalized.includes('bahan')) return '/TemuUsaha%20(1)/SVG-1.png';
  if (normalized.includes('kemasan')) return '/TemuUsaha%20(1)/SVG-2.png';
  if (normalized.includes('kuliner')) return '/TemuUsaha%20(1)/SVG-3.png';
  if (normalized.includes('fesyen') || normalized.includes('batik')) return '/TemuUsaha%20(1)/SVG-4.png';
  return '/TemuUsaha%20(1)/SVG-5.png';
}

const SLIDER_MAX = 51;

const sliderValue = computed({
  get: () => (radiusKm.value === null ? SLIDER_MAX : Math.min(radiusKm.value, SLIDER_MAX - 1)),
  set: (value: number) => {
    radiusKm.value = value >= SLIDER_MAX ? null : value;
  }
});

const radiusLabel = computed(() => (radiusKm.value === null ? 'Semua jarak (lintas wilayah)' : `Sampai ${radiusKm.value} km`));

function emitPrice(event: 'update:priceMin' | 'update:priceMax', e: Event) {
  const raw = (e.target as HTMLInputElement).value.trim();
  const value = raw === '' ? null : Math.max(0, Number(raw));
  if (event === 'update:priceMin') emit('update:priceMin', Number.isFinite(value) ? value : null);
  else emit('update:priceMax', Number.isFinite(value) ? value : null);
}

function detectLocation() {
  if (!navigator.geolocation) {
    showToast('Perangkat Anda tidak mendukung penggunaan lokasi.');
    return;
  }
  isLocating.value = true;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      viewerCoords.value = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      isLocating.value = false;
      showToast('Lokasi pencarian berhasil diperbarui.');
    },
    () => {
      isLocating.value = false;
      showToast('Lokasi belum dapat dibaca. Periksa izin lokasi perangkat.');
    },
    { enableHighAccuracy: false, timeout: 10000 }
  );
}
</script>
