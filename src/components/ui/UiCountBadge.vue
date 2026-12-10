<template>
  <span
    v-if="count > 0"
    :class="['inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold leading-none text-white', ring ? 'ring-2 ring-white' : '']"
  >{{ count > 99 ? '99+' : count }}</span>
</template>

<script setup lang="ts">
/** Badge hitungan DS v2 (4.1): pil #065F46, angka putih 12px w600, tinggi 20px, 99+ di atas 99. Lonceng memakai ring putih. */
withDefaults(defineProps<{ count: number; ring?: boolean }>(), { ring: false });
</script>
