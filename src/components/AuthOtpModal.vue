<template>
  <div v-if="isAuthModalOpen" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm" @click.self="isAuthModalOpen = false">
    <div class="bg-white w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col">
      <!-- Header -->
      <div class="sticky top-0 z-10 bg-white/95 backdrop-blur px-5 py-3 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 class="text-sm font-extrabold text-slate-900">Masuk atau Daftar</h2>
          <p class="text-[11px] text-slate-500 font-medium">Pilih Google atau gunakan alamat email Anda.</p>
        </div>
        <button
          type="button"
          aria-label="Tutup login"
          @click="isAuthModalOpen = false"
          class="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="p-5 space-y-4">
        <!-- Banner Pesan Perlindungan Privasi & Contextual Action Notice -->
        <div class="p-3 bg-brand-50 border border-brand-200 rounded-2xl flex items-start gap-2.5 text-xs text-brand-950 font-medium leading-relaxed">
          <svg class="w-5 h-5 text-brand-700 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <div>
            <strong>{{ authModalMessage || 'Silakan masuk dengan kode verifikasi untuk melanjutkan.' }}</strong>
            <p class="text-[11px] text-brand-800 mt-0.5">
              Informasi kontak dan lokasi pribadi hanya dibagikan sesuai pengaturan privasi akun Anda.
            </p>
          </div>
        </div>

        <!-- Peringatan Kunci Percobaan (S3 Rate Limit) -->
        <div v-if="isLockedOut" class="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 font-medium">
          <strong>Akses dijeda sementara:</strong>
          <p class="text-[11px] text-amber-800 mt-0.5">
            Anda telah 5 kali salah memasukkan kode verifikasi. Silakan tunggu {{ lockoutCountdown }} detik sebelum mencoba kembali.
          </p>
        </div>

        <!-- LANGKAH 1: Masukkan Email -->
        <div v-else-if="step === 'email'" class="space-y-3">
          <div class="space-y-2">
            <button
              type="button"
              @click="handleGoogleSignIn"
              :disabled="isGoogleSigningIn"
              class="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              <svg class="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.65 5.94c4.47-4.13 7.13-10.2 7.13-17.59Z" />
                <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.65-5.94c-2.13 1.44-4.86 2.3-8.25 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
              </svg>
              <span>Lanjutkan dengan Google</span>
            </button>
            <p class="text-center text-[11px] leading-relaxed text-slate-500">
              Masuk dengan akun Google Anda, lalu verifikasi sekali melalui kode yang dikirim ke email Google tersebut.
            </p>
          </div>

          <div class="flex items-center gap-3 text-[11px] text-slate-400">
            <span class="h-px flex-1 bg-slate-200"></span>
            <span>atau lanjutkan dengan email</span>
            <span class="h-px flex-1 bg-slate-200"></span>
          </div>

          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Alamat email
            </label>
            <input
              v-model="emailInput"
              type="email"
              required
              placeholder="nama@usahaanda.com"
              class="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <button
            @click="handleSendOtp"
            :disabled="!emailInput || isSending || cooldownCountdown > 0"
            class="w-full py-3.5 px-4 bg-brand-600 hover:bg-brand-700 active:scale-95 text-white text-sm font-extrabold rounded-2xl shadow-lg shadow-brand-600/30 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <svg v-if="!isSending" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <svg v-else class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
            </svg>
            <span v-if="cooldownCountdown > 0">Tunggu {{ cooldownCountdown }}s untuk Kirim Ulang</span>
            <span v-else>{{ isSending ? 'Mengirim kode verifikasi...' : 'Kirim Kode Verifikasi' }}</span>
          </button>

          <!-- Jalan Pintas Demo Cepat (Role Switcher Akun Uji) -->
          <div v-if="isDemoMode" class="pt-3 border-t border-slate-100 space-y-2">
            <div class="text-[11px] font-bold text-slate-400 text-center uppercase tracking-wider">
              Uji Coba Cepat (Akun Demo):
            </div>
            <div class="grid grid-cols-2 gap-2">
              <button
                @click="loginAs('regular')"
                type="button"
                class="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition text-center"
              >
                Masuk sebagai pengguna
              </button>
              <button
                @click="loginAs('admin')"
                type="button"
                class="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold rounded-xl transition text-center"
              >
                Masuk sebagai admin
              </button>
            </div>
          </div>
        </div>

        <!-- LANGKAH 2: Masukkan kode verifikasi -->
        <div v-else class="space-y-3">
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Kode Verifikasi 6-Digit
              </label>
              <button
                @click="step = 'email'"
                class="text-[11px] font-bold text-brand-600 hover:underline"
              >
                Ganti Email
              </button>
            </div>
            <p class="text-[11px] text-slate-500 mb-2">
              Kode verifikasi telah dikirim ke <strong>{{ emailInput }}</strong><template v-if="isDemoMode"> (Kode Demo: <strong class="font-mono text-brand-700">123456</strong>)</template>.
            </p>
            <input
              v-model="otpCode"
              type="text"
              maxlength="6"
              placeholder="123456"
              class="w-full text-center tracking-[0.5em] px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xl font-mono font-black text-slate-900 focus:bg-white focus:ring-2 focus:ring-brand-500 outline-none"
            />
            <div v-if="failedAttempts > 0" class="text-[11px] text-red-600 font-bold mt-1 text-right">
              Percobaan salah: {{ failedAttempts }}/5
            </div>
          </div>

          <button
            @click="handleVerifyOtp"
            :disabled="otpCode.length !== 6 || isVerifying"
            class="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-sm font-extrabold rounded-2xl shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <svg v-if="!isVerifying" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
            </svg>
            <svg v-else class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
            </svg>
            <span>{{ isVerifying ? 'Memeriksa Kode...' : 'Verifikasi & Buka Akses Penuh' }}</span>
          </button>

          <!-- Jeda kirim ulang kode verifikasi -->
          <div class="text-center pt-2">
            <button
              v-if="cooldownCountdown === 0"
              @click="handleResendOtp"
              class="text-xs font-bold text-slate-600 hover:text-brand-700 underline"
            >
              Belum menerima kode? Kirim ulang sekarang
            </button>
            <span v-else class="text-xs font-semibold text-slate-400">
              Kirim ulang kode dalam <strong class="text-slate-700">{{ cooldownCountdown }}</strong> detik
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { showToast } from '../composables/useToast';
import { useModalDismiss } from '../composables/useModalDismiss';

const { isAuthModalOpen, authModalMessage, sendOtpEmail, verifyOtp, loginAs, continueWithGoogle } = useWasteApp();
useModalDismiss(isAuthModalOpen, () => { isAuthModalOpen.value = false; });
const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

const step = ref<'email' | 'otp'>('email');
const emailInput = ref(isDemoMode ? 'mebel.cakmul@umkm.id' : '');
const otpCode = ref(isDemoMode ? '123456' : '');
const isSending = ref(false);
const isVerifying = ref(false);
const isGoogleSigningIn = ref(false);

async function handleGoogleSignIn() {
  isGoogleSigningIn.value = true;
  try {
    await continueWithGoogle();
  } catch (err: any) {
    showToast(`Gagal masuk dengan Google: ${err.message}`, 'error');
  } finally {
    isGoogleSigningIn.value = false;
  }
}

// S3: Cooldown timer (60s) & Lockout setelah 5 percobaan salah
const cooldownCountdown = ref(0);
const failedAttempts = ref(0);
const isLockedOut = ref(false);
const lockoutCountdown = ref(0);

let cooldownTimer: any = null;
let lockoutTimer: any = null;

function startCooldown(seconds = 60) {
  cooldownCountdown.value = seconds;
  if (cooldownTimer) clearInterval(cooldownTimer);
  cooldownTimer = setInterval(() => {
    if (cooldownCountdown.value > 0) {
      cooldownCountdown.value--;
    } else {
      clearInterval(cooldownTimer);
    }
  }, 1000);
}

function startLockout(seconds = 60) {
  isLockedOut.value = true;
  lockoutCountdown.value = seconds;
  if (lockoutTimer) clearInterval(lockoutTimer);
  lockoutTimer = setInterval(() => {
    if (lockoutCountdown.value > 0) {
      lockoutCountdown.value--;
    } else {
      isLockedOut.value = false;
      failedAttempts.value = 0;
      clearInterval(lockoutTimer);
    }
  }, 1000);
}

async function handleSendOtp() {
  isSending.value = true;
  try {
    await sendOtpEmail(emailInput.value);
    step.value = 'otp';
    startCooldown(60);
  } catch (err: any) {
    showToast(`Gagal mengirim kode verifikasi: ${err.message}`, 'error');
  } finally {
    isSending.value = false;
  }
}

async function handleResendOtp() {
  if (cooldownCountdown.value > 0) return;
  await handleSendOtp();
}

async function handleVerifyOtp() {
  if (isLockedOut.value) return;

  isVerifying.value = true;
  try {
    await verifyOtp(emailInput.value, otpCode.value);
    isAuthModalOpen.value = false;
    failedAttempts.value = 0;
  } catch (err: any) {
    failedAttempts.value++;
    if (failedAttempts.value >= 5) {
      startLockout(60);
    } else {
      showToast(isDemoMode
        ? `Kode verifikasi tidak sesuai (Percobaan ${failedAttempts.value}/5). Masukkan kode 123456 untuk demo.`
        : `Kode verifikasi tidak sesuai (Percobaan ${failedAttempts.value}/5).`);
    }
  } finally {
    isVerifying.value = false;
  }
}

onUnmounted(() => {
  if (cooldownTimer) clearInterval(cooldownTimer);
  if (lockoutTimer) clearInterval(lockoutTimer);
});
</script>
