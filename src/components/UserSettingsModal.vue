<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-4" @click.self="emit('close')">
    <div
      class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl"
    >
      <!-- Header Modal -->
      <div class="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <div>
          <h2 class="text-base sm:text-lg font-black text-slate-900">
            {{ onboarding ? 'Lengkapi Profil Usaha' : 'Pengaturan Akun & Lokasi' }}
          </h2>
          <p class="text-[11px] text-slate-600 font-medium">
            Kelola profil, alamat usaha, dan privasi akun Anda
          </p>
        </div>
        <button
          type="button"
          aria-label="Tutup pengaturan"
          @click="$emit('close')"
          class="min-h-[44px] min-w-[44px] rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 flex items-center justify-center text-sm font-bold transition"
        >
          <svg class="mx-auto h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <!-- Tab Switcher Internal -->
      <div v-if="!onboarding" class="grid shrink-0 grid-cols-3 gap-1 border-b border-slate-200 px-4 py-2 text-xs font-bold sm:px-5">
        <button
          @click="activeSubTab = 'profil'"
          :class="[
            'min-h-[44px] rounded-lg px-2 transition whitespace-nowrap',
            activeSubTab === 'profil'
              ? 'border-brand-600 text-brand-700 font-extrabold'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          ]"
        >
          <span>Profil</span>
        </button>
        <button
          @click="activeSubTab = 'lokasi'"
          :class="[
            'min-h-[44px] rounded-lg px-2 transition whitespace-nowrap',
            activeSubTab === 'lokasi'
              ? 'border-brand-600 text-brand-700 font-extrabold'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          ]"
        >
          <span>Alamat</span>
        </button>
        <button
          @click="activeSubTab = 'privasi'"
          :class="[
            'min-h-[44px] rounded-lg px-2 transition whitespace-nowrap',
            activeSubTab === 'privasi'
              ? 'border-red-700 text-[#B91C1C] font-extrabold'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          ]"
        >
          <span>Privasi</span>
        </button>
      </div>

      <!-- Body Modal -->
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
        <!-- 1. TAB PROFIL -->
        <form v-if="activeSubTab === 'profil'" @submit.prevent="handleSaveProfile" class="space-y-3.5">
          <div v-if="!onboarding" class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3">
            <p class="text-xs font-semibold text-[#065F46]">
              {{ currentUser?.slug_toko ? 'Edit Toko Saya' : 'Buka Toko UMKM Saya' }}
            </p>
            <p class="mt-0.5 text-[11px] text-slate-600">
              {{
                currentUser?.slug_toko
                  ? 'Perbarui nama toko, slug tautan publik, deskripsi, tema warna, banner, dan visibilitas WhatsApp.'
                  : 'Anda saat ini terdaftar sebagai Pembeli Biasa. Isi nama toko dan slug di bawah untuk membuka halaman Toko UMKM Anda.'
              }}
            </p>
          </div>

          <div>
            <label class="text-xs font-bold text-slate-700">Nama Tampilan <strong class="text-red-500">*</strong></label>
            <input
              type="text"
              v-model="profileForm.nama_tampilan"
              required
              class="w-full mt-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 outline-none"
            />
          </div>

          <div v-if="!onboarding" class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3">
            <p class="text-xs font-semibold text-[#065F46]">
              {{ currentUser?.slug_toko ? 'Edit Toko Saya' : 'Buka Toko UMKM Saya' }}
            </p>
            <p class="mt-0.5 text-[11px] text-slate-600">
              {{
                currentUser?.slug_toko
                  ? 'Perbarui nama toko, slug tautan publik, deskripsi, tema warna, banner, dan visibilitas WhatsApp.'
                  : 'Anda saat ini terdaftar sebagai Pembeli Biasa. Isi nama toko dan slug di bawah untuk membuka halaman Toko UMKM Anda.'
              }}
            </p>
          </div>

          <div>
            <label class="text-xs font-bold text-slate-700">
              Nama Toko / Profesi <strong v-if="onboarding" class="text-red-500">*</strong><span v-else class="text-slate-600 font-normal">(Opsional)</span>
            </label>
            <input
              type="text"
              v-model="profileForm.nama_toko_profesi"
              :required="onboarding"
              placeholder="Contoh: Bengkel Kayu Berkah, Warkop Senja, Peternak Maggot..."
              class="w-full mt-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 outline-none"
            />
          </div>
          <div v-if="!onboarding">
            <label class="text-xs font-bold text-slate-700">Slug Toko (tautan publik)</label>
            <div class="mt-1 flex items-center rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs text-slate-500">
              <span class="shrink-0">/toko/</span>
              <input
                v-model="profileForm.slug_toko"
                type="text"
                maxlength="63"
                placeholder="nama-toko-anda"
                class="w-full bg-transparent py-2 font-medium text-slate-900 outline-none"
              />
            </div>
            <p class="mt-1 text-[11px] text-slate-600">Gunakan huruf kecil, angka, dan tanda hubung.</p>
          </div>
          <div v-if="!onboarding">
            <label class="text-xs font-bold text-slate-700">Bio Toko</label>
            <textarea
              v-model="profileForm.bio_toko"
              rows="3"
              maxlength="500"
              placeholder="Ceritakan produk atau layanan usaha Anda."
              class="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 outline-none"
            />
          </div>
          <div v-if="!onboarding" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label class="text-xs font-bold text-slate-700">
              URL Foto / Banner Toko
              <input
                v-model.trim="profileForm.store_banner_url"
                type="url"
                placeholder="https://..."
                class="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 outline-none"
              />
            </label>
            <label class="text-xs font-bold text-slate-700">
              Tema Warna Toko
              <div class="mt-1 flex items-center gap-2">
                <input
                  v-model="profileForm.store_theme_color"
                  type="color"
                  class="h-9 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
                />
                <input
                  v-model.trim="profileForm.store_theme_color"
                  type="text"
                  maxlength="20"
                  placeholder="#065F46"
                  class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 outline-none"
                />
              </div>
            </label>
          </div>
          <div v-if="!onboarding" class="overflow-hidden rounded-xl border border-slate-200"><div class="h-24" :style="{backgroundColor:safeThemeColor(profileForm.store_theme_color)}"><img v-if="safeBannerUrl(profileForm.store_banner_url)" :src="safeBannerUrl(profileForm.store_banner_url)!" alt="Pratinjau banner" referrerpolicy="no-referrer" class="h-full w-full object-cover" /></div><div class="flex items-center justify-between p-3"><span class="text-xs font-bold">Pratinjau tema toko</span><span class="rounded-lg px-3 py-2 text-xs font-bold" :style="{backgroundColor:safeThemeColor(profileForm.store_theme_color),color:contrastTextColor(profileForm.store_theme_color)}">Tombol toko</span><button v-if="profileForm.store_banner_url" type="button" class="text-xs text-rose-700 underline" @click="profileForm.store_banner_url = ''">Hapus banner</button></div></div>
          <label v-if="!onboarding" class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
            <div>
              <span class="block text-xs font-bold text-slate-800">Tampilkan WhatsApp di Halaman Toko Publik</span>
              <span class="block text-[11px] text-slate-600">Jika nonaktif, nomor WA tetap tersembunyi dari publik.</span>
            </div>
            <input
              v-model="profileForm.show_wa_public"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
            />
          </label>
          <div v-if="!onboarding" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label class="text-xs font-bold text-slate-700">
              Area / Kota
              <input v-model="profileForm.area_kota" type="text" placeholder="Kecamatan, Kota"
                class="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900">
            </label>
            <label class="text-xs font-bold text-slate-700">
              Jenis Usaha
              <select v-model="profileForm.jenis_usaha" class="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900">
                <option>Penghasil</option>
                <option>Pengolah/Kreatif</option>
                <option>Keduanya</option>
              </select>
            </label>
          </div>

          <div v-if="!onboarding" class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3">
            <p class="text-xs font-semibold text-[#065F46]">
              {{ currentUser?.slug_toko ? 'Edit Toko Saya' : 'Buka Toko UMKM Saya' }}
            </p>
            <p class="mt-0.5 text-[11px] text-slate-600">
              {{
                currentUser?.slug_toko
                  ? 'Perbarui nama toko, slug tautan publik, deskripsi, tema warna, banner, dan visibilitas WhatsApp.'
                  : 'Anda saat ini terdaftar sebagai Pembeli Biasa. Isi nama toko dan slug di bawah untuk membuka halaman Toko UMKM Anda.'
              }}
            </p>
          </div>

          <div>
            <label class="text-xs font-bold text-slate-700">Nomor WhatsApp <strong class="text-red-500">*</strong></label>
            <input
              type="text"
              v-model="profileForm.no_wa"
              required
              placeholder="628xxxxxxxxxx"
              class="w-full mt-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 outline-none"
            />
            <p class="text-[11px] text-slate-600 mt-1">
              Dipakai saat mitra menghubungi Anda melalui ruang chat dan kesepakatan transaksi.
            </p>
          </div>

          <div v-if="!onboarding">
            <label class="text-xs font-bold text-slate-700">Foto Profil URL</label>
            <input
              type="url"
              v-model="profileForm.foto"
              placeholder="https://..."
              class="w-full mt-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 outline-none"
            />
          </div>

          <div class="pt-2">
            <button
              type="submit"
              class="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs rounded-xl shadow transition"
            >
              Simpan Perubahan Profil
            </button>
          </div>
        </form>

        <!-- 2. TAB KELOLA 3 ALAMAT USAHA -->
        <div v-else-if="!onboarding && activeSubTab === 'lokasi'" class="space-y-4">
          <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-950 space-y-1">
            <div class="font-extrabold flex items-center gap-1.5">
              <span>Perlindungan Privasi Lokasi</span>
            </div>
            <p class="text-[11px] leading-relaxed text-emerald-900 font-medium">
              Untuk menjaga privasi, lokasi yang ditampilkan hanya perkiraan dan tidak menunjukkan alamat tepat Anda.
            </p>
          </div>

          <!-- Daftar 3 Alamat Usaha -->
          <div class="space-y-3">
            <div
              v-for="slotNum in ([1, 2, 3] as const)"
              :key="slotNum"
              class="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                  <span class="w-5 h-5 rounded-full bg-brand-600 text-white text-[11px] flex items-center justify-center">
                    {{ slotNum }}
                  </span>
                  <span>Alamat Usaha {{ slotNum }}</span>
                </span>
                <span v-if="getSlot(slotNum)" class="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Tersimpan (Titik Perkiraan Aktif)
                </span>
                <span v-else class="text-[10px] text-slate-600 font-medium">
                  Belum disetel
                </span>
              </div>

              <!-- Input Label Alamat -->
              <div>
                <label class="text-[11px] font-bold text-slate-600">Nama Tempat (Label):</label>
                <input
                  type="text"
                  v-model="slotLabels[slotNum]"
                  :placeholder="`Misal: Toko, Dapur, Gudang ${slotNum}`"
                  class="w-full min-h-[44px] mt-1 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 outline-none"
                />
              </div>

              <!-- Tombol Setel dari GPS -->
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  @click="handleSetLocationFromGps(slotNum)"
                  :disabled="locatingSlot === slotNum"
                  class="flex-1 min-h-[44px] py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  <span>{{ locatingSlot === slotNum ? 'Membaca lokasi...' : 'Gunakan lokasi saya' }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. TAB PRIVASI & HAPUS AKUN (UU PDP) -->
        <div v-else-if="!onboarding" class="space-y-4">
          <div class="p-4 bg-white border border-[#D7E0DD] rounded-2xl space-y-3">
            <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-700">Preferensi Privasi &amp; Notifikasi</h4>
            <label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 py-2.5">
              <div>
                <span class="block text-xs font-semibold text-slate-900">Lokasi presisi dikaburkan</span>
                <span class="block text-[11px] text-slate-600">Geser titik koordinat otomatis hingga 1 km untuk menjaga alamat asli.</span>
              </div>
              <input
                v-model="privacyPrefs.blurPreciseLocation"
                type="checkbox"
                @change="savePrivacyPrefs"
                class="h-4 w-4 rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
              />
            </label>
            <label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 py-2.5">
              <div>
                <span class="block text-xs font-semibold text-slate-900">Notifikasi email</span>
                <span class="block text-[11px] text-slate-600">Terima ringkasan aktivitas transaksi dan komunitas lewat email.</span>
              </div>
              <input
                v-model="privacyPrefs.emailNotifications"
                type="checkbox"
                @change="savePrivacyPrefs"
                class="h-4 w-4 rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
              />
            </label>
          </div>

          <div class="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-700 space-y-2">
            <h4 class="font-extrabold text-slate-900 flex items-center gap-1.5 text-sm">
              Ketentuan Privasi
            </h4>
            <p class="text-[11px] leading-relaxed text-slate-600">
              Platform TemuUsaha membatasi data pribadi seminimal mungkin:
            </p>
            <ul class="list-disc list-inside space-y-1 text-[11px] text-slate-600 pl-1 font-medium">
              <li>Koordinat presisi dan alamat jalan <strong>tidak pernah disimpan</strong> di server mana pun.</li>
              <li>Pencari hanya melihat perkiraan jarak antar titik acak (maksimal 1 km pergeseran tetap).</li>
              <li>Komunikasi dilakukan langsung antar-pengguna via WhatsApp tanpa perantara.</li>
              <li>Anda berhak menghapus akun dan seluruh jejak data Anda kapan pun.</li>
            </ul>
          </div>

          <div class="p-4 bg-red-50 border border-red-200 rounded-2xl space-y-2">
            <div class="text-xs font-black text-red-950 flex items-center gap-1">
              <span>Zona Bahaya: Hapus Akun Permanen</span>
            </div>
            <p class="text-[11px] text-red-900 leading-relaxed font-medium">
              Tindakan ini akan menghapus akun, seluruh postingan aktif, alamat usaha, dan riwayat transaksi Anda secara permanen sesuai ketentuan UU Perlindungan Data Pribadi (UU PDP).
            </p>
            <button
              @click="showDeleteConfirm = true"
              class="min-h-[44px] py-2.5 px-4 bg-[#B91C1C] hover:bg-red-800 active:scale-95 text-white font-black text-xs rounded-xl shadow transition"
            >
              Hapus Akun & Data Pribadi Saya
            </button>
            <div v-if="showDeleteConfirm" role="alertdialog" aria-modal="true" class="rounded-xl border border-red-300 bg-white p-3 text-xs text-red-950">
              <p>Hapus akun dan data profil secara permanen? Tindakan ini tidak dapat dibatalkan.</p>
              <div class="mt-2 flex justify-end gap-2">
                <button type="button" @click="showDeleteConfirm = false" class="min-h-[44px] rounded-lg bg-slate-100 px-3 py-2 font-bold text-slate-700">Batal</button>
                <button type="button" @click="handleDeleteAccount" class="min-h-[44px] rounded-lg bg-[#B91C1C] px-3 py-2 font-bold text-white">Hapus Permanen</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { showToast } from '../composables/useToast';
import { normalizeWhatsAppNumber } from '../lib/whatsapp';
import { safeThemeColor, contrastTextColor, safeBannerUrl } from '../lib/storefront';
import { normalizeStoreSlug } from '../lib/slug';
import { useModalDismiss } from '../composables/useModalDismiss';
import { mapSafeErrorMessage } from '../lib/safeError';

const props = withDefaults(defineProps<{ onboarding?: boolean }>(), { onboarding: false });
const onboarding = props.onboarding;

const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'profile-updated', payload: { previousSlug: string; nextSlug: string | null }): void;
}>();

const { currentUser, myLocationSlots, updateProfile, checkStoreAvailability, saveLocationSlot, deleteAccount } = useWasteApp();
const isOpen = ref(true);
useModalDismiss(isOpen, () => emit('close'));

const activeSubTab = ref<'profil' | 'lokasi' | 'privasi'>('profil');
const locatingSlot = ref<number | null>(null);
const showDeleteConfirm = ref(false);
useModalDismiss(showDeleteConfirm, () => { showDeleteConfirm.value = false; });

const privacyPrefsKey = `temuusaha_privacy_prefs_${currentUser.value?.id || 'guest'}`;
const savedPrefsRaw = typeof localStorage !== 'undefined' ? localStorage.getItem(privacyPrefsKey) : null;
const parsedPrefs = savedPrefsRaw ? (JSON.parse(savedPrefsRaw) as { blurPreciseLocation?: boolean; emailNotifications?: boolean }) : {};
const privacyPrefs = reactive({
  blurPreciseLocation: parsedPrefs.blurPreciseLocation !== false,
  emailNotifications: parsedPrefs.emailNotifications !== false
});

function savePrivacyPrefs() {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(privacyPrefsKey, JSON.stringify(privacyPrefs));
  }
  showToast('Preferensi privasi disimpan.', 'success');
}

const profileForm = reactive({
  nama_tampilan: currentUser.value?.nama_tampilan || '',
  nama_toko_profesi: currentUser.value?.nama_toko_profesi || '',
  slug_toko: currentUser.value?.slug_toko || '',
  bio_toko: currentUser.value?.bio_toko || '',
  area_kota: currentUser.value?.area_kota || '',
  jenis_usaha: currentUser.value?.jenis_usaha || 'Penghasil',
  no_wa: currentUser.value?.no_wa || '',
  foto: currentUser.value?.foto || '',
  store_banner_url: currentUser.value?.store_banner_url || '',
  store_theme_color: currentUser.value?.store_theme_color || '#065F46',
  show_wa_public: Boolean(currentUser.value?.show_wa_public)
});

const slotLabels = reactive<Record<number, string>>({
  1: myLocationSlots.value.find((s) => s.slot_nomor === 1)?.label || 'Lokasi Utama',
  2: myLocationSlots.value.find((s) => s.slot_nomor === 2)?.label || 'Lokasi 2',
  3: myLocationSlots.value.find((s) => s.slot_nomor === 3)?.label || 'Lokasi 3'
});

function getSlot(slotNum: 1 | 2 | 3) {
  return myLocationSlots.value.find((s) => s.slot_nomor === slotNum);
}

async function handleSaveProfile() {
  if (!/^#[0-9a-f]{6}$/i.test(profileForm.store_theme_color)) return showToast('Gunakan warna hex 6 digit (contoh #065F46).','error');
  if (profileForm.store_banner_url && !safeBannerUrl(profileForm.store_banner_url)) return showToast('Banner harus berupa URL HTTPS yang valid.','error');
  const slug = normalizeStoreSlug(profileForm.slug_toko.trim());
  if (profileForm.slug_toko.trim() && !slug) {
    showToast('Slug toko harus memiliki setidaknya satu huruf atau angka.', 'error');
    return;
  }
  const normalizedPhone = normalizeWhatsAppNumber(profileForm.no_wa);
  if (!normalizedPhone) {
    showToast('Masukkan nomor WhatsApp Indonesia yang valid, misalnya 081234567890 atau +6281234567890.', 'error');
    return;
  }
  const previousSlug = currentUser.value?.slug_toko || '';
  if (profileForm.nama_toko_profesi.trim() || slug) {
    try {
      const avail = await checkStoreAvailability(
        profileForm.nama_toko_profesi.trim() || undefined,
        slug || undefined,
        currentUser.value?.id
      );
      if (!avail.nameAvailable) {
        showToast('Nama toko sudah digunakan oleh akun lain.', 'error');
        return;
      }
      if (!avail.slugAvailable) {
        showToast('Slug toko sudah digunakan oleh akun lain.', 'error');
        return;
      }
    } catch {
      // Fallback ke validasi unique constraint database
    }
  }
  const updated = await updateProfile({
    nama_tampilan: profileForm.nama_tampilan,
    nama_toko_profesi: profileForm.nama_toko_profesi,
    slug_toko: slug || null,
    bio_toko: profileForm.bio_toko,
    area_kota: profileForm.area_kota,
    jenis_usaha: profileForm.jenis_usaha,
    no_wa: normalizedPhone,
    foto: profileForm.foto,
    store_banner_url: safeBannerUrl(profileForm.store_banner_url),
    store_theme_color: profileForm.store_theme_color || '#065F46',
    show_wa_public: profileForm.show_wa_public
  });
  if (updated) {
    emit('profile-updated', { previousSlug, nextSlug: slug || null });
    showToast('Profil berhasil diperbarui.', 'success');
    emit('close');
  }
}

function handleSetLocationFromGps(slotNum: 1 | 2 | 3) {
  if (!navigator.geolocation) {
    showToast('Perangkat Anda tidak mendukung penggunaan lokasi.', 'error');
    return;
  }

  locatingSlot.value = slotNum;
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        await saveLocationSlot(
          slotNum,
          slotLabels[slotNum],
          pos.coords.latitude,
          pos.coords.longitude
        );
        showToast(`Alamat Usaha ${slotNum} berhasil disetel.`, 'success');
      } catch (err: any) {
        showToast(mapSafeErrorMessage(err, 'Alamat usaha belum dapat disimpan. Silakan coba lagi.'), 'error');
      } finally {
        locatingSlot.value = null;
      }
    },
    () => {
      locatingSlot.value = null;
      showToast('Lokasi tidak dapat diakses. Periksa izin lokasi perangkat dan coba lagi.', 'error');
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

async function handleDeleteAccount() {
  const deleted = await deleteAccount();
  if (deleted) {
    emit('close');
  }
}
</script>
