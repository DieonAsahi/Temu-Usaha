<template>
  <!-- Panel Admin sesuai Figma DESAIN FIKS: Dasbor 8:12495, Tinjau Laporan 8:12791, Log Audit 8:13058 -->
  <div class="pb-16">
    <div v-if="!isAdmin" class="mx-auto my-12 max-w-md rounded-card border border-line bg-white p-8 text-center">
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
          <span v-else class="font-medium text-ink">{{ activeTab === 'dasbor' ? 'Dasbor' : activeTab === 'laporan' ? 'Laporan' : 'Log Audit' }}</span>
        </nav>
        <span class="flex items-center gap-1.5 text-ink-2"><UiIcon name="shield" :size="14" />Sesi admin aktif</span>
      </div>

      <!-- DASBOR -->
      <template v-if="activeTab === 'dasbor'">
        <header class="mt-6">
          <h1 class="text-[32px] font-semibold leading-10 text-ink lg:text-[40px] lg:leading-[48px]">Jaga komunitas tetap aman</h1>
          <p class="mt-2 max-w-[560px] text-base text-ink-2">Pantau laporan, tinjau konten yang ditandai, dan pastikan UMKM bertransaksi dengan tenang.</p>
        </header>
        <div class="mt-8 grid gap-6 lg:grid-cols-12">
          <section class="flex flex-col rounded-card bg-brand p-8 text-white lg:col-span-5">
            <p class="micro-label text-white/80">Laporan menunggu tinjauan</p>
            <p class="mt-3 text-[40px] font-semibold leading-[48px]">{{ waitingReports.length }}</p>
            <p class="mt-3 text-sm text-white/90">{{ waitingBreakdown }}</p>
            <button type="button" class="mt-auto inline-flex items-center gap-1.5 pt-8 text-sm font-semibold hover:underline" @click="openReportsTab">Buka antrean laporan<UiIcon name="arrow-right" :size="14" /></button>
          </section>
          <section class="rounded-card border border-line bg-white p-8 lg:col-span-7">
            <div class="flex items-center justify-between"><p class="micro-label text-ink-3">Ringkasan platform</p><span class="text-sm text-ink-2">per {{ todayLabel }}</span></div>
            <dl class="mt-6 grid grid-cols-2 gap-y-6 sm:grid-cols-4 sm:divide-x sm:divide-line">
              <div v-for="(metric, index) in metrics" :key="metric.label" :class="index ? 'sm:pl-4' : ''"><dt class="micro-label text-ink-3">{{ metric.label }}</dt><dd class="mt-2 text-[28px] font-semibold leading-9 text-ink">{{ metric.value.toLocaleString('id-ID') }}</dd></div>
            </dl>
            <p class="mt-6 flex items-center gap-2 border-t border-line pt-5 text-sm text-ink-2"><UiIcon name="shield" :size="16" class="text-brand" />{{ summary.tindakan30Hari }} tindakan admin dalam 30 hari terakhir, semuanya tercatat di Log Audit.</p>
          </section>
        </div>

        <section class="mt-16">
          <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <h2 class="text-[28px] font-semibold leading-9 text-ink">Konten yang perlu ditinjau</h2>
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div class="relative sm:w-[204px]">
                <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
                <input v-model="dashboardSearch" type="search" placeholder="Cari konten atau toko" aria-label="Cari konten atau toko" :class="[inputClass, 'pl-9']" />
              </div>
              <UiTabs v-model="dashboardTypeFilter" :tabs="reportTypeFilters" />
            </div>
          </div>
          <div class="mt-6 overflow-x-auto rounded-card border border-line bg-white">
            <table class="w-full min-w-[820px] text-left text-sm">
              <thead class="bg-surface-soft"><tr class="micro-label text-ink-3"><th class="px-6 py-3 font-medium">Konten</th><th class="px-4 py-3 font-medium">Jenis</th><th class="px-4 py-3 font-medium">Alasan laporan</th><th class="px-4 py-3 font-medium">Masuk</th><th class="px-4 py-3 font-medium">Status</th><th class="px-6 py-3" /></tr></thead>
              <tbody>
                <tr v-for="rep in visibleDashboardReports" :key="rep.id" class="border-t border-line">
                  <td class="px-6 py-4"><p class="font-semibold text-ink">{{ rep.target_title }}</p><p class="text-ink-2">Pelapor: {{ rep.reporter_name }}</p></td>
                  <td class="px-4 py-4"><span class="rounded-full border border-line px-3 py-1 text-ink">{{ typeLabel(rep.target_type) }}</span></td>
                  <td class="px-4 py-4 text-ink-2">{{ rep.alasan }}</td>
                  <td class="px-4 py-4 text-ink-2">{{ relative(rep.dibuat_pada) }}</td>
                  <td class="px-4 py-4"><StatusChip :status="rep.status" /></td>
                  <td class="px-6 py-4 text-right"><UiButton size="sm" variant="secondary" @click="inspectReport(rep)">Tinjau<UiIcon name="arrow-up-right" :size="14" /></UiButton></td>
                </tr>
                <tr v-if="!visibleDashboardReports.length"><td colspan="6" class="px-6 py-10 text-center text-ink-3">{{ isLoading ? 'Memuat laporan…' : 'Belum ada laporan yang cocok.' }}</td></tr>
              </tbody>
            </table>
            <div v-if="filteredDashboardReports.length" class="flex items-center justify-between border-t border-line bg-surface-soft px-6 py-3 text-sm">
              <span class="text-ink-2">Menampilkan {{ visibleDashboardReports.length }} dari {{ filteredDashboardReports.length }} konten</span>
              <button v-if="visibleDashboardReports.length < filteredDashboardReports.length" type="button" class="inline-flex items-center gap-1 font-medium text-brand hover:underline" @click="dashboardLimit += 10">Muat lebih banyak<UiIcon name="chevron-down" :size="14" /></button>
            </div>
          </div>
        </section>
      </template>

      <!-- LAPORAN -->
      <template v-else-if="activeTab === 'laporan'">
        <header class="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 class="text-[32px] font-semibold leading-10 text-ink lg:text-[40px] lg:leading-[48px]">{{ selectedReport ? `Laporan ${reportCode(selectedReport)}` : 'Antrean laporan' }}</h1>
            <p class="mt-2 max-w-[560px] text-base text-ink-2">Periksa konten dan bukti, lalu pilih tindakan. Semua keputusan tercatat di Log Audit.</p>
          </div>
          <button v-if="selectedReport" type="button" class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-brand" @click="selectedReport = null"><UiIcon name="arrow-left" :size="14" />Kembali ke antrean</button>
        </header>
        <div class="mt-8 grid items-start gap-6 lg:grid-cols-12">
          <aside class="overflow-hidden rounded-card border border-line bg-white lg:col-span-4">
            <div class="flex items-center justify-between border-b border-line px-6 py-4"><p class="micro-label text-ink-3">Antrean laporan</p><span class="text-sm text-ink-2">{{ waitingReports.length }} menunggu</span></div>
            <button v-for="rep in queueReports" :key="rep.id" type="button" :class="['flex w-full items-start justify-between gap-3 border-b border-line px-6 py-4 text-left last:border-b-0', selectedReport?.id === rep.id ? 'bg-mint-tint' : 'hover:bg-surface-soft']" @click="selectReport(rep)">
              <span class="min-w-0"><span class="block truncate text-sm font-semibold text-ink">{{ rep.target_title }}</span><span class="block truncate text-sm text-ink-2">{{ typeLabel(rep.target_type) }} · {{ rep.alasan }}</span></span>
              <span class="shrink-0 text-xs text-ink-2">{{ relative(rep.dibuat_pada) }}</span>
            </button>
            <p v-if="!queueReports.length" class="px-6 py-8 text-center text-sm text-ink-3">Antrean kosong. Semua laporan sudah ditinjau.</p>
          </aside>

          <div v-if="selectedReport" class="space-y-6 lg:col-span-8">
            <section class="rounded-card border border-line bg-white p-6">
              <div class="flex items-center justify-between"><p class="flex items-center gap-2"><span class="micro-label text-ink-3">Laporan</span><span class="text-sm font-semibold text-ink">{{ reportCode(selectedReport) }}</span></p><StatusChip :status="selectedReport.status" /></div>
              <dl class="mt-4 divide-y divide-line border-y border-line text-sm">
                <div class="grid grid-cols-[140px_1fr] gap-3 py-3"><dt class="text-ink-2">Pelapor</dt><dd class="font-medium text-ink">{{ selectedReport.reporter_name }}</dd></div>
                <div class="grid grid-cols-[140px_1fr] gap-3 py-3"><dt class="text-ink-2">Alasan</dt><dd class="font-medium text-ink">{{ selectedReport.alasan }}</dd></div>
                <div class="grid grid-cols-[140px_1fr] gap-3 py-3"><dt class="text-ink-2">Masuk</dt><dd class="font-medium text-ink">{{ formatDate(selectedReport.dibuat_pada) }}</dd></div>
                <div class="grid grid-cols-[140px_1fr] gap-3 py-3"><dt class="text-ink-2">Konten</dt><dd class="font-medium text-ink">{{ selectedReport.target_title }} ({{ typeLabel(selectedReport.target_type) }})</dd></div>
              </dl>
              <div v-if="selectedReport.keterangan && selectedReport.keterangan !== selectedReport.alasan" class="mt-4 rounded-control bg-surface-soft p-4"><p class="micro-label text-ink-3">Keterangan pelapor</p><p class="mt-1 text-sm text-ink">{{ selectedReport.keterangan }}</p></div>
              <a :href="buildTargetUrl(selectedReport)" target="_blank" rel="noopener" class="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">Buka halaman {{ typeLabel(selectedReport.target_type).toLowerCase() }}<UiIcon name="arrow-up-right" :size="14" /></a>
            </section>

            <section class="rounded-card border border-line bg-white p-6">
              <div class="flex items-center justify-between"><p class="flex items-center gap-2 micro-label text-ink-3"><UiIcon name="lock" :size="14" />Bukti privat</p><span class="text-sm text-ink-2">{{ selectedReport.foto_bukti ? '1 berkas' : 'Tidak ada berkas' }}</span></div>
              <div v-if="selectedReport.foto_bukti" class="mt-4">
                <div class="flex h-[104px] w-[104px] flex-col items-center justify-center gap-2 rounded-control border border-line bg-surface-soft text-ink-2"><UiIcon name="image" :size="20" /><span class="text-xs">bukti-1</span></div>
                <button type="button" class="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline" :disabled="openingEvidence" @click="handleOpenEvidence(selectedReport.foto_bukti)"><UiIcon name="eye" :size="14" />{{ openingEvidence ? 'Membuka…' : 'Buka' }}</button>
              </div>
              <p class="mt-4 flex items-center gap-2 rounded-control bg-mint-tint px-4 py-3 text-sm text-brand"><UiIcon name="shield" :size="16" />Bukti disimpan di bucket privat. Hanya admin yang bisa melihat, dan tautan berlaku 5 menit.</p>
            </section>

            <section class="rounded-card border border-line bg-white p-6">
              <p class="micro-label text-ink-3">Tindakan</p>
              <div class="mt-4 space-y-3" role="radiogroup" aria-label="Tindakan moderasi">
                <label v-for="opt in actionOptions" :key="opt.value" :class="['flex cursor-pointer items-start gap-3 rounded-card border px-4 py-3', decisionAction === opt.value ? 'border-brand bg-mint-tint' : 'border-line hover:bg-surface-soft']">
                  <input v-model="decisionAction" type="radio" name="decision" :value="opt.value" class="mt-1 h-4 w-4 accent-brand" />
                  <span><span class="block text-sm font-semibold text-ink">{{ opt.label }}</span><span class="block text-sm text-ink-2">{{ opt.desc }}</span></span>
                </label>
              </div>
              <label for="decision-notes" class="mt-6 flex items-center gap-2 text-sm font-medium text-ink">Catatan Internal <span class="micro-label text-ink-3">Wajib</span></label>
              <textarea id="decision-notes" v-model="decisionNotes" rows="3" maxlength="500" :class="[inputClass, 'mt-1.5 min-h-[88px] py-3']" placeholder="Tulis alasan keputusan untuk arsip." />
              <div class="mt-1 flex justify-between text-xs text-ink-3"><span>Hanya terlihat oleh admin. Masuk ke Log Audit.</span><span>{{ decisionNotes.length }}/500</span></div>
              <div class="mt-6 flex justify-end gap-3">
                <UiButton variant="ghost" @click="resetDecision">Batal</UiButton>
                <UiButton :loading="isSubmitting" :disabled="selectedReport.status === 'selesai'" @click="submitDecision"><template #icon><UiIcon name="check" :size="16" /></template>Terapkan Tindakan</UiButton>
              </div>
            </section>
          </div>
          <div v-else class="rounded-card border border-line bg-white px-6 py-16 text-center lg:col-span-8">
            <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="flag" :size="22" /></span>
            <p class="mt-4 font-semibold text-ink">Pilih laporan dari antrean</p>
            <p class="mt-1 text-sm text-ink-2">Detail laporan, bukti privat, dan pilihan tindakan tampil di sini.</p>
          </div>
        </div>
      </template>

      <!-- LOG AUDIT -->
      <template v-else>
        <header class="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 class="text-[32px] font-semibold leading-10 text-ink lg:text-[40px] lg:leading-[48px]">Rekam jejak tindakan admin</h1>
            <p class="mt-2 max-w-[560px] text-base text-ink-2">Setiap tindakan tercatat permanen dan tidak bisa diubah. Ekspor untuk arsip atau pemeriksaan.</p>
          </div>
          <div class="relative">
            <UiButton variant="secondary" @click="exportOpen = !exportOpen"><template #icon><UiIcon name="download" :size="16" /></template>Ekspor<UiIcon name="chevron-down" :size="14" :class="exportOpen ? 'rotate-180' : ''" /></UiButton>
            <div v-if="exportOpen" class="absolute right-0 z-10 mt-2 w-44 rounded-card border border-line bg-white p-1 shadow-overlay">
              <button type="button" class="flex w-full rounded-control px-3 py-2 text-left text-sm text-ink hover:bg-surface-soft" @click="exportOpen = false; exportAuditCsv()">Ekspor CSV</button>
              <button type="button" class="flex w-full rounded-control px-3 py-2 text-left text-sm text-ink hover:bg-surface-soft" @click="exportOpen = false; printAuditPdf()">Cetak / PDF</button>
            </div>
          </div>
        </header>
        <div class="mt-8 grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_220px]">
          <div class="relative">
            <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input v-model="auditSearch" type="search" placeholder="Cari admin, target, atau catatan" aria-label="Cari log audit" :class="[inputClass, 'pl-9']" />
          </div>
          <select v-model="auditRange" aria-label="Rentang waktu" :class="inputClass"><option value="7d">7 hari terakhir</option><option value="30d">30 hari terakhir</option><option value="all">Semua waktu</option></select>
          <select v-model="auditActionFilter" aria-label="Jenis tindakan" :class="inputClass"><option value="all">Semua tindakan</option><option v-for="act in uniqueAuditActions" :key="act" :value="act">{{ actionLabel(act) }}</option></select>
        </div>
        <section class="mt-6 overflow-x-auto rounded-card border border-line bg-white">
          <div class="flex items-center justify-between border-b border-line px-6 py-4">
            <p class="flex items-center gap-2"><span class="micro-label text-ink-3">Riwayat tindakan</span><span class="text-sm text-ink-2">{{ filteredAuditLogs.length }} tindakan</span></p>
            <span class="flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="lock" :size="14" />Tidak bisa diubah atau dihapus</span>
          </div>
<<<<<<< HEAD
          <table class="w-full min-w-[900px] text-left text-sm">
            <thead class="bg-surface-soft"><tr class="micro-label text-ink-3"><th class="px-6 py-3 font-medium">Waktu</th><th class="px-4 py-3 font-medium">Admin</th><th class="px-4 py-3 font-medium">Tindakan</th><th class="px-4 py-3 font-medium">Target</th><th class="px-4 py-3 font-medium">Catatan</th><th class="px-6 py-3 text-right font-medium">ID</th></tr></thead>
            <tbody>
              <tr v-for="log in visibleAuditLogs" :key="log.id" class="border-t border-line align-top">
                <td class="whitespace-nowrap px-6 py-4 text-ink"><p class="font-medium">{{ dayLabel(log.waktu) }}</p><p class="text-ink-2">{{ timeLabel(log.waktu) }}</p></td>
                <td class="px-4 py-4 text-ink">{{ log.admin_nama }}</td>
                <td class="px-4 py-4"><span class="whitespace-nowrap rounded-full border border-line px-3 py-1 text-ink">{{ actionLabel(log.aksi) }}</span></td>
                <td class="px-4 py-4"><p class="font-semibold text-ink">{{ targetName(log.target_type, log.target_id) }}</p><p class="text-ink-2">{{ typeLabel(log.target_type) }}</p></td>
                <td class="max-w-[260px] truncate px-4 py-4 text-ink-2" :title="log.alasan">{{ log.alasan || '-' }}</td>
                <td class="px-6 py-4 text-right font-mono text-xs text-ink-2">{{ shortId(log.id).toUpperCase() }}</td>
              </tr>
              <tr v-if="!visibleAuditLogs.length"><td colspan="6" class="px-6 py-10 text-center text-ink-3">Belum ada tindakan pada rentang ini.</td></tr>
            </tbody>
          </table>
          <div v-if="filteredAuditLogs.length" class="flex items-center justify-between border-t border-line bg-surface-soft px-6 py-3 text-sm">
            <span class="text-ink-2">Menampilkan {{ visibleAuditLogs.length }} dari {{ filteredAuditLogs.length }} tindakan</span>
            <button v-if="visibleAuditLogs.length < filteredAuditLogs.length" type="button" class="inline-flex items-center gap-1 font-medium text-brand hover:underline" @click="auditLimit += 15">Muat lebih banyak<UiIcon name="chevron-down" :size="14" /></button>
=======
        </div>
      </div>

      <NetworkModerationView v-else-if="activeAdminTab === 'jejaring'" @changed="refreshNetworkAudit" />

      <!-- TAB E: CATATAN AKTIVITAS -->
      <div v-else class="space-y-3">
        <div class="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <h3 class="text-sm font-extrabold text-slate-900">Catatan Tindakan Admin</h3>
            <p class="text-xs text-slate-500 font-medium">Riwayat tindakan admin untuk peninjauan.</p>
>>>>>>> integrasi-p0-p2
          </div>
        </section>
      </template>
    </template>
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
<<<<<<< HEAD
import { mapSafeErrorMessage } from '../../lib/safeError';
import { useAdminNav } from '../../composables/useAdminNav';
import { defineComponent, h, type PropType } from 'vue';
import UiButton from '../ui/UiButton.vue';
import UiIcon from '../ui/UiIcon.vue';
import UiTabs from '../ui/UiTabs.vue';
import { inputClass } from '../ui/inputClass';
=======
import { useModalDismiss } from '../../composables/useModalDismiss';
import NetworkModerationView from './NetworkModerationView.vue';
>>>>>>> integrasi-p0-p2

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
  loadDashboardData,
  getSignedEvidenceUrl,
  applyReportDecision
} = useAdminPanel();

const { adminTab: activeTab, adminPendingCount } = useAdminNav();
const exportOpen = ref(false);

// Guard non-admin -> langsung redirect ke /
watch(
  isAdmin,
<<<<<<< HEAD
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
  { value: 'komunitas', label: 'Komunitas' }
];

const waitingReports = computed(() => reports.value.filter((r) => r.status === 'menunggu'));

function countByType(type: string) {
  return waitingReports.value.filter((r) => r.target_type.toLowerCase().includes(type)).length;
=======
  impactMetrics,
  adminReportsQueue,
  listings,
  showcaseProducts,
  groupPickups,
  categories,
  educationArticles,
  adminActions,
  fetchUserData,
  adminModerateListing,
  adminResolveReport,
  adminSanctionAccount,
  updateShowcaseProductStatus,
  adminCancelGroupPickup,
  adminUpdateCategory,
  adminDeleteListing,
  adminDeleteShowcaseProduct
} = useWasteApp();


const activeAdminTab = ref<'laporan' | 'postingan' | 'etalase' | 'patungan' | 'kategori' | 'edukasi' | 'jejaring' | 'audit'>('laporan');
const actionReasons = reactive<Record<string, string>>({});
const auditSearch = ref('');
const pendingDelete = ref<{ type: 'listing' | 'product'; id: string; title: string } | null>(null);
const isDeleteConfirmOpen = computed(() => pendingDelete.value !== null);
useModalDismiss(isDeleteConfirmOpen, () => { pendingDelete.value = null; });
const deleteReason = ref('');

const adminTabs = computed(() => [
  { id: 'laporan' as const, label: 'Antrean Laporan', badge: adminReportsQueue.value.length },
  { id: 'postingan' as const, label: 'Moderasi Postingan' },
  { id: 'etalase' as const, label: 'Produk' },
  { id: 'patungan' as const, label: 'Patungan Angkut' },
  { id: 'kategori' as const, label: 'Kategori Bahan' },
  { id: 'edukasi' as const, label: 'Artikel Edukasi' },
  { id: 'jejaring' as const, label: 'Moderasi Jejaring' },
  { id: 'audit' as const, label: 'Catatan Aktivitas' }
]);
const filteredAdminActions = computed(() => {
  const query = auditSearch.value.trim().toLocaleLowerCase();
  if (!query) return adminActions.value;
  return adminActions.value.filter((action) =>
    [action.aksi, action.target_type, action.target_id, action.alasan, action.admin_nama]
      .some((value) => value?.toLocaleLowerCase().includes(query))
  );
});

function refreshNetworkAudit() { if(currentUser.value) void fetchUserData(currentUser.value.id); }

function toggleProductStatus(id: string, currentStatus: string) {
  updateShowcaseProductStatus(id, currentStatus === 'aktif' ? 'disembunyikan' : 'aktif');
>>>>>>> integrasi-p0-p2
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
  { value: 'abaikan', label: 'Abaikan laporan', desc: 'Konten tidak melanggar aturan.' },
  { value: 'peringatkan', label: 'Peringatkan penjual', desc: 'Kirim notifikasi peringatan ke pemilik konten.' },
  { value: 'sembunyikan', label: 'Sembunyikan konten', desc: 'Konten tidak tampil di Katalog, dan pemilik diberi tahu.' },
  { value: 'tangguhkan', label: 'Tangguhkan akun', desc: 'Akun pemilik tidak bisa masuk sampai ditinjau ulang.' }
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

watch(() => waitingReports.value.length, (count) => { adminPendingCount.value = count; }, { immediate: true });
const queueReports = computed(() => reports.value.filter((r) => r.status !== 'selesai'));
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
  return `${parts.join(', ')}. Tertua ${relative(oldest)}.`;
});

const TYPE_LABELS: Record<string, string> = { barang: 'Barang', product: 'Barang', listing: 'Barang', toko: 'Toko', profile: 'Toko', komunitas: 'Komunitas', community: 'Komunitas', deal: 'Transaksi', permintaan_beli: 'Permintaan Beli', pengguna: 'Pengguna' };
function typeLabel(type: string) {
  return TYPE_LABELS[type.toLowerCase()] || formatTargetType(type).replace(/^./, (c) => c.toUpperCase());
}
const ACTION_LABELS: Record<string, string> = {
  putusan_laporan_abaikan: 'Abaikan laporan',
  putusan_laporan_peringatkan: 'Peringatkan penjual',
  putusan_laporan_sembunyikan_konten: 'Sembunyikan konten',
  putusan_laporan_tangguhkan_akun: 'Tangguhkan akun'
};
function actionLabel(action: string) {
  return ACTION_LABELS[action] || formatTargetType(action).replace(/^./, (c) => c.toUpperCase());
}
function reportCode(rep: AdminReportRow) {
  return `LP-${new Date(rep.dibuat_pada).getFullYear()}-${rep.id.replace(/-/g, '').slice(0, 4).toUpperCase()}`;
}
function targetName(type: string, id: string) {
  return reports.value.find((r) => r.target_id === id && r.target_type === type)?.target_title || reports.value.find((r) => r.target_id === id)?.target_title || shortId(id);
}
function shortId(id: string) {
  return id.length > 12 ? id.slice(0, 8) : id;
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
      if (p.status === 'selesai') return h('span', { class: 'inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white' }, [h(UiIcon, { name: 'check', size: 12 }), 'Selesai']);
      if (p.status === 'ditinjau') return h('span', { class: 'inline-flex items-center gap-1 rounded-full bg-mint-tint px-3 py-1 text-xs font-medium text-brand' }, [h(UiIcon, { name: 'eye', size: 12 }), 'Ditinjau']);
      return h('span', { class: 'inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink' }, [h(UiIcon, { name: 'clock', size: 12 }), 'Menunggu']);
    };
  }
});
</script>
