<template>
  <nav class="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 shadow-lg px-1 py-1 max-w-xl mx-auto">
    <div class="grid grid-cols-6 items-center text-center">
      <!-- 1. Bahan Baku -->
      <button
        type="button"
        @click="handleTabClick('cari')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'cari' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="m4 7 8-4 8 4v10l-8 4-8-4V7Z" /><path stroke-linecap="round" stroke-linejoin="round" d="m4 7 8 4 8-4M12 11v10" />
        </svg>
        <span class="text-[10px] leading-tight">Bahan</span>
      </button>

      <!-- 2. Etalase Karya -->
      <button
        type="button"
        @click="handleTabClick('etalase')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'etalase' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 5h16v14H4zM8 9h8M8 13h5" />
        </svg>
        <span class="text-[10px] leading-tight">Karya</span>
      </button>

      <!-- 3. Patungan Angkut -->
      <button
        type="button"
        @click="handleTabClick('patungan')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'patungan' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" /><circle cx="7.5" cy="18" r="1.5" /><circle cx="18" cy="18" r="1.5" />
        </svg>
        <span class="text-[10px] leading-tight">Patungan</span>
      </button>

      <!-- 4. Kalkulator HPP & Kamus -->
      <button
        type="button"
        @click="handleTabClick('kalkulator-kamus')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'kalkulator-kamus' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <rect x="5" y="3" width="14" height="18" rx="2" /><path stroke-linecap="round" d="M8 7h8M8 12h2m4 0h2m-8 4h2m4 0h2" />
        </svg>
        <span class="text-[10px] leading-tight">HPP</span>
      </button>

      <!-- 5. Aktivitas (Transaksi & Notif) -->
      <button
        type="button"
        @click="handleTabClick('aktivitas')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center relative',
          currentTab === 'aktivitas' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <div class="relative">
          <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
          </svg>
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
        @click="handleTabClick('akun')"
        :class="[
          'flex flex-col items-center py-1 px-1 rounded-xl transition min-h-[44px] justify-center',
          currentTab === 'akun' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <circle cx="12" cy="8" r="3.5" /><path stroke-linecap="round" stroke-linejoin="round" d="M5 20a7 7 0 0 1 14 0" />
        </svg>
        <span class="text-[10px] leading-tight">Akun</span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';

const props = defineProps<{
  currentTab: string;
  currentPath: string;
}>();

const emit = defineEmits(['update:tab', 'open-upload', 'navigate-home']);

const { unreadNotificationsCount } = useWasteApp();
const unreadCount = computed(() => unreadNotificationsCount.value);

function handleTabClick(tab: string) {
  if (props.currentPath !== '/') emit('navigate-home');
  emit('update:tab', tab);
}
</script>
