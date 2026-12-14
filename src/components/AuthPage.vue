<template>
  <main class="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-6 sm:px-6 lg:px-8">
    <section class="w-full grid md:grid-cols-12 rounded-2xl overflow-hidden border border-[#D7E0DD] bg-white shadow-md">
      <!-- Panel Kiri: Identitas & Nilai Utama UMKM (Ringkas di mobile, penuh di desktop) -->
      <aside class="bg-[#065F46] px-5 py-4 text-white md:col-span-5 md:flex md:flex-col md:justify-between md:p-7">
        <div class="space-y-2.5 md:space-y-4">
          <div class="inline-flex items-center gap-2 rounded-xl bg-[#044735] px-3 py-1.5 text-xs font-semibold tracking-wide text-emerald-50">
            <svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>TemuUsaha</span>
          </div>

          <h1 class="text-base sm:text-lg md:text-xl font-semibold leading-snug text-white">
            Kelola katalog, belanja bareng, dan buku kas dalam satu tempat
          </h1>

          <ul class="hidden md:block space-y-3 pt-2 text-xs text-emerald-50/95">
            <li class="flex items-start gap-2.5">
              <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#044735] text-white">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="m4 7 8-4 8 4v10l-8 4-8-4V7Z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="m4 7 8 4 8-4M12 11v10" />
                </svg>
              </span>
              <span class="leading-relaxed">Cari pasokan bahan baku dan produk UMKM sekitar maupun lintas wilayah.</span>
            </li>
            <li class="flex items-start gap-2.5">
              <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#044735] text-white">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 0 0-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 0 1 5.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 0 1 9.288 0" />
                </svg>
              </span>
              <span class="leading-relaxed">Gabung komunitas UMKM untuk patungan beli bahan baku dengan harga lebih hemat.</span>
            </li>
            <li class="flex items-start gap-2.5">
              <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#044735] text-white">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
                  <rect x="5" y="3" width="14" height="18" rx="2" />
                  <path stroke-linecap="round" d="M8 7h8M8 12h2m4 0h2m-8 4h2m4 0h2" />
                </svg>
              </span>
              <span class="leading-relaxed">Catat pengeluaran patungan ke buku kas dan hitung simulasi harga jual usaha.</span>
            </li>
          </ul>
        </div>

        <p class="hidden md:block pt-6 text-[11px] text-emerald-100/80">
          Jejaring Kolaborasi Bahan Baku & Pasar UMKM Lokal
        </p>
      </aside>

      <!-- Panel Kanan: Form Masuk & Daftar -->
      <div class="bg-white p-5 sm:p-7 md:col-span-7">
        <div class="mx-auto max-w-md space-y-4">
          <header class="space-y-1">
            <h2 class="text-lg sm:text-xl font-semibold text-slate-900">
              {{ mode === 'register' ? 'Buat Akun Baru' : 'Masuk ke Akun Anda' }}
            </h2>
            <p class="text-xs text-slate-600">
              {{ mode === 'register'
                ? 'Isi data usaha Anda untuk langsung masuk ke Katalog UMKM.'
                : 'Akses katalog bahan baku, komunitas UMKM, dan buku kas usaha.' }}
            </p>
          </header>

          <!-- Tab Berpindah Antara /login dan /register -->
          <div class="grid grid-cols-2 rounded-xl bg-[#EEF2F1] p-1 border border-[#D7E0DD]" role="tablist" aria-label="Pilih Masuk atau Daftar">
            <button
              type="button"
              role="tab"
              :aria-selected="mode === 'login'"
              @click="$emit('navigate', '/login')"
              :class="[
                'min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition',
                mode === 'login'
                  ? 'bg-white text-[#065F46] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              ]"
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="mode === 'register'"
              @click="$emit('navigate', '/register')"
              :class="[
                'min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition',
                mode === 'register'
                  ? 'bg-white text-[#065F46] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              ]"
            >
              Daftar
            </button>
          </div>

          <!-- Pesan Galat / Info -->
          <div
            v-if="authError"
            role="alert"
            class="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
          >
            {{ authError }}
          </div>
          <div
            v-if="authInfo"
            class="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-[#065F46]"
          >
            {{ authInfo }}
          </div>

          <!-- LANGKAH VERIFIKASI OTP EMAIL -->
          <form v-if="otpStep" novalidate class="space-y-3" @submit.prevent="submitOtpVerification">
            <div class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3 text-xs text-slate-700">
              Kode verifikasi 6 digit telah dikirim ke <span class="font-semibold text-slate-900">{{ otpEmail }}</span>.
            </div>
            <label class="block text-xs font-semibold text-slate-700">
              Kode OTP (6 Digit)
              <input
                v-model.trim="otpCode"
                type="text"
                inputmode="numeric"
                maxlength="6"
                placeholder="123456"
                class="mt-1 min-h-[44px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-center text-base font-semibold tracking-[0.35em] text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
              />
            </label>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="min-h-[44px] w-full rounded-xl bg-[#065F46] px-4 text-sm font-semibold text-white transition hover:bg-[#044735] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ isSubmitting ? 'Memverifikasi...' : 'Verifikasi & Masuk' }}
            </button>
            <div class="flex items-center justify-between text-xs text-slate-600">
              <button
                type="button"
                :disabled="resendCountdown > 0 || isSubmitting"
                @click="resendOtp"
                class="font-semibold text-[#065F46] underline underline-offset-2 disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
              >
                {{ resendCountdown > 0 ? `Kirim ulang (${resendCountdown}d)` : 'Kirim ulang kode' }}
              </button>
              <button
                type="button"
                @click="resetOtpStep"
                class="font-medium text-slate-600 hover:text-slate-900"
              >
                Ubah email
              </button>
            </div>
          </form>

          <!-- FORM LOGIN (/login) -->
          <div v-else-if="mode === 'login'" class="space-y-3">
            <form novalidate class="space-y-2.5" @submit.prevent="submitLogin">
              <label class="block text-xs font-semibold text-slate-700">
                Email
                <input
                  v-model.trim="loginForm.identifier"
                  type="email"
                  autocomplete="email"
                  placeholder="nama@usaha.id"
                  class="mt-1 min-h-[44px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
                />
              </label>
              <label class="block text-xs font-semibold text-slate-700">
                Password
                <input
                  v-model="loginForm.password"
                  type="password"
                  autocomplete="current-password"
                  placeholder="Minimal 6 karakter"
                  class="mt-1 min-h-[44px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
                />
              </label>
              <button
                type="submit"
                :disabled="isSubmitting"
                class="min-h-[44px] w-full rounded-xl bg-[#065F46] px-4 text-sm font-semibold text-white transition hover:bg-[#044735] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {{ isSubmitting ? 'Memproses...' : 'Masuk' }}
              </button>
            </form>

            <div class="flex items-center gap-3 text-[11px] text-slate-500">
              <span class="h-px flex-1 bg-[#D7E0DD]"></span>
              <span>atau</span>
              <span class="h-px flex-1 bg-[#D7E0DD]"></span>
            </div>

            <button
              type="button"
              :disabled="isSubmitting"
              @click="submitGoogle"
              class="flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#D7E0DD] bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-[#F7FAF9] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg class="h-5 w-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.65 5.94c4.47-4.13 7.13-10.2 7.13-17.59Z" />
                <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.65-5.94c-2.13 1.44-4.86 2.3-8.25 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
              </svg>
              <span>Masuk dengan Google</span>
            </button>
          </div>

          <!-- FORM REGISTER (/register) -->
          <form v-else novalidate class="space-y-2.5" @submit.prevent="submitRegister">
            <label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 py-2.5">
              <span class="text-xs font-semibold text-slate-800">Daftar sebagai Pelaku UMKM (Buat Halaman Toko)</span>
              <input
                v-model="registerForm.isUmkmStore"
                type="checkbox"
                class="h-4 w-4 rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
              />
            </label>

            <div v-if="registerForm.isUmkmStore" class="space-y-1">
              <label class="block text-xs font-semibold text-slate-700">
                Nama Toko
                <input
                  v-model.trim="registerForm.storeName"
                  type="text"
                  placeholder="Contoh: Kopi Nusantara"
                  class="mt-1 min-h-[44px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
                />
              </label>
              <p v-if="storeSlugPreview" class="text-[11px] text-slate-600">
                Pratinjau tautan: <span class="font-semibold text-[#065F46]">/toko/{{ storeSlugPreview }}</span>
              </p>
            </div>

            <label class="block text-xs font-semibold text-slate-700">
              Nama
              <input
                v-model.trim="registerForm.nama"
                type="text"
                autocomplete="name"
                placeholder="Nama lengkap atau nama usaha"
                class="mt-1 min-h-[44px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
              />
            </label>
            <div class="grid gap-2.5 sm:grid-cols-2">
              <label class="block text-xs font-semibold text-slate-700">
                Username
                <input
                  v-model.trim="registerForm.username"
                  type="text"
                  autocomplete="username"
                  placeholder="username_usaha"
                  class="mt-1 min-h-[44px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
                />
              </label>
              <label class="block text-xs font-semibold text-slate-700">
                Email
                <input
                  v-model.trim="registerForm.email"
                  type="text"
                  autocomplete="email"
                  placeholder="nama@usaha.id"
                  class="mt-1 min-h-[44px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
                />
              </label>
            </div>
            <div class="grid gap-2.5 sm:grid-cols-2">
              <label class="block text-xs font-semibold text-slate-700">
                Password
                <input
                  v-model="registerForm.password"
                  type="password"
                  autocomplete="new-password"
                  placeholder="Buat password"
                  class="mt-1 min-h-[44px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
                />
              </label>
              <label class="block text-xs font-semibold text-slate-700">
                Confirm Password
                <input
                  v-model="registerForm.confirmPassword"
                  type="password"
                  autocomplete="new-password"
                  placeholder="Ulangi password"
                  class="mt-1 min-h-[44px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
                />
              </label>
            </div>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="min-h-[44px] w-full rounded-xl bg-[#065F46] px-4 text-sm font-semibold text-white transition hover:bg-[#044735] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ isSubmitting ? 'Mendaftarkan...' : 'Daftar' }}
            </button>
          </form>

          <p class="text-center text-xs text-slate-600 pt-1">
            {{ mode === 'register' ? 'Sudah punya akun?' : 'Belum punya akun?' }}
            <button
              type="button"
              class="min-h-[44px] px-1.5 font-semibold text-[#065F46] underline underline-offset-2"
              @click="$emit('navigate', mode === 'register' ? '/login' : '/register')"
            >
              {{ mode === 'register' ? 'Masuk' : 'Daftar' }}
            </button>
          </p>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { mapSafeErrorMessage } from '../lib/safeError';
import { normalizeStoreSlug } from '../lib/slug';

const props = defineProps<{ mode: 'login' | 'register' }>();
const emit = defineEmits<{
  (event: 'navigate', path: '/login' | '/register' | '/'): void;
  (event: 'authenticated'): void;
}>();

const {
  loginWithPassword,
  registerWithPassword,
  checkStoreAvailability,
  verifyEmailOtp,
  sendOtpEmail,
  continueWithGoogle
} = useWasteApp();

const isSubmitting = ref(false);
const authError = ref('');
const authInfo = ref('');
const otpStep = ref(false);
const otpEmail = ref('');
const otpCode = ref('');
const resendCountdown = ref(0);
let countdownTimer: ReturnType<typeof setInterval> | null = null;

const loginForm = reactive({
  identifier: '',
  password: ''
});

const registerForm = reactive({
  isUmkmStore: false,
  storeName: '',
  nama: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
});

const storeSlugPreview = computed(() => {
  if (!registerForm.isUmkmStore || !registerForm.storeName.trim()) return '';
  return normalizeStoreSlug(registerForm.storeName);
});

function clearMessages() {
  authError.value = '';
  authInfo.value = '';
}

function startResendTimer() {
  if (countdownTimer) clearInterval(countdownTimer);
  resendCountdown.value = 60;
  countdownTimer = setInterval(() => {
    if (resendCountdown.value > 0) {
      resendCountdown.value -= 1;
    } else if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }, 1000);
}

function resetOtpStep() {
  otpStep.value = false;
  otpCode.value = '';
  clearMessages();
}

watch(
  () => props.mode,
  () => {
    otpStep.value = false;
    clearMessages();
  }
);

onBeforeUnmount(() => {
  if (countdownTimer) clearInterval(countdownTimer);
});

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function submitLogin() {
  clearMessages();
  const email = loginForm.identifier.trim();
  if (!isValidEmail(email)) {
    authError.value = 'Masukkan alamat email yang valid.';
    return;
  }
  if (loginForm.password.length < 6) {
    authError.value = 'Password minimal 6 karakter.';
    return;
  }

  isSubmitting.value = true;
  try {
    await loginWithPassword(email, loginForm.password);
    emit('authenticated');
  } catch (err) {
    authError.value = mapSafeErrorMessage(err, 'Email atau password tidak sesuai.');
  } finally {
    isSubmitting.value = false;
  }
}

async function submitGoogle() {
  clearMessages();
  isSubmitting.value = true;
  try {
    await continueWithGoogle();
  } catch (err) {
    authError.value = mapSafeErrorMessage(err, 'Gagal masuk dengan Google.');
    isSubmitting.value = false;
  }
}

async function submitRegister() {
  clearMessages();
  const nama = registerForm.nama.trim();
  const username = registerForm.username.trim();
  const email = registerForm.email.trim();

  if (registerForm.isUmkmStore && registerForm.storeName.trim().length < 3) {
    authError.value = 'Nama Toko minimal 3 karakter.';
    return;
  }
  if (nama.length < 2) {
    authError.value = 'Nama minimal 2 karakter.';
    return;
  }
  if (!/^[a-z0-9_]+$/.test(username)) {
    authError.value = 'Username hanya boleh berisi huruf kecil, angka, dan garis bawah (_) tanpa spasi.';
    return;
  }
  if (!isValidEmail(email)) {
    authError.value = 'Masukkan alamat email yang valid.';
    return;
  }
  if (registerForm.password.length < 8) {
    authError.value = 'Password minimal 8 karakter.';
    return;
  }
  if (registerForm.password !== registerForm.confirmPassword) {
    authError.value = 'Konfirmasi password tidak sama.';
    return;
  }

  isSubmitting.value = true;
  try {
    if (registerForm.isUmkmStore) {
      const avail = await checkStoreAvailability(registerForm.storeName, storeSlugPreview.value);
      if (!avail.nameAvailable || !avail.slugAvailable) {
        authError.value = 'Nama Toko atau tautan toko sudah digunakan. Silakan pilih nama lain.';
        return;
      }
    }
    const res = await registerWithPassword({
      name: nama,
      username,
      email,
      password: registerForm.password,
      isUmkmStore: registerForm.isUmkmStore,
      storeName: registerForm.isUmkmStore ? registerForm.storeName.trim() : undefined
    });
    if (res.needsEmailVerification) {
      otpEmail.value = email;
      otpStep.value = true;
      startResendTimer();
      authInfo.value = 'Pendaftaran berhasil. Masukkan kode verifikasi 6 digit dari email Anda.';
    } else {
      emit('authenticated');
    }
  } catch (err) {
    authError.value = mapSafeErrorMessage(err, 'Pendaftaran akun belum dapat diproses.');
  } finally {
    isSubmitting.value = false;
  }
}

async function submitOtpVerification() {
  clearMessages();
  if (!/^\d{6}$/.test(otpCode.value.trim())) {
    authError.value = 'Masukkan kode verifikasi 6 digit angka.';
    return;
  }
  isSubmitting.value = true;
  try {
    const result = await verifyEmailOtp(otpEmail.value, otpCode.value.trim());
    if (!result.success) {
      authError.value = 'Kode verifikasi tidak valid atau kedaluwarsa.';
      return;
    }
    emit('authenticated');
  } catch (err) {
    authError.value = mapSafeErrorMessage(err, 'Verifikasi kode OTP gagal.');
  } finally {
    isSubmitting.value = false;
  }
}

async function resendOtp() {
  if (resendCountdown.value > 0) return;
  clearMessages();
  isSubmitting.value = true;
  try {
    const result = await sendOtpEmail(otpEmail.value);
    if (!result.success) {
      authError.value = 'Gagal mengirim ulang kode verifikasi.';
      return;
    }
    startResendTimer();
    authInfo.value = 'Kode verifikasi baru telah dikirim ke email Anda.';
  } catch (err) {
    authError.value = mapSafeErrorMessage(err, 'Gagal mengirim ulang kode verifikasi.');
  } finally {
    isSubmitting.value = false;
  }
}
</script>
