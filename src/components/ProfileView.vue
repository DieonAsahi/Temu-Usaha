<template>
  <!-- Profil Saya sesuai Figma (8:10977 default, 8:11348 validasi error, 8:11536 modal hapus akun). Data privat, bukan Toko Saya. -->
  <div v-if="user" class="min-w-0 pb-16 pt-4 lg:pt-8">
    <nav aria-label="Breadcrumb" class="text-sm text-ink-3">
      <span>Akun</span><span class="mx-2">/</span><span class="font-medium text-ink">Profil Saya</span>
    </nav>

    <div class="mt-6 grid gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
      <!-- Sidebar -->
      <aside class="hidden self-start rounded-card border border-line bg-white p-6 lg:sticky lg:top-24 lg:block">
        <p class="micro-label px-3 text-ink-3">Akun</p>
        <ul class="mt-2 space-y-1">
          <li>
            <span class="flex h-10 items-center gap-2 rounded-control bg-mint-tint px-3 text-sm font-semibold text-brand"><UiIcon name="user" :size="18" />Profil Saya</span>
          </li>
          <li>
            <button type="button" class="flex h-10 w-full items-center gap-2 rounded-control px-3 text-left text-sm text-ink-2 hover:bg-surface-soft hover:text-ink" @click="$emit('open-store-settings')">
              <UiIcon name="store" :size="18" />{{ user.slug_toko ? 'Toko Saya' : 'Buka Toko' }}
            </button>
          </li>
        </ul>
        <p class="micro-label mt-6 px-3 text-ink-3">Di halaman ini</p>
        <ul class="mt-2 space-y-1">
          <li v-for="link in anchors" :key="link.id">
            <a :href="`#${link.id}`" class="flex h-9 items-center rounded-control px-3 text-sm text-ink-2 hover:bg-surface-soft hover:text-ink" @click.prevent="scrollTo(link.id)">{{ link.label }}</a>
          </li>
        </ul>
      </aside>

      <div class="min-w-0">
        <header>
          <p class="micro-label text-ink-3">Profil Saya</p>
          <h1 class="mt-2 text-[28px] font-semibold leading-9 text-ink lg:text-[40px] lg:leading-[48px]">Data pribadimu</h1>
          <p class="mt-2 text-base text-ink-2">Hanya kamu yang bisa melihat halaman ini. Data toko publik diatur di Toko Saya.</p>
        </header>

        <form novalidate class="mt-8 space-y-6" @submit.prevent="save">
          <!-- Kartu 1: Informasi pribadi -->
          <section id="informasi" class="scroll-mt-28 rounded-card border border-line bg-white p-8">
            <div class="flex items-center gap-4">
              <span class="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-mint-tint text-xl font-semibold text-brand">
                <img v-if="user.foto" :src="user.foto" :alt="user.nama_tampilan" class="h-full w-full object-cover" />
                <template v-else>{{ initials }}</template>
              </span>
              <div class="min-w-0">
                <h2 class="truncate text-xl font-semibold leading-7 text-ink">{{ user.nama_tampilan }}</h2>
                <p class="text-sm text-ink-2">Bergabung sejak {{ joinedLabel }}</p>
              </div>
            </div>

            <p class="micro-label mt-8 text-ink-3">Informasi pribadi</p>
            <div class="mt-4 grid gap-6 md:grid-cols-2">
              <UiField for-id="pf-name" required :error="errors.name" :helper="errors.name ? undefined : 'Dipakai di chat dan komunitas. Pakai nama asli agar saling percaya.'">
                <template #label>
                  <span class="inline-flex items-center gap-1.5">
                    Nama Tampilan
                    <UiInfoTooltip text="Gunakan nama asli atau nama penanggung jawab usaha (min. 2 karakter)." />
                  </span>
                </template>
                <div class="relative">
                  <UiIcon name="user" :size="20" :class="['pointer-events-none absolute left-3 top-1/2 -translate-y-1/2', errors.name ? 'text-danger' : 'text-ink-3']" />
                  <input id="pf-name" v-model="form.nama" type="text" autocomplete="name" maxlength="80" :aria-invalid="Boolean(errors.name)" :class="[inputClass, 'pl-10', errors.name ? inputErrorClass : '']" />
                </div>
              </UiField>
              <UiField label="Email" for-id="pf-email" :helper="user.email_terverifikasi ? 'Email sudah terverifikasi.' : 'Email belum terverifikasi.'">
                <div class="relative">
                  <UiIcon name="mail" :size="20" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
                  <input id="pf-email" :value="user.email || ''" type="email" readonly :class="[inputClass, 'pl-10']" />
                </div>
              </UiField>
              <UiField for-id="pf-wa" required :error="errors.wa" :helper="errors.wa ? undefined : waHelper">
                <template #label>
                  <span class="inline-flex items-center gap-1.5">
                    Nomor WhatsApp
                    <UiInfoTooltip text="Format aktif 08... atau 628..., hanya dibagikan jika Anda mengizinkan." />
                  </span>
                </template>
                <div :class="['flex overflow-hidden rounded-control border bg-white focus-within:ring-2', errors.wa ? 'border-danger focus-within:ring-danger' : 'border-line focus-within:border-teal focus-within:ring-teal']">
                  <span class="flex w-[60px] shrink-0 items-center justify-center border-r border-line bg-surface-soft text-sm text-ink-2">+62</span>
                  <input
                    id="pf-wa"
                    v-model="form.wa"
                    type="tel"
                    inputmode="tel"
                    autocomplete="tel-national"
                    placeholder="812-3456-7890"
                    :aria-invalid="Boolean(errors.wa)"
                    class="min-h-[42px] w-full min-w-0 border-0 bg-transparent px-3 text-sm text-ink placeholder:text-ink-3 focus:outline-none"
                  />
                </div>
              </UiField>
            </div>
          </section>

          <!-- Kartu 2: Alamat privat -->
          <section id="alamat" class="scroll-mt-28 rounded-card border border-line bg-white p-8">
            <p class="micro-label text-ink-3">Alamat privat</p>
            <p class="mt-2 text-sm text-ink-2">Dipakai untuk menghitung jarak ke penjual dan komunitas. Tidak pernah tampil ke publik.</p>
            <div class="mt-6 space-y-6">
              <UiField label="Area / Kecamatan" for-id="pf-area">
                <div class="relative">
                  <UiIcon name="map-pin" :size="20" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
                  <select id="pf-area" v-model="form.area" :class="[inputClass, 'appearance-none pl-10 pr-10 read-only:bg-white', form.area ? 'read-only:text-ink' : 'text-ink-3 read-only:text-ink-3']">
                    <option value="">Pilih kota atau kecamatan</option>
                    <option v-for="area in areaOptions" :key="area" :value="area" class="text-ink">{{ area }}</option>
                  </select>
                  <UiIcon name="chevron-down" :size="20" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
                </div>
              </UiField>
              <UiField label="Patokan alamat" for-id="pf-address" helper="Contoh: Jl. Pandanaran, dekat Pasar Johar. Disimpan bersama titik lokasi yang sudah digeser.">
                <textarea id="pf-address" v-model="form.addressLabel" rows="3" maxlength="120" :class="[inputClass, 'py-2.5']" />
              </UiField>
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
                <UiButton variant="secondary" :loading="isLocating" @click="useCurrentLocation">
                  <template #icon><UiIcon name="map-pin" :size="18" /></template>
                  Pakai lokasi saat ini
                </UiButton>
                <p class="text-sm text-ink-2">
                  <template v-if="primaryLocation">Titik tersimpan: {{ primaryLocation.label }}</template>
                  <template v-else>Belum ada titik lokasi.</template>
                </p>
              </div>
            </div>
          </section>

          <p v-if="errorCount > 0" role="alert" class="flex items-center gap-2 rounded-control bg-danger-bg px-4 py-3 text-sm text-danger">
            <UiIcon name="alert-circle" :size="18" />Periksa {{ errorCount }} field yang ditandai sebelum menyimpan.
          </p>

          <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <UiButton variant="secondary" :disabled="!isDirty || isSaving" @click="reset">Batalkan Perubahan</UiButton>
            <UiButton type="submit" :loading="isSaving" :disabled="!isDirty">Simpan Perubahan</UiButton>
          </div>
        </form>

        <!-- Kartu 3: Privasi -->
        <section id="privasi" class="mt-24 scroll-mt-28 overflow-hidden rounded-card border border-line bg-white">
          <div class="border-b border-line px-8 py-5">
            <h2 class="text-xl font-semibold leading-7 text-ink">Privasi</h2>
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
import UiInfoTooltip from './ui/UiInfoTooltip.vue';
import UiToggle from './ui/UiToggle.vue';
import { inputClass, inputErrorClass } from './ui/inputClass';

const emit = defineEmits<{ (e: 'open-store-settings'): void; (e: 'logged-out'): void }>();

const { currentUser, myLocationSlots, updateProfile, saveLocationSlot, deleteAccount, logout } = useWasteApp();
const user = computed(() => currentUser.value);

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
  if (form.nama.trim().length < 2) errors.name = 'Nama tampilan minimal 2 karakter.';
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
