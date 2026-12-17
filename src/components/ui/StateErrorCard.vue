<template>
  <div class="mx-auto my-8 max-w-md rounded-[20px] border border-[#D7E0DD] bg-white p-8 text-center shadow-sm">
    <div :class="['mx-auto flex h-14 w-14 items-center justify-center rounded-2xl', iconWrapClass]">
      <UiIcon v-if="variant !== 'offline'" :name="iconName" :size="26" />
      <svg v-else class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.17-2.67M19 13a9.97 9.97 0 0 0-2.16-1.58M12 20h.01" />
      </svg>
    </div>

    <h2 class="mt-5 text-[20px] font-semibold leading-[28px] text-[#0F2A24]">{{ resolvedTitle }}</h2>
    <p class="mt-2 text-sm leading-[22px] text-[#4B5F59]">{{ resolvedDescription }}</p>

    <div class="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
      <button
        v-if="variant === 'server_error'"
        type="button"
        class="inline-flex h-[42px] items-center justify-center gap-2 rounded-[10px] bg-[#065F46] px-5 text-sm font-medium text-white transition-colors hover:bg-[#054E3A]"
        @click="$emit('retry')"
      >
        <UiIcon name="refresh" :size="16" />
        <span>{{ actionLabel || 'Coba Lagi' }}</span>
      </button>

      <button
        v-else-if="variant === 'offline'"
        type="button"
        class="inline-flex h-[42px] items-center justify-center gap-2 rounded-[10px] border border-[#D7E0DD] bg-white px-5 text-sm font-medium text-[#0F2A24] transition-colors hover:bg-[#F7FAF9]"
        @click="$emit('retry')"
      >
        <UiIcon name="refresh" :size="16" />
        <span>{{ actionLabel || 'Muat Ulang' }}</span>
      </button>

      <button
        v-if="variant === 'not_found'"
        type="button"
        class="inline-flex h-[42px] items-center justify-center gap-2 rounded-[10px] border border-[#D7E0DD] bg-white px-5 text-sm font-medium text-[#065F46] transition-colors hover:bg-[#F7FAF9]"
        @click="$emit('go-catalog')"
      >
        <span>{{ actionLabel || 'Ke Katalog →' }}</span>
      </button>

      <button
        v-else-if="variant === 'server_error'"
        type="button"
        class="inline-flex h-[42px] items-center justify-center px-4 text-sm font-medium text-[#4B5F59] hover:text-[#065F46]"
        @click="$emit('go-catalog')"
      >
        ← Kembali ke Katalog
      </button>
    </div>

    <div v-if="variant === 'server_error' && showHelpLink !== false" class="mt-6 border-t border-[#D7E0DD] pt-4">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5F59] hover:text-[#065F46] hover:underline"
        @click="$emit('open-help')"
      >
        <UiIcon name="info" :size="14" />
        <span>Jika terus terjadi, buka Bantuan &amp; Privasi.</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from './UiIcon.vue';

const props = withDefaults(
  defineProps<{
    variant: 'server_error' | 'not_found' | 'offline';
    title?: string;
    description?: string;
    actionLabel?: string;
    showHelpLink?: boolean;
  }>(),
  { showHelpLink: true }
);

defineEmits<{
  (e: 'retry'): void;
  (e: 'go-catalog'): void;
  (e: 'open-help'): void;
}>();

const iconName = computed(() => {
  if (props.variant === 'server_error') return 'alert-circle';
  if (props.variant === 'not_found') return 'search';
  return 'alert-circle';
});

const iconWrapClass = computed(() =>
  props.variant === 'server_error' ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'bg-[#F2F6F5] text-[#4B5F59]'
);

const resolvedTitle = computed(() => {
  if (props.title) return props.title;
  if (props.variant === 'server_error') return 'Ada kendala di sisi kami';
  if (props.variant === 'not_found') return 'Halaman tidak ditemukan';
  return 'Koneksi terputus';
});

const resolvedDescription = computed(() => {
  if (props.description) return props.description;
  if (props.variant === 'server_error') return 'Kami belum bisa memuat halaman ini. Datamu aman. Coba lagi sebentar lagi.';
  if (props.variant === 'not_found') return 'Tautan mungkin salah atau halamannya sudah dipindahkan.';
  return 'Periksa internetmu. Isian yang belum kamu simpan tetap aman di layar ini.';
});
</script>
