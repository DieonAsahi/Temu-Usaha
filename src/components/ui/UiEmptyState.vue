<template>
  <div class="flex flex-col items-center rounded-card border border-line bg-white px-6 py-12 text-center sm:py-16">
    <span class="flex h-16 w-16 items-center justify-center rounded-full bg-surface-soft text-teal">
      <slot name="icon">
        <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" /><path stroke-linecap="round" d="m16 16 4 4" />
        </svg>
      </slot>
    </span>
    <h3 class="mt-4 text-lg font-semibold text-ink">{{ title }}</h3>
    <p v-if="description" class="mt-1 max-w-md text-sm text-ink-2">{{ description }}</p>
    <div v-if="$slots.default" class="mt-5"><slot /></div>
  </div>
</template>

<script setup lang="ts">
/** Kartu kosong DS v2 (4.6): lingkaran Surface Soft 64px dengan ikon teal, H3, deskripsi Small, tombol secondary/ghost. */
defineProps<{ title: string; description?: string }>();
</script>
