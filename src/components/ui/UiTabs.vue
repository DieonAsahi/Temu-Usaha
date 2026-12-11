<template>
  <div class="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-surface-soft p-1 no-scrollbar" role="tablist">
    <button
      v-for="tab in tabs"
      :key="tab.value"
      type="button"
      role="tab"
      :aria-selected="modelValue === tab.value"
      :class="[
        'inline-flex min-h-[36px] items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm transition',
        modelValue === tab.value ? 'bg-mint-tint font-semibold text-brand' : 'font-medium text-ink-2 hover:text-ink'
      ]"
      @click="emit('update:modelValue', tab.value)"
    >
      <UiIcon v-if="tab.icon" :name="tab.icon" :size="16" />
      {{ tab.label }}
      <span v-if="tab.count" class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white">
        {{ tab.count > 99 ? '99+' : tab.count }}
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
/** Tab & switch DS v2 (4.4): lintasan Surface Soft bulat penuh, tab aktif Mint Tint teks hijau tua w600. */
import UiIcon from './UiIcon.vue';

defineProps<{ modelValue: string; tabs: Array<{ value: string; label: string; count?: number; icon?: string }> }>();
const emit = defineEmits<{ (event: 'update:modelValue', value: string): void }>();
</script>
