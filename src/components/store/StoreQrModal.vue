<template>
  <!-- Modal QR Code Toko sesuai Figma DESAIN FIKS 21:1946 -->
  <Teleport to="body">
    <div class="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4" @click.self="$emit('close')">
      <section role="dialog" aria-modal="true" aria-labelledby="qr-title" class="w-full max-w-[480px] overflow-hidden rounded-modal border border-line bg-white shadow-overlay">
        <header class="flex items-start justify-between gap-3 border-b border-line px-6 py-4">
          <div>
            <h2 id="qr-title" class="text-xl font-semibold text-ink">QR Code Toko</h2>
            <p class="text-sm text-ink-2">Bagikan ke pelanggan lewat cetakan atau media sosial.</p>
          </div>
          <button type="button" aria-label="Tutup" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="$emit('close')"><UiIcon name="x" :size="18" /></button>
        </header>
        <div class="px-6 py-6 text-center">
          <div class="mx-auto h-[192px] w-[192px] rounded-card border border-line bg-white p-3" v-html="svg" />
          <p class="mt-4 text-lg font-semibold text-ink">{{ storeName }}</p>
          <p class="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="link" :size="14" />{{ displayUrl(url) }}</p>
          <p class="mt-4 text-sm text-ink-2">Format SVG tetap tajam di ukuran apa pun.</p>
          <p class="mt-4 flex gap-2 rounded-control bg-mint-tint px-4 py-3 text-left text-sm text-brand"><UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />Cetak di kemasan atau meja kasir. Pengunjung langsung masuk ke halaman tokomu.</p>
        </div>
        <footer class="flex items-center justify-between gap-3 border-t border-line px-6 py-4">
          <UiButton variant="ghost" @click="$emit('close')">Tutup</UiButton>
          <div class="flex gap-2">
            <UiButton variant="secondary" @click="copy"><template #icon><UiIcon :name="copied ? 'check' : 'copy'" :size="16" /></template>{{ copied ? 'Tersalin' : 'Salin Tautan' }}</UiButton>
            <UiButton @click="downloadQrSvg(url, `qr-${slug}.svg`)"><template #icon><UiIcon name="download" :size="16" /></template>Unduh QR (SVG)</UiButton>
          </div>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { displayUrl, downloadQrSvg, qrSvg, storeUrl } from '../../lib/qr';
import UiButton from '../ui/UiButton.vue';
import UiIcon from '../ui/UiIcon.vue';

const props = defineProps<{ slug: string; storeName: string }>();
defineEmits<{ (e: 'close'): void }>();
const url = computed(() => storeUrl(props.slug));
const svg = computed(() => qrSvg(url.value));
const copied = ref(false);
async function copy() {
  try { await navigator.clipboard.writeText(url.value); copied.value = true; setTimeout(() => (copied.value = false), 2000); } catch { /* clipboard ditolak */ }
}
</script>
