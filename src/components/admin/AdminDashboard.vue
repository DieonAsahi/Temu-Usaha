<template>
  <div class="min-h-screen bg-[#EEF2F1] font-sans text-slate-900">
    <!-- Guard: Non-Admin langsung diarahkan ke / -->
    <div
      v-if="!isAdmin"
      class="mx-auto my-12 max-w-md rounded-2xl border border-[#D7E0DD] bg-white p-8 text-center shadow-sm"
    >
      <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Akses Dibatasi</p>
      <h2 class="mt-2 text-lg font-semibold text-slate-900">Halaman Khusus Admin</h2>
      <p class="mt-2 text-xs text-slate-600">
        Anda tidak memiliki izin untuk mengakses Panel Admin. Mengalihkan ke beranda...
      </p>
      <button
        type="button"
        @click="$emit('navigate-home')"
        class="mt-5 min-h-[44px] w-full rounded-xl bg-[#065F46] px-4 text-xs font-semibold text-white transition hover:bg-[#044735]"
      >
        Kembali ke Beranda
      </button>
    </div>

    <!-- Panel Admin 3-Tab -->
    <div v-else class="mx-auto max-w-7xl px-4 py-4 sm:px-6">
      <!-- Header & Navigasi Admin -->
      <header class="rounded-2xl border border-[#D7E0DD] bg-[#F7FAF9] px-4 py-3 shadow-sm sm:px-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <!-- Kiri: Logo + Badge ADMIN -->
          <div class="flex items-center gap-2.5">
            <button
              type="button"
              @click="$emit('navigate-home')"
              class="flex items-center gap-2 text-left"
              title="Kembali ke Beranda"
            >
              <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#065F46] text-xs font-bold text-white">
                TU
              </span>
              <span class="text-base font-bold tracking-tight text-slate-900">TemuUsaha</span>
            </button>
            <span class="rounded-md bg-[#065F46]/10 px-2 py-0.5 text-[11px] font-bold tracking-wider text-[#065F46]">
              ADMIN
            </span>
          </div>

          <!-- Tengah: 3 Tab Navigasi -->
          <nav class="flex items-center gap-1 rounded-xl border border-[#D7E0DD] bg-white p-1" aria-label="Navigasi Admin">
            <button
              type="button"
              @click="activeTab = 'dasbor'"
              :class="[
                'min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition',
                activeTab === 'dasbor'
                  ? 'bg-[#065F46] text-white'
                  : 'text-slate-600 hover:bg-[#EEF2F1] hover:text-slate-900'
              ]"
            >
              Dasbor
            </button>
            <button
              type="button"
              @click="activeTab = 'laporan'"
              :class="[
                'inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition',
                activeTab === 'laporan'
                  ? 'bg-[#065F46] text-white'
                  : 'text-slate-600 hover:bg-[#EEF2F1] hover:text-slate-900'
              ]"
            >
              <span>Laporan</span>
              <span
                v-if="waitingReports.length > 0"
                :class="[
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  activeTab === 'laporan' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                ]"
              >
                {{ waitingReports.length }}
              </span>
            </button>
            <button
              type="button"
              @click="activeTab = 'audit'"
              :class="[
                'min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition',
                activeTab === 'audit'
                  ? 'bg-[#065F46] text-white'
                  : 'text-slate-600 hover:bg-[#EEF2F1] hover:text-slate-900'
              ]"
            >
              Log Audit
            </button>
          </nav>

          <!-- Kanan: Bantuan (?) & Avatar Admin -->
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="showHelpModal = true"
              aria-label="Bantuan Panel Admin"
              class="flex h-9 w-9 items-center justify-center rounded-full border border-[#D7E0DD] bg-white text-xs font-bold text-slate-700 transition hover:bg-[#EEF2F1]"
            >
              ?
            </button>
            <div
              class="flex items-center gap-2 rounded-full border border-[#D7E0DD] bg-white py-1 pl-1 pr-3"
              :title="currentUser?.email || 'Admin'"
            >
              <span class="flex h-7 w-7 items-center justify-center rounded-full bg-[#065F46] text-xs font-bold text-white">
                {{ (currentUser?.nama_tampilan || 'A').charAt(0).toUpperCase() }}
              </span>
              <span class="hidden text-xs font-semibold text-slate-800 sm:inline">
                {{ currentUser?.nama_tampilan || 'Admin' }}
              </span>
            </div>
          </div>
        </div>

        <!-- Baris Sub-header: Breadcrumb + Sesi Admin Aktif -->
        <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#D7E0DD] pt-2.5 text-xs">
          <div class="font-medium text-slate-600">
            <span v-if="activeTab === 'dasbor'">Admin &gt; <strong class="text-slate-900">Dasbor</strong></span>
            <span v-else-if="activeTab === 'laporan'">
              Admin &gt; Laporan
              <template v-if="selectedReport"> &gt; <strong class="text-slate-900">{{ selectedReport.id.slice(0, 8) }}</strong></template>
            </span>
            <span v-else>Admin &gt; <strong class="text-slate-900">Log Audit</strong></span>
          </div>
          <div class="inline-flex items-center gap-1.5 font-medium text-[#065F46]">
            <span class="h-2 w-2 rounded-full bg-[#065F46]"></span>
            <span>Sesi admin aktif</span>
          </div>
        </div>
      </header>

      <!-- TAB 1: DASBOR MODERASI -->
      <section v-if="activeTab === 'dasbor'" class="mt-5 space-y-5">
        <div>
          <h1 class="text-xl font-semibold text-slate-900">Jaga komunitas tetap aman</h1>
          <p class="mt-0.5 text-xs text-slate-600">
            Pantau antrean laporan konten, statistik platform, dan tindak lanjut moderasi UMKM.
          </p>
        </div>

        <!-- 2 Kartu Ringkasan Sejajar -->
        <div class="grid gap-4 lg:grid-cols-12">
          <!-- Kiri: Kartu Hijau #065F46 -->
          <div class="flex flex-col justify-between rounded-2xl bg-[#065F46] p-5 text-white shadow-sm lg:col-span-5">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
                LAPORAN MENUNGGU TINJAUAN
              </p>
              <div class="mt-2 text-3xl font-bold">{{ waitingReports.length }}</div>
              <div class="mt-3 grid grid-cols-2 gap-2 text-xs text-emerald-50">
                <div class="rounded-xl bg-white/10 px-3 py-2">
                  <span class="block text-[10px] text-emerald-100">Barang</span>
                  <span class="font-semibold">{{ countByType('barang') }}</span>
                </div>
                <div class="rounded-xl bg-white/10 px-3 py-2">
                  <span class="block text-[10px] text-emerald-100">Komunitas</span>
                  <span class="font-semibold">{{ countByType('komunitas') }}</span>
                </div>
                <div class="rounded-xl bg-white/10 px-3 py-2">
                  <span class="block text-[10px] text-emerald-100">Toko</span>
                  <span class="font-semibold">{{ countByType('toko') }}</span>
                </div>
                <div class="rounded-xl bg-white/10 px-3 py-2">
                  <span class="block text-[10px] text-emerald-100">Permintaan Beli</span>
                  <span class="font-semibold">{{ countByType('permintaan_beli') }}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              @click="openReportsTab()"
              class="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-[#065F46] transition hover:bg-emerald-50"
            >
              <span>Buka antrean laporan</span>
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
          </div>

          <!-- Kanan: Kartu Putih RINGKASAN PLATFORM -->
          <div class="flex flex-col justify-between rounded-2xl border border-[#D7E0DD] bg-white p-5 shadow-sm lg:col-span-7">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                RINGKASAN PLATFORM
              </p>
              <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3">
                  <span class="block text-[10px] font-semibold text-slate-500">PENGGUNA</span>
                  <span class="mt-1 block text-xl font-bold text-slate-900">{{ summary.pengguna }}</span>
                </div>
                <div class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3">
                  <span class="block text-[10px] font-semibold text-slate-500">KOMUNITAS AKTIF</span>
                  <span class="mt-1 block text-xl font-bold text-slate-900">{{ summary.komunitasAktif }}</span>
                </div>
                <div class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3">
                  <span class="block text-[10px] font-semibold text-slate-500">ITEM KATALOG</span>
                  <span class="mt-1 block text-xl font-bold text-slate-900">{{ summary.itemKatalog }}</span>
                </div>
                <div class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3">
                  <span class="block text-[10px] font-semibold text-slate-500">TOKO AKTIF</span>
                  <span class="mt-1 block text-xl font-bold text-slate-900">{{ summary.tokoAktif }}</span>
                </div>
              </div>
            </div>
            <p class="mt-4 border-t border-[#D7E0DD] pt-3 text-xs text-slate-600">
              Tercatat <strong class="text-slate-900">{{ summary.tindakan30Hari }}</strong> tindakan moderasi admin dalam 30 hari terakhir.
            </p>
          </div>
        </div>

        <!-- Tabel Konten yang perlu ditinjau -->
        <div class="rounded-2xl border border-[#D7E0DD] bg-white p-5 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-base font-semibold text-slate-900">Konten yang perlu ditinjau</h2>
            <input
              v-model.trim="dashboardSearch"
              type="search"
              placeholder="Cari konten atau toko"
              class="min-h-[40px] w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-xs text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46] sm:w-64"
            />
          </div>

          <!-- Filter Tab -->
          <div class="mt-3 flex flex-wrap gap-1.5">
            <button
              v-for="ft in reportTypeFilters"
              :key="ft.value"
              type="button"
              @click="dashboardTypeFilter = ft.value"
              :class="[
                'min-h-[36px] rounded-lg px-3 text-xs font-medium transition',
                dashboardTypeFilter === ft.value
                  ? 'bg-[#065F46] text-white'
                  : 'border border-[#D7E0DD] bg-[#F7FAF9] text-slate-700 hover:bg-[#EEF2F1]'
              ]"
            >
              {{ ft.label }}
            </button>
          </div>

          <!-- Tabel -->
          <div class="mt-4 overflow-x-auto">
            <table class="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr class="border-b border-[#D7E0DD] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th class="py-2.5 pr-3">KONTEN</th>
                  <th class="py-2.5 pr-3">JENIS</th>
                  <th class="py-2.5 pr-3">ALASAN LAPORAN</th>
                  <th class="py-2.5 pr-3">MASUK</th>
                  <th class="py-2.5 pr-3">STATUS</th>
                  <th class="py-2.5 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#EEF2F1]">
                <tr v-if="visibleDashboardReports.length === 0">
                  <td colspan="6" class="py-8 text-center text-xs text-slate-500">
                    Tidak ada laporan yang sesuai dengan filter saat ini.
                  </td>
                </tr>
                <tr v-for="rep in visibleDashboardReports" :key="rep.id" class="hover:bg-[#F7FAF9]">
                  <td class="py-3 pr-3 font-medium text-slate-900">{{ rep.target_title }}</td>
                  <td class="py-3 pr-3 capitalize text-slate-600">{{ formatTargetType(rep.target_type) }}</td>
                  <td class="py-3 pr-3 text-slate-700">{{ rep.alasan }}</td>
                  <td class="py-3 pr-3 text-slate-600">{{ formatDate(rep.dibuat_pada) }}</td>
                  <td class="py-3 pr-3">
                    <span :class="statusBadgeClass(rep.status)">
                      {{ formatStatus(rep.status) }}
                    </span>
                  </td>
                  <td class="py-3 text-right">
                    <button
                      type="button"
                      @click="inspectReport(rep)"
                      class="min-h-[36px] rounded-lg border border-[#065F46] px-3 text-xs font-semibold text-[#065F46] transition hover:bg-[#065F46] hover:text-white"
                    >
                      Tinjau
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F1] pt-3 text-xs text-slate-600">
            <span>Menampilkan {{ visibleDashboardReports.length }} dari {{ filteredDashboardReports.length }} konten</span>
            <button
              v-if="filteredDashboardReports.length > dashboardLimit"
              type="button"
              @click="dashboardLimit += 10"
              class="min-h-[36px] rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-4 text-xs font-semibold text-slate-700 transition hover:bg-[#EEF2F1]"
            >
              Muat lebih banyak
            </button>
          </div>
        </div>
      </section>

      <!-- TAB 2: TINJAU LAPORAN -->
      <section v-else-if="activeTab === 'laporan'" class="mt-5 grid gap-5 lg:grid-cols-12">
        <!-- Kiri: Antrean Laporan -->
        <aside class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm lg:col-span-4">
          <div class="flex items-center justify-between border-b border-[#D7E0DD] pb-3">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-slate-700">ANTREAN LAPORAN</h2>
            <span class="text-xs font-semibold text-[#065F46]">{{ waitingReports.length }} menunggu</span>
          </div>

          <div v-if="waitingReports.length === 0" class="py-8 text-center text-xs text-slate-500">
            Semua laporan telah ditinjau.
          </div>

          <div v-else class="mt-3 space-y-2">
            <button
              v-for="rep in waitingReports"
              :key="rep.id"
              type="button"
              @click="selectReport(rep)"
              :class="[
                'w-full rounded-xl border p-3 text-left transition',
                selectedReport?.id === rep.id
                  ? 'border-[#065F46] bg-[#065F46]/10'
                  : 'border-[#D7E0DD] bg-[#F7FAF9] hover:bg-[#EEF2F1]'
              ]"
            >
              <div class="flex items-center justify-between gap-2 text-[11px]">
                <span class="font-semibold uppercase text-[#065F46]">{{ formatTargetType(rep.target_type) }}</span>
                <span class="text-slate-500">{{ formatDate(rep.dibuat_pada) }}</span>
              </div>
              <p class="mt-1 truncate text-xs font-semibold text-slate-900">{{ rep.target_title }}</p>
              <p class="mt-0.5 truncate text-[11px] text-slate-600">{{ rep.alasan }}</p>
            </button>
          </div>
        </aside>

        <!-- Kanan: 3 Kartu Detail -->
        <div class="space-y-4 lg:col-span-8">
          <button
            type="button"
            @click="activeTab = 'dasbor'"
            class="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#065F46] hover:underline"
          >
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M11 17l-5-5m0 0l5-5m-5 5h12" />
            </svg>
            <span>Kembali ke antrean</span>
          </button>

          <div
            v-if="!selectedReport"
            class="rounded-2xl border border-[#D7E0DD] bg-white p-8 text-center text-xs text-slate-500 shadow-sm"
          >
            Pilih salah satu laporan dari antrean di sebelah kiri untuk meninjau detailnya.
          </div>

          <template v-else>
            <!-- Kartu 1: Detail Laporan -->
            <div class="rounded-2xl border border-[#D7E0DD] bg-white p-5 shadow-sm">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7E0DD] pb-3">
                <div>
                  <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">ID Laporan</span>
                  <h3 class="text-sm font-bold text-slate-900">{{ selectedReport.id }}</h3>
                </div>
                <span :class="statusBadgeClass(selectedReport.status)">
                  {{ formatStatus(selectedReport.status) }}
                </span>
              </div>

              <dl class="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <dt class="text-slate-500">Pelapor</dt>
                  <dd class="font-semibold text-slate-900">{{ selectedReport.reporter_name }}</dd>
                </div>
                <div>
                  <dt class="text-slate-500">Alasan</dt>
                  <dd class="font-semibold text-slate-900">{{ selectedReport.alasan }}</dd>
                </div>
                <div>
                  <dt class="text-slate-500">Masuk</dt>
                  <dd class="font-semibold text-slate-900">{{ formatDate(selectedReport.dibuat_pada) }}</dd>
                </div>
                <div>
                  <dt class="text-slate-500">Konten</dt>
                  <dd class="font-semibold text-slate-900">
                    {{ selectedReport.target_title }}
                    <a
                      :href="buildTargetUrl(selectedReport)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="ml-1.5 text-[#065F46] underline"
                    >
                      Buka halaman
                    </a>
                  </dd>
                </div>
              </dl>

              <div class="mt-4 rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3">
                <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">KETERANGAN PELAPOR</p>
                <p class="mt-1 text-xs leading-relaxed text-slate-800">{{ selectedReport.keterangan || '-' }}</p>
              </div>
            </div>

            <!-- Kartu 2: Bukti Privat -->
            <div class="rounded-2xl border border-[#D7E0DD] bg-white p-5 shadow-sm">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-700">BUKTI PRIVAT</h3>
                  <p class="mt-0.5 text-[11px] text-slate-500">
                    Berkas disimpan di bucket privat. Tautan akses sementara berlaku 5 menit.
                  </p>
                </div>
                <button
                  type="button"
                  :disabled="!selectedReport.foto_bukti || openingEvidence"
                  @click="handleOpenEvidence(selectedReport.foto_bukti)"
                  class="min-h-[40px] rounded-xl border border-[#065F46] px-4 text-xs font-semibold text-[#065F46] transition hover:bg-[#065F46] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {{ openingEvidence ? 'Membuka...' : 'Buka' }}
                </button>
              </div>
              <p class="mt-2 truncate rounded-lg bg-[#F7FAF9] px-3 py-2 text-[11px] text-slate-600">
                {{ selectedReport.foto_bukti || 'Tidak ada berkas bukti terlampir.' }}
              </p>
            </div>

            <!-- Kartu 3: Tindakan -->
            <div class="rounded-2xl border border-[#D7E0DD] bg-white p-5 shadow-sm">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-700">TINDAKAN</h3>
              <div class="mt-3 grid gap-2.5 sm:grid-cols-2">
                <label
                  v-for="opt in actionOptions"
                  :key="opt.value"
                  :class="[
                    'flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition',
                    decisionAction === opt.value
                      ? 'border-[#065F46] bg-[#065F46]/10'
                      : 'border-[#D7E0DD] bg-[#F7FAF9] hover:bg-[#EEF2F1]'
                  ]"
                >
                  <input
                    v-model="decisionAction"
                    type="radio"
                    :value="opt.value"
                    class="mt-0.5 h-4 w-4 text-[#065F46] focus:ring-[#065F46]"
                  />
                  <div>
                    <span class="block text-xs font-semibold text-slate-900">{{ opt.label }}</span>
                    <span class="block text-[11px] text-slate-600">{{ opt.desc }}</span>
                  </div>
                </label>
              </div>

              <div class="mt-4">
                <div class="flex items-center justify-between text-xs">
                  <label for="admin-notes" class="font-semibold text-slate-700">Catatan Internal (Wajib)</label>
                  <span class="text-[11px] text-slate-500">{{ decisionNotes.length }}/500</span>
                </div>
                <textarea
                  id="admin-notes"
                  v-model="decisionNotes"
                  rows="3"
                  maxlength="500"
                  placeholder="Tuliskan dasar keputusan moderasi untuk log audit permanen..."
                  class="mt-1.5 w-full rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3 text-xs text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46]"
                />
              </div>

              <div class="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  @click="resetDecision"
                  class="min-h-[44px] rounded-xl border border-[#D7E0DD] bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-[#EEF2F1]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  :disabled="isSubmitting"
                  @click="submitDecision"
                  class="min-h-[44px] rounded-xl bg-[#065F46] px-5 text-xs font-semibold text-white transition hover:bg-[#044735] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {{ isSubmitting ? 'Menyimpan...' : 'Terapkan Tindakan' }}
                </button>
              </div>
            </div>
          </template>
        </div>
      </section>

      <!-- TAB 3: LOG AUDIT -->
      <section v-else class="mt-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-xl font-semibold text-slate-900">Rekam jejak tindakan admin</h1>
            <p class="mt-0.5 text-xs text-slate-600">
              Seluruh tindakan tercatat secara permanen (append-only) dan tidak dapat diubah atau dihapus.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="exportAuditCsv"
              class="min-h-[40px] rounded-xl border border-[#D7E0DD] bg-white px-4 text-xs font-semibold text-slate-800 transition hover:bg-[#F7FAF9]"
            >
              Ekspor CSV
            </button>
            <button
              type="button"
              @click="printAuditPdf"
              class="min-h-[40px] rounded-xl bg-[#065F46] px-4 text-xs font-semibold text-white transition hover:bg-[#044735]"
            >
              Ekspor PDF
            </button>
          </div>
        </div>

        <!-- Filter Bar -->
        <div class="grid gap-3 rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:grid-cols-12">
          <input
            v-model.trim="auditSearch"
            type="search"
            placeholder="Cari admin, target, atau catatan"
            class="min-h-[40px] rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-xs text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-[#065F46] sm:col-span-6"
          />
          <select
            v-model="auditRange"
            class="min-h-[40px] rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-xs text-slate-800 outline-none sm:col-span-3"
          >
            <option value="30d">30 hari terakhir</option>
            <option value="7d">7 hari terakhir</option>
            <option value="all">Semua waktu</option>
          </select>
          <select
            v-model="auditActionFilter"
            class="min-h-[40px] rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-3 text-xs text-slate-800 outline-none sm:col-span-3"
          >
            <option value="all">Semua tindakan</option>
            <option v-for="actName in uniqueAuditActions" :key="actName" :value="actName">
              {{ actName }}
            </option>
          </select>
        </div>

        <!-- Tabel RIWAYAT TINDAKAN -->
        <div class="rounded-2xl border border-[#D7E0DD] bg-white p-5 shadow-sm">
          <h2 class="text-xs font-semibold uppercase tracking-wider text-slate-700">RIWAYAT TINDAKAN</h2>
          <div class="mt-3 overflow-x-auto">
            <table class="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr class="border-b border-[#D7E0DD] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th class="py-2.5 pr-3">WAKTU</th>
                  <th class="py-2.5 pr-3">ADMIN</th>
                  <th class="py-2.5 pr-3">TINDAKAN</th>
                  <th class="py-2.5 pr-3">TARGET</th>
                  <th class="py-2.5 pr-3">CATATAN</th>
                  <th class="py-2.5 text-right">ID</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#EEF2F1]">
                <tr v-if="visibleAuditLogs.length === 0">
                  <td colspan="6" class="py-8 text-center text-xs text-slate-500">
                    Belum ada catatan tindakan admin yang cocok.
                  </td>
                </tr>
                <tr v-for="log in visibleAuditLogs" :key="log.id" class="hover:bg-[#F7FAF9]">
                  <td class="py-3 pr-3 whitespace-nowrap text-slate-600">{{ formatDate(log.waktu) }}</td>
                  <td class="py-3 pr-3 font-medium text-slate-900">{{ log.admin_nama }}</td>
                  <td class="py-3 pr-3">
                    <span class="rounded-md bg-[#065F46]/10 px-2 py-0.5 text-[11px] font-semibold text-[#065F46]">
                      {{ log.aksi }}
                    </span>
                  </td>
                  <td class="py-3 pr-3">
                    <div class="font-semibold text-slate-900">{{ log.target_type }}</div>
                    <div class="text-[11px] text-slate-500">{{ log.target_id.slice(0, 12) }}</div>
                  </td>
                  <td class="py-3 pr-3 text-slate-700">{{ log.alasan }}</td>
                  <td class="py-3 text-right font-mono text-[11px] text-slate-500">{{ log.id.slice(0, 8) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F1] pt-3 text-xs text-slate-600">
            <span>Menampilkan {{ visibleAuditLogs.length }} dari {{ filteredAuditLogs.length }} tindakan</span>
            <button
              v-if="filteredAuditLogs.length > auditLimit"
              type="button"
              @click="auditLimit += 15"
              class="min-h-[36px] rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] px-4 text-xs font-semibold text-slate-700 transition hover:bg-[#EEF2F1]"
            >
              Muat lebih banyak
            </button>
          </div>
        </div>
      </section>
    </div>

    <!-- Modal Bantuan Admin -->
    <div
      v-if="showHelpModal"
      class="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      @click.self="showHelpModal = false"
    >
      <div class="w-full max-w-md rounded-2xl border border-[#D7E0DD] bg-white p-5 shadow-xl">
        <h3 class="text-base font-semibold text-slate-900">Panduan Panel Admin</h3>
        <ul class="mt-3 space-y-2 text-xs text-slate-600">
          <li>1. Gunakan tab <strong>Dasbor</strong> untuk memantau antrean laporan dan metrik platform.</li>
          <li>2. Buka tab <strong>Laporan</strong> untuk memeriksa bukti privat (tautan 5 menit) dan menerapkan keputusan.</li>
          <li>3. Tab <strong>Log Audit</strong> menyimpan rekam jejak permanen yang tidak dapat diubah.</li>
        </ul>
        <button
          type="button"
          @click="showHelpModal = false"
          class="mt-4 min-h-[44px] w-full rounded-xl bg-[#065F46] text-xs font-semibold text-white transition hover:bg-[#044735]"
        >
          Tutup
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useWasteApp } from '../../composables/useWasteApp';
import {
  useAdminPanel,
  type AdminReportRow,
  type ModerationActionChoice
} from '../../composables/useAdminPanel';
import { showToast } from '../../composables/useToast';
import { mapSafeErrorMessage } from '../../lib/safeError';
import { useModalDismiss } from '../../composables/useModalDismiss';

const emit = defineEmits<{
  (event: 'navigate-home'): void;
  (event: 'navigate-login'): void;
}>();

const { currentUser, isAdmin } = useWasteApp();
const {
  isSubmitting,
  reports,
  auditLogs,
  summary,
  loadDashboardData,
  getSignedEvidenceUrl,
  applyReportDecision
} = useAdminPanel();

const activeTab = ref<'dasbor' | 'laporan' | 'audit'>('dasbor');
const showHelpModal = ref(false);
useModalDismiss(showHelpModal, () => {
  showHelpModal.value = false;
});

// Guard non-admin -> langsung redirect ke /
watch(
  isAdmin,
  (allowed) => {
    if (!allowed) {
      showToast('Akses ditolak. Halaman ini khusus Admin.', 'error');
      emit('navigate-home');
    } else {
      void loadDashboardData().catch((err) => {
        showToast(mapSafeErrorMessage(err, 'Gagal memuat data Panel Admin.'), 'error');
      });
    }
  },
  { immediate: true }
);

onMounted(() => {
  if (isAdmin.value) {
    void loadDashboardData().catch((err) => {
      showToast(mapSafeErrorMessage(err, 'Gagal memuat data Panel Admin.'), 'error');
    });
  }
});

// Tab 1 State
const dashboardSearch = ref('');
const dashboardTypeFilter = ref('all');
const dashboardLimit = ref(10);

const reportTypeFilters = [
  { value: 'all', label: 'Semua' },
  { value: 'barang', label: 'Barang' },
  { value: 'toko', label: 'Toko' },
  { value: 'komunitas', label: 'Komunitas' },
  { value: 'permintaan_beli', label: 'Permintaan Beli' }
];

const waitingReports = computed(() => reports.value.filter((r) => r.status === 'menunggu'));

function countByType(type: string) {
  return waitingReports.value.filter((r) => r.target_type.toLowerCase().includes(type)).length;
}

const filteredDashboardReports = computed(() => {
  const q = dashboardSearch.value.toLowerCase();
  return reports.value.filter((r) => {
    const matchType =
      dashboardTypeFilter.value === 'all' ||
      r.target_type.toLowerCase().includes(dashboardTypeFilter.value);
    const matchQuery =
      !q ||
      r.target_title.toLowerCase().includes(q) ||
      r.alasan.toLowerCase().includes(q) ||
      r.reporter_name.toLowerCase().includes(q);
    return matchType && matchQuery;
  });
});

const visibleDashboardReports = computed(() =>
  filteredDashboardReports.value.slice(0, dashboardLimit.value)
);

// Tab 2 State
const selectedReport = ref<AdminReportRow | null>(null);
const openingEvidence = ref(false);
const decisionAction = ref<ModerationActionChoice>('abaikan');
const decisionNotes = ref('');

const actionOptions: Array<{ value: ModerationActionChoice; label: string; desc: string }> = [
  { value: 'abaikan', label: 'Abaikan laporan', desc: 'Konten dinilai aman dan sesuai ketentuan.' },
  { value: 'peringatkan', label: 'Peringatkan penjual', desc: 'Kirim catatan peringatan kepada pemilik konten.' },
  { value: 'sembunyikan', label: 'Sembunyikan konten', desc: 'Tarik konten dari katalog publik.' },
  { value: 'tangguhkan', label: 'Tangguhkan akun', desc: 'Bekukan akses akun pelanggar.' }
];

function openReportsTab() {
  activeTab.value = 'laporan';
  if (!selectedReport.value && waitingReports.value.length > 0) {
    selectedReport.value = waitingReports.value[0];
  }
}

function inspectReport(rep: AdminReportRow) {
  selectedReport.value = rep;
  activeTab.value = 'laporan';
}

function selectReport(rep: AdminReportRow) {
  selectedReport.value = rep;
  resetDecision();
}

function resetDecision() {
  decisionAction.value = 'abaikan';
  decisionNotes.value = '';
}

async function handleOpenEvidence(path: string) {
  openingEvidence.value = true;
  try {
    const signedUrl = await getSignedEvidenceUrl(path);
    window.open(signedUrl, '_blank', 'noopener,noreferrer');
  } catch (err) {
    showToast(mapSafeErrorMessage(err, 'Gagal membuka bukti privat.'), 'error');
  } finally {
    openingEvidence.value = false;
  }
}

async function submitDecision() {
  if (!selectedReport.value || !currentUser.value?.id) return;
  if (!decisionNotes.value.trim()) {
    showToast('Catatan internal wajib diisi.', 'error');
    return;
  }
  try {
    await applyReportDecision({
      adminId: currentUser.value.id,
      report: selectedReport.value,
      action: decisionAction.value,
      notes: decisionNotes.value
    });
    showToast('Tindakan moderasi berhasil diterapkan dan dicatat ke Log Audit.', 'success');
    resetDecision();
    selectedReport.value = waitingReports.value[0] || null;
  } catch (err) {
    showToast(mapSafeErrorMessage(err, 'Gagal menerapkan tindakan moderasi.'), 'error');
  }
}

// Tab 3 State
const auditSearch = ref('');
const auditRange = ref<'30d' | '7d' | 'all'>('30d');
const auditActionFilter = ref('all');
const auditLimit = ref(15);

const uniqueAuditActions = computed(() =>
  Array.from(new Set(auditLogs.value.map((a) => a.aksi).filter(Boolean)))
);

const filteredAuditLogs = computed(() => {
  const q = auditSearch.value.toLowerCase();
  const now = Date.now();
  const cutoff =
    auditRange.value === '7d'
      ? now - 7 * 24 * 60 * 60 * 1000
      : auditRange.value === '30d'
        ? now - 30 * 24 * 60 * 60 * 1000
        : 0;

  return auditLogs.value.filter((log) => {
    const logTime = new Date(log.waktu).getTime();
    const matchTime = cutoff === 0 || logTime >= cutoff;
    const matchAction = auditActionFilter.value === 'all' || log.aksi === auditActionFilter.value;
    const matchSearch =
      !q ||
      log.admin_nama.toLowerCase().includes(q) ||
      log.target_type.toLowerCase().includes(q) ||
      log.target_id.toLowerCase().includes(q) ||
      log.alasan.toLowerCase().includes(q);
    return matchTime && matchAction && matchSearch;
  });
});

const visibleAuditLogs = computed(() => filteredAuditLogs.value.slice(0, auditLimit.value));

function sanitizeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  const trimmed = str.trimStart();
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportAuditCsv() {
  const headers = ['Waktu', 'Admin', 'Tindakan', 'Target', 'Catatan', 'ID'];
  const rows = filteredAuditLogs.value.map((l) => [
    sanitizeCsvCell(l.waktu),
    sanitizeCsvCell(l.admin_nama),
    sanitizeCsvCell(l.aksi),
    sanitizeCsvCell(`${l.target_type}:${l.target_id}`),
    sanitizeCsvCell(l.alasan),
    sanitizeCsvCell(l.id)
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `log-audit-admin-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function printAuditPdf() {
  window.print();
}

function formatTargetType(type: string) {
  return type.replace(/_/g, ' ');
}

function formatStatus(status: AdminReportRow['status']) {
  if (status === 'selesai') return 'Selesai';
  if (status === 'ditinjau') return 'Ditinjau';
  return 'Menunggu';
}

function statusBadgeClass(status: AdminReportRow['status']) {
  if (status === 'selesai') {
    return 'inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#065F46]';
  }
  if (status === 'ditinjau') {
    return 'inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700';
  }
  return 'inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800';
}

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function buildTargetUrl(rep: AdminReportRow) {
  if (rep.target_type === 'toko') return `/toko/${rep.target_id}`;
  return '/';
}
</script>
