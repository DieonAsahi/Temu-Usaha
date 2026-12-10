<template>
  <span :class="['inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium', styles[variant]]">
    <svg v-if="icon === 'check'" class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    <svg v-else-if="icon === 'clock'" class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path stroke-linecap="round" d="M12 7.5V12l3 2" /></svg>
    <svg v-else-if="icon === 'refresh'" class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5" /></svg>
    <slot />
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

/**
 * Chip & badge DS v2 (4.5). `status` memilih tampilan resmi:
 * kategori, terbuka, negosiasi (Dikunci & Negosiasi), selesai, menunggu, setuju, belum-setuju,
 * konfirmasi-ulang, peran (Sementara/Ketua/Admin), hemat (Spark, maksimal sekali per layar).
 */
type ChipStatus = 'kategori' | 'terbuka' | 'negosiasi' | 'selesai' | 'menunggu' | 'setuju' | 'belum-setuju' | 'konfirmasi-ulang' | 'peran' | 'hemat';
const props = withDefaults(defineProps<{ status?: ChipStatus }>(), { status: 'kategori' });

const styles: Record<string, string> = {
  tint: 'bg-mint-tint text-brand',
  soft: 'border border-line bg-surface-soft text-ink-2',
  solid: 'bg-brand text-white',
  warning: 'bg-warning-bg text-warning',
  spark: 'bg-spark text-ink font-semibold'
};

const map: Record<ChipStatus, { variant: string; icon?: string }> = {
  kategori: { variant: 'tint' },
  terbuka: { variant: 'soft' },
  negosiasi: { variant: 'tint' },
  selesai: { variant: 'solid', icon: 'check' },
  menunggu: { variant: 'soft', icon: 'clock' },
  setuju: { variant: 'tint', icon: 'check' },
  'belum-setuju': { variant: 'soft', icon: 'clock' },
  'konfirmasi-ulang': { variant: 'warning', icon: 'refresh' },
  peran: { variant: 'tint' },
  hemat: { variant: 'spark' }
};

const variant = computed(() => map[props.status].variant);
const icon = computed(() => map[props.status].icon);
</script>
