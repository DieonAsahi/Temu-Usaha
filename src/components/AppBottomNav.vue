<template>
  <nav class="lg:hidden fixed bottom-0 left-0 right-0 z-40 w-full bg-[#F7FAF9]/95 backdrop-blur border-t border-[#D7E0DD] shadow-lg px-1 py-1">
    <div class="mx-auto grid w-full max-w-xl grid-cols-5 items-center text-center">
      <!-- Katalog terpadu (Barang & Toko UMKM) -->
      <button
        type="button"
        @click="handleTabClick('cari')"
        :class="[
          'min-w-0 flex flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] transition min-h-[44px]',
          isKatalogActive ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="m4 7 8-4 8 4v10l-8 4-8-4V7Z" /><path stroke-linecap="round" stroke-linejoin="round" d="m4 7 8 4 8-4M12 11v10" />
        </svg>
        <span class="w-full truncate leading-tight">Katalog</span>
      </button>

      <!-- 3. Pesan -->
      <button
        type="button"
        @click="handleTabClick('pesan')"
        :class="[
          'min-w-0 flex flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] transition min-h-[44px]',
          currentTab === 'pesan' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 5.75A2.75 2.75 0 0 1 6.75 3h10.5A2.75 2.75 0 0 1 20 5.75v8.5A2.75 2.75 0 0 1 17.25 17H9l-5 4V5.75Z" />
          <path stroke-linecap="round" d="M8 8h8M8 12h5" />
        </svg>
        <span class="w-full truncate leading-tight">Pesan</span>
      </button>

      <!-- 4. Patungan Angkut -->
      <button
        type="button"
        @click="handleTabClick('patungan')"
        :class="[
          'min-w-0 flex flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] transition min-h-[44px]',
          currentTab === 'patungan' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" /><circle cx="7.5" cy="18" r="1.5" /><circle cx="18" cy="18" r="1.5" />
        </svg>
        <span class="w-full truncate leading-tight">Komunitas</span>
      </button>

      <!-- 4. Buku Kas & HPP -->
      <button
        type="button"
        @click="handleTabClick('kalkulator-kamus')"
        :class="[
          'min-w-0 flex flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] transition min-h-[44px]',
          currentTab === 'kalkulator-kamus' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <rect x="5" y="3" width="14" height="18" rx="2" /><path stroke-linecap="round" d="M8 7h8M8 12h2m4 0h2m-8 4h2m4 0h2" />
        </svg>
        <span class="w-full truncate leading-tight">Kas</span>
      </button>

      <!-- Akun -->
      <button
        type="button"
        @click="handleTabClick('akun')"
        :class="[
          'min-w-0 flex flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] transition min-h-[44px]',
          currentTab === 'akun' ? 'text-emerald-700 font-extrabold' : 'text-slate-500 font-medium hover:text-slate-800'
        ]"
      >
        <svg class="h-4 w-4 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <circle cx="12" cy="8" r="3.5" /><path stroke-linecap="round" stroke-linejoin="round" d="M5 20a7 7 0 0 1 14 0" />
        </svg>
        <span class="w-full truncate leading-tight">Akun</span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  currentTab: string;
  currentPath: string;
}>();

const emit = defineEmits(['update:tab', 'open-upload', 'navigate-home']);

const isKatalogActive = computed(
  () => props.currentTab === 'cari' && (props.currentPath === '/' || props.currentPath === '/umkm')
);

function handleTabClick(tab: string) {
  if (props.currentPath !== '/') emit('navigate-home');
  emit('update:tab', tab);
}
</script>
