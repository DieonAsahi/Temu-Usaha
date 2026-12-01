<template>
  <main class="mx-auto flex w-full max-w-7xl flex-1 items-start justify-center px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
    <section class="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
      <div class="mx-auto max-w-md space-y-5">
        <header class="space-y-2 text-center">
          <p class="text-xs font-bold uppercase tracking-wide text-emerald-800">TemuUsaha</p>
          <h1 class="text-2xl font-extrabold text-slate-900">
            {{ mode === 'register' ? 'Daftarkan Usaha Anda' : 'Masuk ke TemuUsaha' }}
          </h1>
          <p class="text-sm leading-relaxed text-slate-600">
            {{ mode === 'register'
              ? 'Buat profil untuk terhubung dengan komunitas dan pelanggan UMKM.'
              : 'Gunakan Google atau kode verifikasi yang dikirim ke email Anda.' }}
          </p>
        </header>

        <button
          v-if="step === 'form'"
          type="button"
          :disabled="isGoogleSigningIn"
          @click="googleSignIn"
          class="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
        >
          <svg class="h-5 w-5" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.65 5.94c4.47-4.13 7.13-10.2 7.13-17.59Z" />
            <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.65-5.94c-2.13 1.44-4.86 2.3-8.25 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
          </svg>
          <span>{{ isGoogleSigningIn ? 'Menghubungkan...' : 'Lanjutkan dengan Google' }}</span>
        </button>
        <p v-if="mode === 'register' && step === 'form'" class="-mt-3 text-center text-[11px] leading-relaxed text-slate-500">
          Setelah kembali dari Google, lengkapi nama usaha dan nomor WhatsApp pada pengaturan profil.
        </p>

        <div v-if="step === 'form'" class="flex items-center gap-3 text-[11px] text-slate-400">
          <span class="h-px flex-1 bg-slate-200"></span>
          <span>atau lanjutkan dengan email</span>
          <span class="h-px flex-1 bg-slate-200"></span>
        </div>

        <form v-if="step === 'form'" class="space-y-3" @submit.prevent="requestCode">
          <template v-if="mode === 'register'">
            <label class="block text-xs font-semibold text-slate-700">
              Nama Usaha / Tampilan
              <input v-model.trim="form.nama_usaha" required maxlength="100" autocomplete="organization" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
            </label>
            <label class="block text-xs font-semibold text-slate-700">
              Nama Tampilan
              <input v-model.trim="form.nama_tampilan" required maxlength="100" autocomplete="name" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
            </label>
            <label class="block text-xs font-semibold text-slate-700">
              Nomor WhatsApp
              <input v-model.trim="form.no_wa" required type="tel" autocomplete="tel" placeholder="08xx atau +62xx" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
            </label>
            <label class="block text-xs font-semibold text-slate-700">
              Peran Usaha
              <select v-model="form.jenis_usaha" required class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
                <option value="Penghasil">Penghasil bahan</option>
                <option value="Pengolah/Kreatif">Pengolah / kreatif</option>
                <option value="Keduanya">Keduanya</option>
              </select>
            </label>
          </template>

          <label class="block text-xs font-semibold text-slate-700">
            Email
            <input v-model.trim="form.email" required type="email" autocomplete="email" placeholder="nama@usaha.id" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
          </label>
          <p v-if="error" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{{ error }}</p>
          <button type="submit" :disabled="isSending" class="min-h-11 w-full rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white hover:bg-[#064E3B] disabled:opacity-60">
            {{ isSending ? 'Mengirim kode...' : 'Kirim Kode Verifikasi' }}
          </button>
        </form>

        <form v-else class="space-y-3" @submit.prevent="verifyCode">
          <p class="text-sm text-slate-600">Masukkan kode yang dikirim ke <strong class="break-all text-slate-900">{{ form.email }}</strong>.</p>
          <label class="block text-xs font-semibold text-slate-700">
            Kode Verifikasi
            <input v-model.trim="code" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="6 digit" class="mt-1 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-center text-lg tracking-[0.3em]">
          </label>
          <p v-if="error" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{{ error }}</p>
          <button type="submit" :disabled="code.length !== 6 || isVerifying" class="min-h-11 w-full rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white hover:bg-[#064E3B] disabled:opacity-60">
            {{ isVerifying ? 'Memeriksa kode...' : 'Verifikasi dan Lanjutkan' }}
          </button>
          <button type="button" @click="step = 'form'; error = ''" class="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Ganti email atau data</button>
        </form>

        <button
          v-if="isDemoMode"
          type="button"
          @click="enterDemo"
          class="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-bold text-slate-800 hover:bg-slate-100"
        >
          Masuk Langsung ke Beranda (Mode Konsep)
        </button>

        <p class="text-center text-xs text-slate-600">
          {{ mode === 'register' ? 'Sudah punya akun?' : 'Belum punya akun?' }}
          <button type="button" class="font-bold text-emerald-800 underline underline-offset-2" @click="$emit('navigate', mode === 'register' ? '/login' : '/register')">
            {{ mode === 'register' ? 'Masuk' : 'Daftar' }}
          </button>
        </p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { showToast } from '../composables/useToast';
import { UserProfile } from '../types';

const props = defineProps<{ mode: 'login' | 'register' }>();
const emit = defineEmits<{ (event: 'navigate', path: '/login' | '/register' | '/'): void }>();
const { currentUser, sendOtpEmail, verifyOtp, continueWithGoogle, updateProfile, loginAs } = useWasteApp();
const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';
const step = ref<'form' | 'code'>('form');
const form = reactive({
  email: '',
  nama_usaha: '',
  nama_tampilan: '',
  no_wa: '',
  jenis_usaha: 'Penghasil'
});
const code = ref('');
const error = ref('');
const isSending = ref(false);
const isVerifying = ref(false);
const isGoogleSigningIn = ref(false);

async function requestCode() {
  error.value = '';
  isSending.value = true;
  try {
    await sendOtpEmail(form.email);
    step.value = 'code';
    showToast('Kode verifikasi dikirim ke email Anda.', 'success');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Kode verifikasi gagal dikirim.';
  } finally {
    isSending.value = false;
  }
}

async function verifyCode() {
  error.value = '';
  isVerifying.value = true;
  try {
    await verifyOtp(form.email, code.value);
    if (props.mode === 'register') {
      const saved = await updateProfile({
        nama_tampilan: form.nama_tampilan,
        nama_toko_profesi: form.nama_usaha,
        no_wa: form.no_wa,
        jenis_usaha: form.jenis_usaha as UserProfile['jenis_usaha']
      });
      if (!saved) throw new Error('Profil usaha belum berhasil disimpan. Periksa nama dan nomor WhatsApp.');
    }
    emit('navigate', '/');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Kode verifikasi tidak valid.';
  } finally {
    isVerifying.value = false;
  }
}

async function googleSignIn() {
  error.value = '';
  isGoogleSigningIn.value = true;
  try {
    await continueWithGoogle();
    if (isDemoMode) emit('navigate', '/');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Google Sign-In gagal.';
  } finally {
    isGoogleSigningIn.value = false;
  }
}

function enterDemo() {
  loginAs('regular');
  emit('navigate', '/');
}
</script>
