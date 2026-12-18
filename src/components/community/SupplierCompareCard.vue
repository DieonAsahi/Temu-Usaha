<template>
  <details class="min-w-0 rounded-card border border-line bg-white p-4 sm:p-5">
    <summary class="cursor-pointer text-sm font-semibold text-ink">Bandingkan Pemasok (2–3 opsi)</summary>
    <div class="mt-4 space-y-4">
      <p class="text-sm text-ink-2">
        Perbandingan perkiraan untuk {{ formatQty(totalQty) }} {{ unit }}. Tidak mengubah penawaran atau total paket.
      </p>
      <article class="rounded-control border border-brand/30 bg-mint-tint/40 p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-semibold text-ink">Opsi 1 · Paket saat ini</h3>
          <span class="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-brand">Paket aktif</span>
        </div>
        <p class="mt-2 truncate text-sm text-ink-2">{{ supplierName || 'Pemasok paket' }}</p>
        <p class="mt-1 text-sm text-ink-2">
          {{ formatRupiah(unitPrice) }}/{{ unit }} · ongkir {{ formatRupiah(shippingCost) }}
        </p>
      </article>

      <div class="grid gap-3 md:grid-cols-2 max-md:grid-cols-1 max-md:min-w-0 max-md:w-full">
        <article v-for="(option, index) in extraOptions" :key="index" class="min-w-0 space-y-3 rounded-control border border-line p-3">
          <h3 class="font-semibold text-ink">Opsi {{ index + 2 }}</h3>
          <label class="block text-xs font-medium text-ink">
            Nama Pemasok
            <input v-model.trim="option.name" type="text" maxlength="120" placeholder="Nama pemasok" class="mt-1 min-h-10 w-full min-w-0 rounded-control border border-line px-3 text-sm">
          </label>
          <label class="block text-xs font-medium text-ink">
            Harga per {{ unit }} (Rp)
            <input v-model.number="option.unitPrice" type="number" min="0" step="any" placeholder="0" class="mt-1 min-h-10 w-full min-w-0 rounded-control border border-line px-3 text-sm">
          </label>
          <label class="block text-xs font-medium text-ink">
            Ongkir paket (Rp)
            <input v-model.number="option.shipping" type="number" min="0" step="1" placeholder="0" class="mt-1 min-h-10 w-full min-w-0 rounded-control border border-line px-3 text-sm">
          </label>
        </article>
      </div>

      <p v-if="totalQty <= 0" class="rounded-control bg-surface-soft p-3 text-sm text-ink-2">
        Isi porsi paket terlebih dahulu untuk membandingkan biaya per grup.
      </p>
      <template v-else>
        <h3 class="text-sm font-semibold text-ink">Urutan biaya untuk seluruh grup</h3>
        <div v-if="rankedOptions.length" class="grid gap-3 md:grid-cols-2 max-md:grid-cols-1 max-md:min-w-0 max-md:w-full">
          <article v-for="option in rankedOptions" :key="option.key" class="min-w-0 rounded-control border border-line p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h4 class="truncate font-semibold text-ink">{{ option.name }}</h4>
              <span v-if="option.rank === 1" class="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">Paling Hemat</span>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              <div class="flex justify-between gap-3"><dt class="text-ink-2">Total biaya grup</dt><dd class="font-semibold text-ink">{{ formatRupiah(option.total) }}</dd></div>
              <div class="flex justify-between gap-3"><dt class="text-ink-2">Harga efektif/unit</dt><dd class="font-medium text-ink">{{ formatRupiah(option.total / totalQty) }}</dd></div>
            </dl>
            <ul v-if="option.differences.length" class="mt-3 space-y-1 border-t border-line pt-2 text-xs text-ink-2">
              <li v-for="difference in option.differences" :key="difference.key">
                {{ difference.amount === 0 ? 'Biaya sama dengan' : difference.amount > 0 ? `${formatRupiah(difference.amount)} lebih mahal dari` : `${formatRupiah(Math.abs(difference.amount))} lebih murah dari` }}
                {{ difference.name }}
              </li>
            </ul>
          </article>
        </div>
        <p v-else class="rounded-control bg-surface-soft p-3 text-sm text-ink-2">
          Isi nama pemasok, harga per unit, dan ongkir untuk menambahkan opsi pembanding.
        </p>
      </template>
      <p class="text-xs text-ink-3">Kalkulasi ini hanya alat bantu perbandingan lokal; tidak mengirim atau menyimpan data pemasok.</p>
    </div>
  </details>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { formatRupiah } from '../../lib/format';
import { formatQty } from '../../lib/groupBuy';

interface SupplierOptionInput {
  name: string;
  unitPrice: number | null;
  shipping: number | null;
}

const props = defineProps<{
  supplierName: string;
  unitPrice: number;
  shippingCost: number;
  totalQty: number;
  unit: string;
}>();

const extraOptions = reactive<SupplierOptionInput[]>([
  { name: '', unitPrice: null, shipping: 0 },
  { name: '', unitPrice: null, shipping: 0 }
]);

const rankedOptions = computed(() => {
  if (!(props.totalQty > 0) || !Number.isFinite(props.totalQty)) return [];

  const inputs: Array<SupplierOptionInput & { key: string }> = [
    { key: 'current', name: props.supplierName || 'Pemasok paket', unitPrice: props.unitPrice, shipping: props.shippingCost },
    ...extraOptions.map((option, index) => ({ ...option, key: `option-${index + 2}` }))
  ];
  const candidates = inputs.filter((option) => {
    const price = Number(option.unitPrice);
    const shipping = Number(option.shipping);
    return option.name.trim().length > 0
      && option.unitPrice !== null
      && option.shipping !== null
      && Number.isFinite(price)
      && price >= 0
      && Number.isFinite(shipping)
      && shipping >= 0;
  }).map((option) => ({
    ...option,
    total: Number(option.unitPrice) * props.totalQty + Number(option.shipping)
  })).sort((a, b) => a.total - b.total);

  return candidates.map((option, index) => ({
    ...option,
    rank: index + 1,
    differences: candidates
      .filter((other) => other.key !== option.key)
      .map((other) => ({ key: other.key, name: other.name, amount: option.total - other.total }))
  }));
});
</script>
