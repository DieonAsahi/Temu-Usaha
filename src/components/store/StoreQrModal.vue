<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F2A24]/40 p-4" @click.self="$emit('close')">
      <section role="dialog" aria-modal="true" aria-labelledby="qr-title" class="flex max-h-[88dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-[20px] border border-[#D7E0DD] bg-white shadow-xl">
        <header class="flex items-start justify-between gap-3 border-b border-[#D7E0DD] px-6 py-5">
          <div>
            <h2 id="qr-title" class="text-[18px] font-semibold leading-[26px] text-[#0F2A24]">QR Code Toko</h2>
            <p class="mt-0.5 text-[13px] leading-[20px] text-[#4B5F59]">Bagikan ke pelanggan lewat cetakan atau media sosial.</p>
          </div>
          <button type="button" aria-label="Tutup" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#4B5F59] hover:bg-[#F7FAF9]" @click="$emit('close')">
            <UiIcon name="x" :size="18" />
          </button>
        </header>

        <div class="flex flex-1 flex-col items-center overflow-y-auto px-6 py-6 text-center">
          <div class="inline-flex items-center justify-center rounded-[16px] border border-[#D7E0DD] bg-white p-5">
            <div class="h-[192px] w-[192px]" v-html="svg" />
          </div>
          <p class="mt-4 text-[16px] font-semibold text-[#0F2A24]">{{ storeName }}</p>
          <p class="mt-1 inline-flex items-center gap-1.5 text-[13px] text-[#4B5F59]">
            <UiIcon name="link" :size="14" class="shrink-0" />
            <span>{{ displayUrl(url) }}</span>
          </p>
          <p class="mt-4 text-[13px] text-[#0F2A24]">Format SVG tetap tajam di ukuran apa pun.</p>
          <div class="mt-4 flex w-full items-start gap-2.5 rounded-[12px] bg-[#EEF6F3] px-4 py-3 text-left">
            <UiIcon name="info" :size="16" class="mt-0.5 shrink-0 text-[#065F46]" />
            <p class="text-[12.5px] leading-[19px] text-[#4B5F59]">Cetak di kemasan atau meja kasir. Pengunjung langsung masuk ke halaman tokomu.</p>
          </div>
        </div>

        <footer class="flex items-center justify-between gap-3 border-t border-[#D7E0DD] px-6 py-4">
          <button type="button" class="px-2 py-2 text-[13px] font-medium text-[#0F2A24] hover:text-[#065F46]" @click="$emit('close')">Tutup</button>
          <div class="flex items-center gap-2.5">
            <button
              type="button"
              class="inline-flex h-[40px] items-center gap-1.5 rounded-[10px] border border-[#D7E0DD] bg-white px-4 text-[13px] font-medium text-[#065F46] hover:bg-[#F7FAF9]"
              @click="copy"
            >
              <UiIcon :name="copied ? 'check' : 'copy'" :size="16" class="text-[#065F46]" />
              <span>{{ copied ? 'Tersalin' : 'Salin Tautan' }}</span>
            </button>
            <button
              type="button"
              class="inline-flex h-[40px] items-center gap-1.5 rounded-[10px] bg-[#065F46] px-4 text-[13px] font-medium text-white hover:bg-[#054E3A]"
              @click="downloadQrSvg(url, `qr-${slug}.svg`)"
            >
              <UiIcon name="download" :size="16" />
              <span>Unduh QR</span>
            </button>
          </div>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { displayUrl, downloadQrSvg, qrSvg, storeUrl } from '../../lib/qr';
import { useModalDismiss } from '../../composables/useModalDismiss';
import UiIcon from '../ui/UiIcon.vue';

const props = defineProps<{ slug: string; storeName: string }>();
const emit = defineEmits<{ (e: 'close'): void }>();
const isOpen = ref(true);
useModalDismiss(isOpen, () => emit('close'));

const url = computed(() => storeUrl(props.slug));
const svg = computed(() => qrSvg(url.value));
const copied = ref(false);
async function copy() {
  try {
    await navigator.clipboard.writeText(url.value);
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 2000);
  } catch {
    // clipboard ditolak
  }
}
</script>
