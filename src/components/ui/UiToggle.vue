<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :aria-label="label"
    :disabled="disabled || locked"
    :class="[
      'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition',
      modelValue ? (locked ? 'bg-brand/50' : 'bg-brand') : 'bg-line',
      disabled && !locked ? 'cursor-not-allowed opacity-60' : ''
    ]"
    @click="emit('update:modelValue', !modelValue)"
  >
    <span
      :class="[
        'inline-flex h-5 w-5 items-center justify-center rounded-full bg-white transition',
        modelValue ? 'translate-x-[22px]' : 'translate-x-0.5'
      ]"
    >
      <svg v-if="locked" class="h-3 w-3 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true">
        <rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 1 1 8 0v3" />
      </svg>
    </span>
  </button>
</template>

<script setup lang="ts">
/** Toggle DS v2: 44x24px, aktif hijau tua, mati #D7E0DD, terkunci hijau 50% dengan ikon gembok. */
defineProps<{ modelValue: boolean; label?: string; disabled?: boolean; locked?: boolean }>();
const emit = defineEmits<{ (event: 'update:modelValue', value: boolean): void }>();
</script>
