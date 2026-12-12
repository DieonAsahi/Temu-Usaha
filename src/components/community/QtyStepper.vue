<template>
  <!-- Stepper porsi: tombol kurang/tambah 1 satuan, isian bebas desimal. -->
  <div class="inline-flex h-9 items-center rounded-control border border-line bg-white">
    <button type="button" aria-label="Kurangi porsi" class="flex h-full w-8 items-center justify-center text-ink-2 hover:text-brand disabled:opacity-40" :disabled="modelValue <= 0" @click="set(modelValue - 1)">
      <UiIcon name="minus" :size="14" />
    </button>
    <label class="flex items-center gap-1 px-1 text-sm text-ink">
      <span class="sr-only">Porsi ({{ unit }})</span>
      <input :value="modelValue" type="number" min="0" step="any" :max="max" class="w-12 border-0 bg-transparent p-0 text-center text-sm font-semibold focus:outline-none focus:ring-0" @change="set(Number(($event.target as HTMLInputElement).value))" />
      <span class="text-xs text-ink-2">{{ unit }}</span>
    </label>
    <button type="button" aria-label="Tambah porsi" class="flex h-full w-8 items-center justify-center text-ink-2 hover:text-brand disabled:opacity-40" :disabled="max !== undefined && modelValue >= max" @click="set(modelValue + 1)">
      <UiIcon name="plus" :size="14" />
    </button>
  </div>
</template>

<script setup lang="ts">
import UiIcon from '../ui/UiIcon.vue';

const props = defineProps<{ modelValue: number; unit: string; max?: number }>();
const emit = defineEmits<{ (e: 'update:modelValue', value: number): void }>();

function set(value: number) {
  let next = Number.isFinite(value) ? Math.max(0, Math.round(value * 100) / 100) : 0;
  if (props.max !== undefined) next = Math.min(next, props.max);
  emit('update:modelValue', next);
}
</script>
