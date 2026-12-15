<template>
  <span ref="rootRef" class="relative inline-flex items-center align-middle">
    <button
      type="button"
      class="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#065F46]/40 text-[11px] font-semibold leading-none text-[#065F46] transition hover:border-[#065F46] focus:outline-none focus:ring-2 focus:ring-[#065F46]/30"
      :aria-label="label || 'Informasi pengisian'"
      :aria-expanded="isOpen"
      @click.stop.prevent="toggle"
    >
      !
    </button>
    <span
      v-if="isOpen"
      role="tooltip"
      class="absolute bottom-full left-1/2 z-30 mb-2 w-max max-w-[240px] -translate-x-1/2 rounded-lg border border-line bg-ink px-3 py-2 text-xs font-normal leading-relaxed text-white shadow-lg"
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

const instanceId = `ui-tooltip-${Math.random().toString(36).slice(2, 10)}`;
const isOpen = ref(false);
const rootRef = ref<HTMLElement | null>(null);

function toggle() {
  const next = !isOpen.value;
  isOpen.value = next;
  if (next) {
    window.dispatchEvent(new CustomEvent('ui-tooltip:open', { detail: instanceId }));
  }
}

function handleOtherOpen(event: Event) {
  const customEvent = event as CustomEvent<string>;
  if (customEvent.detail !== instanceId) {
    isOpen.value = false;
  }
}

function handleOutsideClick(event: MouseEvent) {
  if (!isOpen.value) return;
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
    isOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', handleOutsideClick);
  window.addEventListener('ui-tooltip:open', handleOtherOpen);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleOutsideClick);
  window.removeEventListener('ui-tooltip:open', handleOtherOpen);
});
</script>
