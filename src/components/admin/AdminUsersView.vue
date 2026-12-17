<template>
  <!-- Halaman Pengguna (admin): daftar akun, cari, lihat profil, dan sanksi langsung tanpa harus ada laporan. -->
  <div>
    <header class="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-[32px] font-semibold leading-10 text-ink lg:text-[40px] lg:leading-[48px]">Kelola pengguna</h1>
        <p class="mt-2 max-w-[560px] text-base text-ink-2">Cari akun, lihat ringkasan aktivitasnya, lalu beri peringatan, tangguhkan, blokir, atau pulihkan bila perlu.</p>
      </div>
    </header>

    <div class="mt-6 flex flex-wrap gap-2" role="group" aria-label="Saring status akun">
      <button
        v-for="opt in statusFilters"
        :key="opt.value"
        type="button"
        :aria-pressed="statusFilter === opt.value"
        :class="['inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm', statusFilter === opt.value ? 'border-brand bg-mint-tint font-semibold text-brand' : 'border-line bg-white text-ink-2 hover:bg-surface-soft']"
        @click="statusFilter = opt.value"
      >{{ opt.label }}<span class="text-xs">{{ opt.count }}</span></button>
    </div>

    <p v-if="error" role="alert" class="mt-4 rounded-control bg-danger-bg px-4 py-3 text-sm text-danger">{{ error }}</p>

    <div class="mt-6 grid items-start gap-6 lg:grid-cols-12">
      <section :class="['overflow-hidden rounded-[20px] border border-line bg-white lg:col-span-7', selected ? 'hidden lg:block' : '']">
        <div class="border-b border-line p-4">
          <label class="relative block">
            <span class="sr-only">Cari pengguna</span>
            <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input v-model="query" type="search" :class="[inputClass, 'pl-9']" placeholder="Cari nama, toko, @slug, atau kota" />
          </label>
        </div>
        <p v-if="loading && !users.length" class="px-6 py-10 text-center text-sm text-ink-2">Memuat pengguna…</p>
        <ul v-else-if="visible.length" class="divide-y divide-line">
          <li v-for="u in visible" :key="u.id">
            <button type="button" :class="['flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-surface-soft', selected?.id === u.id ? 'bg-mint-tint' : '']" @click="select(u)">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-soft text-sm font-semibold text-brand">{{ initials(u) }}</span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-semibold text-ink">{{ u.label }}</span>
                <span class="block truncate text-xs text-ink-2">{{ [u.slug ? `@${u.slug}` : '', u.kota, `Bergabung ${shortDate(u.dibuat_pada)}`].filter(Boolean).join(' · ') }}</span>
              </span>
              <span v-if="u.peran === 'admin'" class="inline-flex h-6 items-center rounded-full bg-brand px-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-white">Admin</span>
              <span :class="['inline-flex h-7 shrink-0 items-center rounded-full px-3 text-xs font-medium', STATUS_CLASS[u.status] || STATUS_CLASS.aktif]">{{ ACCOUNT_STATUS_LABEL[u.status] || u.status }}</span>
            </button>
          </li>
        </ul>
        <p v-else class="px-6 py-10 text-center text-sm text-ink-2">Tidak ada pengguna yang cocok.</p>
        <div class="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-ink-2">
          <span>Menampilkan {{ visible.length }} dari {{ filtered.length }} pengguna{{ truncated ? ' (2.000 akun terbaru)' : '' }}</span>
          <button v-if="visible.length < filtered.length" type="button" class="font-medium text-brand hover:underline" @click="limit += 50">Muat lebih banyak</button>
        </div>
      </section>

      <section v-if="selected" class="flex flex-col gap-6 lg:col-span-5">
        <button type="button" class="inline-flex w-fit items-center gap-1 text-sm font-medium text-brand hover:underline lg:hidden" @click="selected = null"><UiIcon name="chevron-left" :size="16" />Kembali ke daftar</button>
        <div class="rounded-[20px] border border-line bg-white p-6 sm:p-8">
          <div class="flex items-start gap-4">
            <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-mint-tint text-lg font-semibold text-brand">{{ initials(selected) }}</span>
            <div class="min-w-0 flex-1">
              <h2 class="text-xl font-semibold text-ink">{{ selected.nama }}</h2>
              <p v-if="selected.toko" class="text-sm text-ink-2">{{ selected.toko }}<template v-if="selected.slug"> · @{{ selected.slug }}</template></p>
              <span :class="['mt-2 inline-flex h-7 items-center rounded-full px-3 text-xs font-medium', STATUS_CLASS[selected.status] || STATUS_CLASS.aktif]">{{ ACCOUNT_STATUS_LABEL[selected.status] || selected.status }}</span>
            </div>
          </div>
          <p v-if="selected.status !== 'aktif' && selected.alasan_sanksi" class="mt-4 rounded-control bg-surface-soft p-3 text-sm text-ink-2"><span class="font-semibold text-ink">Alasan sanksi:</span> {{ selected.alasan_sanksi }}</p>
          <dl class="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div><dt class="text-ink-3">Kota</dt><dd class="text-ink">{{ selected.kota || '–' }}</dd></div>
            <div><dt class="text-ink-3">Jenis usaha</dt><dd class="text-ink">{{ selected.jenis_usaha || '–' }}</dd></div>
            <div><dt class="text-ink-3">Bergabung</dt><dd class="text-ink">{{ shortDate(selected.dibuat_pada) }}</dd></div>
            <div><dt class="text-ink-3">Transaksi selesai</dt><dd class="text-ink">{{ selected.transaksi_selesai }}</dd></div>
            <div><dt class="text-ink-3">Email</dt><dd class="text-ink">{{ selected.email_terverifikasi ? 'Terverifikasi' : 'Belum diverifikasi' }}</dd></div>
            <div><dt class="text-ink-3">Lokasi</dt><dd class="text-ink">{{ selected.lokasi_terverifikasi ? 'Terverifikasi' : 'Belum diverifikasi' }}</dd></div>
          </dl>
          <a v-if="selected.slug" :href="`/toko/${encodeURIComponent(selected.slug)}`" target="_blank" rel="noopener" class="mt-5 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">Buka halaman toko<UiIcon name="arrow-up-right" :size="16" /></a>
        </div>

        <div class="rounded-[20px] border border-line bg-white p-6 sm:p-8">
          <p class="micro-label text-ink-2">Ringkasan aktivitas</p>
          <p v-if="detailLoading" class="mt-3 text-sm text-ink-2">Memuat ringkasan…</p>
          <template v-else-if="detail">
            <div class="mt-4 grid grid-cols-2 gap-3">
              <div class="rounded-control bg-surface-soft p-3"><p class="text-xs text-ink-3">Postingan</p><p class="text-lg font-semibold text-ink">{{ detail.listings.total }}</p><p class="text-xs text-ink-2">{{ detail.listings.aktif }} aktif · {{ detail.listings.disembunyikan }} tersembunyi</p></div>
              <div class="rounded-control bg-surface-soft p-3"><p class="text-xs text-ink-3">Barang etalase</p><p class="text-lg font-semibold text-ink">{{ detail.products.total }}</p><p class="text-xs text-ink-2">{{ detail.products.aktif }} aktif · {{ detail.products.disembunyikan }} tersembunyi</p></div>
              <div class="rounded-control bg-surface-soft p-3"><p class="text-xs text-ink-3">Dilaporkan</p><p class="text-lg font-semibold text-ink">{{ detail.reportsAgainst.length }}</p><p class="text-xs text-ink-2">{{ openAgainst }} masih menunggu</p></div>
              <div class="rounded-control bg-surface-soft p-3"><p class="text-xs text-ink-3">Laporan dikirim</p><p class="text-lg font-semibold text-ink">{{ detail.reportsMade }}</p><p class="text-xs text-ink-2">oleh akun ini</p></div>
            </div>
            <ul v-if="detail.reportsAgainst.length" class="mt-4 divide-y divide-line rounded-control border border-line">
              <li v-for="rep in detail.reportsAgainst.slice(0, 5)" :key="rep.id">
                <button type="button" class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-surface-soft" @click="$emit('inspect-report', rep)">
                  <span class="min-w-0"><span class="block truncate font-medium text-ink">{{ rep.target_title }}</span><span class="block truncate text-xs text-ink-2">{{ rep.alasan }} · {{ shortDate(rep.dibuat_pada) }}</span></span>
                  <span class="shrink-0 text-xs font-medium text-brand">{{ REPORT_STATUS[rep.status] }} →</span>
                </button>
              </li>
            </ul>
            <p class="micro-label mt-6 text-ink-2">Riwayat tindakan admin</p>
            <ol v-if="detail.history.length" class="mt-3 space-y-3">
              <li v-for="log in detail.history" :key="log.id" class="text-sm">
                <p class="font-medium text-ink">{{ formatAction(log) }}</p>
                <p class="text-xs text-ink-2">{{ log.admin_nama }} · {{ shortDate(log.waktu) }}</p>
                <p v-if="formatNote(log)" class="mt-0.5 break-words text-ink-2">{{ formatNote(log) }}</p>
              </li>
            </ol>
            <p v-else class="mt-2 text-sm text-ink-3">Belum ada tindakan admin untuk akun ini.</p>
          </template>
        </div>

        <div class="rounded-[20px] border border-line bg-white p-6 sm:p-8">
          <p class="micro-label text-ink-2">Ubah status akun</p>
          <p v-if="selected.peran === 'admin'" class="mt-3 text-sm text-ink-2">Akun admin tidak bisa diberi sanksi dari panel.</p>
          <template v-else>
            <div class="mt-4 flex flex-col gap-3" role="radiogroup" aria-label="Status akun baru">
              <label v-for="opt in statusChoices" :key="opt.value" :class="['flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/40', choice === opt.value ? 'border-brand bg-mint-tint' : 'border-line bg-white hover:bg-surface-soft']">
                <input v-model="choice" type="radio" name="account-status" :value="opt.value" class="sr-only" />
                <span aria-hidden="true" :class="['flex h-5 w-5 shrink-0 items-center justify-center rounded-full border', choice === opt.value ? 'border-brand bg-brand' : 'border-line bg-white']"><span v-if="choice === opt.value" class="h-2 w-2 rounded-full bg-white" /></span>
                <span><span class="block text-sm font-semibold text-ink">{{ opt.label }}</span><span class="block text-sm text-ink-2">{{ opt.desc }}</span></span>
              </label>
            </div>
            <div class="mt-4 flex flex-col gap-1">
              <label for="account-notes" class="text-sm font-medium text-ink">Alasan <span class="text-danger" aria-hidden="true">*</span><span class="sr-only">(wajib)</span></label>
              <textarea id="account-notes" v-model="notes" rows="3" maxlength="500" :class="[inputClass, 'h-24 resize-y py-3']" placeholder="Tulis alasan untuk Log Audit. Pemilik akun juga melihat alasan ini di notifikasinya." />
              <div class="flex justify-between text-sm text-ink-2"><span>Minimal 5 karakter.</span><span>{{ notes.length }}/500</span></div>
            </div>
            <p v-if="choice === 'diblokir' && confirmBlock" class="mt-4 rounded-control border border-danger bg-danger-bg p-4 text-sm text-danger" role="alert">Blokir permanen menyembunyikan semua postingan {{ selected.nama }} dan menutup akses menulisnya. Tekan sekali lagi untuk memastikan.</p>
            <div class="mt-4 flex justify-end gap-3">
              <UiButton variant="ghost" @click="resetForm">Batal</UiButton>
              <UiButton :variant="choice === 'diblokir' ? 'danger' : 'primary'" :loading="submitting" :disabled="!choice" @click="submit">{{ choice === 'diblokir' && confirmBlock ? 'Ya, blokir permanen' : 'Terapkan' }}</UiButton>
            </div>
          </template>
        </div>
      </section>
      <section v-else class="hidden rounded-[20px] border border-dashed border-line bg-white p-8 text-center text-sm text-ink-2 lg:col-span-5 lg:block">
        <UiIcon name="users" :size="24" class="mx-auto text-brand" />
        <p class="mt-3">Pilih pengguna di daftar untuk melihat ringkasan dan mengubah status akunnya.</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ACCOUNT_STATUS_LABEL, type AccountStatusChoice, type AdminAuditRow, type AdminReportRow, type AdminUserDetail, type AdminUserRow } from '../../composables/useAdminPanel';
import { showToast } from '../../composables/useToast';
import { mapSafeErrorMessage } from '../../lib/safeError';
import UiButton from '../ui/UiButton.vue';
import UiIcon from '../ui/UiIcon.vue';
import { inputClass } from '../ui/inputClass';

const props = defineProps<{
  users: AdminUserRow[];
  loading: boolean;
  error: string;
  truncated: boolean;
  submitting: boolean;
  adminId: string;
  loadDetail: (id: string) => Promise<AdminUserDetail>;
  setStatus: (payload: { adminId: string; user: AdminUserRow; status: AccountStatusChoice; notes: string }) => Promise<{ restoredPosts: number; skippedPosts: number }>;
  formatAction: (log: AdminAuditRow) => string;
  formatNote: (log: AdminAuditRow) => string;
}>();
defineEmits<{ (e: 'inspect-report', rep: AdminReportRow): void }>();

const STATUS_CLASS: Record<string, string> = {
  aktif: 'border border-line bg-surface-soft text-ink-2',
  peringatan: 'bg-[#FEF3C7] text-[#92400E]',
  ditangguhkan: 'bg-danger-bg text-danger',
  diblokir: 'bg-danger text-white'
};
const REPORT_STATUS: Record<string, string> = { menunggu: 'Menunggu', ditinjau: 'Ditinjau', selesai: 'Selesai', diabaikan: 'Diabaikan' };
const CHOICES: Array<{ value: AccountStatusChoice; label: string; desc: string }> = [
  { value: 'peringatan', label: 'Beri peringatan', desc: 'Akun tetap bisa dipakai. Pemilik mendapat notifikasi dan tokonya tidak tampil di Katalog.' },
  { value: 'ditangguhkan', label: 'Tangguhkan akun', desc: 'Semua postingan disembunyikan dan akun tidak bisa menambah konten baru.' },
  { value: 'diblokir', label: 'Blokir permanen', desc: 'Seperti ditangguhkan, untuk pelanggaran berat atau berulang.' },
  { value: 'aktif', label: 'Pulihkan ke aktif', desc: 'Cabut sanksi. Postingan yang tersembunyi karena sanksi ditampilkan lagi.' }
];

const query = ref('');
const statusFilter = ref<'semua' | AccountStatusChoice>('semua');
const limit = ref(50);
const selected = ref<AdminUserRow | null>(null);
const detail = ref<AdminUserDetail | null>(null);
const detailLoading = ref(false);
const choice = ref<AccountStatusChoice | ''>('');
const notes = ref('');
const confirmBlock = ref(false);

const statusFilters = computed(() => {
  const count = (s: string) => props.users.filter((u) => u.status === s).length;
  return [
    { value: 'semua' as const, label: 'Semua', count: props.users.length },
    ...(['aktif', 'peringatan', 'ditangguhkan', 'diblokir'] as AccountStatusChoice[]).map((s) => ({ value: s, label: ACCOUNT_STATUS_LABEL[s], count: count(s) }))
  ];
});
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase().replace(/^@/, '');
  return props.users.filter((u) => (statusFilter.value === 'semua' || u.status === statusFilter.value)
    && (!q || [u.nama, u.toko, u.slug || '', u.kota, u.jenis_usaha].some((v) => v.toLowerCase().includes(q))));
});
const visible = computed(() => filtered.value.slice(0, limit.value));
const statusChoices = computed(() => CHOICES.filter((c) => c.value !== selected.value?.status));
const openAgainst = computed(() => (detail.value?.reportsAgainst || []).filter((r) => r.status === 'menunggu' || r.status === 'ditinjau').length);

watch([query, statusFilter], () => { limit.value = 50; });
watch(choice, () => { confirmBlock.value = false; });
// Setelah daftar dimuat ulang, arahkan detail ke baris terbaru akun yang sama.
watch(() => props.users, (rows) => {
  if (selected.value) selected.value = rows.find((u) => u.id === selected.value?.id) || selected.value;
});

let detailToken = 0;
async function select(u: AdminUserRow) {
  selected.value = u;
  resetForm();
  const token = ++detailToken;
  detailLoading.value = true;
  detail.value = null;
  try {
    const d = await props.loadDetail(u.id);
    if (token === detailToken) detail.value = d;
  } catch (err) {
    if (token === detailToken) showToast(mapSafeErrorMessage(err, 'Ringkasan akun belum dapat dimuat.'), 'error');
  } finally {
    if (token === detailToken) detailLoading.value = false;
  }
}

function resetForm() {
  choice.value = '';
  notes.value = '';
  confirmBlock.value = false;
}

async function submit() {
  const user = selected.value;
  if (!user || !choice.value) return;
  if (notes.value.trim().length < 5) {
    showToast('Tulis alasan minimal 5 karakter.', 'error');
    return;
  }
  if (choice.value === 'diblokir' && !confirmBlock.value) {
    confirmBlock.value = true;
    return;
  }
  try {
    const status = choice.value;
    const result = await props.setStatus({ adminId: props.adminId, user, status, notes: notes.value });
    const extra = result.restoredPosts ? ` ${result.restoredPosts} postingan tampil lagi.` : '';
    showToast(`Status ${user.nama} sekarang ${ACCOUNT_STATUS_LABEL[status]}. Pemilik mendapat notifikasi.${extra}`, 'success');
    resetForm();
    await select(props.users.find((u) => u.id === user.id) || user);
  } catch (err) {
    showToast(mapSafeErrorMessage(err, 'Gagal mengubah status akun.'), 'error');
  }
}

function initials(u: AdminUserRow) {
  return (u.toko || u.nama).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'P';
}
function shortDate(iso: string) {
  return iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
}
</script>
