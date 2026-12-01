<template>
  <header class="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2">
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
            {{ isCurrentAdminRoute ? 'Panel Pengawas /admin' : 'Kolaborasi Bahan Sisa & Pasar UMKM' }}
          </p>
        </div>
      </div>

      <!-- 2. Navigasi Horizontal Desktop (hidden lg:flex) -->
      <nav class="hidden lg:flex items-center gap-0.5 bg-slate-100/90 p-1 rounded-2xl border border-slate-200">
        <button
          type="button"
          @click="$emit('navigate-directory')"
          class="px-1 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 min-h-[36px] whitespace-nowrap text-slate-600 hover:text-slate-900 hover:bg-white/60"
        >
          <span>List UMKM</span>
        </button>
        <!-- 1. Bahan Sisa -->
        <button
          @click="handleTabClick('cari')"
          :class="[
            'px-1 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 min-h-[36px] whitespace-nowrap',
            currentTab === 'cari'
              ? 'bg-white text-emerald-800 shadow-sm font-extrabold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          ]"
        >
          <span>Bahan Sisa</span>
        </button>

        <!-- 2. Produk -->
        <button
          @click="handleTabClick('etalase')"
          :class="[
            'px-1 py-1.5 rounded-xl text-[11px] xl:text-xs 2xl:text-[13px] font-bold transition flex items-center gap-1 min-h-[36px] whitespace-nowrap',
            currentTab === 'etalase'
              ? 'bg-white text-emerald-800 shadow-sm font-extrabold'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          ]"
        >
          <span>Produk</span>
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
          <span>Patungan</span>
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
          type="button"
          @click="$emit('navigate-directory')"
          class="hidden sm:inline-flex min-h-[38px] items-center rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 lg:hidden"
        >
          Direktori UMKM
        </button>
        <!-- Tombol Syarat & Bantuan -->
        <button
          @click="$emit('open-help')"
          class="p-2 text-slate-500 hover:text-brand-700 hover:bg-slate-100 rounded-xl transition"
          title="Aturan Platform, Barang Terlarang & Panduan Keselamatan"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>

        <!-- Tombol Menuju /admin -->
        <button
          v-if="(isAdmin || isDemoMode) && !isCurrentAdminRoute"
          @click="$emit('navigate-admin')"
          class="px-1.5 sm:px-2.5 py-1.5 text-xs font-black bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm flex items-center gap-1 transition"
          title="Panel Pengawas & Moderasi /admin"
        >
          <span>/admin</span>
        </button>

        <!-- Tombol Masuk OTP jika Tamu -->
        <button
          v-if="!isAuthenticated && !isAuthRoute"
          @click="$emit('navigate-login')"
          class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 active:scale-95 rounded-xl shadow-sm transition"
        >
          <span>Masuk</span>
        </button>

        <!-- Profil & Tombol Keluar jika Login -->
        <div v-else class="flex items-center gap-1.5">
          <button
            @click="$emit('open-settings')"
            class="flex items-center gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-bold transition"
            title="Pengaturan Akun & 3 Slot Lokasi"
          >
            <span class="max-w-[50px] sm:max-w-[64px] truncate">
              {{ currentUser?.nama_tampilan || 'Profil' }}
            </span>
          </button>

          <button
            @click="logout"
            class="p-2 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded-xl transition"
            title="Keluar Akun"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Quick Role Switcher Bar (Demo 30 Detik) -->
    <div
      v-if="isDemoMode"
      class="bg-slate-50 border-t border-slate-200 px-4 sm:px-6 lg:px-8 py-1.5"
    >
      <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
        <span class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-slate-400"></span>
          <span>Mode demo:</span>
        </span>
        <div class="flex items-center gap-1.5">
          <button
            @click="handleSwitchRole('tamu')"
            :class="[
              'px-2 py-0.5 rounded-lg text-xs font-semibold transition',
              !isAuthenticated ? 'bg-slate-800 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            ]"
          >
            Tamu
          </button>
          <button
            @click="handleSwitchRole('pengguna')"
            :class="[
              'px-2 py-0.5 rounded-lg text-xs font-semibold transition',
              isAuthenticated && !isAdmin && currentUser?.status_akun === 'aktif' ? 'bg-[#065F46] text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            ]"
          >
            Pengguna
          </button>
          <button
            @click="handleSwitchRole('admin')"
            :class="[
              'px-2 py-0.5 rounded-lg text-xs font-semibold transition',
              isAdmin ? 'bg-slate-800 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            ]"
          >
            Admin (/admin)
          </button>
          <button
            @click="handleSwitchRole('disanksi')"
            :class="[
              'px-2 py-0.5 rounded-lg text-xs font-semibold transition',
              currentUser?.status_akun === 'ditangguhkan' ? 'bg-red-700 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            ]"
          >
            Disanksi
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';

const isDemoMode = computed(() => import.meta.env.VITE_DEMO_MODE === 'true');

const props = defineProps<{
  isCurrentAdminRoute?: boolean;
  isAuthRoute?: boolean;
  currentTab?: string;
  currentPath: string;
}>();

const emit = defineEmits([
  'navigate-admin',
  'navigate-directory',
  'navigate-home',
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
  loginAs,
  logout
} = useWasteApp();

function handleTabClick(tab: string) {
  if (props.currentPath !== '/') emit('navigate-home');
  emit('update:tab', tab);
}

function handleSwitchRole(type: 'tamu' | 'pengguna' | 'admin' | 'disanksi') {
  if (type === 'tamu') {
    logout();
    emit('navigate-home');
  } else if (type === 'pengguna') {
    loginAs('regular');
    emit('navigate-home');
  } else if (type === 'admin') {
    loginAs('admin');
    emit('navigate-admin');
  } else if (type === 'disanksi') {
    loginAs('suspended');
    emit('navigate-home');
  }
}
</script>
