<template>
  <div class="min-w-0 space-y-5 pb-16">
    <section class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:p-5">
      <p class="text-xs font-semibold text-[#065F46]">Pencatatan usaha</p>
      <h1 class="mt-1 text-xl font-semibold text-slate-900">Buku Kas & HPP</h1>
      <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">Catat pemasukan dan pengeluaran berdasarkan transaksi Anda sendiri. HPP per unit dihitung dari pengeluaran produksi yang memiliki jumlah unit tercatat.</p>
    </section>

    <p v-if="!user" class="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Masuk untuk menyimpan catatan pribadi Anda. Catatan buku kas tidak ditampilkan kepada pengguna lain.</p>
    <p v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{{ error }}</p>

    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <article v-for="metric in metrics" :key="metric.label" class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm">
        <p class="text-xs text-slate-600">{{ metric.label }}</p>
        <p class="mt-1 break-words text-base font-bold text-slate-900 sm:text-lg">Rp {{ money(metric.value) }}</p>
      </article>
    </section>

    <section class="rounded-2xl border border-[#D7E0DD] bg-white p-4 sm:p-5 shadow-sm space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="min-w-0">
          <h2 class="text-sm sm:text-base font-bold text-slate-900">Simulasi Harga Jual</h2>
          <p class="text-xs text-slate-600">Hitung saran harga jual berdasarkan HPP per unit dan target untung Anda.</p>
        </div>
        <span class="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-900">
          HPP: Rp {{ money(cashbookSummary.hppPerUnit) }} / unit
        </span>
      </div>
      <div v-if="cashbookSummary.hppPerUnit > 0" class="grid gap-3 md:grid-cols-2 items-center">
        <div class="space-y-2">
          <div class="flex flex-wrap gap-2">
            <button
              v-for="preset in marginPresets"
              :key="preset"
              type="button"
              @click="targetMarginPct = preset"
              :class="[
                'min-h-[44px] min-w-[44px] rounded-xl px-3.5 text-xs font-bold transition',
                targetMarginPct === preset
                  ? 'bg-[#065F46] text-white'
                  : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
              ]"
            >
              Untung {{ preset }}%
            </button>
          </div>
          <label class="block text-xs font-semibold text-slate-700">
            Atau isi persen untung bebas (%)
            <input
              v-model.number="targetMarginPct"
              type="number"
              min="0"
              max="1000"
              step="1"
              class="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
          </label>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p class="text-xs font-semibold text-emerald-900">Saran Harga Jual / Unit</p>
            <p class="mt-1 text-base sm:text-lg font-extrabold text-emerald-950">Rp {{ money(suggestedSellPrice) }}</p>
          </div>
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p class="text-xs font-semibold text-slate-600">Estimasi Untung / Unit</p>
            <p class="mt-1 text-base sm:text-lg font-extrabold text-slate-900">Rp {{ money(estimatedProfitPerUnit) }}</p>
          </div>
        </div>
      </div>
      <p v-else class="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        Catat minimal satu pengeluaran beserta jumlah unit produk dihasilkan untuk melihat saran harga jual otomatis.
      </p>
    </section>

    <p v-if="patunganNotice" class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
      {{ patunganNotice }}
    </p>

    <form v-if="user" class="grid gap-3 rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6" @submit.prevent="submit">
      <label class="text-xs font-semibold text-slate-700">Jenis transaksi
        <select v-model="form.entry_type" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
          <option value="pemasukan">Pemasukan</option>
          <option value="pengeluaran">Pengeluaran</option>
        </select>
      </label>
      <label class="text-xs font-semibold text-slate-700 sm:col-span-1 lg:col-span-2">Nama transaksi
        <input v-model="form.title" required maxlength="160" placeholder="Contoh: Penjualan pizza atau pembelian tepung" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">
      </label>
      <label class="text-xs font-semibold text-slate-700">Nominal (Rp)
        <input v-model.number="form.amount" required type="number" min="0" step="any" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">
      </label>
      <label class="text-xs font-semibold text-slate-700">Unit produk dihasilkan
        <input v-model.number="form.units_produced" type="number" min="0" step="any" :disabled="form.entry_type !== 'pengeluaran'" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-100">
      </label>
      <label class="text-xs font-semibold text-slate-700">Tanggal
        <input v-model="form.entry_date" required type="date" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">
      </label>
      <button :disabled="isSaving" class="min-h-11 rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white hover:bg-[#064E3B] disabled:opacity-50 lg:col-span-6">
        {{ isSaving ? 'Menyimpan...' : 'Simpan Transaksi' }}
      </button>
    </form>

    <section class="grid gap-3 md:grid-cols-2">
      <article class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <h2 class="text-sm font-bold text-emerald-950">Bahan yang dapat ditawarkan</h2>
        <ul class="mt-2 list-inside list-disc space-y-1 text-xs text-emerald-900">
          <li v-for="category in allowedCategories" :key="category.id">{{ category.nama }}</li>
          <li v-if="!allowedCategories.length">Kategori belum tersedia.</li>
        </ul>
        <p class="mt-2 text-xs text-emerald-900">Pastikan pasokan bersih, aman, dan sesuai kebutuhan penerima.</p>
      </article>
      <article class="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <h2 class="text-sm font-bold text-amber-950">Bahan yang tidak dapat ditawarkan</h2>
        <ul class="mt-2 list-inside list-disc space-y-1 text-xs text-amber-950">
          <li>Bahan Kimia Berbahaya / Medis, termasuk oli, aki, obat, dan jarum.</li>
          <li v-for="category in prohibitedCategories" :key="category.id">{{ category.nama }}</li>
        </ul>
      </article>
    </section>

    <section class="overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-sm">
      <header class="flex items-center justify-between border-b border-slate-200 p-4">
        <h2 class="font-bold text-slate-900">Riwayat transaksi</h2>
        <span class="text-xs text-slate-500">{{ entries.length }} catatan</span>
      </header>
      <div v-if="entries.length" class="divide-y divide-slate-100">
        <article v-for="entry in entries" :key="entry.id" class="flex flex-wrap items-center justify-between gap-3 p-4">
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-slate-900">{{ entry.title }}</p>
            <p class="text-xs text-slate-500">{{ dateText(entry.entry_date) }} · {{ entry.entry_type }}<span v-if="entry.units_produced > 0"> · {{ entry.units_produced }} unit</span></p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <strong :class="entry.entry_type === 'pemasukan' ? 'text-emerald-800' : 'text-slate-800'">Rp {{ money(entry.amount) }}</strong>
            <button v-if="user" type="button" @click="startEdit(entry)" class="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Edit</button>
            <button v-if="user" type="button" :aria-label="`Hapus catatan ${entry.title}`" @click="removeEntry(entry.id)" class="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Hapus</button>
          </div>
        </article>
      </div>
      <p v-else class="p-8 text-center text-sm text-slate-600">{{ isLoading ? 'Memuat catatan...' : 'Belum ada transaksi. Tambahkan pemasukan atau pengeluaran pertama Anda.' }}</p>
    </section>
    <div v-if="editingEntry" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-4" @click.self="editingEntry = null">
      <form role="dialog" aria-modal="true" aria-labelledby="cashbook-edit-title" class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl" @submit.prevent="saveEdit">
        <div class="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5">
          <h2 id="cashbook-edit-title" class="text-lg font-extrabold text-slate-900">Ubah transaksi</h2>
          <button type="button" aria-label="Tutup form ubah transaksi" @click="editingEntry = null" class="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100">
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
              <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div class="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"><select v-model="editForm.entry_type" class="min-h-11 w-full rounded-xl border border-slate-300 px-3"><option value="pemasukan">Pemasukan</option><option value="pengeluaran">Pengeluaran</option></select>
        <input v-model="editForm.title" required maxlength="160" class="min-h-11 w-full rounded-xl border border-slate-300 px-3" aria-label="Nama transaksi">
        <input v-model.number="editForm.amount" required type="number" min="0" step="any" class="min-h-11 w-full rounded-xl border border-slate-300 px-3" aria-label="Nominal">
        <input v-model.number="editForm.units_produced" type="number" min="0" step="any" :disabled="editForm.entry_type !== 'pengeluaran'" class="min-h-11 w-full rounded-xl border border-slate-300 px-3" aria-label="Unit produk">
        <input v-model="editForm.entry_date" required type="date" class="min-h-11 w-full rounded-xl border border-slate-300 px-3" aria-label="Tanggal"></div>
        <footer class="flex shrink-0 justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5"><button type="button" @click="editingEntry = null" class="min-h-[44px] min-w-[44px] whitespace-nowrap rounded-xl border border-slate-300 px-4 text-sm font-semibold">Batal</button><button :disabled="isSaving" class="min-h-[44px] whitespace-nowrap rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white">Simpan perubahan</button></footer>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { CashbookEntry, CashbookEntryType, UserProfile, WasteCategory } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { useModalDismiss } from '../composables/useModalDismiss';

const props = defineProps<{
  user: UserProfile | null;
  allowedCategories: WasteCategory[];
  prohibitedCategories: WasteCategory[];
}>();
const { cashbookEntries, cashbookSummary, pendingCashbookDraft, consumePendingCashbookDraft, loadCashbook, addCashbookEntry, updateCashbookEntry, deleteCashbookEntry } = useTemuFeatures();
const error = ref('');
const patunganNotice = ref('');
const isSaving = ref(false);
const isLoading = ref(false);
const entries = computed(() => cashbookEntries.value);
const marginPresets = [20, 30, 50];
const targetMarginPct = ref(30);
const safeMarginPct = computed(() => {
  const num = Number(targetMarginPct.value);
  return Number.isFinite(num) && num >= 0 ? num : 0;
});
const suggestedSellPrice = computed(() => cashbookSummary.value.hppPerUnit * (1 + safeMarginPct.value / 100));
const estimatedProfitPerUnit = computed(() => Math.max(0, suggestedSellPrice.value - cashbookSummary.value.hppPerUnit));
const form = reactive({
  entry_type: 'pemasukan' as CashbookEntryType,
  title: '',
  amount: 0,
  units_produced: 0,
  entry_date: new Date().toISOString().slice(0, 10)
});
const editingEntry = ref<CashbookEntry | null>(null);
const isEditModalOpen = computed(() => editingEntry.value !== null);
useModalDismiss(isEditModalOpen, () => { editingEntry.value = null; });
const editForm = reactive({ entry_type: 'pemasukan' as CashbookEntryType, title: '', amount: 0, units_produced: 0, entry_date: '' });
const metrics = computed(() => [
  { label: 'Total Pemasukan', value: cashbookSummary.value.income },
  { label: 'Total Pengeluaran', value: cashbookSummary.value.expenses },
  { label: 'Laba Bersih', value: cashbookSummary.value.net },
  { label: 'HPP per Unit', value: cashbookSummary.value.hppPerUnit }
]);

function applyPendingDraft() {
  const draft = consumePendingCashbookDraft();
  if (!draft) return;
  form.entry_type = draft.entry_type;
  form.title = draft.title;
  form.amount = draft.amount;
  form.units_produced = draft.units_produced;
  form.entry_date = draft.entry_date;
  patunganNotice.value = 'Form pengeluaran sudah diisi dari pesanan patungan. Periksa nominal lalu klik Simpan Transaksi.';
}

onMounted(() => {
  applyPendingDraft();
  void refresh();
});
watch(pendingCashbookDraft, (draft) => {
  if (draft) applyPendingDraft();
});
watch(() => props.user?.id, () => { void refresh(); });

async function refresh() {
  if (!props.user) {
    cashbookEntries.value = [];
    return;
  }
  isLoading.value = true; error.value = '';
  try { await loadCashbook(props.user); }
  catch (cause) { error.value = cause instanceof Error ? cause.message : 'Buku kas gagal dimuat.'; }
  finally { isLoading.value = false; }
}
async function submit() {
  if (!props.user) return;
  isSaving.value = true; error.value = '';
  try {
    await addCashbookEntry(props.user, {
      ...form, units_produced: form.entry_type === 'pengeluaran' ? Number(form.units_produced) : 0
    });
    form.title = ''; form.amount = 0; form.units_produced = 0;
    patunganNotice.value = '';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Transaksi gagal disimpan.';
  } finally { isSaving.value = false; }
}
async function removeEntry(id: string) {
  if (!props.user) return;
  error.value = '';
  try { await deleteCashbookEntry(props.user, id); }
  catch (cause) { error.value = cause instanceof Error ? cause.message : 'Catatan gagal dihapus.'; }
}
function startEdit(entry: CashbookEntry) {
  editingEntry.value = entry;
  Object.assign(editForm, entry);
}
async function saveEdit() {
  if (!props.user || !editingEntry.value) return;
  isSaving.value = true; error.value = '';
  try {
    await updateCashbookEntry(props.user, editingEntry.value.id, { ...editForm, units_produced: editForm.entry_type === 'pengeluaran' ? Number(editForm.units_produced) : 0 });
    editingEntry.value = null;
  } catch { error.value = 'Perubahan catatan belum dapat disimpan. Silakan coba lagi.'; }
  finally { isSaving.value = false; }
}
function money(value: number) {
  return Math.round(Number.isFinite(value) ? value : 0).toLocaleString('id-ID');
}
function dateText(value: string) {
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString('id-ID');
}
</script>
