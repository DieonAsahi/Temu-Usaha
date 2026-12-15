<template>
  <!-- Auth sesuai Figma "DESAIN FIKS": Masuk (45:2), Daftar (46:246), Verifikasi (8:611 / 8:13802), Lengkapi Profil (8:14013). -->

  <!-- LANGKAH 1-2: Verifikasi email dan Lengkapi Profil, kartu tengah dengan stepper -->
  <main v-if="onboardingStep" class="flex min-h-screen w-full flex-1 flex-col bg-canvas">
    <header class="mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 py-6 sm:px-[60px]">
      <button type="button" class="min-w-[160px] overflow-visible sm:min-w-[190px]" aria-label="TemuUsaha, ke beranda" @click="$emit('navigate', '/')">
        <img src="/Logo TemuUsaha.png" alt="TemuUsaha" class="-my-3 h-16 w-auto object-contain sm:-my-4 sm:h-20" />
      </button>
      <button type="button" class="inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink" @click="leaveOnboarding">
        <UiIcon name="log-out" :size="20" />
        Keluar
      </button>
    </header>

    <div class="flex flex-1 flex-col items-center justify-center px-5 pb-16">
      <section class="w-full max-w-[520px] rounded-modal border border-line bg-white p-6 sm:p-10">
        <!-- Stepper -->
        <ol class="flex items-center gap-2" aria-label="Langkah pendaftaran">
          <li
            :class="[
              'inline-flex h-10 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-4 text-sm',
              onboardingStep === 'verify' ? 'bg-mint-tint font-semibold text-brand' : 'font-medium text-ink'
            ]"
            :aria-current="onboardingStep === 'verify' ? 'step' : undefined"
          >
            <span v-if="onboardingStep === 'verify'" class="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs text-white">1</span>
            <span v-else class="flex h-6 w-6 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="check" :size="14" /></span>
            Verifikasi Email
          </li>
          <li aria-hidden="true" class="h-px min-w-6 flex-1 bg-line" />
          <li
            :class="[
              'inline-flex h-10 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-4 text-sm',
              onboardingStep === 'profile' ? 'bg-mint-tint font-semibold text-brand' : 'text-ink-2'
            ]"
            :aria-current="onboardingStep === 'profile' ? 'step' : undefined"
          >
            <span
              :class="[
                'flex h-6 w-6 items-center justify-center rounded-full text-xs',
                onboardingStep === 'profile' ? 'bg-brand text-white' : 'border border-line text-ink-2'
              ]"
            >2</span>
            Profil Usaha
          </li>
        </ol>

        <!-- Verifikasi email -->
        <form v-if="onboardingStep === 'verify'" novalidate class="mt-8" @submit.prevent="submitOtpVerification">
          <div class="flex items-center gap-2">
            <h1 class="text-[28px] font-semibold leading-9 text-ink">Cek emailmu</h1>
            <UiInfoTooltip text="Masukkan 6 digit angka dari email Anda (cek folder Spam jika belum masuk). Kode berlaku 60 menit." />
          </div>
          <p class="mt-2 text-sm text-ink-2">
            Kami mengirim kode 6 digit ke <span class="font-medium text-ink">{{ maskedOtpEmail }}</span>. Masukkan kode itu di bawah untuk mengaktifkan akun.
          </p>

          <div class="mt-6 flex justify-between gap-2" role="group" aria-label="Kode verifikasi 6 digit">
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
              :aria-invalid="Boolean(authError || fieldErrors.otpCode)"
              :class="[
                'h-14 w-12 rounded-control border bg-white text-center text-2xl font-semibold text-ink focus:outline-none focus:ring-2',
                authError || fieldErrors.otpCode ? 'border-danger focus:ring-danger' : 'border-line focus:border-teal focus:ring-teal'
              ]"
              @input="clearFieldError('otpCode'); onOtpInput($event, index)"
              @keydown.backspace="onOtpBackspace($event, index)"
              @paste.prevent="onOtpPaste"
            />
          </div>

          <p v-if="fieldErrors.otpCode" role="alert" class="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#DC2626]">
            <UiIcon name="alert-circle" :size="15" class="shrink-0" />{{ fieldErrors.otpCode }}
          </p>
          <p v-else-if="authError" role="alert" class="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#DC2626]">
            <UiIcon name="alert-circle" :size="15" class="shrink-0" />{{ authError }}
          </p>
          <p v-else-if="authInfo" class="mt-4 text-sm text-brand">{{ authInfo }}</p>

          <p v-if="otpExpirySeconds > 0" class="mt-4 text-xs text-ink-2">
            Kode OTP berlaku selama 60 menit (sisa waktu <span class="font-semibold tabular-nums text-ink">{{ formattedOtpExpiry }}</span>)
          </p>
          <p v-else role="alert" class="mt-4 text-xs font-medium text-[#DC2626]">
            Masa berlaku kode OTP (60 menit) telah habis. Silakan kirim ulang kode baru.
          </p>

          <p class="mt-3 text-sm text-ink-2">
            Belum menerima kode?
            <button
              type="button"
              :disabled="resendCountdown > 0 || isSubmitting"
              class="font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:font-medium disabled:text-ink-3 disabled:no-underline"
              @click="resendOtp"
            >
              {{ resendCountdown > 0 ? `Kirim ulang dalam ${resendCountdown} detik` : 'Kirim ulang kode' }}
            </button>
          </p>

          <UiButton type="submit" block class="mt-6" :loading="isSubmitting" :disabled="otpExpirySeconds <= 0">{{ isSubmitting ? 'Memverifikasi...' : 'Verifikasi' }}</UiButton>
          <button
            type="button"
            class="mt-3 w-full text-center text-sm font-medium text-ink-2 transition hover:text-ink"
            @click="backToRegisterFromOtp"
          >
            ← Kembali ke form daftar
          </button>
        </form>

        <!-- Lengkapi profil usaha -->
        <form v-else novalidate class="mt-8" @submit.prevent="submitOnboardingProfile">
          <h1 class="text-[28px] font-semibold leading-9 text-ink">Kenalkan usahamu</h1>
          <p class="mt-2 text-sm text-ink-2">Bantu anggota komunitas mengenalmu. Kamu bisa melewati langkah ini dan melengkapinya nanti.</p>

          <div class="mt-6 space-y-6">
            <UiField for-id="onb-store" helper="Dipakai sebagai nama Toko Saya. Bisa diubah kapan saja." :error="fieldErrors.storeName">
              <template #label>
                <span class="inline-flex items-center gap-1.5">
                  Nama Usaha
                  <UiInfoTooltip text="Nama usaha atau profil yang ditampilkan saat bertransaksi di komunitas." />
                </span>
              </template>
              <div class="relative">
                <UiIcon name="store" :size="20" :class="['pointer-events-none absolute left-3 top-1/2 -translate-y-1/2', fieldErrors.storeName ? 'text-[#DC2626]' : 'text-ink-3']" />
                <input id="onb-store" v-model.trim="onboardingForm.storeName" type="text" placeholder="Contoh: Kopi Bu Sari" :aria-invalid="Boolean(fieldErrors.storeName)" :class="[inputClass, 'pl-10', fieldErrors.storeName ? inputErrorClass : '']" @input="clearFieldError('storeName')" />
              </div>
            </UiField>
            <UiField label="Area / Kota" for-id="onb-area" helper="Lokasi tepatmu dikaburkan dan tidak ditampilkan ke publik.">
              <div class="relative">
                <UiIcon name="map-pin" :size="20" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
                <select
                  id="onb-area"
                  v-model="onboardingForm.areaKota"
                  :class="[inputClass, 'appearance-none pl-10 pr-10 read-only:bg-white', onboardingForm.areaKota ? 'read-only:text-ink' : 'text-ink-3 read-only:text-ink-3']"
                >
                  <option value="" disabled>Pilih kota atau kecamatan</option>
                  <option v-for="area in AREA_KOTA_OPTIONS" :key="area" :value="area" class="text-ink">{{ area }}</option>
                </select>
                <UiIcon name="chevron-down" :size="20" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
              </div>
            </UiField>
          </div>

          <p v-if="fieldErrors.otpCode" role="alert" class="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#DC2626]">
            <UiIcon name="alert-circle" :size="15" class="shrink-0" />{{ fieldErrors.otpCode }}
          </p>
          <p v-else-if="authError" role="alert" class="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#DC2626]">
            <UiIcon name="alert-circle" :size="15" class="shrink-0" />{{ authError }}
          </p>

          <UiButton type="submit" block class="mt-8" :loading="isSubmitting">{{ isSubmitting ? 'Menyimpan...' : 'Mulai Belanja Bareng' }}</UiButton>
          <UiButton variant="ghost" block class="mt-2" :disabled="isSubmitting" @click="$emit('authenticated')">Lewati dulu</UiButton>
        </form>
      </section>

      <p class="mt-6 text-center text-sm text-ink-2">
        {{ onboardingStep === 'verify' ? 'Periksa folder spam jika kode belum masuk.' : 'Kamu bisa melengkapi profil kapan saja lewat menu Akun.' }}
      </p>
    </div>
  </main>

  <!-- MASUK / DAFTAR -->
  <main v-else class="relative isolate m-0 flex min-h-screen w-full flex-1 overflow-hidden bg-canvas p-0">
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -left-[250px] -top-[170px] -z-10 h-[1000px] w-[1000px] rounded-full"
      style="background: linear-gradient(135deg, #8BCDB6 0%, #E3F1EC 52%, #EEF2F1 98%);"
    />

    <button
      type="button"
      class="absolute right-6 top-6 z-10 inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink sm:right-[60px] sm:top-8"
      @click="$emit('navigate', '/')"
    >
      <UiIcon name="arrow-left" :size="18" />
      Kembali ke beranda
    </button>

    <div class="mx-auto grid w-full max-w-[1440px] items-center gap-10 px-5 pb-10 pt-20 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-16 lg:px-[60px] lg:pb-10 lg:pt-24 xl:gap-[134px]">
      <!-- Kiri: tagline, ilustrasi, kartu mengambang -->
      <section class="relative lg:min-h-[820px]">
        <h1 class="max-w-[620px] text-[36px] font-semibold leading-[44px] tracking-[-0.02em] text-ink sm:text-[56px] sm:leading-[64px] lg:mt-[104px]">
          <template v-if="mode === 'register'">Usaha kecil,<br /><span class="text-brand">untung</span><br />makin besar.</template>
          <template v-else>Lanjutkan belanja<br /><span class="text-brand">bareng.</span></template>
        </h1>
        <p class="mt-4 max-w-[440px] text-base text-ink-2">
          {{ mode === 'register'
            ? 'Gabung ribuan UMKM yang belanja bahan lebih hemat dan mencatat kas dengan rapi.'
            : 'Patunganmu menunggu. Cek porsi, ongkir, dan hematmu hari ini.' }}
        </p>

        <div class="relative mt-10 hidden max-w-[664px] lg:block">
          <img
            v-if="showIllustration"
            :src="mode === 'register' ? '/Register.png' : '/Login.png'"
            :alt="mode === 'register' ? 'Ilustrasi pendaftaran UMKM TemuUsaha' : 'Ilustrasi pelaku UMKM berbelanja bersama di pasar'"
            width="540"
            height="284"
            class="ml-2 w-[540px] object-contain"
            @error="showIllustration = false"
          />

          <!-- Kartu A: progres patungan -->
          <div class="animate-temu-float absolute -top-[60px] left-[440px] w-56 rounded-card rounded-bl-[4px] border border-line bg-white p-4">
            <p class="micro-label text-ink-3">Patungan Tepung</p>
            <p class="mt-1 text-sm font-semibold text-ink">10 dari 10 kg terkumpul</p>
            <div class="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-soft" role="progressbar" aria-valuemin="0" aria-valuemax="10" aria-valuenow="10">
              <div class="h-full w-full rounded-full bg-mint" />
            </div>
          </div>

          <!-- Kartu B: hemat -->
          <div class="animate-temu-float-slow mt-6 inline-flex items-center gap-3 rounded-card border border-line bg-white py-3 pl-3 pr-5">
            <span class="flex h-8 w-8 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="check" :size="16" /></span>
            <span>
              <span class="block text-sm font-semibold text-brand">Hemat Rp15.000</span>
              <span class="block text-xs text-ink-2">dibanding beli eceran</span>
            </span>
          </div>
        </div>
      </section>

      <!-- Kanan: kartu form -->
      <section class="w-full max-w-[440px] justify-self-center rounded-modal border border-line bg-white p-6 sm:p-10 lg:justify-self-end">
        <div class="grid w-full grid-cols-2 rounded-full border border-[#D7E0DD] bg-[#F4F7F6] p-1" role="tablist" aria-label="Pilih mode autentikasi">
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'login'"
            :class="[
              'rounded-full py-2.5 text-center text-sm transition',
              mode === 'login' ? 'bg-[#E3F1EC] font-semibold text-[#065F46]' : 'font-medium text-ink-2 hover:text-ink'
            ]"
            @click="$emit('navigate', '/login')"
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'register'"
            :class="[
              'rounded-full py-2.5 text-center text-sm transition',
              mode === 'register' ? 'bg-[#E3F1EC] font-semibold text-[#065F46]' : 'font-medium text-ink-2 hover:text-ink'
            ]"
            @click="$emit('navigate', '/register')"
          >
            Daftar
          </button>
        </div>

        <h2 class="mt-6 text-[28px] font-semibold leading-9 text-ink">
          {{ mode === 'register' ? 'Buat akun gratis' : 'Selamat datang kembali' }}
        </h2>
        <p class="mt-2 text-sm text-ink-2">
          {{ mode === 'register'
            ? 'Tanpa komisi transaksi. Pakai nama asli agar komunitas saling percaya.'
            : 'Masuk untuk lanjut belanja bareng dan mencatat kas.' }}
        </p>

        <div v-if="authError && !confirmMismatch" role="alert" class="mt-5 flex items-start gap-2 rounded-control bg-danger-bg px-3 py-2.5 text-sm text-danger">
          <UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />
          <span>{{ authError }}</span>
        </div>
        <div v-if="authInfo" class="mt-5 rounded-control bg-mint-tint px-3 py-2.5 text-sm text-brand">{{ authInfo }}</div>

        <!-- FORM MASUK -->
        <div v-if="mode === 'login'" class="mt-6">
          <form novalidate class="space-y-6" @submit.prevent="submitLogin">
            <UiField label="Email" for-id="login-email" required :error="fieldErrors.loginEmail">
              <div class="relative">
                <UiIcon name="mail" :size="20" :class="['pointer-events-none absolute left-3 top-1/2 -translate-y-1/2', fieldErrors.loginEmail ? 'text-[#DC2626]' : 'text-ink-3']" />
                <input id="login-email" v-model.trim="loginForm.identifier" type="email" autocomplete="email" placeholder="nama@gmail.com" :aria-invalid="Boolean(fieldErrors.loginEmail)" :class="[inputClass, 'pl-10', fieldErrors.loginEmail ? inputErrorClass : '']" @input="clearFieldError('loginEmail')" />
              </div>
            </UiField>
            <UiField label="Password" for-id="login-password" required :error="fieldErrors.loginPassword">
              <div class="relative">
                <UiIcon name="lock" :size="20" :class="['pointer-events-none absolute left-3 top-1/2 -translate-y-1/2', fieldErrors.loginPassword ? 'text-[#DC2626]' : 'text-ink-3']" />
                <input
                  id="login-password"
                  v-model="loginForm.password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="Minimal 6 karakter"
                  :aria-invalid="Boolean(fieldErrors.loginPassword)"
                  :class="[inputClass, 'pl-10 pr-11', fieldErrors.loginPassword ? inputErrorClass : '']"
                  @input="clearFieldError('loginPassword')"
                />
                <button type="button" class="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-ink-3 hover:text-ink" :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'" @click="showPassword = !showPassword">
                  <UiIcon :name="showPassword ? 'eye-off' : 'eye'" :size="20" />
                </button>
              </div>
            </UiField>
            <UiButton type="submit" block :loading="isSubmitting">{{ isSubmitting ? 'Memproses...' : 'Masuk' }}</UiButton>
          </form>
          <div class="my-5 flex items-center gap-3 text-sm text-ink-3">
            <span class="h-px flex-1 bg-line"></span><span>atau</span><span class="h-px flex-1 bg-line"></span>
          </div>
          <div v-if="useGisButton" ref="googleButtonContainer" class="flex min-h-[44px] w-full justify-center" />
          <UiButton v-else variant="secondary" block :disabled="isSubmitting" @click="submitGoogle">
            <template #icon>
              <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.7 14.54 2.75 12 2.75 6.89 2.75 2.75 6.89 2.75 12s4.14 9.25 9.25 9.25c5.34 0 8.88-3.75 8.88-9.04 0-.61-.07-1.07-.15-1.53Z" />
              </svg>
            </template>
            Masuk dengan Google
          </UiButton>
        </div>

        <!-- FORM DAFTAR -->
        <form v-else novalidate class="mt-6 space-y-6" @submit.prevent="submitRegister">
          <UiField for-id="reg-name" required :error="fieldErrors.regName">
            <template #label>
              <span class="inline-flex items-center gap-1.5">
                Nama
                <UiInfoTooltip text="Gunakan nama asli atau nama penanggung jawab usaha (min. 2 karakter)." />
              </span>
            </template>
            <div class="relative">
              <UiIcon name="user" :size="20" :class="['pointer-events-none absolute left-3 top-1/2 -translate-y-1/2', fieldErrors.regName ? 'text-[#DC2626]' : 'text-ink-3']" />
              <input id="reg-name" v-model.trim="registerForm.nama" type="text" autocomplete="name" placeholder="Nama lengkap" :aria-invalid="Boolean(fieldErrors.regName)" :class="[inputClass, 'pl-10', fieldErrors.regName ? inputErrorClass : '']" @input="clearFieldError('regName')" />
            </div>
          </UiField>
          <UiField for-id="reg-username" required :error="fieldErrors.regUsername">
            <template #label>
              <span class="inline-flex items-center gap-1.5">
                Nama Toko
                <UiInfoTooltip text="Nama unik toko/usaha Anda yang akan tampil di etalase publik." />
              </span>
            </template>
            <div class="relative">
              <UiIcon name="at-sign" :size="20" :class="['pointer-events-none absolute left-3 top-1/2 -translate-y-1/2', fieldErrors.regUsername ? 'text-[#DC2626]' : 'text-ink-3']" />
              <input id="reg-username" v-model.trim="registerForm.username" type="text" autocomplete="username" placeholder="kopi_busari" :aria-invalid="Boolean(fieldErrors.regUsername)" :class="[inputClass, 'pl-10', fieldErrors.regUsername ? inputErrorClass : '']" @input="clearFieldError('regUsername')" />
            </div>
          </UiField>
          <UiField for-id="reg-email" required :error="fieldErrors.regEmail">
            <template #label>
              <span class="inline-flex items-center gap-1.5">
                Email
                <UiInfoTooltip text="Gunakan email aktif (contoh: nama@gmail.com) untuk menerima kode OTP." />
              </span>
            </template>
            <div class="relative">
              <UiIcon name="mail" :size="20" :class="['pointer-events-none absolute left-3 top-1/2 -translate-y-1/2', fieldErrors.regEmail ? 'text-[#DC2626]' : 'text-ink-3']" />
              <input id="reg-email" v-model.trim="registerForm.email" type="email" autocomplete="email" placeholder="nama@gmail.com" :aria-invalid="Boolean(fieldErrors.regEmail)" :class="[inputClass, 'pl-10', fieldErrors.regEmail ? inputErrorClass : '']" @input="clearFieldError('regEmail')" />
            </div>
          </UiField>
          <UiField for-id="reg-password" required :error="fieldErrors.regPassword">
            <template #label>
              <span class="inline-flex items-center gap-1.5">
                Password
                <UiInfoTooltip text="Minimal 8 karakter. Disarankan kombinasi huruf dan angka." />
              </span>
            </template>
            <div class="relative">
              <UiIcon name="lock" :size="20" :class="['pointer-events-none absolute left-3 top-1/2 -translate-y-1/2', fieldErrors.regPassword ? 'text-[#DC2626]' : 'text-ink-3']" />
              <input
                id="reg-password"
                v-model="registerForm.password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="Minimal 8 karakter"
                :aria-invalid="Boolean(fieldErrors.regPassword)"
                :class="[inputClass, 'pl-10 pr-11', fieldErrors.regPassword ? inputErrorClass : '']"
                @input="clearFieldError('regPassword')"
              />
              <button type="button" class="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-ink-3 hover:text-ink" :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'" @click="showPassword = !showPassword">
                <UiIcon :name="showPassword ? 'eye-off' : 'eye'" :size="20" />
              </button>
            </div>
          </UiField>
          <UiField for-id="reg-confirm" required :error="confirmMismatch ? 'Konfirmasi password harus sama persis.' : undefined">
            <template #label>
              <span class="inline-flex items-center gap-1.5">
                Konfirmasi Password
                <UiInfoTooltip text="Ketik ulang password yang sama persis." />
              </span>
            </template>
            <div class="relative">
              <UiIcon name="lock" :size="20" :class="['pointer-events-none absolute left-3 top-1/2 -translate-y-1/2', confirmMismatch ? 'text-danger' : 'text-ink-3']" />
              <input
                id="reg-confirm"
                v-model="registerForm.confirmPassword"
                :type="showConfirmPassword ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="Ulangi password"
                :aria-invalid="confirmMismatch"
                :class="[inputClass, 'pl-10 pr-11', confirmMismatch ? inputErrorClass : '']"
              />
              <button type="button" class="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-ink-3 hover:text-ink" :aria-label="showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'" @click="showConfirmPassword = !showConfirmPassword">
                <UiIcon :name="showConfirmPassword ? 'eye-off' : 'eye'" :size="20" />
              </button>
            </div>
          </UiField>
          <UiButton type="submit" block :loading="isSubmitting">{{ isSubmitting ? 'Mendaftarkan...' : 'Daftar' }}</UiButton>
        </form>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { supabase } from '../lib/supabase';
import { createGoogleNonce, loadGoogleIdentityScript } from '../lib/googleAuth';
import { useWasteApp } from '../composables/useWasteApp';
import { mapAuthErrorMessage } from '../lib/safeError';
import UiButton from './ui/UiButton.vue';
import UiField from './ui/UiField.vue';
import UiIcon from './ui/UiIcon.vue';
import UiInfoTooltip from './ui/UiInfoTooltip.vue';
import UiTabs from './ui/UiTabs.vue';
import { inputClass, inputErrorClass } from './ui/inputClass';
import { AREA_KOTA_OPTIONS } from '../lib/areas';

const showIllustration = ref(true);
const showPassword = ref(false);
const showConfirmPassword = ref(false);
const confirmTouched = ref(false);
const onboardingForm = reactive({ storeName: '', areaKota: '' });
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
  completeOnboardingProfile,
  logout,
  verifyEmailOtp,
  sendOtpEmail,
  continueWithGoogle
} = useWasteApp();

const isSubmitting = ref(false);
const authError = ref('');
const authInfo = ref('');
const fieldErrors = reactive<Record<string, string>>({});
const otpStep = ref(false);
const otpEmail = ref('');
const otpCode = ref('');
const resendCountdown = ref(0);
const otpExpirySeconds = ref(3600);
const googleButtonContainer = ref<HTMLElement | null>(null);
const useGisButton = ref(Boolean(import.meta.env.GOOGLE_CLIENT_ID?.trim() && supabase));
let countdownTimer: ReturnType<typeof setInterval> | null = null;
let otpExpiryTimer: ReturnType<typeof setInterval> | null = null;

const formattedOtpExpiry = computed(() => {
  const mins = Math.floor(otpExpirySeconds.value / 60);
  const secs = otpExpirySeconds.value % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
});

function startOtpExpiryTimer() {
  if (otpExpiryTimer) {
    clearInterval(otpExpiryTimer);
    otpExpiryTimer = null;
  }
  otpExpirySeconds.value = 3600;
  otpExpiryTimer = setInterval(() => {
    if (otpExpirySeconds.value <= 1) {
      otpExpirySeconds.value = 0;
      if (otpExpiryTimer) {
        clearInterval(otpExpiryTimer);
        otpExpiryTimer = null;
      }
      return;
    }
    otpExpirySeconds.value -= 1;
  }, 1000);
}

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

const profileStep = ref(false);
const onboardingStep = computed<'verify' | 'profile' | null>(() => (otpStep.value ? 'verify' : profileStep.value ? 'profile' : null));

const maskedOtpEmail = computed(() => {
  const [local, domain] = otpEmail.value.split('@');
  if (!local || !domain) return otpEmail.value;
  return `${local.slice(0, 2)}***@${domain}`;
});

const confirmMismatch = computed(
  () => confirmTouched.value && registerForm.confirmPassword.length > 0 && registerForm.password !== registerForm.confirmPassword
);

function clearFieldError(field: string) {
  if (fieldErrors[field]) {
    delete fieldErrors[field];
  }
}

function clearMessages() {
  authError.value = '';
  authInfo.value = '';
  for (const key of Object.keys(fieldErrors)) {
    delete fieldErrors[key];
  }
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
    confirmTouched.value = false;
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
  if (!email) {
    fieldErrors.loginEmail = 'Email wajib diisi.';
  } else if (!isValidEmail(email)) {
    fieldErrors.loginEmail = 'Format email tidak valid.';
  }
  if (!loginForm.password) {
    fieldErrors.loginPassword = 'Password wajib diisi.';
  }
  if (fieldErrors.loginEmail || fieldErrors.loginPassword) return;

  isSubmitting.value = true;
  try {
    await loginWithPassword(email, loginForm.password);
    emit('authenticated');
  } catch (err) {
    authError.value = mapAuthErrorMessage(err, 'Email atau password salah. Periksa kembali data Anda.');
  } finally {
    isSubmitting.value = false;
  }
}

async function initGoogleButton() {
  const googleClientId = import.meta.env.GOOGLE_CLIENT_ID?.trim();
  if (!googleClientId || !supabase || !googleButtonContainer.value) {
    useGisButton.value = false;
    return;
  }

  try {
    await loadGoogleIdentityScript();
    const googleId = window.google?.accounts?.id;
    if (!googleId || !googleButtonContainer.value) {
      useGisButton.value = false;
      return;
    }

    const { rawNonce, hashedNonce } = await createGoogleNonce();
    googleId.initialize({
      client_id: googleClientId,
      nonce: hashedNonce,
      ux_mode: 'popup',
      callback: async (response) => {
        clearMessages();
        isSubmitting.value = true;
        try {
          if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
          const { error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: response.credential,
            nonce: rawNonce
          });
          if (error) throw error;
          emit('authenticated');
        } catch (err) {
          console.error('[Google SignIn Error]', err);
          authError.value = 'Login dengan Google gagal, harap coba lagi.';
        } finally {
          isSubmitting.value = false;
        }
      }
    });

    googleButtonContainer.value.innerHTML = '';
    const containerWidth = Math.min(Math.max(googleButtonContainer.value.clientWidth || 360, 220), 400);
    googleId.renderButton(googleButtonContainer.value, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'pill',
      width: containerWidth
    });
  } catch {
    useGisButton.value = false;
  }
}

function resetSubmittingState() {
  isSubmitting.value = false;
}

function handleVisibilityReset() {
  if (document.visibilityState === 'visible') {
    isSubmitting.value = false;
  }
}

onMounted(() => {
  window.addEventListener('pageshow', resetSubmittingState);
  document.addEventListener('visibilitychange', handleVisibilityReset);

  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const oauthError = searchParams.get('error') || hashParams.get('error');
  const oauthErrorDesc = searchParams.get('error_description') || hashParams.get('error_description');
  if (oauthError || oauthErrorDesc) {
    console.error('[Google OAuth Error]', oauthError, oauthErrorDesc);
    authError.value = 'Login dengan Google gagal, harap coba lagi.';
    isSubmitting.value = false;
  }

  if (useGisButton.value && props.mode === 'login') {
    void initGoogleButton();
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('pageshow', resetSubmittingState);
  document.removeEventListener('visibilitychange', handleVisibilityReset);
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
  if (otpExpiryTimer) {
    clearInterval(otpExpiryTimer);
    otpExpiryTimer = null;
  }
});

watch(
  () => props.mode,
  (newMode) => {
    if (newMode === 'login' && useGisButton.value) {
      void nextTick(() => initGoogleButton());
    }
  }
);

async function submitGoogle() {
  clearMessages();
  isSubmitting.value = true;
  try {
    await continueWithGoogle();
  } catch (err) {
    console.error('[Google OAuth Fallback Error]', err);
    authError.value = 'Login dengan Google gagal, harap coba lagi.';
  } finally {
    isSubmitting.value = false;
  }
}

async function submitRegister() {
  clearMessages();
  const nama = registerForm.nama.trim();
  const username = registerForm.username.trim();
  const email = registerForm.email.trim();

  if (nama.length < 2) {
    fieldErrors.regName = 'Nama lengkap minimal 2 karakter.';
  }
  if (!username) {
    fieldErrors.regUsername = 'Nama toko wajib diisi untuk akun UMKM.';
  } else if (!/^[a-z0-9_]+$/.test(username)) {
    fieldErrors.regUsername = 'Username hanya boleh berisi huruf kecil, angka, dan garis bawah (_) tanpa spasi.';
  }
  if (!email) {
    fieldErrors.regEmail = 'Email wajib diisi.';
  } else if (!isValidEmail(email)) {
    fieldErrors.regEmail = 'Format email tidak valid.';
  }
  if (registerForm.password.length < 8) {
    fieldErrors.regPassword = 'Password minimal 8 karakter.';
  }
  if (registerForm.password !== registerForm.confirmPassword) {
    confirmTouched.value = true;
  }
  if (
    fieldErrors.regName ||
    fieldErrors.regUsername ||
    fieldErrors.regEmail ||
    fieldErrors.regPassword ||
    registerForm.password !== registerForm.confirmPassword
  ) {
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await registerWithPassword({
      name: nama,
      username,
      email,
      password: registerForm.password,
      isUmkmStore: false
    });
    if (res.needsEmailVerification) {
      otpEmail.value = email;
      otpStep.value = true;
      startResendTimer();
      startOtpExpiryTimer();
    } else {
      profileStep.value = true;
    }
  } catch (err) {
    authError.value = mapAuthErrorMessage(err, 'Terjadi kendala koneksi saat memproses permintaan. Silakan coba beberapa saat lagi.');
  } finally {
    isSubmitting.value = false;
  }
}

async function submitOtpVerification() {
  clearMessages();
  if (otpExpirySeconds.value <= 0) {
    fieldErrors.otpCode = 'Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode.';
    return;
  }
  if (!/^\d{6}$/.test(otpCode.value.trim())) {
    fieldErrors.otpCode = 'Masukkan 6 digit kode OTP.';
    return;
  }
  isSubmitting.value = true;
  try {
    const result = await verifyEmailOtp(otpEmail.value, otpCode.value.trim());
    if (!result.success) {
      fieldErrors.otpCode = 'Kode tidak sesuai. Periksa kembali 6 digit kode.';
      return;
    }
    otpStep.value = false;
    otpCode.value = '';
    if (otpExpiryTimer) {
      clearInterval(otpExpiryTimer);
      otpExpiryTimer = null;
    }
    profileStep.value = true;
  } catch (err) {
    const mapped = mapAuthErrorMessage(err, 'Kode tidak sesuai. Periksa kembali 6 digit kode.');
    fieldErrors.otpCode = mapped.includes('kedaluwarsa')
      ? 'Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode.'
      : mapped;
  } finally {
    isSubmitting.value = false;
  }
}

function backToRegisterFromOtp() {
  otpStep.value = false;
  otpCode.value = '';
  clearMessages();
  if (otpExpiryTimer) {
    clearInterval(otpExpiryTimer);
    otpExpiryTimer = null;
  }
}

async function resendOtp() {
  if (resendCountdown.value > 0) return;
  clearMessages();
  isSubmitting.value = true;
  try {
    const result = await sendOtpEmail(otpEmail.value);
    if (!result.success) {
      authError.value = 'Terlalu banyak permintaan kode. Tunggu sebentar sebelum mencoba lagi.';
      return;
    }
    startResendTimer();
    startOtpExpiryTimer();
    authInfo.value = 'Kode verifikasi baru telah dikirim ke email Anda.';
  } catch (err) {
    authError.value = mapAuthErrorMessage(err, 'Terjadi kendala koneksi saat memproses permintaan. Silakan coba beberapa saat lagi.');
  } finally {
    isSubmitting.value = false;
  }
}

async function submitOnboardingProfile() {
  clearMessages();
  if (!onboardingForm.storeName && !onboardingForm.areaKota) {
    emit('authenticated');
    return;
  }
  if (onboardingForm.storeName && onboardingForm.storeName.length < 3) {
    fieldErrors.storeName = 'Nama Usaha minimal 3 karakter.';
    return;
  }
  isSubmitting.value = true;
  try {
    await completeOnboardingProfile({ storeName: onboardingForm.storeName, areaKota: onboardingForm.areaKota });
    emit('authenticated');
  } catch (err) {
    authError.value = mapAuthErrorMessage(err, 'Profil usaha belum dapat disimpan.');
  } finally {
    isSubmitting.value = false;
  }
}

async function leaveOnboarding() {
  if (otpStep.value) {
    resetOtpStep();
    return;
  }
  profileStep.value = false;
  await logout();
  emit('navigate', '/');
}
</script>
