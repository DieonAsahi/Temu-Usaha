<template>
  <!-- Modal Catat Transaksi (Figma "Modal Catat Transaksi" + field Blueprint v2.4 bagian 4.3 Buku Kas & HPP). -->
  <Teleport to="body">
  <div class="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-[#0F2A24]/40 max-md:w-screen max-md:max-w-[100vw] max-md:items-center max-md:justify-center max-md:overflow-y-auto max-md:p-4 sm:items-center sm:p-6" @click.self="$emit('close')">
    <form
      novalidate
      role="dialog"
      aria-modal="true"
      aria-labelledby="cashbook-modal-title"
      class="flex max-h-[88dvh] w-full min-w-0 max-w-[560px] flex-col overflow-hidden rounded-t-modal border border-line bg-white shadow-overlay max-md:mx-auto max-md:max-h-[90vh] max-md:w-[calc(100vw-2rem)] max-md:max-w-[calc(100vw-2rem)] max-md:overflow-y-auto max-md:rounded-modal sm:rounded-modal"
      @submit.prevent="submit"
    >
      <header class="flex min-w-0 max-w-full flex-nowrap items-start justify-between gap-4 border-b border-[#D7E0DD] px-6 py-5 max-md:px-4 max-md:py-4">
        <div class="min-w-0 max-w-full flex-1">
          <h2 id="cashbook-modal-title" class="text-xl font-semibold leading-7 text-[#0F2A24]">{{ initial ? 'Ubah Catatan' : 'Catat Transaksi' }}</h2>
          <p class="mt-1 text-sm text-[#4B5F59]">Tambah catatan pemasukan atau pengeluaran.</p>
        </div>
        <button type="button" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-surface-soft hover:text-ink" aria-label="Tutup" @click="$emit('close')">
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>

      <div class="min-w-0 max-w-full flex-1 space-y-5 overflow-y-auto px-6 py-5 max-md:px-4 max-md:py-4">
        <div class="mb-5 grid min-w-0 max-w-full grid-cols-2 rounded-full border border-[#D7E0DD] bg-[#F7FAF9] p-1">
          <button
            type="button"
            :class="[
              'rounded-full py-2 text-sm transition',
              form.entry_type === 'pengeluaran' ? 'bg-[#E3F1EC] font-semibold text-[#065F46]' : 'font-medium text-[#4B5F59] hover:text-[#0F2A24]'
            ]"
            @click="setType('pengeluaran')"
          >
            Pengeluaran
          </button>
          <button
            type="button"
            :class="[
              'rounded-full py-2 text-sm transition',
              form.entry_type === 'pemasukan' ? 'bg-[#E3F1EC] font-semibold text-[#065F46]' : 'font-medium text-[#4B5F59] hover:text-[#0F2A24]'
            ]"
            @click="setType('pemasukan')"
          >
            Pemasukan
          </button>
        </div>

        <!-- Baris 1: Judul * -->
        <UiField label="Judul" for-id="cb-title" required :error="errors.title">
          <input
            id="cb-title"
            v-model="form.title"
            type="text"
            maxlength="160"
            :placeholder="titlePlaceholder"
            :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD]', errors.title ? inputErrorClass : '']"
          />
        </UiField>

        <!-- Baris 2: Nominal * | Tanggal * -->
        <div class="grid min-w-0 max-w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <UiField label="Nominal" for-id="cb-amount" required :error="errors.amount">
            <div class="relative">
              <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#4B5F59]">Rp</span>
              <input
                id="cb-amount"
                v-model.number="form.amount"
                type="number"
                min="0"
                step="any"
                placeholder="0"
                :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD] pl-9', errors.amount ? inputErrorClass : '']"
              />
            </div>
          </UiField>
          <UiField label="Tanggal" for-id="cb-date" required>
            <input
              id="cb-date"
              v-model="form.entry_date"
              type="date"
              :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD]']"
            />
          </UiField>
        </div>

        <!-- Baris 3: Kategori Biaya * / Kategori * -->
        <div>
          <label for="cb-scope" class="block text-sm font-medium text-[#0F2A24]">
            {{ form.entry_type === 'pengeluaran' ? 'Kategori Biaya' : 'Kategori' }}<span class="ml-0.5 font-semibold text-[#B42318]" aria-hidden="true">*</span>
          </label>
          <select
            v-if="form.entry_type === 'pengeluaran'"
            id="cb-scope"
            v-model="form.cost_scope"
            class="mt-1.5 block h-[44px] w-full rounded-[10px] border border-[#D7E0DD] bg-white px-3.5 text-sm text-[#0F2A24] focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal"
          >
            <option value="belanja_bahan">Belanja Bahan</option>
            <option value="operasional">Operasional</option>
            <option value="pemakaian_batch">Pemakaian Batch</option>
          </select>
          <select
            v-else
            id="cb-scope"
            class="mt-1.5 block h-[44px] w-full rounded-[10px] border border-[#D7E0DD] bg-white px-3.5 text-sm text-[#0F2A24] focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal"
          >
            <option value="penjualan">Penjualan</option>
          </select>
          <p class="mt-1.5 text-[12px] text-[#4B5F59]">
            <template v-if="form.entry_type === 'pemasukan'">Catatan pemasukan usaha akan menambah total pemasukan dan laba bersih bulan ini.</template>
            <template v-else-if="form.cost_scope === 'pemakaian_batch'">Pemakaian Batch dipakai untuk menghitung HPP dan tidak menambah total pengeluaran.</template>
            <template v-else-if="form.cost_scope === 'belanja_bahan'">Belanja bahan masuk ke persediaan dan dihitung ke HPP saat dipakai pada batch produksi.</template>
            <template v-else>Biaya operasional rutin seperti listrik, gas, kemasan, atau sewa.</template>
          </p>
        </div>

        <!-- Sub-card HITUNG HPP BATCH -->
        <div v-if="isBatch" class="mt-4 min-w-0 max-w-full rounded-[14px] border border-[#D7E0DD] bg-[#F7FAF9]/70 p-4">
          <p class="mb-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#0F2A24]">HITUNG HPP BATCH</p>
          <div class="grid min-w-0 max-w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <UiField label="Unit Produksi" for-id="cb-units" :error="errors.units" helper="Minimal 1.">
              <div class="relative">
                <input
                  id="cb-units"
                  v-model.number="form.units_produced"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="30"
                  :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD] bg-white pr-14', errors.units ? inputErrorClass : '']"
                />
                <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#4B5F59]">porsi</span>
              </div>
            </UiField>
            <UiField label="Target Margin" for-id="cb-margin" helper="0 sampai 500%.">
              <div class="relative">
                <input
                  id="cb-margin"
                  type="number"
                  min="0"
                  max="500"
                  step="1"
                  placeholder="30"
                  :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD] bg-white pr-8']"
                />
                <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#4B5F59]">%</span>
              </div>
            </UiField>
          </div>
        </div>

        <!-- Sub-card DETAIL PERSEDIAAN -->
        <div v-else-if="isMaterial" class="mt-4 min-w-0 max-w-full rounded-[14px] border border-[#D7E0DD] bg-[#F7FAF9]/70 p-4">
          <p class="mb-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#0F2A24]">DETAIL PERSEDIAAN</p>
          <div class="grid min-w-0 max-w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <UiField label="Qty Beli" for-id="cb-qty" :error="errors.qty">
              <input
                id="cb-qty"
                v-model.number="form.qty_purchased"
                type="number"
                min="0"
                step="any"
                placeholder="7"
                :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD] bg-white', errors.qty ? inputErrorClass : '']"
              />
            </UiField>
            <UiField label="Satuan" for-id="cb-unit">
              <input
                id="cb-unit"
                v-model="unitLabel"
                type="text"
                placeholder="kg"
                :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD] bg-white']"
              />
            </UiField>
          </div>
        </div>

        <p v-if="serverError" class="rounded-control bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">{{ serverError }}</p>
      </div>

      <footer class="flex min-w-0 max-w-full items-center justify-between border-t border-[#D7E0DD] px-6 py-4 max-md:flex-wrap max-md:gap-2">
        <button
          type="button"
          class="inline-flex h-[44px] items-center rounded-[10px] px-4 text-sm font-medium text-[#0F2A24] transition hover:text-[#065F46]"
          @click="$emit('close')"
        >
          Batal
        </button>
        <button
          type="submit"
          :disabled="saving"
          class="inline-flex h-[44px] items-center rounded-[10px] bg-[#065F46] px-5 text-sm font-medium text-white transition hover:bg-[#044E3B] disabled:opacity-50"
        >
          {{ saving ? 'Menyimpan...' : 'Simpan Catatan' }}
        </button>
      </footer>
    </form>
  </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import type { CashbookCostScope, CashbookEntry, CashbookEntryType } from '../../types';
import { batchCost, hppPerUnit, scopeOf, unitEffectiveCost, type RecipeItem } from '../../lib/cashbook';
import { formatRupiah } from '../../lib/format';
import type { StoredRecipe } from '../../lib/recipeStore';
import UiButton from '../ui/UiButton.vue';
import UiField from '../ui/UiField.vue';
import UiFormNote from '../ui/UiFormNote.vue';
import UiTabs from '../ui/UiTabs.vue';
import { inputClass, inputErrorClass } from '../ui/inputClass';

export interface CashbookEntryPayload {
  entry_type: CashbookEntryType;
  cost_scope: CashbookCostScope;
  title: string;
  amount: number;
  units_produced: number;
  qty_purchased: number | null;
  purchase_unit: string | null;
  unit_effective_cost: number | null;
  entry_date: string;
  recipe: StoredRecipe | null;
}

const props = defineProps<{
  initial?: CashbookEntry | null;
  initialRecipe?: StoredRecipe | null;
  draft?: { entry_type: CashbookEntryType; cost_scope?: CashbookCostScope; title: string; amount: number; qty_purchased?: number | null; unit_label?: string; entry_date: string } | null;
  materials: Array<{ name: string; unit: string; unitCost: number }>;
  saving?: boolean;
  serverError?: string;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'save', payload: CashbookEntryPayload): void;
}>();

const today = new Date().toISOString().slice(0, 10);
const scopeOptions: Array<{ value: CashbookCostScope; label: string; help: string }> = [
  { value: 'belanja_bahan', label: 'Belanja bahan', help: 'Persediaan bahan baku' },
  { value: 'operasional', label: 'Operasional', help: 'Listrik, gas, sewa' },
  { value: 'pemakaian_batch', label: 'Pemakaian batch', help: 'Hitung HPP produksi' }
];

const source = props.initial;
const form = reactive({
  entry_type: (source?.entry_type ?? props.draft?.entry_type ?? 'pengeluaran') as CashbookEntryType,
  cost_scope: (source ? scopeOf(source) : props.draft?.cost_scope ?? 'belanja_bahan') as CashbookCostScope,
  title: source?.title ?? props.draft?.title ?? '',
  amount: source?.amount ?? props.draft?.amount ?? (null as unknown as number),
  units_produced: source?.units_produced || (null as unknown as number),
  qty_purchased: source?.qty_purchased ?? props.draft?.qty_purchased ?? null,
  entry_date: source?.entry_date ?? props.draft?.entry_date ?? today
});
const unitLabel = ref(props.draft?.unit_label ?? '');
const packagingOps = ref<number>(props.initialRecipe?.packagingOps ?? 0);
const recipe = reactive<RecipeItem[]>(
  props.initialRecipe?.items?.length ? props.initialRecipe.items.map((item) => ({ ...item })) : [{ name: '', qty: 0, unit: '', unitCost: 0 }]
);
const errors = reactive<{ title?: string; amount?: string; qty?: string; units?: string; recipe?: string }>({});

const isBatch = computed(() => form.entry_type === 'pengeluaran' && form.cost_scope === 'pemakaian_batch');
const isMaterial = computed(() => form.entry_type === 'pengeluaran' && form.cost_scope === 'belanja_bahan');
const effectiveCost = computed(() => unitEffectiveCost(form.amount, Number(form.qty_purchased)));
const batch = computed(() => batchCost(recipe, packagingOps.value));
const batchHpp = computed(() => hppPerUnit(batch.value.total, form.units_produced));

const titlePlaceholder = computed(() => {
  if (form.entry_type === 'pemasukan') return 'Contoh: Penjualan roti kopi susu';
  if (isBatch.value) return 'Contoh: Roti kopi susu';
  if (isMaterial.value) return 'Contoh: Belanja tepung terigu';
  return 'Contoh: Listrik, gas, dan air';
});

function setType(type: CashbookEntryType) {
  form.entry_type = type;
  if (type === 'pengeluaran' && form.cost_scope === 'penjualan') form.cost_scope = 'belanja_bahan';
}

function addRecipeItem() {
  recipe.push({ name: '', qty: 0, unit: '', unitCost: 0 });
}

function fillUnitCost(item: RecipeItem) {
  const match = props.materials.find((material) => material.name.toLowerCase() === item.name.trim().toLowerCase());
  if (!match) return;
  item.unitCost = Math.round(match.unitCost);
  if (!item.unit) item.unit = match.unit;
}

function submit() {
  Object.keys(errors).forEach((key) => delete errors[key as keyof typeof errors]);
  if (!form.title.trim()) errors.title = 'Judul wajib diisi.';

  if (isBatch.value) {
    const validItems = recipe.filter((item) => item.name.trim() && Number(item.qty) > 0);
    if (!validItems.length) errors.recipe = 'Isi minimal satu bahan dengan qty terpakai lebih dari 0.';
    if (!(Number(form.units_produced) >= 1) || !Number.isInteger(Number(form.units_produced))) errors.units = 'Unit produksi minimal 1.';
    if (Object.keys(errors).length) return;
    const total = batch.value.total;
    emit('save', {
      entry_type: 'pengeluaran',
      cost_scope: 'pemakaian_batch',
      title: form.title.trim(),
      amount: Math.round(total),
      units_produced: Number(form.units_produced),
      qty_purchased: null,
      purchase_unit: null,
      unit_effective_cost: null,
      entry_date: form.entry_date || today,
      recipe: { items: validItems.map((item) => ({ ...item, qty: Number(item.qty), unitCost: Number(item.unitCost) })), packagingOps: batch.value.packagingOps }
    });
    return;
  }

  if (!(Number(form.amount) > 0)) errors.amount = 'Nominal harus lebih dari 0.';
  if (isMaterial.value && !(Number(form.qty_purchased) > 0)) errors.qty = 'Qty harus lebih dari 0.';
  if (Object.keys(errors).length) return;

  emit('save', {
    entry_type: form.entry_type,
    cost_scope: form.entry_type === 'pemasukan' ? 'penjualan' : form.cost_scope,
    title: unitLabel.value && isMaterial.value && !form.title.includes(unitLabel.value)
      ? `${form.title.trim()} ${form.qty_purchased} ${unitLabel.value}`
      : form.title.trim(),
    amount: Number(form.amount),
    units_produced: 0,
    qty_purchased: isMaterial.value ? Number(form.qty_purchased) : null,
    purchase_unit: isMaterial.value ? unitLabel.value.trim() : null,
    unit_effective_cost: isMaterial.value ? effectiveCost.value : null,
    entry_date: form.entry_date || today,
    recipe: null
  });
}
</script>
