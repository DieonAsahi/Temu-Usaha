<template>
  <main class="mx-auto flex w-full max-w-7xl flex-1 items-start justify-center px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
    <section class="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm">
      <div class="mx-auto max-w-md space-y-5">
        <header class="space-y-2 text-center">
          <p class="text-xs font-bold uppercase tracking-wide text-emerald-800">TemuUsaha</p>
          <h1 class="text-2xl font-extrabold text-slate-900 font-heading">
            {{ mode === 'register' ? 'Buat Akun TemuUsaha' : 'Masuk ke TemuUsaha' }}
          </h1>
          <p class="text-sm leading-relaxed text-slate-600">
            {{ mode === 'register'
              ? 'Lengkapi data di bawah untuk mulai menjalin kemitraan dan membuka katalog UMKM.'
              : 'Masuk untuk mengakses katalog bahan baku, produk UMKM, dan fitur kolaborasi.' }}
          </p>
        </header>

        <!-- Tab Berpindah Antara /login dan /register -->
        <div class="grid grid-cols-2 rounded-xl bg-slate-100 p-1 border border-slate-200" role="tablist" aria-label="Pilih Masuk atau Daftar">
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'login'"
            @click="$emit('navigate', '/login')"
            :class="[
              'min-h-10 rounded-lg text-xs sm:text-sm font-bold transition',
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
              'min-h-10 rounded-lg text-xs sm:text-sm font-bold transition',
              mode === 'register'
                ? 'bg-white text-[#065F46] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            ]"
          >
            Daftar
          </button>
        </div>

        <!-- FORM LOGIN (/login) -->
        <div v-if="mode === 'login'" class="space-y-4">
          <form novalidate class="space-y-3" @submit.prevent="submitLogin">
            <label class="block text-xs font-semibold text-slate-700">
              Email / Username
              <input
                v-model.trim="loginForm.identifier"
                type="text"
                autocomplete="username"
                placeholder="nama@usaha.id atau username"
                class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </label>
            <label class="block text-xs font-semibold text-slate-700">
              Password
              <input
                v-model="loginForm.password"
                type="password"
                autocomplete="current-password"
                placeholder="Masukkan password"
                class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </label>
            <button
              type="submit"
              class="min-h-11 w-full rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white transition hover:bg-[#064E3B]"
            >
              Masuk
            </button>
          </form>

          <div class="flex items-center gap-3 text-[11px] text-slate-400">
            <span class="h-px flex-1 bg-slate-200"></span>
            <span>atau</span>
            <span class="h-px flex-1 bg-slate-200"></span>
          </div>

          <button
            type="button"
            @click="submitGoogle"
            class="flex min-h-11 w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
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
        <form v-else novalidate class="space-y-3" @submit.prevent="submitRegister">
          <label class="block text-xs font-semibold text-slate-700">
            Nama
            <input
              v-model.trim="registerForm.nama"
              type="text"
              autocomplete="name"
              placeholder="Nama lengkap atau nama usaha"
              class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </label>
          <label class="block text-xs font-semibold text-slate-700">
            Username
            <input
              v-model.trim="registerForm.username"
              type="text"
              autocomplete="username"
              placeholder="username_usaha"
              class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </label>
          <label class="block text-xs font-semibold text-slate-700">
            Email
            <input
              v-model.trim="registerForm.email"
              type="text"
              autocomplete="email"
              placeholder="nama@usaha.id"
              class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </label>
          <label class="block text-xs font-semibold text-slate-700">
            Password
            <input
              v-model="registerForm.password"
              type="password"
              autocomplete="new-password"
              placeholder="Buat password"
              class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </label>
          <label class="block text-xs font-semibold text-slate-700">
            Confirm Password
            <input
              v-model="registerForm.confirmPassword"
              type="password"
              autocomplete="new-password"
              placeholder="Ulangi password"
              class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </label>
          <button
            type="submit"
            class="min-h-11 w-full rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white transition hover:bg-[#064E3B]"
          >
            Daftar
          </button>
        </form>

        <p class="text-center text-xs text-slate-600">
          {{ mode === 'register' ? 'Sudah punya akun?' : 'Belum punya akun?' }}
          <button
            type="button"
            class="font-bold text-[#065F46] underline underline-offset-2"
            @click="$emit('navigate', mode === 'register' ? '/login' : '/register')"
          >
            {{ mode === 'register' ? 'Masuk' : 'Daftar' }}
          </button>
        </p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';

defineProps<{ mode: 'login' | 'register' }>();
const emit = defineEmits<{
  (event: 'navigate', path: '/login' | '/register' | '/'): void;
  (event: 'authenticated'): void;
}>();

const { enterSessionWithoutAuth } = useWasteApp();

const loginForm = reactive({
  identifier: '',
  password: ''
});

const registerForm = reactive({
  nama: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
});

function submitLogin() {
  const id = loginForm.identifier.trim();
  enterSessionWithoutAuth({
    username: id.includes('@') ? '' : id,
    email: id.includes('@') ? id : ''
  });
  emit('authenticated');
}

function submitGoogle() {
  const id = loginForm.identifier.trim();
  enterSessionWithoutAuth({
    name: id || 'Pengguna Google',
    username: id || 'Pengguna Google',
    email: id.includes('@') ? id : ''
  });
  emit('authenticated');
}

function submitRegister() {
  enterSessionWithoutAuth({
    name: registerForm.nama,
    username: registerForm.username,
    email: registerForm.email
  });
  emit('authenticated');
}
</script>
