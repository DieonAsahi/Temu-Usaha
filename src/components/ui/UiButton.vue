<template>
  <component
    :is="href ? 'a' : 'button'"
    :href="href"
    :type="href ? undefined : type"
    :disabled="href ? undefined : disabled || loading"
    :aria-busy="loading || undefined"
    :class="classes"
  >
    <slot name="icon" />
    <slot />
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue';

/**
 * Tombol DS v2 (4.2): primary, secondary, secondary-danger, ghost; ukuran default 44px, small 36px,
 * icon (lingkaran 40px). Maksimal satu primary per area konten. Destruktif tidak pernah merah solid.
 */
const props = withDefaults(defineProps<{
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'md' | 'sm' | 'icon';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  loading?: boolean;
  block?: boolean;
  href?: string;
}>(), { variant: 'primary', size: 'md', type: 'button', disabled: false, loading: false, block: false });

const variantClass: Record<string, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover border border-brand hover:border-brand-hover',
  secondary: 'bg-white text-brand border border-line hover:bg-surface-soft',
  danger: 'bg-white text-danger border border-danger hover:bg-danger-bg',
  ghost: 'bg-transparent text-brand border border-transparent hover:bg-surface-soft'
};

const sizeClass: Record<string, string> = {
  md: 'min-h-[44px] px-4 text-sm rounded-control',
  sm: 'min-h-[36px] px-3 text-sm rounded-control',
  icon: 'h-10 w-10 rounded-full justify-center'
};

const classes = computed(() => [
  'inline-flex items-center justify-center gap-2 font-semibold transition whitespace-nowrap',
  'disabled:cursor-not-allowed disabled:border-surface-soft disabled:bg-surface-soft disabled:text-ink-3',
  variantClass[props.variant],
  sizeClass[props.size],
  props.block ? 'w-full' : ''
]);
</script>
