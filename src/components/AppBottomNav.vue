<template>
  <!-- Bottom nav mobile (blueprint 6.3), memakai token DS v2: putih, border 1px, tanpa bayangan, tab aktif Mint Tint. -->
  <nav class="fixed inset-x-0 bottom-0 z-40 w-full border-t border-line bg-white px-1 pb-[max(4px,env(safe-area-inset-bottom))] pt-1 lg:hidden" aria-label="Menu utama">
    <div class="mx-auto grid w-full max-w-xl grid-cols-5 items-center text-center">
      <button
        v-for="item in items"
        :key="item.key"
        type="button"
        :aria-current="isActive(item.key) ? 'page' : undefined"
        class="flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-xs transition"
        @click="handleTabClick(item.key)"
      >
        <span :class="['flex h-7 w-12 items-center justify-center rounded-full', isActive(item.key) ? 'bg-mint-tint text-brand' : 'text-ink-3']">
          <UiIcon :name="item.icon" />
        </span>
        <span :class="['w-full truncate leading-tight', isActive(item.key) ? 'font-semibold text-brand' : 'font-medium text-ink-2']">{{ item.label }}</span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import UiIcon from './ui/UiIcon.vue';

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
  { key: 'akun', label: 'Akun', icon: 'user' }
];

function isActive(key: string) {
  return props.currentTab === key && (props.currentPath === '/' || props.currentPath === '/umkm');
}

function handleTabClick(tab: string) {
  if (props.currentPath !== '/') emit('navigate-home');
  emit('update:tab', tab);
}
</script>
