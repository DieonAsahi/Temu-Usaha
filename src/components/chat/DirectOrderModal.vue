<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-end justify-center bg-[#0F2A24]/40 max-md:items-center max-md:p-3 sm:items-center sm:p-6" @click.self="$emit('close')">
      <form
        novalidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="direct-order-title"
        class="flex max-h-[90dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-modal border border-line bg-white shadow-overlay max-md:w-[calc(100vw-1.5rem)] max-md:rounded-modal sm:rounded-modal"
        @submit.prevent="submit"
      >
        <header class="flex items-start justify-between gap-3 border-b border-line px-6 py-4 max-md:px-4">
          <div class="min-w-0">
            <h2 id="direct-order-title" class="text-lg font-semibold text-ink">{{ isCounter ? 'Ubah / Tawar Balik' : 'Ajukan Pembelian & Tawar Ongkir' }}</h2>
            <p class="mt-0.5 truncate text-sm text-ink-2">{{ productName }}</p>
          </div>
          <button type="button" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-surface-soft hover:text-ink" aria-label="Tutup" @click="$emit('close')">
            <UiIcon name="x" :size="18" />
          </button>
        </header>

        <div class="flex-1 space-y-4 overflow-y-auto px-6 py-5 max-md:px-4">
          <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
            <div>
              <label for="do-qty" class="text-sm font-medium text-ink">Jumlah ({{ unit }})</label>
              <input id="do-qty" v-model.number="qty" type="number" min="1" step="any" :class="[inputClass, 'mt-1.5']" />
            </div>
            <div>
              <label for="do-price" class="text-sm font-medium text-ink">Harga per {{ unit }} (Rp)</label>
              <input id="do-price" v-model.number="unitPrice" type="number" min="0" step="100" :class="[inputClass, 'mt-1.5']" />
            </div>
          </div>

          <div>
            <label for="do-shipping" class="text-sm font-medium text-ink">Ongkos kirim (Rp)</label>
            <input id="do-shipping" v-model.number="shippingCost" type="number" min="0" step="500" :class="[inputClass, 'mt-1.5']" />
          </div>

          <div>
            <label for="do-note" class="text-sm font-medium text-ink">Catatan (opsional)</label>
            <textarea id="do-note" v-model="note" rows="2" maxlength="200" :class="[inputClass, 'mt-1.5 py-2']" placeholder="Mis. kirim besok pagi atau titik temu COD" />
          </div>

          <div class="rounded-control border border-line bg-surface-soft p-4 text-sm">
            <div class="flex justify-between text-ink-2">
              <span>Subtotal ({{ safeQty }} × {{ formatRupiah(safePrice) }})</span>
              <span class="font-medium text-ink">{{ formatRupiah(subtotal) }}</span>
            </div>
            <div class="mt-1.5 flex justify-between text-ink-2">
              <span>Ongkos kirim</span>
              <span class="font-medium text-ink">{{ formatRupiah(safeShipping) }}</span>
            </div>
            <div class="mt-2 flex justify-between border-t border-line pt-2 font-semibold text-ink">
              <span>Total Bayar</span>
              <span class="text-brand">{{ formatRupiah(total) }}</span>
            </div>
            <p class="mt-1 text-right text-xs text-ink-2">Harga efektif: {{ formatRupiah(effectiveUnit) }}/{{ unit }}</p>
          </div>

          <p v-if="localError || error" class="rounded-control bg-danger-bg px-3 py-2 text-xs text-danger" role="alert">{{ localError || error }}</p>
        </div>

        <footer class="flex items-center justify-end gap-2 border-t border-line px-6 py-4 max-md:px-4">
          <UiButton variant="ghost" type="button" @click="$emit('close')">Batal</UiButton>
          <UiButton type="submit" :loading="busy">{{ isCounter ? 'Kirim Tawaran Balik' : 'Kirim Penawaran' }}</UiButton>
        </footer>
      </form>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { formatRupiah } from '../../lib/format';
import UiButton from '../ui/UiButton.vue';
import UiIcon from '../ui/UiIcon.vue';
import { inputClass } from '../ui/inputClass';

const props = defineProps<{
  productName: string;
  unit: string;
  defaultPrice: number;
  defaultQty?: number;
  defaultShipping?: number;
  isCounter?: boolean;
  busy?: boolean;
  error?: string;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit', payload: { qty: number; unitPrice: number; shippingCost: number; note: string }): void;
}>();

const qty = ref(Math.max(1, Number(props.defaultQty || 1)));
const unitPrice = ref(Math.max(0, Number(props.defaultPrice || 0)));
const shippingCost = ref(Math.max(0, Number(props.defaultShipping || 0)));
const note = ref('');
const localError = ref('');

const safeQty = computed(() => (Number.isFinite(qty.value) && qty.value > 0 ? qty.value : 0));
const safePrice = computed(() => (Number.isFinite(unitPrice.value) && unitPrice.value >= 0 ? unitPrice.value : 0));
const safeShipping = computed(() => (Number.isFinite(shippingCost.value) && shippingCost.value >= 0 ? shippingCost.value : 0));
const subtotal = computed(() => Math.round(safeQty.value * safePrice.value));
const total = computed(() => subtotal.value + Math.round(safeShipping.value));
const effectiveUnit = computed(() => (safeQty.value > 0 ? Math.round(total.value / safeQty.value) : 0));

function submit() {
  if (safeQty.value <= 0) {
    localError.value = 'Jumlah minimal lebih dari 0.';
    return;
  }
  if (safePrice.value <= 0) {
    localError.value = 'Harga per unit harus lebih dari Rp0.';
    return;
  }
  localError.value = '';
  emit('submit', {
    qty: safeQty.value,
    unitPrice: safePrice.value,
    shippingCost: safeShipping.value,
    note: note.value.trim()
  });
}
</script>
