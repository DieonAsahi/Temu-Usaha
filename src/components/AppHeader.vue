<template>
  <header class="sticky top-0 z-40 w-full bg-[#F7FAF9]/95 backdrop-blur border-b border-[#D7E0DD] shadow-sm">
    <div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2 min-w-0">
      <!-- 1. Logo & Branding -->
      <div class="flex items-center gap-2.5 cursor-pointer shrink-0" @click="$emit('navigate-home')">
        <div class="w-10 h-10 rounded-xl bg-[#065F46] flex items-center justify-center text-white">
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </div>
        <div>
          <div class="flex items-center gap-1.5">
            <h1 class="text-base sm:text-lg font-black text-slate-900 leading-tight font-heading">
              TemuUsaha
            </h1>
          </div>
          <p class="text-[11px] text-slate-500 font-medium leading-none mt-0.5 hidden sm:block lg:hidden">
            {{ isCurrentAdminRoute ? 'Panel Pengawas /admin' : 'Katalog & Kolaborasi UMKM' }}
          </p>
        </div>
      </div>

      <!-- 2. Navigasi Horizontal Desktop (hidden lg:flex) -->
      <nav v-if="!isAuthRoute" class="hidden lg:flex items-center gap-0.5 bg-slate-100/90 p-1 rounded-2xl border border-slate-200">
        <!-- Katalog terpadu (Barang & Toko UMKM) -->
        <button
          type="button"
          @click="handleTabClick('cari')"
          :class="[
            'px-2.5 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 min-h-[36px] whitespace-nowrap',
            isKatalogActive
              ? 'bg-white text-emerald-800 shadow-sm font-extrabold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          ]"
        >
          <span>Katalog</span>
        </button>

        <!-- 3. Pesan -->
        <button
          @click="handleTabClick('pesan')"
          :class="[
            'px-1 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 min-h-[36px] whitespace-nowrap',
            currentTab === 'pesan'
              ? 'bg-white text-emerald-800 shadow-sm font-extrabold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          ]"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 5.75A2.75 2.75 0 0 1 6.75 3h10.5A2.75 2.75 0 0 1 20 5.75v8.5A2.75 2.75 0 0 1 17.25 17H9l-5 4V5.75Z" />
            <path stroke-linecap="round" d="M8 8h8M8 12h5" />
          </svg>
          <span>Pesan</span>
        </button>

        <!-- 4. Patungan Angkut -->
        <button
          @click="handleTabClick('patungan')"
          :class="[
            'px-1 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 min-h-[36px] whitespace-nowrap',
            currentTab === 'patungan'
              ? 'bg-white text-emerald-800 shadow-sm font-extrabold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          ]"
        >
          <span>Komunitas</span>
        </button>

        <!-- 4. Buku Kas & HPP -->
        <button
          @click="handleTabClick('kalkulator-kamus')"
          :class="[
            'px-1 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 min-h-[36px] whitespace-nowrap',
            currentTab === 'kalkulator-kamus'
              ? 'bg-white text-emerald-800 shadow-sm font-extrabold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          ]"
        >
          <span>Buku Kas & HPP</span>
        </button>

        <!-- 5. Aktivitas (jika login) -->
        <button
          v-if="isAuthenticated"
          @click="handleTabClick('aktivitas')"
          aria-label="Aktivitas"
          title="Aktivitas"
          :class="[
            'px-1 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 relative min-h-[36px] whitespace-nowrap',
            currentTab === 'aktivitas'
              ? 'bg-white text-emerald-800 shadow-sm font-extrabold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          ]"
        >
          <span class="hidden 2xl:inline">Aktivitas</span>
          <span
            v-if="unreadNotificationsCount > 0"
            class="w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-black flex items-center justify-center ml-0.5"
          >
            {{ unreadNotificationsCount }}
          </span>
        </button>

        <!-- 6. Dampak Lingkungan -->
        <button
          @click="handleTabClick('dampak')"
          :class="[
            'px-1 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 min-h-[36px] whitespace-nowrap',
            currentTab === 'dampak'
              ? 'bg-white text-emerald-800 shadow-sm font-extrabold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          ]"
        >
          <span>Dampak</span>
        </button>

        <!-- 8. Akun (jika login) -->
        <button
          v-if="isAuthenticated"
          @click="handleTabClick('akun')"
          aria-label="Akun"
          title="Akun"
          :class="[
            'px-1 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 min-h-[36px] whitespace-nowrap',
            currentTab === 'akun'
              ? 'bg-white text-emerald-800 shadow-sm font-extrabold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          ]"
        >
          <span class="hidden 2xl:inline">Akun</span>
        </button>
      </nav>

      <!-- 3. Tombol Aksi Kanan -->
      <div class="flex items-center gap-1 shrink-0">
        <button
          v-if="isAuthenticated && !isAuthRoute"
          type="button"
          @click="handleTabClick('aktivitas')"
          aria-label="Aktivitas"
          class="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></svg>
          <span v-if="unreadNotificationsCount" class="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">{{ unreadNotificationsCount }}</span>
        </button>
        <!-- Tombol Syarat & Bantuan -->
        <button
          @click="$emit('open-help')"
          class="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-slate-600 hover:text-brand-700 hover:bg-slate-100 rounded-xl transition"
          title="Aturan Platform, Barang Terlarang & Panduan Keselamatan"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>

        <!-- Tombol Menuju /admin -->
        <button
          v-if="isAdmin && !isCurrentAdminRoute"
          @click="$emit('navigate-admin')"
          class="hidden lg:flex min-h-[44px] px-2.5 py-1.5 text-xs font-black bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm items-center gap-1 transition"
          title="Panel Pengawas & Moderasi /admin"
        >
          <span>/admin</span>
        </button>

        <!-- Tombol Masuk jika Tamu di rute non-auth -->
        <button
          v-if="!isAuthenticated && !isAuthRoute"
          @click="$emit('navigate-login')"
          class="hidden lg:inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 active:scale-95 rounded-xl shadow-sm transition"
        >
          <span>Masuk</span>
        </button>

        <!-- Profil & Tombol Keluar HANYA saat sudah masuk -->
        <div v-else-if="isAuthenticated" class="flex items-center gap-1.5">
          <button
            @click="$emit('open-settings')"
            class="hidden lg:flex min-h-[44px] items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-bold transition"
            title="Pengaturan Akun & Alamat Usaha"
          >
            <span class="max-w-[56px] sm:max-w-[72px] truncate">
              {{ currentUser?.nama_tampilan || 'Profil' }}
            </span>
          </button>

          <button
            @click="handleLogout"
            class="hidden lg:inline-flex min-h-[44px] items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-[#B91C1C] hover:bg-slate-100 rounded-xl transition"
            title="Keluar Akun"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>

  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';

const props = defineProps<{
  isCurrentAdminRoute?: boolean;
  isAuthRoute?: boolean;
  currentTab?: string;
  currentPath: string;
}>();

const emit = defineEmits([
  'navigate-admin',
  'navigate-home',
  'logged-out',
  'update:tab',
  'open-upload',
  'open-settings',
  'open-help',
  'navigate-login'
]);

const {
  currentUser,
  isAuthenticated,
  isAdmin,
  unreadNotificationsCount,
  logout
} = useWasteApp();

const isKatalogActive = computed(
  () => props.currentTab === 'cari' && (props.currentPath === '/' || props.currentPath === '/umkm')
);

function handleTabClick(tab: string) {
  if (props.currentPath !== '/') emit('navigate-home');
  emit('update:tab', tab);
}

async function handleLogout() {
  const ok = await logout();
  if (ok) emit('logged-out');
}

</script>
