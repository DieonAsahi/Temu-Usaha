<template>
  <!-- Modal Catat Transaksi (Figma "Modal Catat Transaksi" + field Blueprint v2.4 bagian 4.3 Buku Kas & HPP). -->
  <Teleport to="body">
  <div class="fixed inset-0 z-50 flex items-end justify-center bg-[#0F2A24]/40 sm:items-center sm:p-6" @click.self="$emit('close')">
    <form
      novalidate
      role="dialog"
      aria-modal="true"
      aria-labelledby="cashbook-modal-title"
      class="flex max-h-[88dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-modal border border-line bg-white shadow-overlay sm:rounded-modal"
      @submit.prevent="submit"
    >
      <header class="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
        <div>
          <h2 id="cashbook-modal-title" class="text-xl font-semibold leading-7 text-ink">{{ initial ? 'Ubah Catatan' : 'Catat Transaksi' }}</h2>
          <p class="mt-1 text-sm text-ink-2">Catatan hanya terlihat olehmu.</p>
        </div>
        <button type="button" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-surface-soft hover:text-ink" aria-label="Tutup" @click="$emit('close')">
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>

      <div class="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <UiTabs
          :model-value="form.entry_type"
          :tabs="[{ value: 'pemasukan', label: 'Pemasukan' }, { value: 'pengeluaran', label: 'Pengeluaran' }]"
          @update:model-value="(value) => setType(value as CashbookEntryType)"
        />

        <!-- Kategori biaya -->
        <fieldset v-if="form.entry_type === 'pengeluaran'">
          <legend class="text-sm font-medium text-ink">Kategori biaya<span class="ml-0.5 font-semibold text-danger" aria-hidden="true">*</span></legend>
          <div class="mt-2 grid gap-2 sm:grid-cols-3">
            <label
              v-for="option in scopeOptions"
              :key="option.value"
              :class="[
                'flex cursor-pointer flex-col rounded-control border px-3 py-2.5 transition',
                form.cost_scope === option.value ? 'border-brand bg-mint-tint' : 'border-line bg-white hover:bg-surface-soft'
              ]"
            >
              <input v-model="form.cost_scope" type="radio" name="cost-scope" :value="option.value" class="sr-only" />
              <span :class="['text-sm', form.cost_scope === option.value ? 'font-semibold text-brand' : 'font-medium text-ink']">{{ option.label }}</span>
              <span class="text-xs text-ink-3">{{ option.help }}</span>
            </label>
          </div>
        </fieldset>

        <UiField
          :label="isBatch ? 'Nama batch / produk' : 'Judul'"
          for-id="cb-title"
          required
          :error="errors.title"
        >
          <input
            id="cb-title"
            v-model="form.title"
            type="text"
            maxlength="160"
            :placeholder="titlePlaceholder"
            :class="[inputClass, errors.title ? inputErrorClass : '']"
          />
        </UiField>

        <!-- Pemakaian batch: daftar bahan multi-bahan -->
        <template v-if="isBatch">
          <div>
            <p class="text-sm font-medium text-ink">Bahan terpakai</p>
            <p class="text-xs text-ink-3">Harga per satuan otomatis diambil dari catatan belanja bahan.</p>
            <ul class="mt-3 space-y-3">
              <li v-for="(item, index) in recipe" :key="index" class="rounded-control border border-line p-3">
                <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_96px]">
                  <label class="block">
                    <span class="text-xs text-ink-2">Bahan</span>
                    <input
                      v-model="item.name"
                      type="text"
                      :list="`cb-materials`"
                      placeholder="Contoh: Tepung terigu"
                      :class="[inputClass, 'mt-1']"
                      @change="fillUnitCost(item)"
                    />
                  </label>
                  <label class="block">
                    <span class="text-xs text-ink-2">Qty terpakai</span>
                    <input v-model.number="item.qty" type="number" min="0" step="any" :class="[inputClass, 'mt-1']" />
                  </label>
                </div>
                <div class="mt-3 grid gap-3 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:items-end">
                  <label class="block">
                    <span class="text-xs text-ink-2">Satuan</span>
                    <input v-model="item.unit" type="text" placeholder="kg" :class="[inputClass, 'mt-1']" />
                  </label>
                  <label class="block">
                    <span class="text-xs text-ink-2">Harga efektif per satuan (Rp)</span>
                    <input v-model.number="item.unitCost" type="number" min="0" step="any" :class="[inputClass, 'mt-1']" />
                  </label>
                  <button
                    type="button"
                    class="h-11 rounded-control px-3 text-sm font-medium text-danger hover:bg-danger-bg disabled:text-ink-3 disabled:hover:bg-transparent"
                    :disabled="recipe.length === 1"
                    @click="recipe.splice(index, 1)"
                  >
                    Hapus
                  </button>
                </div>
              </li>
            </ul>
            <datalist id="cb-materials">
              <option v-for="material in materials" :key="material.name" :value="material.name">{{ formatRupiah(material.unitCost) }}/{{ material.unit || 'satuan' }}</option>
            </datalist>
            <button type="button" class="mt-3 text-sm font-medium text-brand hover:underline" @click="addRecipeItem">+ Tambah bahan</button>
            <p v-if="errors.recipe" class="mt-2 text-sm text-danger" role="alert">{{ errors.recipe }}</p>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <UiField label="Kemasan & operasional (Rp)" for-id="cb-ops">
              <input id="cb-ops" v-model.number="packagingOps" type="number" min="0" step="any" placeholder="0" :class="inputClass" />
            </UiField>
            <UiField label="Unit produksi" for-id="cb-units" required :error="errors.units">
              <input id="cb-units" v-model.number="form.units_produced" type="number" min="1" step="1" placeholder="Contoh: 30" :class="[inputClass, errors.units ? inputErrorClass : '']" />
            </UiField>
          </div>

          <div class="rounded-control bg-surface-soft p-4">
            <div class="flex justify-between text-sm text-ink-2"><span>Biaya bahan</span><span>{{ formatRupiah(batch.materials) }}</span></div>
            <div class="mt-1 flex justify-between text-sm text-ink-2"><span>Kemasan & operasional</span><span>{{ formatRupiah(batch.packagingOps) }}</span></div>
            <div class="mt-2 flex justify-between border-t border-line pt-2 text-sm font-semibold text-ink"><span>Biaya batch</span><span>{{ formatRupiah(batch.total) }}</span></div>
            <div class="mt-1 flex justify-between text-sm font-semibold text-brand">
              <span>HPP per unit</span><span>{{ batchHpp === null ? 'Isi unit produksi' : formatRupiah(batchHpp) }}</span>
            </div>
            <p class="mt-2 text-xs text-ink-3">Pemakaian batch dipakai untuk menghitung HPP dan tidak menambah total pengeluaran.</p>
          </div>
        </template>

        <template v-else>
          <div :class="['grid gap-4', isMaterial ? 'sm:grid-cols-[minmax(0,1fr)_120px_96px]' : 'sm:grid-cols-2']">
            <UiField :label="isMaterial ? 'Total bayar (Rp)' : 'Nominal (Rp)'" for-id="cb-amount" required :error="errors.amount">
              <input id="cb-amount" v-model.number="form.amount" type="number" min="0" step="any" placeholder="0" :class="[inputClass, errors.amount ? inputErrorClass : '']" />
            </UiField>
            <template v-if="isMaterial">
              <UiField label="Qty dibeli" for-id="cb-qty" required :error="errors.qty">
                <input id="cb-qty" v-model.number="form.qty_purchased" type="number" min="0" step="any" placeholder="7" :class="[inputClass, errors.qty ? inputErrorClass : '']" />
              </UiField>
              <UiField label="Satuan" for-id="cb-unit">
                <input id="cb-unit" v-model="unitLabel" type="text" placeholder="kg" :class="inputClass" />
              </UiField>
            </template>
            <UiField v-else label="Tanggal" for-id="cb-date" required>
              <input id="cb-date" v-model="form.entry_date" type="date" :class="inputClass" />
            </UiField>
          </div>
          <p v-if="isMaterial && effectiveCost > 0" class="rounded-control bg-mint-tint px-3 py-2 text-sm text-brand">
            Harga efektif {{ formatRupiah(effectiveCost) }}/{{ unitLabel || 'satuan' }}
          </p>
        </template>

        <UiField v-if="isBatch || isMaterial" label="Tanggal" for-id="cb-date2" required>
          <input id="cb-date2" v-model="form.entry_date" type="date" :class="inputClass" />
        </UiField>

        <p v-if="serverError" class="rounded-control bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">{{ serverError }}</p>
        <UiFormNote />
      </div>

      <footer class="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
        <UiButton variant="ghost" @click="$emit('close')">Batal</UiButton>
        <UiButton type="submit" :loading="saving">{{ saving ? 'Menyimpan...' : 'Simpan Catatan' }}</UiButton>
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
    unit_effective_cost: isMaterial.value ? effectiveCost.value : null,
    entry_date: form.entry_date || today,
    recipe: null
  });
}
</script>
