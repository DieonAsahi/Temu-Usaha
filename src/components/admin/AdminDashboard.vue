<template>
  <!-- Panel Admin sesuai Figma DESAIN FIKS: Dasbor 8:12495, Tinjau Laporan 8:12791, Log Audit 8:13058 -->
  <div class="pb-16">
    <div v-if="!isAdmin && checkingAccess" class="mx-auto my-12 max-w-md rounded-[20px] border border-line bg-white p-8 text-center">
      <p class="micro-label text-ink-3">Panel Admin</p>
      <p class="mt-2 text-sm text-ink-2">Memeriksa sesi admin…</p>
    </div>
    <div v-else-if="!isAdmin" class="mx-auto my-12 max-w-md rounded-[20px] border border-line bg-white p-8 text-center">
      <p class="micro-label text-ink-3">Akses dibatasi</p>
      <h2 class="mt-2 text-xl font-semibold text-ink">Halaman khusus admin</h2>
      <p class="mt-2 text-sm text-ink-2">Akunmu tidak memiliki izin untuk membuka Panel Admin.</p>
      <UiButton class="mt-5" block @click="$emit('navigate-home')">Kembali ke Beranda</UiButton>
    </div>

    <template v-else>
      <div class="flex items-center justify-between pt-2 text-sm">
        <nav aria-label="Breadcrumb" class="flex items-center gap-1.5 text-ink-2">
          <span>Admin</span><UiIcon name="chevron-right" :size="14" />
          <template v-if="activeTab === 'laporan' && selectedReport"><button type="button" class="hover:text-brand" @click="selectedReport = null">Laporan</button><UiIcon name="chevron-right" :size="14" /><span class="font-medium text-ink">{{ reportCode(selectedReport) }}</span></template>
          <span v-else class="font-medium text-ink">{{ activeTab === 'dasbor' ? 'Dasbor' : activeTab === 'laporan' ? 'Laporan' : activeTab === 'pengguna' ? 'Pengguna' : 'Log Audit' }}</span>
        </nav>
        <span class="flex items-center gap-4 text-ink-2">
          <button type="button" class="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-brand hover:underline disabled:opacity-50" :disabled="isLoading" @click="reloadData"><UiIcon name="refresh" :size="14" :class="isLoading ? 'animate-spin' : ''" />{{ isLoading ? 'Memuat…' : 'Muat ulang' }}</button>
          <span v-if="lastSyncedAt" class="hidden text-xs text-ink-3 sm:inline">Diperbarui {{ timeLabel(lastSyncedAt.toISOString()) }} · otomatis tiap menit</span>
          <span class="hidden items-center gap-1.5 whitespace-nowrap sm:flex"><UiIcon name="shield-check" :size="14" />Sesi admin aktif</span>
        </span>
      </div>

      <!-- DASBOR -->
      <template v-if="activeTab === 'dasbor'">
        <header class="mt-6">
          <h1 class="text-[32px] font-semibold leading-10 text-ink lg:text-[40px] lg:leading-[48px]">Jaga komunitas tetap aman</h1>
          <p class="mt-2 max-w-[560px] text-base text-ink-2">Pantau laporan, tinjau konten yang ditandai, dan pastikan UMKM bertransaksi dengan tenang.</p>
        </header>
        <div class="mt-8 grid gap-6 lg:grid-cols-12">
          <section class="flex flex-col rounded-[20px] bg-brand p-8 text-white lg:col-span-5">
            <p class="micro-label text-white/80">Laporan menunggu tinjauan</p>
            <p class="mt-3 text-[40px] font-semibold leading-[48px]">{{ waitingReports.length }}</p>
            <p class="mt-3 text-sm text-white/90">{{ waitingBreakdown }}</p>
            <button type="button" class="mt-auto inline-flex w-fit items-center gap-2 pt-8 text-sm font-semibold hover:underline" @click="openReportsTab">Buka antrean laporan<UiIcon name="arrow-right" :size="14" /></button>
          </section>
          <section class="rounded-[20px] border border-line bg-white p-8 lg:col-span-7">
            <div class="flex items-center justify-between"><p class="micro-label text-ink-3">Ringkasan platform</p><span class="text-sm text-ink-2">per {{ todayLabel }}</span></div>
            <dl class="mt-6 grid grid-cols-2 gap-y-6 sm:grid-cols-4 sm:divide-x sm:divide-line">
              <div v-for="(metric, index) in metrics" :key="metric.label" :class="index ? 'sm:pl-4' : ''"><dt class="micro-label text-ink-3">{{ metric.label }}</dt><dd class="mt-2 text-[28px] font-semibold leading-9 text-ink">{{ metric.value === null ? '–' : metric.value.toLocaleString('id-ID') }}</dd></div>
            </dl>
            <p class="mt-6 flex items-center gap-2 border-t border-line pt-5 text-sm text-ink-2"><UiIcon name="shield-check" :size="16" class="text-brand" />{{ summary.tindakan30Hari ?? '–' }} catatan Log Audit dalam 30 hari terakhir.</p>
          </section>
        </div>

        <section class="mt-24">
          <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <h2 class="text-[28px] font-semibold leading-9 text-ink">Konten yang perlu ditinjau</h2>
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div class="relative sm:w-[260px]">
                <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
                <input v-model="dashboardSearch" type="search" placeholder="Cari konten atau toko" aria-label="Cari konten atau toko" :class="[inputClass, 'pl-9']" />
              </div>
              <UiTabs v-model="dashboardTypeFilter" :tabs="reportTypeFilters" />
            </div>
          </div>
          <div class="mt-6 overflow-x-auto rounded-[20px] border border-line bg-white">
            <table class="w-full min-w-[820px] text-left text-sm">
              <thead class="bg-surface-soft"><tr class="micro-label text-ink-2"><th class="min-w-[240px] py-3 pl-8 pr-4 font-medium">Konten</th><th class="px-4 py-3 font-medium">Jenis</th><th class="px-4 py-3 font-medium">Alasan laporan</th><th class="px-4 py-3 font-medium">Masuk</th><th class="px-4 py-3 font-medium">Status</th><th class="px-8 py-3"><span class="sr-only">Aksi</span></th></tr></thead>
              <tbody>
                <tr v-for="rep in visibleDashboardReports" :key="rep.id" class="border-t border-line">
                  <td class="py-[18px] pl-8 pr-4"><p class="font-semibold text-ink">{{ rep.target_title }}</p><p class="text-ink-2">{{ rowSubtitle(rep) }}</p></td>
                  <td class="px-4 py-4"><span class="rounded-full border border-line px-3 py-1 text-ink">{{ typeLabel(rep.target_type) }}</span></td>
                  <td class="px-4 py-4 text-ink-2">{{ rep.alasan }}</td>
                  <td class="px-4 py-4 text-ink-2">{{ relative(rep.dibuat_pada) }}</td>
                  <td class="px-4 py-4"><StatusChip :status="rep.status" /></td>
                  <td class="px-8 py-4 text-right"><UiButton size="sm" variant="secondary" @click="inspectReport(rep)">Tinjau<UiIcon name="arrow-up-right" :size="14" /></UiButton></td>
                </tr>
                <tr v-if="!visibleDashboardReports.length"><td colspan="6" class="px-6 py-10 text-center text-ink-3">{{ isLoading ? 'Memuat laporan…' : 'Belum ada laporan yang cocok.' }}</td></tr>
              </tbody>
            </table>
            <div v-if="filteredDashboardReports.length" class="flex items-center justify-between border-t border-line bg-surface-soft px-6 py-3 text-sm">
              <span class="text-ink-2">Menampilkan {{ visibleDashboardReports.length }} dari {{ filteredDashboardReports.length }}{{ hasMoreReports ? "+" : "" }} konten</span>
              <button v-if="visibleDashboardReports.length < filteredDashboardReports.length" type="button" class="inline-flex items-center gap-1 font-medium text-brand hover:underline" @click="dashboardLimit += 10">Muat lebih banyak<UiIcon name="chevron-down" :size="14" /></button>
              <button v-else-if="hasMoreReports" type="button" class="inline-flex items-center gap-1 font-medium text-brand hover:underline disabled:opacity-50" :disabled="isLoading" @click="loadOlder('laporan')">{{ isLoading ? 'Memuat…' : 'Muat laporan lama' }}<UiIcon name="chevron-down" :size="14" /></button>
            </div>
          </div>
        </section>
      </template>

      <!-- LAPORAN -->
      <template v-else-if="activeTab === 'laporan'">
        <header class="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 class="text-[32px] font-semibold leading-10 text-ink lg:text-[40px] lg:leading-[48px]">{{ laporanView === 'jejaring' ? 'Laporan jejaring' : selectedReport ? `${selectedReport.source === 'aduan' ? 'Aduan' : 'Laporan'} ${reportCode(selectedReport)}` : laporanView === 'aduan' ? 'Aduan transaksi' : 'Antrean laporan' }}</h1>
            <p class="mt-2 max-w-[560px] text-base text-ink-2">{{ laporanView === 'aduan' ? 'Periksa aduan pembeli atau pemasok, lalu putuskan transaksinya. Semua keputusan tercatat di Log Audit.' : 'Periksa konten dan bukti, lalu pilih tindakan. Semua keputusan tercatat di Log Audit.' }}</p>
          </div>
          <button v-if="selectedReport && laporanView !== 'jejaring'" type="button" class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-brand" @click="selectedReport = null"><UiIcon name="arrow-left" :size="14" />Kembali ke antrean</button>
        </header>
        <div class="mt-6">
          <UiTabs v-model="laporanView" :tabs="laporanViewTabs" />
        </div>
        <p v-if="laporanView === 'aduan' && disputeError" role="alert" class="mt-6 rounded-control bg-danger-bg px-4 py-3 text-sm text-danger">{{ disputeError }}</p>
        <div v-if="laporanView !== 'jejaring'" class="mt-6 grid items-start gap-6 lg:grid-cols-12">
          <aside class="overflow-hidden rounded-[20px] border border-line bg-white lg:col-span-5">
            <div class="flex h-16 items-center justify-between border-b border-line px-6"><p class="micro-label text-ink-2">{{ laporanView === 'aduan' ? 'Antrean aduan' : 'Antrean laporan' }}</p><span class="text-sm text-ink-2">{{ activeQueue.length }} menunggu</span></div>
            <button v-for="rep in activeQueue" :key="rep.id" type="button" :class="['flex min-h-[88px] w-full items-center justify-between gap-3 border-b border-line px-6 py-5 text-left last:border-b-0', selectedReport?.id === rep.id ? 'bg-mint-tint' : 'hover:bg-surface-soft']" @click="selectReport(rep)">
              <span class="flex min-w-0 flex-col gap-1"><span class="block truncate text-sm font-semibold text-ink">{{ rep.target_title }}</span><span class="block truncate text-sm text-ink-2">{{ rep.source === 'aduan' ? `Diadukan ${rep.deal?.pengadu === 'pemasok' ? 'pemasok' : 'pembeli'} · ${rep.reporter_name}` : `${typeLabel(rep.target_type)} · ${rep.alasan}` }}</span></span>
              <span class="shrink-0 text-sm text-ink-2">{{ relative(rep.dibuat_pada) }}</span>
            </button>
            <p v-if="!activeQueue.length" class="px-6 py-8 text-center text-sm text-ink-3">{{ laporanView === 'aduan' ? 'Tidak ada aduan transaksi yang menunggu.' : 'Antrean kosong. Semua laporan sudah ditinjau.' }}</p>
            <div v-if="laporanView === 'aduan' && decidedDisputes.length" class="border-t border-line">
              <p class="micro-label px-6 pb-2 pt-4 text-ink-3">Sudah diputus</p>
              <button v-for="rep in decidedDisputes.slice(0, 10)" :key="rep.id" type="button" :class="['flex w-full items-center justify-between gap-3 border-t border-line px-6 py-3 text-left', selectedReport?.id === rep.id ? 'bg-mint-tint' : 'hover:bg-surface-soft']" @click="selectReport(rep)">
                <span class="min-w-0 truncate text-sm text-ink">{{ rep.target_title }}</span>
                <span class="shrink-0 text-xs text-ink-2">{{ contentStatusLabel(rep.target_status || '') }}</span>
              </button>
            </div>
          </aside>

          <div v-if="selectedReport" class="space-y-6 lg:col-span-7">
            <section class="flex flex-col gap-6 rounded-[20px] border border-line bg-white p-6 sm:p-8">
              <div class="flex items-center justify-between"><p class="flex items-center gap-3"><span class="micro-label text-ink-2">{{ selectedReport.source === 'aduan' ? 'Aduan' : 'Laporan' }}</span><span class="text-sm font-semibold text-ink">{{ reportCode(selectedReport) }}</span></p><StatusChip :status="selectedReport.status" /></div>
              <dl v-if="selectedReport.source === 'aduan' && selectedReport.deal" class="divide-y divide-line border-y border-line text-sm">
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Pengadu</dt><dd class="font-medium text-ink">{{ selectedReport.reporter_name }} <span class="font-normal text-ink-2">({{ selectedReport.deal.pengadu }})</span></dd></div>
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Pembeli</dt><dd class="font-medium text-ink">{{ selectedReport.deal.pencari_name }}</dd></div>
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Pemasok</dt><dd class="font-medium text-ink">{{ selectedReport.deal.pemasok_name }}<span v-if="selectedReport.owner_status && selectedReport.owner_status !== 'aktif'" class="ml-2 rounded-full bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger">Akun {{ accountStatusLabel(selectedReport.owner_status) }}</span></dd></div>
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Barang</dt><dd class="font-medium text-ink">{{ selectedReport.target_title.replace(/^Transaksi /, '').replace(/^"|"$/g, '') }}, {{ selectedReport.deal.jumlah_diminta.toLocaleString('id-ID') }} dipesan</dd></div>
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Status transaksi</dt><dd class="font-medium text-ink">{{ contentStatusLabel(selectedReport.deal.deal_status) }}</dd></div>
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Aduan masuk</dt><dd class="font-medium text-ink">{{ formatDate(selectedReport.dibuat_pada) }}</dd></div>
                <div v-if="selectedReport.deal.dibuat_pada" class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Transaksi dibuat</dt><dd class="font-medium text-ink">{{ formatDate(selectedReport.deal.dibuat_pada) }}</dd></div>
              </dl>
              <dl v-else class="divide-y divide-line border-y border-line text-sm">
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Pelapor</dt><dd class="font-medium text-ink">{{ selectedReport.reporter_name }}</dd></div>
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Alasan</dt><dd class="font-medium text-ink">{{ selectedReport.alasan }}</dd></div>
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Masuk</dt><dd class="font-medium text-ink">{{ formatDate(selectedReport.dibuat_pada) }}</dd></div>
                <div class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">Konten</dt><dd class="font-medium text-ink">{{ selectedReport.target_title }} ({{ typeLabel(selectedReport.target_type) }})<span v-if="selectedReport.target_status" class="ml-2 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-ink-2">{{ contentStatusLabel(selectedReport.target_status) }}</span></dd></div>
                <div v-if="selectedReport.owner_id" class="grid grid-cols-[120px_1fr] gap-4 py-3 sm:grid-cols-[188px_1fr]"><dt class="text-ink-2">{{ selectedReport.target_kind === 'deal' ? 'Pemasok' : 'Pemilik' }}</dt><dd class="font-medium text-ink">{{ selectedReport.owner_name || 'Pengguna' }}<span v-if="selectedReport.owner_status" :class="['ml-2 rounded-full px-2 py-0.5 text-xs font-medium', selectedReport.owner_status === 'aktif' ? 'border border-line text-ink-2' : 'bg-danger-bg text-danger']">Akun {{ accountStatusLabel(selectedReport.owner_status) }}</span></dd></div>
              </dl>
              <div v-if="selectedReport.keterangan" class="flex flex-col gap-1 rounded-[12px] bg-surface-soft p-4"><p class="micro-label text-ink-2">{{ selectedReport.source === 'aduan' ? 'Isi aduan' : 'Keterangan pelapor' }}</p><p class="whitespace-pre-wrap break-words text-sm text-ink-2">{{ selectedReport.keterangan }}</p></div>
              <a v-if="buildTargetUrl(selectedReport)" :href="buildTargetUrl(selectedReport) || undefined" target="_blank" rel="noopener" class="inline-flex w-fit items-center gap-1 text-sm font-medium text-brand hover:underline">{{ selectedReport.target_kind === 'profile' ? 'Buka halaman toko' : 'Buka toko pemilik' }}<UiIcon name="arrow-up-right" :size="16" /></a>
              <a v-else-if="selectedReport.source === 'aduan' && selectedReport.owner_slug" :href="`/toko/${encodeURIComponent(selectedReport.owner_slug)}`" target="_blank" rel="noopener" class="inline-flex w-fit items-center gap-1 text-sm font-medium text-brand hover:underline">Buka toko pemasok<UiIcon name="arrow-up-right" :size="16" /></a>
              <p v-else-if="selectedReport.source !== 'aduan'" class="text-sm text-ink-3">Pemilik belum punya halaman toko publik.</p>
            </section>

            <section v-if="selectedReport.source !== 'aduan'" class="flex flex-col gap-6 rounded-[20px] border border-line bg-white p-6 sm:p-8">
              <div class="flex items-center justify-between"><p class="flex items-center gap-2 micro-label text-ink-2"><UiIcon name="lock" :size="16" class="text-brand-teal" />Bukti privat</p><span class="text-sm text-ink-2">{{ selectedReport.foto_bukti_list.length ? `${selectedReport.foto_bukti_list.length} berkas` : 'Tidak ada berkas' }}</span></div>
              <div v-if="selectedReport.foto_bukti_list.length" class="flex flex-wrap gap-6">
                <div v-for="(path, index) in selectedReport.foto_bukti_list" :key="path" class="flex w-[160px] flex-col gap-2">
                  <button type="button" class="block h-[120px] w-[160px] overflow-hidden rounded-[12px] border border-line bg-surface-soft text-ink-2" :aria-label="`Perbesar bukti ${index + 1}`" @click="evidencePreviews[index] ? (lightboxUrl = evidencePreviews[index]) : handleOpenEvidence(path)">
                    <img v-if="evidencePreviews[index]" :src="evidencePreviews[index]" :alt="`Bukti ${index + 1}`" class="h-full w-full object-cover" />
                    <span v-else class="flex h-full w-full flex-col items-center justify-center gap-2"><UiIcon name="image" :size="24" /><span class="text-sm">{{ loadingPreviews ? 'Memuat…' : evidenceFileName(path, index) }}</span></span>
                  </button>
                  <button type="button" class="inline-flex w-fit items-center gap-1 text-sm font-medium text-brand hover:underline" :disabled="openingEvidence" :title="`Buka ${evidenceFileName(path, index)} di tab baru`" @click="handleOpenEvidence(path)"><UiIcon name="eye" :size="16" />Buka</button>
                </div>
              </div>
              <p class="flex items-center gap-2 rounded-[12px] bg-mint-tint px-4 py-3 text-sm text-ink-2"><UiIcon name="shield-check" :size="18" class="shrink-0 text-brand" />Bukti disimpan di bucket privat. Hanya admin yang bisa melihat, dan tautan berlaku 5 menit.</p>
            </section>

            <section class="flex flex-col gap-6 rounded-[20px] border border-line bg-white p-6 sm:p-8">
              <p class="micro-label text-ink-2">Tindakan</p>
              <div v-if="isDecided(selectedReport)" class="rounded-control bg-surface-soft p-4 text-sm">
                <p class="font-semibold text-ink">{{ selectedReport.source === 'aduan' ? 'Aduan' : 'Laporan' }} sudah diputus{{ selectedReport.ditangani_oleh_nama ? ` oleh ${selectedReport.ditangani_oleh_nama}` : '' }}{{ selectedReport.ditangani_pada ? `, ${formatDate(selectedReport.ditangani_pada)}` : '' }}.</p>
                <p v-if="selectedReport.tindakan_admin" class="mt-1 whitespace-pre-wrap break-words text-ink-2">{{ selectedReport.tindakan_admin }}</p>
              </div>
              <div v-else class="flex flex-col gap-3" role="radiogroup" aria-label="Pilihan tindakan moderasi">
                <label v-for="opt in availableActions" :key="opt.value" :class="['flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/40', decisionAction === opt.value ? 'border-brand bg-mint-tint' : 'border-line bg-white hover:bg-surface-soft']">
                  <input v-model="decisionAction" type="radio" name="decision" :value="opt.value" class="sr-only" />
                  <span aria-hidden="true" :class="['flex h-5 w-5 shrink-0 items-center justify-center rounded-full border', decisionAction === opt.value ? 'border-brand bg-brand' : 'border-line bg-white']"><span v-if="decisionAction === opt.value" class="h-2 w-2 rounded-full bg-white" /></span>
                  <span><span class="block text-sm font-semibold text-ink">{{ opt.label }}</span><span class="block text-sm text-ink-2">{{ opt.desc }}</span></span>
                </label>
              </div>
              <div v-if="!isDecided(selectedReport)" class="flex flex-col gap-1">
                <label for="decision-notes" class="text-sm font-medium text-ink">Catatan Internal <span class="text-danger" aria-hidden="true">*</span><span class="sr-only">(wajib)</span></label>
                <textarea id="decision-notes" v-model="decisionNotes" rows="3" maxlength="500" required :class="[inputClass, 'h-24 resize-y py-3']" placeholder="Tulis alasan keputusan untuk arsip." />
                <div class="flex justify-between text-sm text-ink-2"><span>{{ selectedReport.source === 'aduan' ? 'Tersimpan di catatan admin transaksi dan Log Audit.' : 'Hanya terlihat oleh admin. Masuk ke Log Audit.' }}</span><span>{{ decisionNotes.length }}/500</span></div>
              </div>
              <div v-if="!isDecided(selectedReport) && decisionAction === 'hapus' && confirmDelete" class="rounded-control border border-danger bg-danger-bg p-4 text-sm text-danger" role="alert">
                <p class="font-semibold">Hapus "{{ selectedReport.target_title }}" secara permanen?</p>
                <p class="mt-1">Barang, fotonya, dan datanya di etalase hilang dan tidak bisa dipulihkan. Semua laporan untuk barang ini ikut ditutup, dan pemilik mendapat notifikasi.</p>
              </div>
              <div v-if="!isDecided(selectedReport)" class="flex justify-end gap-3 pt-1">
                <UiButton variant="ghost" @click="resetDecision">Batal</UiButton>
                <UiButton v-if="decisionAction === 'hapus'" variant="danger" :loading="isSubmitting" @click="confirmDelete ? submitDecision() : askDeleteConfirm()">{{ confirmDelete ? 'Ya, hapus permanen' : 'Hapus permanen…' }}</UiButton>
                <UiButton v-else :loading="isSubmitting" :disabled="!decisionAction" @click="submitDecision">Terapkan Tindakan</UiButton>
              </div>
            </section>

            <section v-if="canRestoreContent(selectedReport) || canRestoreAccount(selectedReport)" class="rounded-[20px] border border-line bg-white p-6 sm:p-8">
              <p class="micro-label text-ink-2">Pulihkan</p>
              <p class="mt-2 text-sm text-ink-2">Batalkan tindakan sebelumnya bila ternyata keliru. Pemulihan tercatat di Log Audit.</p>
              <label for="restore-notes" class="mt-4 flex items-center gap-2 text-sm font-medium text-ink">Alasan pemulihan <span class="micro-label text-ink-3">Wajib</span></label>
              <textarea id="restore-notes" v-model="restoreNotes" rows="2" maxlength="500" :class="[inputClass, 'mt-1.5 min-h-[64px] py-3']" placeholder="Contoh: pemilik sudah memperbaiki deskripsi barang." />
              <div class="mt-4 flex flex-wrap justify-end gap-3">
                <UiButton v-if="canRestoreContent(selectedReport)" variant="secondary" :loading="isSubmitting" @click="submitRestore('konten')"><template #icon><UiIcon name="eye" :size="16" /></template>Tampilkan lagi konten</UiButton>
                <UiButton v-if="canRestoreAccount(selectedReport)" variant="secondary" :loading="isSubmitting" @click="submitRestore('akun')"><template #icon><UiIcon name="check-circle" :size="16" /></template>Pulihkan akun pemilik</UiButton>
              </div>
            </section>
          </div>
          <div v-else class="rounded-[20px] border border-line bg-white px-6 py-16 text-center lg:col-span-7">
            <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="flag" :size="22" /></span>
            <p class="mt-4 font-semibold text-ink">Pilih laporan dari antrean</p>
            <p class="mt-1 text-sm text-ink-2">Detail laporan, bukti privat, dan pilihan tindakan tampil di sini.</p>
          </div>
        </div>
        <div v-else class="mt-6">
          <p v-if="networkError" role="alert" class="mb-4 rounded-control bg-danger-bg px-4 py-3 text-sm text-danger">{{ networkError }}</p>
          <NetworkModerationView :focus-target-id="networkFocusId" @changed="reloadData" />
        </div>
      </template>

      <!-- PENGGUNA -->
      <AdminUsersView
        v-else-if="activeTab === 'pengguna'"
        :users="users"
        :loading="usersLoading"
        :error="usersError"
        :truncated="usersTruncated"
        :submitting="isSubmitting"
        :admin-id="currentUser?.id || ''"
        :load-detail="loadUserDetail"
        :set-status="setAccountStatus"
        :format-action="auditActionText"
        :format-note="auditNote"
        @inspect-report="inspectReport"
      />

      <!-- LOG AUDIT -->
      <template v-else>
        <header class="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 class="text-[32px] font-semibold leading-10 text-ink lg:text-[40px] lg:leading-[48px]">Rekam jejak tindakan admin</h1>
            <p class="mt-2 max-w-[560px] text-base text-ink-2">Setiap tindakan tercatat permanen dan tidak bisa diubah. Ekspor untuk arsip atau pemeriksaan.</p>
          </div>
          <div class="relative">
            <UiButton variant="secondary" @click="exportOpen = !exportOpen"><template #icon><UiIcon name="download" :size="16" /></template>Ekspor<UiIcon name="chevron-down" :size="14" :class="exportOpen ? 'rotate-180' : ''" /></UiButton>
            <div v-if="exportOpen" class="absolute right-0 z-10 mt-2 w-64 rounded-card border border-line bg-white p-1 shadow-overlay">
              <button type="button" class="flex w-full items-start gap-3 rounded-control px-3 py-2.5 text-left hover:bg-surface-soft" @click="exportOpen = false; exportAuditCsv()"><UiIcon name="file-text" :size="18" class="mt-0.5 shrink-0 text-brand" /><span><span class="block text-sm font-semibold text-ink">Ekspor CSV</span><span class="block text-xs text-ink-2">Untuk diolah di spreadsheet</span></span></button>
              <button type="button" class="flex w-full items-start gap-3 rounded-control px-3 py-2.5 text-left hover:bg-surface-soft" @click="exportOpen = false; printAuditPdf()"><UiIcon name="file-text" :size="18" class="mt-0.5 shrink-0 text-brand" /><span><span class="block text-sm font-semibold text-ink">Ekspor PDF</span><span class="block text-xs text-ink-2">Untuk arsip atau dicetak</span></span></button>
            </div>
          </div>
        </header>
        <div class="mt-8 grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_220px] lg:grid-cols-[minmax(0,1fr)_276px_276px]">
          <div class="relative">
            <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input v-model="auditSearch" type="search" placeholder="Cari admin, target, atau catatan" aria-label="Cari log audit" :class="[inputClass, 'pl-9']" />
          </div>
          <div class="relative"><svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg><select v-model="auditRange" aria-label="Rentang waktu" :class="[inputClass, 'pl-9 font-medium']"><option value="7d">7 hari terakhir</option><option value="30d">30 hari terakhir</option><option value="all">Semua waktu</option></select></div>
          <select v-model="auditActionFilter" aria-label="Jenis tindakan" :class="[inputClass, 'font-medium']"><option value="all">Semua tindakan</option><option v-for="act in uniqueAuditActions" :key="act" :value="act">{{ actionLabel(act) }}</option></select>
        </div>
        <section class="admin-print-area mt-6 overflow-x-auto rounded-[20px] border border-line bg-white">
          <div class="hidden px-6 pt-6 print:block">
            <p class="text-lg font-semibold text-ink">Log Audit Admin TemuUsaha</p>
            <p class="text-sm text-ink-2">{{ printRangeLabel }} · dicetak {{ formatDate(new Date().toISOString()) }} oleh {{ currentUser?.nama_tampilan || 'Admin' }}</p>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-6 py-4">
            <p class="flex items-center gap-2 whitespace-nowrap"><span class="micro-label text-ink-3">Riwayat tindakan</span><span class="text-sm text-ink-2">{{ filteredAuditLogs.length }} tindakan</span></p>
            <span class="flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="lock" :size="14" />Tidak bisa diubah atau dihapus</span>
          </div>
          <table class="w-full min-w-[900px] text-left text-sm">
            <thead class="bg-surface-soft"><tr class="micro-label text-ink-3"><th class="px-6 py-3 font-medium">Waktu</th><th class="px-4 py-3 font-medium">Admin</th><th class="px-4 py-3 font-medium">Tindakan</th><th class="px-4 py-3 font-medium">Target</th><th class="px-4 py-3 font-medium">Catatan</th><th class="px-6 py-3 text-right font-medium">ID</th></tr></thead>
            <tbody>
              <tr v-for="log in visibleAuditLogs" :key="log.id" class="border-t border-line align-top">
                <td class="whitespace-nowrap px-6 py-4 text-ink"><p class="font-medium">{{ dayLabel(log.waktu) }}</p><p class="text-ink-2">{{ timeLabel(log.waktu) }}</p></td>
                <td class="px-4 py-4 text-ink">{{ log.admin_nama }}</td>
                <td class="px-4 py-4"><span class="inline-flex h-7 items-center whitespace-nowrap rounded-full border border-line bg-surface-soft px-3 text-sm text-ink">{{ auditActionText(log) }}</span></td>
                <td class="px-4 py-4"><p class="font-semibold text-ink">{{ log.target_nama }}</p><p class="text-ink-2">{{ typeLabel(log.target_jenis) }}</p></td>
                <td class="max-w-[260px] truncate px-4 py-4 text-ink-2" :title="auditNote(log)">{{ auditNote(log) || '-' }}</td>
                <td class="whitespace-nowrap px-6 py-4 text-right text-ink-2" :title="log.id">{{ auditCode(log.id) }}</td>
              </tr>
              <tr v-if="!visibleAuditLogs.length"><td colspan="6" class="px-6 py-10 text-center text-ink-3">Belum ada tindakan pada rentang ini.</td></tr>
            </tbody>
          </table>
          <div v-if="filteredAuditLogs.length" class="admin-no-print flex items-center justify-between border-t border-line bg-surface-soft px-6 py-3 text-sm">
            <span class="text-ink-2">Menampilkan {{ visibleAuditLogs.length }} dari {{ filteredAuditLogs.length }}{{ hasMoreAudits ? "+" : "" }} tindakan</span>
            <button v-if="visibleAuditLogs.length < filteredAuditLogs.length" type="button" class="inline-flex items-center gap-1 font-medium text-brand hover:underline" @click="auditLimit += 15">Muat lebih banyak<UiIcon name="chevron-down" :size="14" /></button>
            <button v-else-if="hasMoreAudits" type="button" class="inline-flex items-center gap-1 font-medium text-brand hover:underline disabled:opacity-50" :disabled="isLoading" @click="loadOlder('audit')">{{ isLoading ? 'Memuat…' : 'Muat catatan lama' }}<UiIcon name="chevron-down" :size="14" /></button>
          </div>
        </section>
      </template>
    </template>
    <div v-if="lightboxUrl" class="admin-no-print fixed inset-0 z-[70] flex items-center justify-center bg-ink/80 p-6" role="dialog" aria-label="Pratinjau bukti" @click.self="lightboxUrl = ''">
      <img :src="lightboxUrl" alt="Pratinjau bukti" class="max-h-[85vh] max-w-full rounded-card object-contain" />
      <button type="button" class="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink" aria-label="Tutup pratinjau" @click="lightboxUrl = ''"><UiIcon name="x" :size="18" /></button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { supabase } from '../../lib/supabase';
import { useWasteApp } from '../../composables/useWasteApp';
import {
  useAdminPanel,
  actionsForKind,
  ACTION_TITLES,
  DISPUTE_TITLES,
  type AdminReportRow,
  type DisputeOutcome,
  type ModerationActionChoice
} from '../../composables/useAdminPanel';
import NetworkModerationView from './NetworkModerationView.vue';
import AdminUsersView from './AdminUsersView.vue';
import { showToast } from '../../composables/useToast';
import { mapSafeErrorMessage } from '../../lib/safeError';
import { useAdminNav } from '../../composables/useAdminNav';
import { defineComponent, h, type PropType } from 'vue';
import UiButton from '../ui/UiButton.vue';
import UiIcon from '../ui/UiIcon.vue';
import UiTabs from '../ui/UiTabs.vue';
import { inputClass } from '../ui/inputClass';

const emit = defineEmits<{
  (event: 'navigate-home'): void;
  (event: 'navigate-login'): void;
}>();

const { currentUser, isAdmin } = useWasteApp();
const {
  isLoading,
  isSubmitting,
  reports,
  auditLogs,
  summary,
  networkError,
  disputeError,
  hasMoreReports,
  hasMoreAudits,
  loadOlderHistory,
  loadDashboardData,
  getSignedEvidenceUrl,
  getSignedEvidenceUrls,
  markReportInReview,
  applyReportDecision,
  restoreTarget,
  resolveDispute,
  users,
  usersLoading,
  usersError,
  usersTruncated,
  loadUsers,
  loadUserDetail,
  setAccountStatus
} = useAdminPanel();

const { adminTab: activeTab, adminPendingCount } = useAdminNav();
// Daftar pengguna dimuat saat tab Pengguna dibuka (dan dimuat ulang tiap kali dibuka lagi).
watch([activeTab, isAdmin], ([tab, ok]) => { if (tab === 'pengguna' && ok) void loadUsers(); }, { immediate: true });
const exportOpen = ref(false);

function loadOlder(kind: 'laporan' | 'audit') {
  return loadOlderHistory(kind).catch((err) => {
    showToast(mapSafeErrorMessage(err, 'Gagal memuat data lama.'), 'error');
  });
}

function reloadData() {
  if (activeTab.value === 'pengguna') void loadUsers();
  return loadDashboardData().catch((err) => {
    showToast(mapSafeErrorMessage(err, 'Gagal memuat data Panel Admin.'), 'error');
  });
}

// Guard akses. Saat /admin dibuka langsung atau di-refresh, profil admin belum termuat
// sehingga isAdmin sempat false. Tunggu sesi Supabase dibaca dulu sebelum menolak akses.
const checkingAccess = ref(true);
let accessGranted = false;
let accessDenied = false;
let accessTimer: ReturnType<typeof setTimeout> | null = null;

function denyAccess() {
  if (accessDenied) return;
  accessDenied = true;
  checkingAccess.value = false;
  showToast('Akses ditolak. Halaman ini khusus Admin.', 'error');
  emit('navigate-home');
}

async function resolveAccess() {
  if (isAdmin.value) {
    checkingAccess.value = false;
    if (accessTimer) clearTimeout(accessTimer);
    if (!accessGranted) {
      accessGranted = true;
      void reloadData();
    }
    return;
  }
  if (accessGranted) {
    // Sesi admin berakhir (logout) saat panel terbuka.
    accessGranted = false;
    denyAccess();
    return;
  }
  let hasSession = false;
  try {
    hasSession = !!(await supabase?.auth.getSession())?.data.session;
  } catch {
    hasSession = false;
  }
  if (isAdmin.value) return resolveAccess();
  if (hasSession && !currentUser.value) {
    // Profil masih dimuat. Beri batas waktu agar tidak menunggu selamanya.
    if (!accessTimer) accessTimer = setTimeout(() => { if (!isAdmin.value) denyAccess(); }, 10000);
    return;
  }
  denyAccess();
}

watch([isAdmin, () => currentUser.value?.id], () => { void resolveAccess(); }, { immediate: true });

// Pembaruan otomatis: muat ulang tiap 60 detik saat tab terlihat, dan saat admin kembali ke tab.
const AUTO_REFRESH_MS = 60000;
const lastSyncedAt = ref<Date | null>(null);
let autoRefreshTimer: ReturnType<typeof setInterval> | null = null;
function silentRefresh() {
  if (!accessGranted || isLoading.value || isSubmitting.value || document.visibilityState !== 'visible') return;
  void reloadData();
}
function handleVisibility() {
  if (document.visibilityState === 'visible' && lastSyncedAt.value && Date.now() - lastSyncedAt.value.getTime() > 15000) silentRefresh();
}
autoRefreshTimer = setInterval(silentRefresh, AUTO_REFRESH_MS);
document.addEventListener('visibilitychange', handleVisibility);
watch(isLoading, (loading, wasLoading) => { if (wasLoading && !loading) lastSyncedAt.value = new Date(); });

onBeforeUnmount(() => {
  if (accessTimer) clearTimeout(accessTimer);
  if (autoRefreshTimer) clearInterval(autoRefreshTimer);
  document.removeEventListener('visibilitychange', handleVisibility);
});

// Tab 1 State
const dashboardSearch = ref('');
const dashboardTypeFilter = ref('all');
const dashboardLimit = ref(10);

const reportTypeFilters = [
  { value: 'all', label: 'Semua' },
  { value: 'barang', label: 'Barang' },
  { value: 'toko', label: 'Toko' },
  { value: 'transaksi', label: 'Transaksi' },
  { value: 'komunitas', label: 'Komunitas' }
];

function matchesTypeFilter(rep: AdminReportRow, filter: string) {
  if (filter === 'all') return true;
  if (filter === 'barang') return rep.target_kind === 'product' || rep.target_kind === 'listing';
  if (filter === 'toko') return rep.target_kind === 'profile';
  if (filter === 'transaksi') return rep.target_kind === 'deal';
  if (filter === 'komunitas') return rep.source === 'jejaring';
  return true;
}

const isOpen = (r: AdminReportRow) => r.status === 'menunggu' || r.status === 'ditinjau';
/** Semua laporan yang belum diputus, dari laporan konten maupun jejaring. */
const waitingReports = computed(() => reports.value.filter(isOpen));
const contentQueue = computed(() => reports.value.filter((r) => r.source === 'konten' && isOpen(r)));
const networkOpenCount = computed(() => reports.value.filter((r) => r.source === 'jejaring' && isOpen(r)).length);
const disputeQueue = computed(() => reports.value.filter((r) => r.source === 'aduan' && isOpen(r)));
const decidedDisputes = computed(() => reports.value.filter((r) => r.source === 'aduan' && !isOpen(r)));

const laporanView = ref<'konten' | 'jejaring' | 'aduan'>('konten');
const activeQueue = computed(() => (laporanView.value === 'aduan' ? disputeQueue.value : contentQueue.value));
const networkFocusId = ref('');
const laporanViewTabs = computed(() => [
  { value: 'konten', label: 'Barang & toko', count: contentQueue.value.length },
  { value: 'aduan', label: 'Aduan transaksi', count: disputeQueue.value.length },
  { value: 'jejaring', label: 'Jejaring komunitas', count: networkOpenCount.value }
]);

// Pindah sub-tab: tutup detail yang bukan milik sub-tab itu.
watch(laporanView, (view) => {
  const rep = selectedReport.value;
  if (rep && (view === 'jejaring' || (view === 'aduan') !== (rep.source === 'aduan'))) selectedReport.value = null;
});

const filteredDashboardReports = computed(() => {
  const q = dashboardSearch.value.toLowerCase();
  return reports.value.filter((r) => {
    const matchType = matchesTypeFilter(r, dashboardTypeFilter.value);
    const matchQuery =
      !q ||
      r.target_title.toLowerCase().includes(q) ||
      r.owner_name.toLowerCase().includes(q) ||
      r.alasan.toLowerCase().includes(q) ||
      r.keterangan.toLowerCase().includes(q) ||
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
const decisionAction = ref<ModerationActionChoice | DisputeOutcome | ''>('abaikan');
const decisionNotes = ref('');

const restoreNotes = ref('');
const evidencePreviews = ref<string[]>([]);
const loadingPreviews = ref(false);
const lightboxUrl = ref('');

// Pratinjau bukti: tautan bertanda tangan 5 menit dibuat saat laporan dipilih.
watch(
  () => selectedReport.value?.id,
  async (id) => {
    evidencePreviews.value = [];
    const rep = selectedReport.value;
    if (!id || !rep || !rep.foto_bukti_list.length) return;
    loadingPreviews.value = true;
    try {
      const urls = await getSignedEvidenceUrls(rep.foto_bukti_list);
      if (selectedReport.value?.id === id) evidencePreviews.value = urls;
    } finally {
      loadingPreviews.value = false;
    }
  }
);

const ACTION_DESCRIPTIONS: Record<ModerationActionChoice, string> = {
  abaikan: 'Konten tidak melanggar aturan.',
  peringatkan: 'Status akun pemilik jadi Peringatan, tokonya tidak tampil di Katalog.',
  sembunyikan: 'Konten tidak tampil di Katalog. Bisa ditampilkan lagi dari bagian Pulihkan.',
  hapus: 'Barang dihapus dari etalase untuk selamanya. Tidak bisa dipulihkan.',
  tangguhkan: 'Akun pemilik ditangguhkan, semua postingannya disembunyikan.',
  blokir: 'Akun pemilik diblokir permanen, semua postingannya disembunyikan.',
  tandai_selesai: 'Masalah sudah ditangani di luar aplikasi, misalnya lewat chat dengan kedua pihak.'
};

const availableActions = computed<Array<{ value: ModerationActionChoice | DisputeOutcome; label: string; desc: string }>>(() => {
  const rep = selectedReport.value;
  if (rep?.source === 'aduan') {
    const qty = rep.deal ? rep.deal.jumlah_diminta.toLocaleString('id-ID') : '';
    return [
      { value: 'selesai', label: DISPUTE_TITLES.selesai, desc: `Barang dianggap sudah diterima. Stok pemasok berkurang ${qty}, kedua pihak diberi tahu.` },
      { value: 'batal', label: DISPUTE_TITLES.batal, desc: 'Transaksi dibatalkan, stok tidak berubah, kedua pihak diberi tahu.' }
    ];
  }
  return actionsForKind(rep?.target_kind || 'lainnya').map((value) => ({
    value,
    label: ACTION_TITLES[value],
    desc: ACTION_DESCRIPTIONS[value]
  }));
});

function isDecided(rep: AdminReportRow) {
  return rep.status === 'selesai' || rep.status === 'diabaikan';
}

function canRestoreContent(rep: AdminReportRow) {
  return (rep.target_kind === 'product' || rep.target_kind === 'listing') && rep.target_status === 'disembunyikan';
}

function canRestoreAccount(rep: AdminReportRow) {
  return !!rep.owner_id && !!rep.owner_status && rep.owner_status !== 'aktif';
}

function openReportsTab() {
  activeTab.value = 'laporan';
  laporanView.value = 'konten';
  if (!selectedReport.value && contentQueue.value.length > 0) {
    selectReport(contentQueue.value[0]);
  }
}

function inspectReport(rep: AdminReportRow) {
  activeTab.value = 'laporan';
  if (rep.source === 'jejaring') {
    laporanView.value = 'jejaring';
    networkFocusId.value = rep.target_id;
    return;
  }
  laporanView.value = rep.source === 'aduan' ? 'aduan' : 'konten';
  void nextTick(() => selectReport(rep));
}

function selectReport(rep: AdminReportRow) {
  selectedReport.value = rep;
  resetDecision();
  restoreNotes.value = '';
  void markReportInReview(rep);
}

const confirmDelete = ref(false);
watch(decisionAction, () => { confirmDelete.value = false; });
function askDeleteConfirm() {
  if (decisionNotes.value.trim().length < 5) {
    showToast('Tulis alasan penghapusan minimal 5 karakter.', 'error');
    return;
  }
  confirmDelete.value = true;
}

function resetDecision() {
  confirmDelete.value = false;
  // Aduan transaksi tidak punya pilihan bawaan: admin harus memilih sendiri.
  decisionAction.value = selectedReport.value?.source === 'aduan' ? '' : 'abaikan';
  decisionNotes.value = '';
}

// Setelah data dimuat ulang, arahkan detail ke baris terbaru laporan yang sama.
watch(reports, (rows) => {
  if (selectedReport.value) {
    selectedReport.value = rows.find((r) => r.id === selectedReport.value?.id) || null;
  }
});

/** Nama berkas bukti seperti di Figma ("bukti-1.png"), dari path storage. */
function evidenceFileName(path: string, index: number) {
  const ext = (path.split('?')[0].split('.').pop() || 'jpg').toLowerCase();
  return `bukti-${index + 1}.${ext.length <= 4 ? ext : 'jpg'}`;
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
  if (!decisionAction.value) {
    showToast('Pilih tindakan dulu.', 'error');
    return;
  }
  if (!decisionNotes.value.trim()) {
    showToast('Catatan internal wajib diisi.', 'error');
    return;
  }
  const isDispute = selectedReport.value.source === 'aduan';
  try {
    if (isDispute) {
      await resolveDispute({
        adminId: currentUser.value.id,
        report: selectedReport.value,
        outcome: decisionAction.value as DisputeOutcome,
        notes: decisionNotes.value
      });
      showToast(decisionAction.value === 'selesai' ? 'Transaksi diselesaikan. Kedua pihak mendapat notifikasi.' : 'Transaksi dibatalkan. Kedua pihak mendapat notifikasi.', 'success');
    } else {
      await applyReportDecision({
        adminId: currentUser.value.id,
        report: selectedReport.value,
        action: decisionAction.value as ModerationActionChoice,
        notes: decisionNotes.value
      });
      showToast(decisionAction.value === 'hapus' ? 'Barang dihapus permanen. Laporannya ditutup dan pemilik diberi tahu.' : 'Tindakan moderasi berhasil diterapkan dan dicatat ke Log Audit.', 'success');
    }
    const next = (isDispute ? disputeQueue.value : contentQueue.value)[0];
    if (next) selectReport(next);
    else selectedReport.value = null;
    resetDecision();
  } catch (err) {
    showToast(mapSafeErrorMessage(err, 'Gagal menerapkan tindakan moderasi.'), 'error');
  }
}

async function submitRestore(what: 'konten' | 'akun') {
  if (!selectedReport.value || !currentUser.value?.id) return;
  if (restoreNotes.value.trim().length < 5) {
    showToast('Tulis alasan pemulihan minimal 5 karakter.', 'error');
    return;
  }
  try {
    const result = await restoreTarget({ adminId: currentUser.value.id, report: selectedReport.value, what, notes: restoreNotes.value });
    restoreNotes.value = '';
    if (what === 'konten') showToast('Konten tampil lagi di Katalog.', 'success');
    else {
      const posts = result.restoredPosts ? ` ${result.restoredPosts} postingan tampil lagi.` : '';
      const skipped = result.skippedPosts ? ` ${result.skippedPosts} postingan dilewati karena batas 10 postingan aktif.` : '';
      showToast(`Akun pemilik sudah dipulihkan.${posts}${skipped}`, 'success');
    }
  } catch (err) {
    showToast(mapSafeErrorMessage(err, 'Pemulihan gagal.'), 'error');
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
      log.target_nama.toLowerCase().includes(q) ||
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
    sanitizeCsvCell(auditActionText(l)),
    sanitizeCsvCell(`${l.target_nama} (${l.target_type}:${l.target_id})`),
    sanitizeCsvCell(auditNote(l)),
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

const printRangeLabel = computed(() => {
  const range = auditRange.value === '7d' ? '7 hari terakhir' : auditRange.value === '30d' ? '30 hari terakhir' : 'Semua waktu';
  const action = auditActionFilter.value === 'all' ? 'semua tindakan' : actionLabel(auditActionFilter.value);
  return `${range}, ${action}, ${filteredAuditLogs.value.length} tindakan`;
});

/** Cetak hanya tabel Log Audit (semua baris hasil filter), tanpa navbar dan tombol. */
async function printAuditPdf() {
  const previousLimit = auditLimit.value;
  auditLimit.value = Math.max(previousLimit, filteredAuditLogs.value.length);
  await nextTick();
  const cleanup = () => {
    document.body.classList.remove('admin-print-audit');
    auditLimit.value = previousLimit;
    window.removeEventListener('afterprint', cleanup);
  };
  document.body.classList.add('admin-print-audit');
  window.addEventListener('afterprint', cleanup);
  window.print();
}

function formatTargetType(type: string) {
  return type.replace(/_/g, ' ');
}

const CONTENT_STATUS_LABELS: Record<string, string> = { aktif: 'Tampil', disembunyikan: 'Disembunyikan', habis: 'Habis', kedaluwarsa: 'Kedaluwarsa', berjalan: 'Berjalan', menunggu_otomatis: 'Menunggu konfirmasi', selesai: 'Selesai', dalam_aduan: 'Dalam aduan', batal: 'Batal' };
function contentStatusLabel(status: string) {
  return CONTENT_STATUS_LABELS[status] || status;
}
const ACCOUNT_STATUS_LABELS: Record<string, string> = { aktif: 'aktif', peringatan: 'diberi peringatan', ditangguhkan: 'ditangguhkan', diblokir: 'diblokir' };
function accountStatusLabel(status: string) {
  return ACCOUNT_STATUS_LABELS[status] || status;
}

function rowSubtitle(rep: AdminReportRow) {
  if (rep.source === 'jejaring') return `Pelapor: ${rep.reporter_name}`;
  if (rep.source === 'aduan') return `Pengadu: ${rep.reporter_name} · Pemasok: ${rep.deal?.pemasok_name || rep.owner_name}`;
  if (rep.owner_name && rep.target_kind !== 'profile') return `${rep.target_kind === 'deal' ? 'Pemasok' : 'Toko'}: ${rep.owner_name} · Pelapor: ${rep.reporter_name}`;
  return `Pelapor: ${rep.reporter_name}`;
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

/** Barang dan postingan tidak punya URL sendiri, jadi tautan mengarah ke toko pemiliknya. */
function buildTargetUrl(rep: AdminReportRow): string | null {
  if (rep.source !== 'konten' || rep.target_kind === 'deal') return null;
  if (rep.owner_slug) return `/toko/${encodeURIComponent(rep.owner_slug)}`;
  return null;
}

watch(() => waitingReports.value.length, (count) => { adminPendingCount.value = count; }, { immediate: true });
const todayLabel = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const metrics = computed(() => [
  { label: 'Pengguna', value: summary.value.pengguna },
  { label: 'Komunitas aktif', value: summary.value.komunitasAktif },
  { label: 'Item katalog', value: summary.value.itemKatalog },
  { label: 'Toko aktif', value: summary.value.tokoAktif }
]);
const waitingBreakdown = computed(() => {
  if (!waitingReports.value.length) return 'Tidak ada laporan yang menunggu. Antrean bersih.';
  const counts = new Map<string, number>();
  waitingReports.value.forEach((r) => counts.set(typeLabel(r.target_type).toLowerCase(), (counts.get(typeLabel(r.target_type).toLowerCase()) || 0) + 1));
  const parts = Array.from(counts.entries()).map(([type, n]) => `${n} ${type}`);
  const oldest = waitingReports.value.reduce((min, r) => (r.dibuat_pada < min ? r.dibuat_pada : min), waitingReports.value[0].dibuat_pada);
  return `${parts.join(', ')}. Tertua ${relative(oldest)}`;
});

const TYPE_LABELS: Record<string, string> = { barang: 'Barang', product: 'Barang', listing: 'Barang', toko: 'Toko', profile: 'Toko', komunitas: 'Komunitas', community: 'Komunitas', deal: 'Transaksi', permintaan_beli: 'Permintaan Beli', purchase_request: 'Permintaan Beli', group_buy: 'Pesanan Bersama', group_pickup: 'Kloter', report: 'Laporan', pengguna: 'Pengguna' };
function typeLabel(type: string) {
  return TYPE_LABELS[type.toLowerCase()] || formatTargetType(type).replace(/^./, (c) => c.toUpperCase());
}
const ACTION_LABELS: Record<string, string> = {
  putusan_laporan_abaikan: 'Abaikan laporan',
  putusan_laporan_peringatkan: 'Peringatkan penjual',
  putusan_laporan_sembunyikan_konten: 'Sembunyikan konten',
  putusan_laporan_tangguhkan_akun: 'Tangguhkan akun',
  putusan_laporan_selesai: 'Laporan diputus',
  putusan_laporan_diabaikan: 'Laporan diabaikan',
  sanksi_akun_peringatan: 'Peringatkan akun',
  sanksi_akun_ditangguhkan: 'Tangguhkan akun',
  sanksi_akun_diblokir: 'Blokir akun',
  sanksi_akun_aktif: 'Pulihkan akun',
  pulihkan_postingan_akun: 'Tampilkan lagi postingan akun',
  putusan_aduan_selesai: 'Selesaikan transaksi',
  putusan_aduan_batal: 'Batalkan transaksi',
  moderasi_produk_etalase: 'Sembunyikan barang',
  pulihkan_produk_etalase: 'Tampilkan lagi barang',
  hapus_produk_etalase: 'Hapus barang',
  pulihkan_listing: 'Tampilkan lagi postingan',
  sembunyikan_listing: 'Sembunyikan postingan',
  batal_kloter_patungan: 'Batalkan kloter',
  network_hide: 'Sembunyikan (jejaring)',
  network_restore: 'Pulihkan (jejaring)',
  network_cancel: 'Batalkan pesanan bersama',
  network_resolved: 'Selesaikan laporan jejaring',
  network_dismissed: 'Tolak laporan jejaring'
};
function actionLabel(action: string) {
  return ACTION_LABELS[action] || formatTargetType(action).replace(/^./, (c) => c.toUpperCase());
}
/**
 * Putusan laporan dicatat trigger DB sebagai putusan_laporan_selesai/diabaikan dengan alasan
 * "Sembunyikan konten: catatan". Tampilkan judul tindakannya sebagai label (seperti Figma)
 * dan catatan tanpa awalan itu.
 */
type AuditLike = { aksi: string; alasan: string };
function splitDecision(log: AuditLike): { title: string; note: string } | null {
  if (!log.aksi.startsWith('putusan_laporan_')) return null;
  const title = Object.values(ACTION_TITLES).find((t) => log.alasan.startsWith(`${t}:`));
  return title ? { title, note: log.alasan.slice(title.length + 1).trim() } : null;
}
function auditActionText(log: AuditLike) {
  return splitDecision(log)?.title || actionLabel(log.aksi);
}
function auditNote(log: AuditLike) {
  return splitDecision(log)?.note ?? log.alasan;
}
function reportCode(rep: AdminReportRow) {
  return `${rep.source === 'aduan' ? 'AD' : 'LP'}-${new Date(rep.dibuat_pada).getFullYear()}-${rep.id.replace(/-/g, '').slice(0, 4).toUpperCase()}`;
}
function auditCode(id: string) {
  return `AUD-${id.replace(/-/g, '').slice(0, 4).toUpperCase()}`;
}
function relative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return 'baru saja';
  if (hours < 24) return `${hours} jam lalu`;
  if (hours < 48) return 'Kemarin';
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days} hari lalu` : new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}
function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

const StatusChip = defineComponent({
  props: { status: { type: String as PropType<AdminReportRow['status']>, required: true } },
  setup(p) {
    return () => {
      if (p.status === 'selesai') return h('span', { class: 'inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full bg-brand px-3 text-sm font-semibold text-white' }, [h(UiIcon, { name: 'check', size: 16 }), 'Selesai']);
      if (p.status === 'diabaikan') return h('span', { class: 'inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border border-line bg-surface-soft px-3 text-sm font-medium text-ink-2' }, [h(UiIcon, { name: 'x', size: 16 }), 'Diabaikan']);
      if (p.status === 'ditinjau') return h('span', { class: 'inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border border-mint bg-mint-tint px-3 text-sm font-medium text-brand' }, [h(UiIcon, { name: 'eye', size: 16 }), 'Ditinjau']);
      return h('span', { class: 'inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border border-line bg-surface-soft px-3 text-sm font-medium text-ink-2' }, [h(UiIcon, { name: 'clock', size: 16 }), 'Menunggu']);
    };
  }
});
</script>

<style>
/* Gaya cetak Log Audit: hanya area tabel yang tercetak, tabel tidak terpotong. */
@media print {
  body.admin-print-audit * { visibility: hidden !important; }
  body.admin-print-audit .admin-print-area,
  body.admin-print-audit .admin-print-area * { visibility: visible !important; }
  body.admin-print-audit .admin-print-area { position: absolute; inset: 0 auto auto 0; width: 100%; margin: 0; border: 0; overflow: visible; }
  body.admin-print-audit .admin-print-area table { min-width: 0 !important; font-size: 9pt; }
  body.admin-print-audit .admin-print-area td,
  body.admin-print-audit .admin-print-area th { padding: 6px 8px !important; }
  body.admin-print-audit .admin-print-area td.truncate { white-space: normal; overflow: visible; max-width: none; }
  body.admin-print-audit .admin-print-area tr { break-inside: avoid; }
  body.admin-print-audit .admin-no-print { display: none !important; }
}
</style>
