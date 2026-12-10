<template>
  <article :class="['rounded-card p-4 sm:p-6', inverse ? 'bg-brand text-white' : 'border border-line bg-white']">
    <p :class="['text-micro font-medium uppercase', inverse ? 'text-mint-tint' : 'text-ink-3']">{{ label }}</p>
    <p :class="['mt-2 break-words text-2xl font-semibold lg:text-[32px] lg:leading-[40px]', inverse ? 'text-white' : 'text-ink']">{{ value }}</p>
    <p v-if="context" :class="['mt-1 text-sm', inverse ? 'text-mint-tint' : 'text-ink-2']">{{ context }}</p>
    <slot />
  </article>
</template>

<script setup lang="ts">
/** Kartu metrik mikro DS v2 (4.6): label Micro, angka besar, satu baris konteks. Inverse maksimal satu per halaman. */
defineProps<{ label: string; value: string; context?: string; inverse?: boolean }>();
</script>
