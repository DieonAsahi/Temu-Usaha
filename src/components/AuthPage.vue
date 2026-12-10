<template>
  <!-- Halaman Auth DS v2 (4.11): tanpa navbar, latar Canvas dengan satu lingkaran gradasi mint, ilustrasi aset, tagline Display, form terbuka tanpa kartu. -->
  <main class="relative isolate flex min-h-screen w-full flex-1 overflow-hidden bg-canvas">
    <div
      aria-hidden="true"
      :class="[
        'pointer-events-none absolute -left-1/4 -top-1/4 -z-10 rounded-full',
        mode === 'register' ? 'h-[800px] w-[800px]' : 'h-[1000px] w-[1000px]'
      ]"
      style="background: radial-gradient(circle at center, #8BCDB6 0%, #E3F1EC 45%, #EEF2F1 72%);"
    />

    <div class="mx-auto grid w-full max-w-content items-center gap-10 px-5 py-8 sm:px-8 lg:grid-cols-12 lg:gap-6 lg:py-12">
      <!-- Kolom kiri: logo, tagline Display, ilustrasi -->
      <section class="lg:col-span-6">
        <button type="button" class="inline-flex items-center gap-2.5" aria-label="TemuUsaha, ke beranda" @click="$emit('navigate', '/')">
          <span class="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white">
            <UiIcon name="shopping-basket" :size="18" />
          </span>
          <span class="text-base font-semibold text-ink">TemuUsaha</span>
        </button>
        <h1 class="mt-8 text-[36px] font-semibold leading-[44px] tracking-[-0.02em] text-ink sm:text-display">
          <template v-if="mode === 'register'">Usaha kecil, untung makin <span class="text-brand">besar</span>.</template>
          <template v-else>Lanjutkan <span class="text-brand">belanja</span> bareng.</template>
        </h1>
        <img
          v-if="showIllustration"
          src="/Kolaborasi_Ceria_di_Pasar_UMKM.png"
          alt="Ilustrasi pelaku UMKM berbelanja bersama di pasar"
          class="mt-8 hidden w-full max-w-[520px] lg:block"
          @error="showIllustration = false"
        />
      </section>

      <!-- Kolom kanan: form terbuka, rata kiri -->
      <section class="w-full max-w-[480px] lg:col-span-5 lg:col-start-8">
        <UiTabs
          :model-value="mode"
          :tabs="[{ value: 'login', label: 'Masuk' }, { value: 'register', label: 'Daftar' }]"
          @update:model-value="(value) => $emit('navigate', value === 'register' ? '/register' : '/login')"
        />

        <h2 class="mt-6 text-2xl font-semibold text-ink lg:text-4xl">
          {{ otpStep ? 'Verifikasi email' : mode === 'register' ? 'Buat akun baru' : 'Masuk ke akun' }}
        </h2>
        <p class="mt-2 text-sm text-ink-2">
          <template v-if="otpStep">Kode 6 digit telah dikirim ke <span class="font-semibold text-ink">{{ otpEmail }}</span>.</template>
          <template v-else-if="mode === 'register'">Pembeli Biasa bisa langsung ikut komunitas dan buku kas. Pelaku UMKM juga mendapat halaman toko.</template>
          <template v-else>Akses katalog, komunitas beli bareng, dan buku kas usaha Anda.</template>
        </p>

        <div v-if="authError" role="alert" class="mt-5 flex items-start gap-2 rounded-control border border-danger-bg bg-danger-bg px-3 py-2.5 text-sm text-danger">
          <svg class="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path stroke-linecap="round" d="M12 8v4.5M12 16h.01" /></svg>
          <span>{{ authError }}</span>
        </div>
        <div v-if="authInfo" class="mt-5 rounded-control border border-mint bg-mint-tint px-3 py-2.5 text-sm text-brand">
          {{ authInfo }}
        </div>

        <!-- LANGKAH VERIFIKASI OTP EMAIL: 6 kotak 48x56 -->
        <form v-if="otpStep" novalidate class="mt-6 space-y-5" @submit.prevent="submitOtpVerification">
          <div class="flex gap-2 sm:gap-3" role="group" aria-label="Kode OTP 6 digit">
            <input
              v-for="(_, index) in 6"
              :key="index"
              :ref="(el) => setOtpRef(el, index)"
              :value="otpCode[index] || ''"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="1"
              :aria-label="`Digit ${index + 1}`"
              class="h-14 w-12 rounded-control border border-line bg-white text-center text-lg font-semibold text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal"
              @input="onOtpInput($event, index)"
              @keydown.backspace="onOtpBackspace($event, index)"
              @paste.prevent="onOtpPaste"
            />
          </div>
          <UiButton type="submit" block :loading="isSubmitting">{{ isSubmitting ? 'Memverifikasi...' : 'Verifikasi & Masuk' }}</UiButton>
          <div class="flex items-center justify-between text-sm">
            <button type="button" :disabled="resendCountdown > 0 || isSubmitting" class="font-semibold text-brand disabled:cursor-not-allowed disabled:text-ink-3" @click="resendOtp">
              {{ resendCountdown > 0 ? `Kirim ulang dalam ${resendCountdown} detik` : 'Kirim ulang kode' }}
            </button>
            <button type="button" class="font-medium text-ink-2 hover:text-ink" @click="resetOtpStep">Ubah email</button>
          </div>
        </form>

        <!-- FORM LOGIN -->
        <div v-else-if="mode === 'login'" class="mt-6 space-y-4">
          <form novalidate class="space-y-4" @submit.prevent="submitLogin">
            <UiField label="Email" for-id="login-email">
              <input id="login-email" v-model.trim="loginForm.identifier" type="email" autocomplete="email" placeholder="nama@usaha.id" :class="inputClass" />
            </UiField>
            <UiField label="Password" for-id="login-password">
              <input id="login-password" v-model="loginForm.password" type="password" autocomplete="current-password" placeholder="Password akun" :class="inputClass" />
            </UiField>
            <UiButton type="submit" block :loading="isSubmitting">{{ isSubmitting ? 'Memproses...' : 'Masuk' }}</UiButton>
          </form>
          <div class="flex items-center gap-3 text-sm text-ink-3">
            <span class="h-px flex-1 bg-line"></span><span>atau</span><span class="h-px flex-1 bg-line"></span>
          </div>
          <UiButton variant="secondary" block :disabled="isSubmitting" @click="submitGoogle">
            <template #icon>
              <svg class="h-5 w-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.65 5.94c4.47-4.13 7.13-10.2 7.13-17.59Z" />
                <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.65-5.94c-2.13 1.44-4.86 2.3-8.25 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
              </svg>
            </template>
            <span class="text-ink">Masuk dengan Google</span>
          </UiButton>
        </div>

        <!-- FORM REGISTER -->
        <form v-else novalidate class="mt-6 space-y-4" @submit.prevent="submitRegister">
          <UiFormNote />
          <fieldset class="space-y-2">
            <legend class="mb-1.5 text-sm font-medium text-ink">Daftar sebagai<span class="ml-0.5 font-semibold text-danger" aria-hidden="true">*</span></legend>
            <label
              v-for="option in roleOptions"
              :key="option.label"
              :class="[
                'flex min-h-[60px] cursor-pointer items-center gap-3 rounded-card border px-4 py-3 transition',
                registerForm.isUmkmStore === option.value ? 'border-brand bg-mint-tint' : 'border-line bg-white hover:bg-surface-soft'
              ]"
            >
              <input v-model="registerForm.isUmkmStore" type="radio" name="register-role" :value="option.value" class="h-4 w-4 accent-[#065F46]" />
              <span class="min-w-0">
                <span class="block text-sm font-semibold text-ink">{{ option.label }}</span>
                <span class="block text-xs text-ink-2">{{ option.help }}</span>
              </span>
            </label>
          </fieldset>

          <UiField v-if="registerForm.isUmkmStore" label="Nama Toko" for-id="reg-store" required :helper="storeSlugPreview ? `Tautan toko: /toko/${storeSlugPreview}` : 'Nama toko harus unik.'">
            <input id="reg-store" v-model.trim="registerForm.storeName" type="text" placeholder="Contoh: Kue Sari" :class="inputClass" />
          </UiField>
          <UiField label="Nama" for-id="reg-name" required>
            <input id="reg-name" v-model.trim="registerForm.nama" type="text" autocomplete="name" placeholder="Nama lengkap" :class="inputClass" />
          </UiField>
          <div class="grid gap-4 sm:grid-cols-2">
            <UiField label="Username" for-id="reg-username" required>
              <input id="reg-username" v-model.trim="registerForm.username" type="text" autocomplete="username" placeholder="username_usaha" :class="inputClass" />
            </UiField>
            <UiField label="Email" for-id="reg-email" required>
              <input id="reg-email" v-model.trim="registerForm.email" type="email" autocomplete="email" placeholder="nama@usaha.id" :class="inputClass" />
            </UiField>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <UiField label="Password" for-id="reg-password" required helper="Minimal 8 karakter.">
              <input id="reg-password" v-model="registerForm.password" type="password" autocomplete="new-password" placeholder="Buat password" :class="inputClass" />
            </UiField>
            <UiField label="Konfirmasi Password" for-id="reg-confirm" required>
              <input id="reg-confirm" v-model="registerForm.confirmPassword" type="password" autocomplete="new-password" placeholder="Ulangi password" :class="inputClass" />
            </UiField>
          </div>
          <UiButton type="submit" block :loading="isSubmitting">{{ isSubmitting ? 'Mendaftarkan...' : 'Daftar Gratis' }}</UiButton>
        </form>

        <p class="mt-5 text-sm text-ink-2">
          {{ mode === 'register' ? 'Sudah punya akun?' : 'Belum punya akun?' }}
          <button type="button" class="font-semibold text-brand hover:underline" @click="$emit('navigate', mode === 'register' ? '/login' : '/register')">
            {{ mode === 'register' ? 'Masuk' : 'Daftar gratis' }}
          </button>
        </p>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { mapSafeErrorMessage } from '../lib/safeError';
import { normalizeStoreSlug } from '../lib/slug';
import UiButton from './ui/UiButton.vue';
import UiField from './ui/UiField.vue';
import UiFormNote from './ui/UiFormNote.vue';
import UiIcon from './ui/UiIcon.vue';
import UiTabs from './ui/UiTabs.vue';
import { inputClass } from './ui/inputClass';

const showIllustration = ref(true);
const roleOptions = [
  { value: false, label: 'Pembeli Biasa', help: 'Ikut komunitas, belanja bareng, dan buku kas tanpa toko.' },
  { value: true, label: 'Pelaku UMKM', help: 'Dapat halaman toko publik dan bisa memajang barang.' }
];
const otpRefs: HTMLInputElement[] = [];
function setOtpRef(el: unknown, index: number) {
  if (el instanceof HTMLInputElement) otpRefs[index] = el;
}
function onOtpInput(event: Event, index: number) {
  const target = event.target as HTMLInputElement;
  const digit = target.value.replace(/\D/g, '').slice(-1);
  const chars = otpCode.value.padEnd(6, ' ').split('');
  chars[index] = digit || ' ';
  otpCode.value = chars.join('').replace(/\s+$/, '');
  target.value = digit;
  if (digit && index < 5) otpRefs[index + 1]?.focus();
}
function onOtpBackspace(event: KeyboardEvent, index: number) {
  const target = event.target as HTMLInputElement;
  if (!target.value && index > 0) otpRefs[index - 1]?.focus();
}
function onOtpPaste(event: ClipboardEvent) {
  const digits = (event.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
  if (!digits) return;
  otpCode.value = digits;
  otpRefs[Math.min(digits.length, 5)]?.focus();
}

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
