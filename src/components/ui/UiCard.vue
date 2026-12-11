<template>
  <component :is="as" :class="['border border-line bg-white', large ? 'rounded-modal' : 'rounded-card', paddingClass]">
    <slot />
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue';

/** Kartu DS v2 (3, 4.6): putih, border 1px #D7E0DD, tanpa bayangan, radius 16px (besar 20px). */
const props = withDefaults(defineProps<{ as?: string; large?: boolean; padding?: 'none' | 'sm' | 'md' }>(), { as: 'section', large: false, padding: 'md' });
const paddingClass = computed(() => ({ none: '', sm: 'p-4', md: 'p-4 sm:p-6' })[props.padding]);
</script>
