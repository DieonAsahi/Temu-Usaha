<template>
  <div class="space-y-1.5">
    <label v-if="label" :for="forId" class="block text-sm font-medium text-ink">
      {{ label }}<span v-if="required" class="ml-0.5 font-semibold text-danger" aria-hidden="true">*</span><UiInfoTooltip v-if="tooltip" :text="tooltip" />
    </label>
    <slot />
    <p v-if="error" class="flex items-center gap-1.5 text-sm text-danger" role="alert">
      <svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path stroke-linecap="round" d="M12 8v4.5M12 16h.01" />
      </svg>
      {{ error }}
    </p>
    <p v-else-if="helper" class="text-sm text-ink-3">{{ helper }}</p>
  </div>
</template>

<script setup lang="ts">
import UiInfoTooltip from './UiInfoTooltip.vue';

/**
 * Label form DS v2 (4.3): bintang merah #B42318 setelah label untuk field wajib,
 * field opsional tanpa keterangan, helper Small Text Muted, error dengan ikon alert-circle.
 */
defineProps<{ label?: string; forId?: string; required?: boolean; helper?: string; error?: string; tooltip?: string }>();
</script>
