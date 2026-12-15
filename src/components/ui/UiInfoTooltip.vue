<template>
  <span ref="rootRef" class="relative inline-flex items-center align-middle">
    <button
      type="button"
      class="inline-flex h-4 w-4 items-center justify-center rounded-full border border-ink-3/60 text-[10px] font-bold leading-none text-ink-3 transition hover:border-brand hover:text-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
      :aria-label="label || 'Informasi pengisian'"
      :aria-expanded="isOpen"
      @click.stop="toggle"
      @mouseenter="isOpen = true"
      @mouseleave="isOpen = false"
    >
      !
    </button>
    <span
      v-if="isOpen"
      role="tooltip"
      class="absolute bottom-full left-1/2 z-50 mb-2 w-60 -translate-x-1/2 rounded-lg border border-line bg-ink px-3 py-2 text-xs font-normal leading-relaxed text-white shadow-lg"
    >
      {{ text }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

defineProps<{
  text: string;
  label?: string;
}>();

const isOpen = ref(false);
const rootRef = ref<HTMLElement | null>(null);

function toggle() {
  isOpen.value = !isOpen.value;
}

function handleOutsideClick(event: MouseEvent) {
  if (!isOpen.value) return;
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
    isOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', handleOutsideClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleOutsideClick);
});
</script>
