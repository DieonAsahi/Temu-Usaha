<template>
  <!-- Navbar kapsul DS v2 (4.1): sticky 16px dari atas, maks. 1200px, tinggi 64px, bulat penuh, border 1px, tanpa bayangan. -->
  <header class="sticky top-2 z-40 w-full px-3 pt-2 sm:px-6 lg:top-4 lg:pt-4">
    <div class="mx-auto flex h-16 w-full max-w-content min-w-0 items-center justify-between gap-2 rounded-full border border-line bg-white pl-3 pr-2 sm:pl-5">
      <!-- Logo -->
      <button type="button" class="flex min-w-[160px] shrink-0 items-center gap-2.5 overflow-visible sm:min-w-[190px]" aria-label="TemuUsaha, ke beranda" @click="$emit('navigate-home')">
        <img src="/Logo TemuUsaha.png" alt="TemuUsaha" class="-my-3 h-16 w-auto object-contain sm:-my-4 sm:h-20" />
        <span v-if="variant === 'admin'" class="inline-flex h-6 items-center gap-1 rounded-full bg-mint-tint px-2 text-xs font-medium uppercase tracking-[0.04em] text-brand"><UiIcon name="shield-check" :size="14" />Admin</span>
      </button>

      <!-- Menu kapsul desktop -->
      <nav class="hidden min-w-0 items-center gap-1 lg:flex" aria-label="Menu utama">
        <button
          v-for="item in menuItems"
          :key="item.key"
          type="button"
          :aria-current="item.active ? 'page' : undefined"
          :class="[
            'inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm transition',
            item.active ? 'bg-mint-tint font-semibold text-brand' : 'font-medium text-ink-2 hover:bg-surface-soft hover:text-ink'
          ]"
          @click="item.onClick()"
        >
          <UiIcon :name="item.icon" />
          <span>{{ item.label }}</span>
          <UiCountBadge v-if="item.count" :count="item.count" />
        </button>
      </nav>

      <!-- Aksi kanan -->
      <div class="flex shrink-0 items-center gap-1">
        <template v-if="variant === 'guest'">
          <button type="button" class="hidden h-10 items-center rounded-full px-4 text-sm font-semibold text-brand hover:bg-surface-soft sm:inline-flex" @click="$emit('navigate-login')">Masuk</button>
          <button type="button" class="inline-flex h-10 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover" @click="$emit('navigate-register')">Daftar Gratis</button>
        </template>

        <template v-else>
          <button
            v-if="variant === 'login'"
            type="button"
            aria-label="Notifikasi dan aktivitas"
            :class="['relative inline-flex h-10 w-10 items-center justify-center rounded-full transition', currentTab === 'aktivitas' ? 'bg-mint-tint text-brand' : 'text-ink-2 hover:bg-surface-soft']"
            @click="handleTabClick('aktivitas')"
          >
            <UiIcon name="bell" />
            <span class="absolute -right-0.5 -top-0.5"><UiCountBadge :count="unreadNotificationsCount" ring /></span>
          </button>
          <button type="button" aria-label="Bantuan dan aturan platform" class="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="$emit('open-help')">
            <UiIcon name="help-circle" />
          </button>
          <button
            v-if="variant === 'login'"
            type="button"
            class="hidden h-10 items-center gap-1.5 rounded-full bg-brand pl-3 pr-4 text-sm font-semibold text-white hover:bg-brand-hover md:inline-flex"
            @click="$emit('open-upload')"
          >
            <UiIcon name="plus" :size="18" />
            Pajang Barang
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
            <div v-if="isMenuOpen" role="menu" class="absolute right-0 top-12 z-50 w-60 rounded-card border border-line bg-white p-2 shadow-overlay">
              <p class="truncate px-3 pb-2 pt-1 text-sm font-semibold text-ink">{{ currentUser?.nama_tampilan || 'Akun' }}</p>
              <button type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm text-ink-2 hover:bg-surface-soft" @click="pick(() => handleTabClick('akun'))">
                <UiIcon name="user" :size="18" /> Profil Saya
              </button>
              <button type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm text-ink-2 hover:bg-surface-soft" @click="pick(() => $emit('open-settings'))">
                <UiIcon name="store" :size="18" /> {{ currentUser?.slug_toko ? 'Toko Saya' : 'Buka Toko' }}
              </button>
              <button v-if="variant === 'login'" type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm text-ink-2 hover:bg-surface-soft md:hidden" @click="pick(() => $emit('open-upload'))">
                <UiIcon name="plus" :size="18" /> Pajang Barang
              </button>
              <button v-if="isAdmin && variant !== 'admin'" type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm text-ink-2 hover:bg-surface-soft" @click="pick(() => $emit('navigate-admin'))">
                <UiIcon name="shield" :size="18" /> Panel Admin
              </button>
              <div class="my-1 border-t border-line" />
              <button type="button" role="menuitem" class="flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm text-ink-2 hover:bg-surface-soft" @click="pick(handleLogout)">
                <UiIcon name="log-out" :size="18" /> Keluar
              </button>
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
}>();

const emit = defineEmits([
  'navigate-admin',
  'navigate-home',
  'logged-out',
  'update:tab',
  'open-upload',
  'open-settings',
  'open-help',
  'navigate-login',
  'navigate-register',
  'navigate-catalog'
]);

const { currentUser, isAuthenticated, isAdmin, unreadNotificationsCount, logout } = useWasteApp();
const { adminTab, adminPendingCount } = useAdminNav();
const isMenuOpen = ref(false);

/** Tiga varian navbar DS v2: Tamu, Login, Admin. Toko publik memakai varian Tamu. */
const variant = computed<'guest' | 'login' | 'admin'>(() => {
  if (props.isCurrentAdminRoute && isAdmin.value) return 'admin';
  if (!isAuthenticated.value || props.currentPath.startsWith('/toko/')) return 'guest';
  return 'login';
});

const onHome = computed(() => ['/', '/umkm', '/katalog'].includes(props.currentPath));

const menuItems = computed(() => {
  if (variant.value === 'admin') {
    return [
      { key: 'dasbor', label: 'Dasbor', icon: 'layout-grid', active: adminTab.value === 'dasbor', count: 0, onClick: () => (adminTab.value = 'dasbor') },
      { key: 'laporan', label: 'Laporan', icon: 'flag', active: adminTab.value === 'laporan', count: adminPendingCount.value, onClick: () => (adminTab.value = 'laporan') },
      { key: 'audit', label: 'Log Audit', icon: 'scroll-text', active: adminTab.value === 'audit', count: 0, onClick: () => (adminTab.value = 'audit') }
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
    { key: 'patungan', label: 'Komunitas', icon: 'users', active: tab('patungan'), count: 0, onClick: () => handleTabClick('patungan') },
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
