<template>
  <!-- Profil Saya sesuai Figma (8:10977 default, 8:11348 validasi error, 8:11536 modal hapus akun). Data privat, bukan Toko Saya. -->
  <div v-if="user" class="min-w-0 pb-16 pt-6 lg:pt-8">
    <nav aria-label="Breadcrumb" class="mb-5 flex items-center text-sm text-[#7A8C86]">
      <span>Akun</span>
      <span class="mx-2 text-[#7A8C86]">&gt;</span>
      <span class="font-medium text-[#0F2A24]">Profil Saya</span>
    </nav>

    <div class="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
      <!-- Sidebar -->
      <aside class="hidden self-start rounded-[16px] border border-[#D7E0DD] bg-white p-4 lg:sticky lg:top-[96px] lg:block">
        <p class="px-2 text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">AKUN</p>
        <ul class="mt-2.5 space-y-1.5">
          <li>
            <span class="flex items-start gap-2.5 rounded-[12px] bg-[#E3F1EC] px-3 py-2.5 text-[#065F46]">
              <UiIcon name="user" :size="18" class="mt-0.5 shrink-0" />
              <span class="min-w-0">
                <span class="block text-[14px] font-semibold leading-tight">Profil Saya</span>
                <span class="mt-0.5 block text-[12px] text-[#065F46]/80">Privat, hanya kamu</span>
              </span>
            </span>
          </li>
          <li>
            <button
              type="button"
              class="flex w-full items-start justify-between gap-2 rounded-[12px] px-3 py-2.5 text-left text-[#4B5F59] transition-colors hover:bg-[#F7FAF9] hover:text-[#0F2A24]"
              @click="$emit('open-store-settings')"
            >
              <span class="flex items-start gap-2.5 min-w-0">
                <UiIcon name="store" :size="18" class="mt-0.5 shrink-0 text-[#4B5F59]" />
                <span class="min-w-0">
                  <span class="block text-[14px] font-semibold leading-tight text-[#0F2A24]">{{ user.slug_toko ? 'Toko Saya' : 'Buka Toko' }}</span>
                  <span v-if="user.slug_toko" class="mt-0.5 block text-[12px] text-[#7A8C86]">Publik, tampil di Google</span>
                </span>
              </span>
              <UiIcon name="arrow-up-right" :size="16" class="mt-0.5 shrink-0 text-[#7A8C86]" />
            </button>
          </li>
        </ul>

        <div class="my-4 border-t border-[#D7E0DD]" />

        <p class="px-2 text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">DI HALAMAN INI</p>
        <ul class="mt-2 space-y-1">
          <li v-for="link in anchors" :key="link.id">
            <a
              :href="`#${link.id}`"
              :class="[
                'flex items-center rounded-[10px] px-3 py-2 text-[13px] transition-colors',
                activeSection === link.id
                  ? 'bg-[#F7FAF9] font-semibold text-[#0F2A24]'
                  : 'font-medium text-[#4B5F59] hover:bg-[#F7FAF9] hover:text-[#0F2A24]'
              ]"
              @click.prevent="scrollTo(link.id)"
            >
              {{ link.label }}
            </a>
          </li>
        </ul>
      </aside>

      <div class="min-w-0">
        <header>
          <h1 class="text-[28px] font-semibold leading-9 text-[#0F2A24] lg:text-[36px] lg:leading-[44px]">Data pribadimu</h1>
          <p class="mt-1.5 text-[15px] text-[#4B5F59]">Data di halaman ini bersifat privat. Yang tampil ke publik diatur di Toko Saya.</p>
        </header>

        <form novalidate class="mt-6 space-y-6" @submit.prevent="save">
          <!-- Kartu 1: Informasi pribadi -->
          <section id="informasi" class="scroll-mt-28 rounded-[16px] border border-[#D7E0DD] bg-white p-6">
            <div class="flex items-center gap-4">
              <span class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D7E0DD] bg-[#F7FAF9] text-lg font-semibold text-[#065F46]">
                <img v-if="user.foto" :src="user.foto" :alt="user.nama_tampilan" class="h-full w-full object-cover" />
                <template v-else>{{ initials }}</template>
              </span>
              <div class="min-w-0">
                <h2 class="truncate text-lg font-semibold leading-6 text-[#0F2A24]">{{ user.nama_tampilan }}</h2>
                <p class="mt-0.5 text-sm text-[#4B5F59]">Bergabung sejak {{ joinedLabel }}</p>
              </div>
            </div>

            <div class="my-6 border-t border-[#D7E0DD]" />

            <p class="mb-4 text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">INFORMASI PRIBADI</p>
            <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
              <!-- Nama Tampilan * -->
              <div>
                <label for="pf-name" class="mb-1.5 block text-[13px] font-medium text-[#0F2A24]">
                  Nama Tampilan <span class="text-[#B91C1C]">*</span>
                </label>
                <div
                  :class="[
                    'relative flex h-[44px] items-center rounded-[10px] border bg-white transition-colors',
                    errors.name
                      ? 'border-[#B91C1C] focus-within:ring-2 focus-within:ring-[#B91C1C]/15'
                      : 'border-[#D7E0DD] focus-within:border-[#065F46] focus-within:ring-2 focus-within:ring-[#065F46]/15'
                  ]"
                >
                  <UiIcon name="user" :size="18" :class="['pointer-events-none absolute left-3', errors.name ? 'text-[#B91C1C]' : 'text-[#7A8C86]']" />
                  <input
                    id="pf-name"
                    v-model="form.nama"
                    type="text"
                    autocomplete="name"
                    maxlength="80"
                    :aria-invalid="Boolean(errors.name)"
                    class="h-full w-full rounded-[10px] bg-transparent pl-10 pr-3 text-sm text-[#0F2A24] placeholder:text-[#7A8C86] focus:outline-none"
                  />
                </div>
                <p v-if="errors.name" class="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#B91C1C]">
                  <UiIcon name="alert-circle" :size="16" class="shrink-0" />
                  <span>{{ errors.name }}</span>
                </p>
                <p v-else class="mt-1.5 text-[12px] text-[#7A8C86]">Dipakai di chat dan komunitas. Pakai nama asli agar saling percaya.</p>
              </div>

              <!-- Username -->
              <div>
                <label for="pf-username" class="mb-1.5 block text-[13px] font-medium text-[#0F2A24]">Username</label>
                <div class="relative flex h-[44px] items-center rounded-[10px] border border-[#D7E0DD] bg-[#F7FAF9]">
                  <input
                    id="pf-username"
                    :value="user.slug_toko || '-'"
                    type="text"
                    readonly
                    class="h-full w-full cursor-not-allowed rounded-[10px] bg-transparent pl-3 pr-10 text-sm text-[#4B5F59] focus:outline-none"
                  />
                  <UiIcon name="lock" :size="16" class="pointer-events-none absolute right-3 text-[#7A8C86]" />
                </div>
                <p class="mt-1.5 text-[12px] text-[#7A8C86]">Username tidak bisa diubah.</p>
              </div>

              <!-- Email -->
              <div>
                <label for="pf-email" class="mb-1.5 block text-[13px] font-medium text-[#0F2A24]">Email</label>
                <div class="relative flex h-[44px] items-center rounded-[10px] border border-[#D7E0DD] bg-[#F7FAF9]">
                  <UiIcon name="mail" :size="16" class="pointer-events-none absolute left-3 text-[#7A8C86]" />
                  <input
                    id="pf-email"
                    :value="user.email || ''"
                    type="email"
                    readonly
                    class="h-full w-full cursor-not-allowed rounded-[10px] bg-transparent pl-9 pr-10 text-sm text-[#4B5F59] focus:outline-none"
                  />
                  <UiIcon name="lock" :size="16" class="pointer-events-none absolute right-3 text-[#7A8C86]" />
                </div>
                <p class="mt-1.5 text-[12px] text-[#7A8C86]">{{ user.email_terverifikasi ? 'Email sudah terverifikasi.' : 'Email belum terverifikasi.' }}</p>
              </div>

              <!-- Nomor WhatsApp * -->
              <div>
                <label for="pf-wa" class="mb-1.5 block text-[13px] font-medium text-[#0F2A24]">
                  Nomor WhatsApp <span class="text-[#B91C1C]">*</span>
                </label>
                <div
                  :class="[
                    'flex h-[44px] overflow-hidden rounded-[10px] border bg-white transition-colors',
                    errors.wa
                      ? 'border-[#B91C1C] focus-within:ring-2 focus-within:ring-[#B91C1C]/15'
                      : 'border-[#D7E0DD] focus-within:border-[#065F46] focus-within:ring-2 focus-within:ring-[#065F46]/15'
                  ]"
                >
                  <span class="flex shrink-0 items-center border-r border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-[#0F2A24]">+62</span>
                  <input
                    id="pf-wa"
                    v-model="form.wa"
                    type="tel"
                    inputmode="tel"
                    autocomplete="tel-national"
                    placeholder="812-3456-7890"
                    :aria-invalid="Boolean(errors.wa)"
                    class="h-full w-full min-w-0 border-0 bg-transparent px-3 text-sm text-[#0F2A24] placeholder:text-[#7A8C86] focus:outline-none"
                  />
                </div>
                <p v-if="errors.wa" class="mt-1.5 flex items-start gap-1.5 text-[12px] text-[#B91C1C]">
                  <UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />
                  <span>{{ errors.wa }}</span>
                </p>
                <p v-else class="mt-1.5 text-[12px] text-[#7A8C86]">{{ waHelper }}</p>
              </div>
            </div>
          </section>

          <!-- Banner Ringkasan Error -->
          <div
            v-if="errorCount > 0"
            role="alert"
            class="mt-4 flex items-center gap-2.5 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3.5 text-[13px] font-medium text-[#B91C1C]"
          >
            <UiIcon name="alert-circle" :size="16" class="shrink-0" />
            <span>Perbaiki {{ errorCount }} isian di atas sebelum menyimpan.</span>
          </div>

          <!-- Kartu 2: Alamat privat -->
          <section id="alamat" class="scroll-mt-28 rounded-[16px] border border-[#D7E0DD] bg-white p-6">
            <p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">ALAMAT PRIVAT</p>
            <p class="mt-1.5 text-sm text-[#4B5F59]">Dipakai untuk menghitung jarak ke penjual dan komunitas. Tidak pernah tampil ke publik.</p>
            <div class="mt-5 space-y-5">
              <UiField label="Area / Kecamatan" for-id="pf-area">
                <div class="relative">
                  <UiIcon name="map-pin" :size="18" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8C86]" />
                  <select id="pf-area" v-model="form.area" :class="[inputClass, 'h-[44px] appearance-none rounded-[10px] pl-10 pr-10 read-only:bg-white', form.area ? 'read-only:text-[#0F2A24]' : 'text-[#7A8C86] read-only:text-[#7A8C86]']">
                    <option value="">Pilih kota atau kecamatan</option>
                    <option v-for="area in areaOptions" :key="area" :value="area" class="text-[#0F2A24]">{{ area }}</option>
                  </select>
                  <UiIcon name="chevron-down" :size="18" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#7A8C86]" />
                </div>
              </UiField>
              <UiField label="Alamat lengkap" for-id="pf-address" helper="Contoh: Jl. Pandanaran, dekat Pasar Johar. Disimpan bersama titik lokasi yang sudah digeser.">
                <textarea id="pf-address" v-model="form.addressLabel" rows="3" maxlength="120" :class="[inputClass, 'rounded-[10px] py-2.5']" />
              </UiField>
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
                <UiButton variant="secondary" :loading="isLocating" @click="useCurrentLocation">
                  <template #icon><UiIcon name="map-pin" :size="18" /></template>
                  Gunakan lokasi saat ini
                </UiButton>
                <p class="text-sm text-[#4B5F59]">
                  <template v-if="primaryLocation">Titik lokasi tersimpan: {{ primaryLocation.label }}</template>
                  <template v-else>Belum ada titik lokasi.</template>
                </p>
              </div>
              <div class="flex items-start gap-2.5 rounded-[12px] border border-[#8BCDB6] bg-[#E3F1EC] p-3.5 text-[13px] text-[#065F46]">
                <UiIcon name="check-circle" :size="18" class="mt-0.5 shrink-0" />
                <span>Koordinat tepatmu dikaburkan sebelum dipakai. Pengguna lain hanya melihat perkiraan jarak.</span>
              </div>
            </div>
          </section>

          <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <UiButton variant="ghost" :disabled="!isDirty || isSaving" @click="reset">Batalkan perubahan</UiButton>
            <button
              type="submit"
              :disabled="!isDirty || isSaving"
              class="inline-flex h-[44px] items-center justify-center rounded-[10px] bg-[#065F46] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#044E3B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ isSaving ? 'Menyimpan...' : 'Simpan Perubahan' }}
            </button>
          </div>
        </form>

        <!-- Kartu 3: Privasi -->
        <section id="privasi" class="mt-10 scroll-mt-28 overflow-hidden rounded-[16px] border border-[#D7E0DD] bg-white">
          <div class="flex items-center justify-between border-b border-[#D7E0DD] px-6 py-4">
            <p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">PRIVASI</p>
            <span class="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#065F46]">
              <UiIcon name="check" :size="14" />
              Tersimpan otomatis
            </span>
          </div>
          <ul class="divide-y divide-line">
            <li class="flex items-center justify-between gap-6 px-8 py-5">
              <div>
                <p class="text-sm font-medium text-ink">Lokasi presisi dikaburkan</p>
                <p class="text-sm text-ink-2">Titik lokasimu selalu digeser sebelum disimpan. Pengaturan ini tidak bisa dimatikan.</p>
              </div>
              <UiToggle :model-value="true" locked label="Lokasi presisi dikaburkan, terkunci aktif" />
            </li>
            <li class="flex items-center justify-between gap-6 px-8 py-5">
              <div>
                <p class="text-sm font-medium text-ink">Terima undangan komunitas</p>
                <p class="text-sm text-ink-2">Ketua komunitas boleh mengundangmu ke paket beli bareng.</p>
              </div>
              <UiToggle v-model="prefs.invites" label="Terima undangan komunitas" />
            </li>
            <li class="flex items-center justify-between gap-6 px-8 py-5">
              <div>
                <p class="text-sm font-medium text-ink">Notifikasi email</p>
                <p class="text-sm text-ink-2">Kabar pesanan selesai dan laporan yang kamu kirim.</p>
              </div>
              <UiToggle v-model="prefs.emailNotif" label="Notifikasi email" />
            </li>
          </ul>
          <p class="border-t border-line bg-surface-soft px-8 py-4 text-sm text-ink-2">Preferensi undangan dan notifikasi disimpan di perangkat ini.</p>
        </section>

        <!-- Kartu 4: Zona akun -->
        <section id="zona-akun" class="mt-24 scroll-mt-28 overflow-hidden rounded-card border border-line bg-white">
          <div class="border-b border-line px-8 py-5">
            <h2 class="text-xl font-semibold leading-7 text-ink">Zona Akun</h2>
          </div>
          <div class="flex flex-col gap-4 border-b border-line px-8 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-sm font-medium text-ink">Keluar dari akun</p>
              <p class="text-sm text-ink-2">Keluar dari TemuUsaha di perangkat ini.</p>
            </div>
            <UiButton variant="secondary" @click="handleLogout">
              <template #icon><UiIcon name="log-out" :size="18" /></template>
              Keluar
            </UiButton>
          </div>
          <div class="flex flex-col gap-4 px-8 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-sm font-medium text-ink">Hapus akun</p>
              <p class="text-sm text-ink-2">Menghapus profil, toko, barang, dan catatan buku kas secara permanen.</p>
            </div>
            <UiButton variant="danger" @click="openDelete">Hapus Akun</UiButton>
          </div>
        </section>
      </div>
    </div>

    <!-- Modal hapus akun -->
    <Teleport to="body">
      <div v-if="deleteOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A24]/40 p-6" @click.self="deleteOpen = false">
        <div role="alertdialog" aria-modal="true" aria-labelledby="delete-title" class="w-full max-w-[560px] overflow-hidden rounded-modal border border-line bg-white shadow-overlay">
          <header class="flex items-start justify-between gap-4 border-b border-line px-8 py-6">
            <h2 id="delete-title" class="text-xl font-semibold leading-7 text-ink">Hapus akun?</h2>
            <button type="button" class="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-ink-3 hover:bg-surface-soft hover:text-ink" aria-label="Tutup modal" @click="deleteOpen = false">
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </header>
          <div class="space-y-5 px-8 py-6">
            <div>
              <p class="text-sm font-medium text-ink">Yang akan dihapus:</p>
              <ul class="mt-2 space-y-1.5 text-sm text-ink-2">
                <li v-for="item in deleteItems" :key="item" class="flex items-start gap-2"><UiIcon name="check" :size="16" class="mt-0.5 shrink-0 text-ink-3" />{{ item }}</li>
              </ul>
            </div>
            <div class="rounded-control bg-warning-bg px-4 py-3 text-sm text-warning">
              <p class="font-semibold">Tindakan ini tidak bisa dibatalkan.</p>
              <p class="mt-1">Paket beli bareng yang sedang berjalan tetap tercatat untuk anggota lain. Selesaikan dulu porsimu sebelum menghapus akun.</p>
            </div>
            <UiField label="Ketik HAPUS untuk konfirmasi" for-id="delete-confirm" required>
              <input id="delete-confirm" v-model="deleteConfirm" type="text" autocomplete="off" placeholder="HAPUS" :class="inputClass" />
            </UiField>
          </div>
          <footer class="flex justify-end gap-3 border-t border-line px-8 py-4">
            <UiButton variant="ghost" @click="deleteOpen = false">Batal</UiButton>
            <UiButton variant="danger" :disabled="deleteConfirm.trim() !== 'HAPUS'" :loading="isDeleting" @click="confirmDelete">Hapus Akun Permanen</UiButton>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { useModalDismiss } from '../composables/useModalDismiss';
import { showToast } from '../composables/useToast';
import { AREA_KOTA_OPTIONS } from '../lib/areas';
import { mapSafeErrorMessage } from '../lib/safeError';
import { normalizeWhatsAppNumber } from '../lib/whatsapp';
import UiButton from './ui/UiButton.vue';
import UiField from './ui/UiField.vue';
import UiIcon from './ui/UiIcon.vue';
import UiToggle from './ui/UiToggle.vue';
import { inputClass, inputErrorClass } from './ui/inputClass';

const emit = defineEmits<{ (e: 'open-store-settings'): void; (e: 'logged-out'): void }>();

const { currentUser, myLocationSlots, updateProfile, saveLocationSlot, deleteAccount, logout } = useWasteApp();
const user = computed(() => currentUser.value);

const activeSection = ref('informasi');
const anchors = [
  { id: 'informasi', label: 'Informasi Pribadi' },
  { id: 'alamat', label: 'Alamat Privat' },
  { id: 'privasi', label: 'Privasi' },
  { id: 'zona-akun', label: 'Zona Akun' }
];

const deleteItems = [
  'Profil dan halaman Toko Saya',
  'Barang yang kamu pajang di katalog',
  'Catatan Buku Kas, HPP, dan penjualan harian',
  'Riwayat chat dan keanggotaan komunitas'
];

function localWa(value?: string | null) {
  const digits = (value || '').replace(/\D/g, '');
  if (digits.startsWith('62')) return digits.slice(2);
  if (digits.startsWith('0')) return digits.slice(1);
  return digits;
}

const primaryLocation = computed(() => myLocationSlots.value?.find?.((slot: { slot_nomor: number }) => slot.slot_nomor === 1) as { label: string } | undefined);

const initialState = () => ({
  nama: user.value?.nama_tampilan || '',
  wa: localWa(user.value?.no_wa),
  area: user.value?.area_kota || '',
  addressLabel: primaryLocation.value?.label || ''
});
const form = reactive(initialState());
const baseline = ref(JSON.stringify(initialState()));
watch(() => user.value?.id, () => reset());

const isDirty = computed(() => JSON.stringify({ ...form }) !== baseline.value);
const areaOptions = computed(() => {
  const list: string[] = [...AREA_KOTA_OPTIONS];
  if (form.area && !list.includes(form.area)) list.unshift(form.area);
  return list;
});

const errors = reactive<{ name?: string; wa?: string }>({});
const errorCount = computed(() => Object.values(errors).filter(Boolean).length);
const isSaving = ref(false);

const waHelper = computed(() => {
  const normalized = normalizeWhatsAppNumber(form.wa.startsWith('0') || form.wa.startsWith('62') ? form.wa : `0${form.wa}`);
  return normalized
    ? `Disimpan sebagai ${normalized}. Hanya dibagikan jika kamu memilih di chat.`
    : 'Hanya dibagikan jika kamu memilih di chat.';
});

const initials = computed(() =>
  (user.value?.nama_tampilan || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')
);
const joinedLabel = computed(() => {
  const date = new Date(user.value?.dibuat_pada || '');
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
});

function reset() {
  Object.assign(form, initialState());
  baseline.value = JSON.stringify(initialState());
  delete errors.name;
  delete errors.wa;
}

function validate() {
  delete errors.name;
  delete errors.wa;
  if (form.nama.trim().length < 2) errors.name = 'Nama minimal 2 karakter.';
  const raw = form.wa.trim();
  const normalized = normalizeWhatsAppNumber(raw.startsWith('0') || raw.startsWith('62') || raw.startsWith('+') ? raw : `0${raw}`);
  if (!normalized) errors.wa = 'Nomor WhatsApp tidak valid. Contoh: 812-3456-7890.';
  return normalized;
}

async function save() {
  if (!user.value) return;
  const normalized = validate();
  if (errorCount.value > 0 || !normalized) return;
  isSaving.value = true;
  try {
    const ok = await updateProfile({ nama_tampilan: form.nama.trim(), no_wa: normalized, area_kota: form.area || undefined });
    if (ok) {
      baseline.value = JSON.stringify({ ...form });
      showToast('Profil berhasil diperbarui.', 'success');
    }
  } finally {
    isSaving.value = false;
  }
}

// Lokasi
const isLocating = ref(false);
function useCurrentLocation() {
  if (!navigator.geolocation) {
    showToast('Perangkat Anda tidak mendukung penggunaan lokasi.', 'error');
    return;
  }
  isLocating.value = true;
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        await saveLocationSlot(1, form.addressLabel.trim() || 'Alamat utama', pos.coords.latitude, pos.coords.longitude);
        baseline.value = JSON.stringify({ ...form });
        showToast('Titik lokasi tersimpan dan sudah dikaburkan.', 'success');
      } catch (err) {
        showToast(mapSafeErrorMessage(err, 'Lokasi belum dapat disimpan. Silakan coba lagi.'), 'error');
      } finally {
        isLocating.value = false;
      }
    },
    () => {
      isLocating.value = false;
      showToast('Lokasi tidak dapat diakses. Periksa izin lokasi perangkat.', 'error');
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

// Preferensi perangkat
const PREF_KEY = 'temuusaha:privacy-prefs';
function loadPrefs() {
  try {
    return { invites: true, emailNotif: false, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') };
  } catch {
    return { invites: true, emailNotif: false };
  }
}
const prefs = reactive(loadPrefs());
watch(prefs, (value) => {
  try { localStorage.setItem(PREF_KEY, JSON.stringify(value)); } catch { /* abaikan */ }
});

// Zona akun
async function handleLogout() {
  const ok = await logout();
  if (ok) emit('logged-out');
}

const deleteOpen = ref(false);
const deleteConfirm = ref('');
const isDeleting = ref(false);
useModalDismiss(deleteOpen, () => { deleteOpen.value = false; });
function openDelete() {
  deleteConfirm.value = '';
  deleteOpen.value = true;
}
async function confirmDelete() {
  if (deleteConfirm.value.trim() !== 'HAPUS') return;
  isDeleting.value = true;
  try {
    const ok = await deleteAccount();
    if (ok) {
      deleteOpen.value = false;
      emit('logged-out');
    }
  } finally {
    isDeleting.value = false;
  }
}

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>
