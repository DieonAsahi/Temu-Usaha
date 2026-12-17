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
            <span class="inline-flex items-center gap-1.5 text-[13px] text-[#0F2A24]">
              <UiIcon name="check" :size="14" class="text-[#065F46]" />
              {{ isSavingEmailPref ? 'Menyimpan...' : 'Tersimpan otomatis' }}
            </span>
          </div>
          <ul class="divide-y divide-[#D7E0DD]">
            <li class="flex items-center justify-between gap-6 px-6 py-5">
              <div>
                <p class="text-sm font-medium text-[#0F2A24]">Lokasi presisi dikaburkan</p>
                <p class="mt-0.5 text-sm text-[#4B5F59]">Selalu aktif untuk melindungi alamatmu.</p>
              </div>
              <div class="flex items-center gap-2.5 shrink-0">
                <UiIcon name="lock" :size="16" class="text-[#4B5F59]" />
                <button
                  type="button"
                  disabled
                  aria-label="Lokasi presisi dikaburkan, terkunci aktif"
                  class="relative inline-flex h-6 w-11 shrink-0 cursor-not-allowed items-center rounded-full bg-[#065F46]/55 transition-colors"
                >
                  <span class="inline-block h-5 w-5 translate-x-[22px] rounded-full bg-white shadow-sm transition-transform" />
                </button>
              </div>
            </li>
            <li class="flex items-center justify-between gap-6 px-6 py-5">
              <div>
                <p class="text-sm font-medium text-[#0F2A24]">Terima undangan komunitas</p>
                <p class="mt-0.5 text-sm text-[#4B5F59]">Ketua komunitas bisa mengundangmu bergabung ke komunitas.</p>
              </div>
              <button
                type="button"
                role="switch"
                :aria-checked="prefs.invites"
                :disabled="isSavingInvitePref"
                aria-label="Terima undangan komunitas"
                :class="[
                  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-60',
                  prefs.invites ? 'bg-[#065F46]' : 'bg-[#D7E0DD]'
                ]"
                @click="toggleInvitePref"
              >
                <span :class="['inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform', prefs.invites ? 'translate-x-[22px]' : 'translate-x-[2px]']" />
              </button>
            </li>
            <li class="flex items-center justify-between gap-6 px-6 py-5">
              <div>
                <p class="text-sm font-medium text-[#0F2A24]">Notifikasi email</p>
                <p class="mt-0.5 text-sm text-[#4B5F59]">Kirim ringkasan pesan baru dan permintaan gabung ke emailmu.</p>
              </div>
              <button
                type="button"
                role="switch"
                :aria-checked="prefs.emailNotif"
                :disabled="isSavingEmailPref"
                aria-label="Notifikasi email"
                :class="[
                  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-60',
                  prefs.emailNotif ? 'bg-[#065F46]' : 'bg-[#D7E0DD]'
                ]"
                @click="toggleEmailNotif"
              >
                <span :class="['inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform', prefs.emailNotif ? 'translate-x-[22px]' : 'translate-x-[2px]']" />
              </button>
            </li>
          </ul>
          <div class="border-t border-[#D7E0DD] bg-[#F7FAF9] px-6 py-4">
            <button
              type="button"
              class="inline-flex items-center gap-2 text-[14px] font-medium text-[#065F46] hover:underline"
              @click="$emit('open-help')"
            >
              <svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="4" />
                <path d="m4.93 4.93 4.24 4.24M14.83 9.17l4.24-4.24M14.83 14.83l4.24 4.24M9.17 14.83l-4.24 4.24" />
              </svg>
              Baca Bantuan &amp; Privasi
            </button>
          </div>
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
      <div v-if="deleteOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A24]/45 p-4 sm:p-6" @click.self="deleteOpen = false">
        <div role="alertdialog" aria-modal="true" aria-labelledby="delete-title" class="flex max-h-[88dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-[20px] border border-[#D7E0DD] bg-white shadow-overlay">
          <header class="flex items-start justify-between gap-3 border-b border-[#D7E0DD] px-6 py-5">
            <div class="flex items-start gap-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2] text-[#B91C1C]">
                <UiIcon name="alert-triangle" :size="18" />
              </span>
              <div>
                <h2 id="delete-title" class="text-[20px] font-semibold leading-[28px] text-[#0F2A24]">Hapus akun?</h2>
                <p class="mt-0.5 text-[13px] text-[#4B5F59]">Tindakan ini permanen dan tidak bisa dibatalkan.</p>
              </div>
            </div>
            <button type="button" class="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#7A8C86] hover:bg-[#F7FAF9] hover:text-[#0F2A24]" aria-label="Tutup modal" @click="deleteOpen = false">
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </header>

          <div class="space-y-5 overflow-y-auto px-6 py-5">
            <div>
              <p class="mb-3 text-[13px] font-medium text-[#4B5F59]">Yang akan dihapus:</p>
              <ul class="space-y-2.5 text-sm text-[#0F2A24]">
                <li v-for="item in deleteItems" :key="item" class="flex items-center gap-2.5">
                  <svg class="h-4 w-4 shrink-0 text-[#4B5F59]" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 12h8" />
                  </svg>
                  <span>{{ item }}</span>
                </li>
              </ul>
            </div>

            <div v-if="blockingCommunities.length > 0" class="rounded-[12px] border border-[#FCD34D] bg-[#FEF3C7]/75 p-4 text-[#78350F]">
              <p class="flex items-center gap-2 text-[13px] font-semibold">
                <UiIcon name="alert-triangle" :size="16" class="shrink-0" />
                <span>Kamu masih menjadi Ketua</span>
              </p>
              <p class="mt-1.5 text-[13px] leading-relaxed">
                {{ blockingCommunities[0].name }} masih punya {{ blockingCommunities[0].memberCount }} anggota. Alihkan jabatan Ketua ke anggota lain sebelum menghapus akun.
                <template v-if="blockingCommunities.length > 1"> (+{{ blockingCommunities.length - 1 }} komunitas lainnya)</template>
              </p>
              <button
                type="button"
                class="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-[#92400E] hover:underline"
                @click="goToBlockingCommunity(blockingCommunities[0].id)"
              >
                Alihkan jabatan Ketua →
              </button>
            </div>

            <p v-if="deleteError" role="alert" class="flex items-center gap-2 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              <UiIcon name="alert-circle" :size="16" class="shrink-0" />
              <span>{{ deleteError }}</span>
            </p>

            <div>
              <label for="delete-confirm" class="mb-1.5 block text-[13px] font-medium text-[#0F2A24]">
                Ketik HAPUS untuk konfirmasi <span class="text-[#B91C1C]">*</span>
              </label>
              <input
                id="delete-confirm"
                v-model="deleteConfirm"
                type="text"
                autocomplete="off"
                placeholder="HAPUS"
                class="h-[44px] w-full rounded-[10px] border border-[#D7E0DD] px-3.5 text-[14px] text-[#0F2A24] placeholder:text-[#7A8C86] focus:border-[#065F46] focus:outline-none focus:ring-2 focus:ring-[#065F46]/15"
              />
            </div>
          </div>

          <footer class="flex items-center justify-end gap-3 border-t border-[#D7E0DD] px-6 py-4">
            <button
              type="button"
              class="inline-flex h-[40px] items-center justify-center rounded-[10px] border border-[#D7E0DD] bg-white px-4 text-[13px] font-medium text-[#065F46] hover:bg-[#F7FAF9]"
              @click="deleteOpen = false"
            >
              Batal
            </button>
            <button
              type="button"
              :disabled="deleteConfirm.trim() !== 'HAPUS' || blockingCommunities.length > 0 || isDeleting"
              class="inline-flex h-[40px] items-center justify-center gap-2 rounded-[10px] border border-[#FECACA] bg-white px-4 text-[13px] font-medium text-[#B91C1C] transition-colors hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-50"
              @click="confirmDelete"
            >
              <svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                <line x1="10" x2="10" y1="11" y2="17" />
                <line x1="14" x2="14" y1="11" y2="17" />
              </svg>
              <span>{{ isDeleting ? 'Menghapus...' : 'Hapus Akun Saya' }}</span>
            </button>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { supabase } from '../lib/supabase';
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

const emit = defineEmits<{ (e: 'open-store-settings'): void; (e: 'logged-out'): void; (e: 'open-help'): void; (e: 'open-community', communityId: string): void }>();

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
  'Profil dan data pribadimu',
  'Toko Saya dan semua barang yang dipajang',
  'Buku Kas pribadi dan riwayat HPP'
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

const isSavingEmailPref = ref(false);
const isSavingInvitePref = ref(false);
async function loadPrivacyPrefsFromDb() {
  const uid = user.value?.id;
  if (!uid || !supabase) return;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('email_notifications_enabled, allow_community_invites')
      .eq('id', uid)
      .maybeSingle();
    if (!error && data) {
      if (typeof data.email_notifications_enabled === 'boolean') {
        prefs.emailNotif = data.email_notifications_enabled;
      }
      if (typeof data.allow_community_invites === 'boolean') {
        prefs.invites = data.allow_community_invites;
      }
    }
  } catch {
    // Fallback default bila kolom belum dimigrasi di DB remote
  }
}
watch(() => user.value?.id, () => { void loadPrivacyPrefsFromDb(); }, { immediate: true });

async function toggleInvitePref() {
  if (isSavingInvitePref.value || !user.value) return;
  const prev = prefs.invites;
  const nextVal = !prev;
  prefs.invites = nextVal;
  if (!supabase) return;
  isSavingInvitePref.value = true;
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ allow_community_invites: nextVal })
      .eq('id', user.value.id);
    if (error) {
      prefs.invites = prev;
      showToast('Gagal menyimpan preferensi undangan komunitas.', 'error');
    }
  } catch {
    prefs.invites = prev;
    showToast('Gagal menyimpan preferensi undangan komunitas.', 'error');
  } finally {
    isSavingInvitePref.value = false;
  }
}

async function toggleEmailNotif() {
  if (isSavingEmailPref.value || !user.value) return;
  const prev = prefs.emailNotif;
  const nextVal = !prev;
  prefs.emailNotif = nextVal;
  if (!supabase) return;
  isSavingEmailPref.value = true;
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ email_notifications_enabled: nextVal })
      .eq('id', user.value.id);
    if (error) {
      prefs.emailNotif = prev;
      showToast('Gagal menyimpan preferensi notifikasi email.', 'error');
    }
  } catch {
    prefs.emailNotif = prev;
    showToast('Gagal menyimpan preferensi notifikasi email.', 'error');
  } finally {
    isSavingEmailPref.value = false;
  }
}

// Zona akun
async function handleLogout() {
  const ok = await logout();
  if (ok) emit('logged-out');
}

const deleteOpen = ref(false);
const deleteConfirm = ref('');
const isDeleting = ref(false);
const deleteError = ref('');
const blockingCommunities = ref<Array<{ id: string; name: string; memberCount: number }>>([]);
useModalDismiss(deleteOpen, () => { deleteOpen.value = false; });

async function openDelete() {
  deleteConfirm.value = '';
  deleteError.value = '';
  blockingCommunities.value = [];
  deleteOpen.value = true;
  if (!user.value || !supabase) return;
  try {
    const { data: led } = await supabase
      .from('community_groups')
      .select('id, name')
      .eq('leader_id', user.value.id);
    const list: Array<{ id: string; name: string; memberCount: number }> = [];
    for (const comm of led || []) {
      const { count } = await supabase
        .from('community_members')
        .select('id', { count: 'exact', head: true })
        .eq('community_id', comm.id)
        .eq('status', 'approved')
        .neq('user_id', user.value.id);
      if ((count || 0) > 0) {
        list.push({ id: comm.id, name: comm.name, memberCount: (count || 0) + 1 });
      }
    }
    blockingCommunities.value = list;
  } catch {
    // Abaikan error prapemeriksaan; server tetap memvalidasi
  }
}

function goToBlockingCommunity(communityId: string) {
  deleteOpen.value = false;
  emit('open-community', communityId);
}

async function confirmDelete() {
  if (deleteConfirm.value.trim() !== 'HAPUS' || blockingCommunities.value.length > 0) return;
  isDeleting.value = true;
  deleteError.value = '';
  try {
    if (!supabase) {
      const ok = await deleteAccount();
      if (ok) {
        deleteOpen.value = false;
        emit('logged-out');
      }
      return;
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token || '';
    if (!token) {
      deleteError.value = 'Sesi tidak ditemukan. Silakan masuk ulang.';
      return;
    }
    const resp = await fetch('/api/delete-account', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ confirmation: 'HAPUS' })
    });
    const payload = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      if (resp.status === 409 && Array.isArray(payload.blockingCommunities)) {
        blockingCommunities.value = payload.blockingCommunities;
      }
      deleteError.value = payload.error || 'Gagal menghapus akun. Silakan coba lagi.';
      return;
    }
    try {
      for (let i = localStorage.length - 1; i >= 0; i -= 1) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('temuusaha') || k.includes('catalog_signal'))) {
          localStorage.removeItem(k);
        }
      }
    } catch {
      // Abaikan error localStorage
    }
    await supabase.auth.signOut({ scope: 'local' });
    deleteOpen.value = false;
    showToast('Akun kamu telah dihapus secara permanen.', 'success');
    emit('logged-out');
  } catch {
    deleteError.value = 'Terjadi gangguan jaringan saat menghapus akun.';
  } finally {
    isDeleting.value = false;
  }
}

function scrollTo(id: string) {
  activeSection.value = id;
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>
