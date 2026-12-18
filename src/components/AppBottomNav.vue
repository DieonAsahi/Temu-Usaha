<template>
  <!-- Bottom nav mobile (blueprint 6.3), memakai token DS v2: putih, border 1px, tanpa bayangan, tab aktif Mint Tint. -->
  <nav class="fixed inset-x-0 bottom-0 z-40 w-full max-w-full overflow-hidden border-t border-line bg-white px-1 pb-[max(4px,env(safe-area-inset-bottom))] pt-1 lg:hidden" aria-label="Menu utama">
    <div :class="['mx-auto grid w-full max-w-full items-center text-center', isAdminRoute ? 'grid-cols-4' : 'grid-cols-5']">
      <button
        v-for="item in navItems"
        :key="item.key"
        type="button"
        :aria-current="isActive(item.key) ? 'page' : undefined"
        class="flex min-h-[52px] w-full min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-xs transition"
        @click="handleTabClick(item.key)"
      >
        <span :class="['relative flex h-7 w-12 items-center justify-center rounded-full', isActive(item.key) ? 'bg-mint-tint text-brand' : 'text-ink-3']">
          <UiIcon :name="item.icon" />
          <UiCountBadge v-if="item.count" :count="item.count" class="absolute -right-1 -top-1" />
        </span>
        <span :class="['w-full max-w-full truncate text-[10px] leading-tight', isActive(item.key) ? 'font-semibold text-brand' : 'font-medium text-ink-2']">{{ item.label }}</span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from './ui/UiIcon.vue';
import UiCountBadge from './ui/UiCountBadge.vue';
import { useAdminNav } from '../composables/useAdminNav';

const props = defineProps<{
  currentTab: string;
  currentPath: string;
}>();

const emit = defineEmits(['update:tab', 'open-upload', 'navigate-home']);

const items = [
  { key: 'cari', label: 'Katalog', icon: 'layout-grid' },
  { key: 'pesan', label: 'Pesan', icon: 'message-square' },
  { key: 'patungan', label: 'Komunitas', icon: 'users' },
  { key: 'kalkulator-kamus', label: 'Kas', icon: 'book-open' },
  { key: 'dampak', label: 'Dampak', icon: 'bar-chart' }
];

const { adminTab, adminPendingCount } = useAdminNav();
/** Di Panel Admin, menu bawah memakai empat menu admin (Dasbor, Laporan, Pengguna, Log Audit) agar tab bisa dipindah di HP. */
const isAdminRoute = computed(() => props.currentPath === '/admin');
const adminItems = computed(() => [
  { key: 'dasbor', label: 'Dasbor', icon: 'layout-grid', count: 0 },
  { key: 'laporan', label: 'Laporan', icon: 'flag', count: adminPendingCount.value },
  { key: 'pengguna', label: 'Pengguna', icon: 'users', count: 0 },
  { key: 'audit', label: 'Log Audit', icon: 'file-text', count: 0 }
]);
const navItems = computed<Array<{ key: string; label: string; icon: string; count?: number }>>(() => (isAdminRoute.value ? adminItems.value : items));

function isActive(key: string) {
  if (isAdminRoute.value) return adminTab.value === key;
  return props.currentTab === key && (props.currentPath === '/' || props.currentPath === '/umkm');
}

function handleTabClick(tab: string) {
  if (isAdminRoute.value) {
    adminTab.value = tab as typeof adminTab.value;
    return;
  }
  if (props.currentPath !== '/') emit('navigate-home');
  emit('update:tab', tab);
}
</script>
