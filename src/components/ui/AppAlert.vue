<template>
  <div :class="['flex items-start gap-3 rounded-[12px] border px-4 py-3 text-[13px] leading-[20px] text-[#0F2A24]', containerClass]" role="status">
    <UiIcon :name="iconName" :size="18" :class="['mt-0.5 shrink-0', iconClass]" />
    <div class="min-w-0 flex-1">
      <p v-if="title" class="font-semibold text-[#0F2A24]">{{ title }}</p>
      <div :class="title ? 'mt-0.5 text-[#4B5F59]' : ''">
        <slot />
      </div>
    </div>
    <button
      v-if="dismissible"
      type="button"
      aria-label="Tutup pemberitahuan"
      class="-mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#4B5F59] hover:bg-black/5"
      @click="$emit('dismiss')"
    >
      <UiIcon name="x" :size="14" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from './UiIcon.vue';

const props = withDefaults(
  defineProps<{
    variant?: 'info' | 'success' | 'warning' | 'error';
    title?: string;
    dismissible?: boolean;
  }>(),
  { variant: 'info', dismissible: false }
);

defineEmits<{ (e: 'dismiss'): void }>();

const containerClass = computed(() => {
  if (props.variant === 'success') return 'border-[#8BCDB6] bg-[#E3F1EC]';
  if (props.variant === 'warning') return 'border-[#FCD34D] bg-[#FEF3C7]';
  if (props.variant === 'error') return 'border-[#FECACA] bg-[#FEF2F2]';
  return 'border-[#D7E0DD] bg-white';
});

const iconName = computed(() => {
  if (props.variant === 'success') return 'check-circle';
  if (props.variant === 'warning') return 'alert-triangle';
  if (props.variant === 'error') return 'alert-circle';
  return 'info';
});

const iconClass = computed(() => {
  if (props.variant === 'success') return 'text-[#065F46]';
  if (props.variant === 'warning') return 'text-[#B45309]';
  if (props.variant === 'error') return 'text-[#B91C1C]';
  return 'text-[#4B5F59]';
});
</script>
