<template>
  <!-- Navbar kapsul DS v2 (4.1): sticky 16px dari atas, maks. 1200px, tinggi 64px, bulat penuh, border 1px, tanpa bayangan. -->
  <header class="sticky top-2 z-40 w-full px-3 pt-2 max-md:pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-6 lg:top-4 lg:pt-4">
    <div class="mx-auto flex h-16 w-full max-w-content min-w-0 items-center justify-between gap-2 rounded-full border border-line bg-white pl-3 pr-2 sm:pl-5 lg:gap-3">
      <!-- Logo -->
      <button type="button" class="flex shrink-0 items-center gap-2 overflow-visible" aria-label="TemuUsaha, ke beranda" @click="$emit('navigate-home')">
        <img src="/Logo TemuUsaha.png" alt="TemuUsaha" class="-my-3 h-14 w-auto object-contain max-md:-my-4 max-md:h-20 max-md:max-w-none max-md:shrink-0 sm:-my-4 sm:h-16 xl:h-20" />
        <span v-if="variant === 'admin'" class="inline-flex h-6 items-center gap-1 rounded-full bg-mint-tint px-2 text-xs font-medium uppercase tracking-[0.04em] text-brand"><UiIcon name="shield" :size="14" />Admin</span>
      </button>

      <!-- Menu kapsul desktop -->
      <nav class="hidden min-w-0 flex-1 items-center justify-center gap-0.5 overflow-hidden lg:flex xl:gap-1.5" aria-label="Menu utama">
        <button
          v-for="item in menuItems"
          :key="item.key"
          type="button"
          :aria-current="item.active ? 'page' : undefined"
          :class="[
            'inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px] transition xl:gap-2 xl:px-3.5 xl:text-sm',
            item.active ? 'bg-mint-tint font-semibold text-brand' : 'font-medium text-ink-2 hover:bg-surface-soft hover:text-ink'
          ]"
          @click="item.onClick()"
        >
          <UiIcon :name="item.icon" class="hidden xl:inline-flex" />
          <span>{{ item.label }}</span>
          <span
            v-if="item.count > 0"
            class="ml-1 min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#065F46] text-white text-[11px] leading-none font-semibold inline-flex items-center justify-center"
          >
            {{ item.count }}
          </span>
        </button>
      </nav>

      <!-- Aksi kanan -->
      <div class="flex shrink-0 items-center gap-1 xl:gap-1.5">
        <template v-if="variant === 'guest'">
          <button type="button" class="hidden h-10 items-center rounded-full px-4 text-sm font-semibold text-brand hover:bg-surface-soft sm:inline-flex" @click="$emit('navigate-login')">Masuk</button>
          <button type="button" class="inline-flex h-10 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover max-md:h-9 max-md:px-3 max-md:py-1.5 max-md:text-xs max-md:whitespace-nowrap max-md:shrink-0" @click="$emit('navigate-register')">Daftar Gratis</button>
          <div class="relative inline-flex shrink-0 md:hidden" @keydown.escape="isGuestMenuOpen = false">
            <button
              type="button"
              aria-label="Buka menu"
              :aria-expanded="isGuestMenuOpen"
              class="inline-flex h-10 w-10 items-center justify-center rounded-full text-emerald-950 hover:bg-surface-soft"
              @click="isGuestMenuOpen = !isGuestMenuOpen"
            >
              <UiIcon :name="isGuestMenuOpen ? 'x' : 'menu'" :size="20" />
            </button>
            <div v-if="isGuestMenuOpen" class="fixed inset-0 z-40" aria-hidden="true" @click="isGuestMenuOpen = false" />
            <div v-if="isGuestMenuOpen" class="absolute right-0 top-12 z-50 w-56 rounded-card border border-line bg-white p-2 shadow-overlay">
              <button type="button" class="flex w-full items-center rounded-control px-3 py-2 text-left text-sm font-medium text-ink hover:bg-surface-soft" @click="isGuestMenuOpen = false; $emit('navigate-home')">Fitur</button>
              <button type="button" class="flex w-full items-center rounded-control px-3 py-2 text-left text-sm font-medium text-ink hover:bg-surface-soft" @click="isGuestMenuOpen = false; $emit('navigate-home')">Cara Kerja</button>
              <button type="button" class="flex w-full items-center rounded-control px-3 py-2 text-left text-sm font-medium text-ink hover:bg-surface-soft" @click="isGuestMenuOpen = false; $emit('navigate-catalog')">Katalog</button>
              <button type="button" class="flex w-full items-center rounded-control px-3 py-2 text-left text-sm font-semibold text-brand hover:bg-surface-soft" @click="isGuestMenuOpen = false; $emit('navigate-login')">Masuk</button>
              <button type="button" class="mt-1 flex w-full items-center justify-center rounded-control bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-hover" @click="isGuestMenuOpen = false; $emit('navigate-register')">Daftar Gratis</button>
            </div>
          </div>
        </template>

        <template v-else>
          <button
            v-if="variant === 'login'"
            type="button"
            aria-label="Notifikasi dan aktivitas"
            :class="['relative inline-flex h-10 w-10 items-center justify-center rounded-full transition', currentTab === 'aktivitas' ? 'bg-mint-tint text-brand' : 'text-ink-2 hover:bg-surface-soft']"
            @click="$emit('open-notifications')"
          >
            <UiIcon name="bell" />
            <span class="pointer-events-none absolute -right-1.5 -top-1.5"><UiCountBadge :count="unreadNotificationsCount" ring /></span>
          </button>
          <button type="button" aria-label="Bantuan dan aturan platform" class="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="$emit('open-help')">
            <UiIcon name="help-circle" />
          </button>
          <button
            v-if="variant === 'login'"
            type="button"
            class="hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-3 text-[13px] font-semibold text-white hover:bg-brand-hover md:inline-flex xl:pl-3 xl:pr-4 xl:text-sm"
            @click="$emit('open-upload')"
          >
            <UiIcon name="plus" :size="18" />
            <span class="xl:hidden">Pajang</span>
            <span class="hidden xl:inline">Pajang Barang</span>
          </button>

          <!-- Avatar + menu akun -->
          <div class="relative" @keydown.escape="isMenuOpen = false">
            <button
              type="button"
              :aria-expanded="isMenuOpen"
              aria-haspopup="menu"
              aria-label="Menu akun"
              :class="['inline-flex h-10 items-center gap-1 rounded-full pl-1 pr-2 transition', isMenuOpen || currentTab === 'akun' ? 'bg-mint-tint' : 'hover:bg-surface-soft']"
              @click="isMenuOpen = !isMenuOpen"
            >
              <span class="flex h-8 w-8 items-center justify-center rounded-full bg-mint-tint text-xs font-semibold text-brand ring-1 ring-line">{{ initials }}</span>
              <UiIcon name="chevron-down" :size="16" class="text-ink-2" />
            </button>
            <div v-if="isMenuOpen" class="fixed inset-0 z-40" aria-hidden="true" @click="isMenuOpen = false" />
            <div
              v-if="isMenuOpen"
              role="menu"
              class="absolute right-0 top-[calc(100%+12px)] z-50 w-[280px] overflow-hidden rounded-[16px] border border-[#D7E0DD] bg-white shadow-[0_8px_32px_rgba(15,42,36,0.08)]"
            >
              <div class="flex items-center gap-3 p-4">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E3F1EC] text-sm font-semibold text-[#065F46]">
                  {{ initials }}
                </span>
                <div class="min-w-0">
                  <p class="truncate text-[15px] font-semibold leading-tight text-[#0F2A24]">{{ currentUser?.nama_tampilan || 'Akun' }}</p>
                  <p class="mt-0.5 truncate text-[13px] leading-tight text-[#7A8C86]">{{ currentUser?.nama_toko_profesi || 'Pembeli UMKM' }}</p>
                </div>
              </div>
              <div class="border-t border-[#D7E0DD]" />
              <div class="space-y-1 p-2">
                <button
                  type="button"
                  role="menuitem"
                  class="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left transition hover:bg-[#F7FAF9]"
                  @click="pick(() => handleTabClick('akun'))"
                >
                  <UiIcon name="user" :size="20" class="shrink-0 text-[#4B5F59]" />
                  <span class="min-w-0">
                    <span class="block text-[14px] font-medium leading-[20px] text-[#0F2A24]">Profil Saya</span>
                    <span class="mt-0.5 block text-[12px] leading-[16px] font-normal text-[#7A8C86]">Data pribadi &amp; privasi</span>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  class="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left transition hover:bg-[#F7FAF9]"
                  @click="pick(() => $emit('open-settings'))"
                >
                  <UiIcon name="store" :size="20" class="shrink-0 text-[#4B5F59]" />
                  <span class="min-w-0">
                    <span class="block text-[14px] font-medium leading-[20px] text-[#0F2A24]">{{ currentUser?.slug_toko ? 'Toko Saya' : 'Buka Toko' }}</span>
                    <span class="mt-0.5 block text-[12px] leading-[16px] font-normal text-[#7A8C86]">Halaman toko publik</span>
                  </span>
                </button>
                <button
                  v-if="variant === 'login'"
                  type="button"
                  role="menuitem"
                  class="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left transition hover:bg-[#F7FAF9] md:hidden"
                  @click="pick(() => $emit('open-upload'))"
                >
                  <UiIcon name="plus" :size="20" class="shrink-0 text-[#4B5F59]" />
                  <span class="block text-[14px] font-semibold text-[#0F2A24]">Pajang Barang</span>
                </button>
                <button
                  v-if="isAdmin && variant !== 'admin'"
                  type="button"
                  role="menuitem"
                  class="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left transition hover:bg-[#F7FAF9]"
                  @click="pick(() => $emit('navigate-admin'))"
                >
                  <UiIcon name="shield" :size="20" class="shrink-0 text-[#4B5F59]" />
                  <span class="block text-[14px] font-semibold text-[#0F2A24]">Panel Admin</span>
                </button>
              </div>
              <div class="border-t border-[#D7E0DD]" />
              <div class="p-2">
                <button
                  type="button"
                  role="menuitem"
                  class="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left text-[14px] font-medium text-[#B42318] transition hover:bg-[#FEF0EE]/60"
                  @click="pick(handleLogout)"
                >
                  <UiIcon name="log-out" :size="20" class="shrink-0" /> Keluar
                </button>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { useAdminNav } from '../composables/useAdminNav';
import UiIcon from './ui/UiIcon.vue';
import UiCountBadge from './ui/UiCountBadge.vue';

const props = defineProps<{
  isCurrentAdminRoute?: boolean;
  isAuthRoute?: boolean;
  currentTab?: string;
  currentPath: string;
  unreadMessages?: number;
  communityBadgeCount?: number;
}>();

const emit = defineEmits([
  'navigate-admin',
  'navigate-home',
  'logged-out',
  'update:tab',
  'open-upload',
  'open-settings',
  'open-help',
  'open-notifications',
  'navigate-login',
  'navigate-register',
  'navigate-catalog'
]);

const { currentUser, isAuthenticated, isAdmin, unreadNotificationsCount, logout } = useWasteApp();
const { adminTab, adminPendingCount } = useAdminNav();
const isMenuOpen = ref(false);
const isGuestMenuOpen = ref(false);

/** Tiga varian navbar DS v2: Tamu, Login, Admin. */
const variant = computed<'guest' | 'login' | 'admin'>(() => {
  if (props.isCurrentAdminRoute && isAdmin.value) return 'admin';
  if (!isAuthenticated.value) return 'guest';
  return 'login';
});

const onHome = computed(() => ['/', '/umkm', '/katalog'].includes(props.currentPath));

const menuItems = computed(() => {
  if (variant.value === 'admin') {
    return [
      { key: 'dasbor', label: 'Dasbor', icon: 'layout-grid', active: adminTab.value === 'dasbor', count: 0, onClick: () => (adminTab.value = 'dasbor') },
      { key: 'laporan', label: 'Laporan', icon: 'flag', active: adminTab.value === 'laporan', count: adminPendingCount.value, onClick: () => (adminTab.value = 'laporan') },
      { key: 'pengguna', label: 'Pengguna', icon: 'users', active: adminTab.value === 'pengguna', count: 0, onClick: () => (adminTab.value = 'pengguna') },
      { key: 'audit', label: 'Log Audit', icon: 'file-text', active: adminTab.value === 'audit', count: 0, onClick: () => (adminTab.value = 'audit') }
    ];
  }
  if (variant.value === 'guest') {
    // Varian Tamu (Landing): Fitur, Cara Kerja, Katalog.
    return [
      { key: 'fitur', label: 'Fitur', icon: 'sparkles', active: false, count: 0, onClick: () => goLandingSection('fitur') },
      { key: 'cara-kerja', label: 'Cara Kerja', icon: 'list-checks', active: false, count: 0, onClick: () => goLandingSection('cara-kerja') },
      { key: 'katalog', label: 'Katalog', icon: 'layout-grid', active: props.currentPath === '/katalog' || props.currentPath === '/umkm', count: 0, onClick: () => emit('navigate-catalog') }
    ];
  }
  // Varian Login: Katalog, Komunitas, Pesan, Buku Kas, Dampak. Aktivitas/Profil/Toko tidak mengaktifkan menu.
  const tab = (key: string) => onHome.value && props.currentTab === key;
  return [
    { key: 'cari', label: 'Katalog', icon: 'layout-grid', active: tab('cari'), count: 0, onClick: () => handleTabClick('cari') },
    { key: 'patungan', label: 'Komunitas', icon: 'users', active: tab('patungan'), count: props.communityBadgeCount || 0, onClick: () => handleTabClick('patungan') },
    { key: 'pesan', label: 'Pesan', icon: 'message-square', active: tab('pesan'), count: props.unreadMessages || 0, onClick: () => handleTabClick('pesan') },
    { key: 'kalkulator-kamus', label: 'Buku Kas', icon: 'book-open', active: tab('kalkulator-kamus'), count: 0, onClick: () => handleTabClick('kalkulator-kamus') },
    { key: 'dampak', label: 'Dampak', icon: 'bar-chart', active: tab('dampak'), count: 0, onClick: () => handleTabClick('dampak') }
  ];
});

const initials = computed(() => {
  const name = (currentUser.value?.nama_tampilan || '').trim();
  if (!name) return 'TU';
  const parts = name.split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase();
});

function pick(action: () => void) {
  isMenuOpen.value = false;
  action();
}

/** Gulir ke bagian Landing; bila sedang di halaman lain, kembali ke Landing dulu. */
function goLandingSection(id: string) {
  if (props.currentPath !== '/') emit('navigate-home');
  let tries = 0;
  const scroll = () => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else if (tries++ < 20) window.setTimeout(scroll, 50);
  };
  scroll();
}

function handleTabClick(tab: string) {
  if (props.currentPath !== '/') emit('navigate-home');
  emit('update:tab', tab);
}

async function handleLogout() {
  const ok = await logout();
  if (ok) emit('logged-out');
}
</script>
