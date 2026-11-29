<template>
  <nav class="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 shadow-lg px-1 py-1 max-w-xl mx-auto">
    <!-- Banner Cepat Pasang PWA di Ponsel -->
    <div v-if="canInstall" class="px-1 pb-1 pt-0.5">
      <button
        type="button"
        @click="promptInstall"
        class="w-full py-1 px-3 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 text-amber-950 font-extrabold text-[11px] rounded-lg shadow-sm flex items-center justify-center gap-1.5 border border-amber-500/30"
      >
        <span>📲</span>
        <span>Pasang Aplikasi TemuUsaha di Layar Utama (PWA)</span>
      </button>
    </div>

    <div class="grid grid-cols-6 items-center text-center">
      <!-- 1. Bahan Baku -->
      <button
        type="button"
        @click="$emit('update:tab', 'cari')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'cari' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <span class="text-base leading-none mb-0.5">📦</span>
        <span class="text-[10px] leading-tight">Bahan</span>
      </button>

      <!-- 2. Etalase Karya -->
      <button
        type="button"
        @click="$emit('update:tab', 'etalase')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'etalase' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <span class="text-base leading-none mb-0.5">✨</span>
        <span class="text-[10px] leading-tight">Karya</span>
      </button>

      <!-- 3. Patungan Angkut -->
      <button
        type="button"
        @click="$emit('update:tab', 'patungan')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'patungan' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <span class="text-base leading-none mb-0.5">🚚</span>
        <span class="text-[10px] leading-tight">Patungan</span>
      </button>

      <!-- 4. Kalkulator HPP & Kamus -->
      <button
        type="button"
        @click="$emit('update:tab', 'kalkulator-kamus')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'kalkulator-kamus' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <span class="text-base leading-none mb-0.5">🧮</span>
        <span class="text-[10px] leading-tight">HPP</span>
      </button>

      <!-- 5. Aktivitas (Transaksi & Notif) -->
      <button
        type="button"
        @click="$emit('update:tab', 'aktivitas')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center relative',
          currentTab === 'aktivitas' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <div class="relative">
          <span class="text-base leading-none mb-0.5">🔔</span>
          <span
            v-if="unreadCount > 0"
            class="absolute -top-1 -right-2 w-3.5 h-3.5 bg-red-600 text-white text-[9px] font-black rounded-full flex items-center justify-center animate-pulse"
          >
            {{ unreadCount }}
          </span>
        </div>
        <span class="text-[10px] leading-tight">Aktivitas</span>
      </button>

      <!-- 6. Akun -->
      <button
        type="button"
        @click="$emit('update:tab', 'akun')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'akun' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <span class="text-base leading-none mb-0.5">👤</span>
        <span class="text-[10px] leading-tight">Akun</span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { usePwaInstall } from '../composables/usePwaInstall';

defineProps<{
  currentTab: string;
}>();

defineEmits(['update:tab', 'open-upload']);

const { unreadNotificationsCount } = useWasteApp();
const unreadCount = computed(() => unreadNotificationsCount.value);
const { canInstall, promptInstall } = usePwaInstall();
</script>
