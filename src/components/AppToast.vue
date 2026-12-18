<template>
  <div class="fixed bottom-20 right-4 z-[90] flex w-[calc(100vw-2rem)] max-w-[360px] flex-col gap-2.5 max-md:bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-5" aria-live="polite">
    <div
      v-for="message in messages"
      :key="message.id"
      class="overflow-hidden rounded-[12px] border border-[#D7E0DD] bg-white shadow-lg"
      role="status"
    >
      <div class="flex items-start gap-3 px-4 py-3">
        <UiIcon :name="iconOf(message.kind)" :size="18" :class="['mt-0.5 shrink-0', iconColorOf(message.kind)]" />
        <div class="min-w-0 flex-1">
          <p class="text-[13px] font-semibold leading-[19px] text-[#0F2A24]">{{ message.text }}</p>
          <p v-if="message.description" class="mt-0.5 text-[12px] leading-[18px] text-[#4B5F59]">{{ message.description }}</p>
        </div>
        <button
          type="button"
          aria-label="Tutup notifikasi"
          class="-mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#7A8C86] hover:bg-[#F7FAF9] hover:text-[#0F2A24]"
          @click="dismissToast(message.id)"
        >
          <UiIcon name="x" :size="14" />
        </button>
      </div>
      <div class="h-[3px] w-full bg-[#F2F6F5]">
        <div
          :class="['h-full toast-progress', barColorOf(message.kind)]"
          :style="{ animationDuration: `${message.duration}ms` }"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useToast, type ToastKind } from '../composables/useToast';
import UiIcon from './ui/UiIcon.vue';

const { messages, dismissToast } = useToast();

function iconOf(kind: ToastKind) {
  if (kind === 'success') return 'check-circle';
  if (kind === 'warning') return 'alert-triangle';
  if (kind === 'error') return 'alert-circle';
  return 'info';
}

function iconColorOf(kind: ToastKind) {
  if (kind === 'success') return 'text-[#065F46]';
  if (kind === 'warning') return 'text-[#B45309]';
  if (kind === 'error') return 'text-[#B91C1C]';
  return 'text-[#4B5F59]';
}

function barColorOf(kind: ToastKind) {
  if (kind === 'success') return 'bg-[#065F46]';
  if (kind === 'warning') return 'bg-[#B45309]';
  if (kind === 'error') return 'bg-[#B91C1C]';
  return 'bg-[#7A8C86]';
}
</script>

<style scoped>
@keyframes toast-shrink {
  from { width: 100%; }
  to { width: 0%; }
}
.toast-progress {
  animation-name: toast-shrink;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}
</style>
