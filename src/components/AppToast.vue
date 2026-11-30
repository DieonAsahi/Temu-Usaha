<template>
  <div class="fixed right-4 top-20 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
    <div
      v-for="message in messages"
      :key="message.id"
      :class="[
        'rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg',
        message.kind === 'success'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
          : message.kind === 'error'
          ? 'border-rose-200 bg-rose-50 text-rose-900'
          : 'border-slate-200 bg-white text-slate-800'
      ]"
      role="status"
    >
      {{ message.text }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { useToast } from '../composables/useToast';

const { messages } = useToast();
</script>
