<template>
  <!-- Rule-Based Profit & Pricing Advisor, 4 zona (Blueprint v2.4 bagian 3.5, FR-15). -->
  <section class="min-w-0 max-w-full" aria-labelledby="advisor-title">
    <div class="flex min-w-0 max-w-full flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="min-w-0 max-w-full">
        <p class="micro-label text-ink-3">Pricing Advisor</p>
        <h2 id="advisor-title" class="mt-1 text-[28px] font-semibold leading-9 text-ink">Pantau untung per produk</h2>
        <p class="mt-1 max-w-[640px] text-sm text-ink-2">Rekap penjualan harian dibandingkan dengan HPP. Usulan harga dihitung otomatis berdasarkan aturan, tanpa AI.</p>
      </div>
      <UiButton variant="secondary" @click="showForm = !showForm">{{ showForm ? 'Tutup form' : '+ Catat Penjualan' }}</UiButton>
    </div>

    <!-- Form penjualan harian -->
    <form v-if="showForm" novalidate class="mt-6 w-full min-w-0 max-w-full rounded-card border border-line bg-white p-6 max-md:p-4" @submit.prevent="submitSale">
      <div class="grid min-w-0 max-w-full gap-4 max-md:grid-cols-1 md:grid-cols-2 lg:grid-cols-5">
        <UiField label="Produk" for-id="sale-product" required :error="saleErrors.product" class="lg:col-span-2">
          <select id="sale-product" v-model="sale.productId" :class="[inputClass, 'read-only:bg-white']" @change="onProductChange">
            <option value="">Produk lain (ketik nama)</option>
            <option v-for="product in products" :key="product.id" :value="product.id">{{ product.judul_produk }}</option>
          </select>
          <input v-if="!sale.productId" v-model="sale.productName" type="text" placeholder="Nama produk" :class="[inputClass, 'mt-2']" />
        </UiField>
        <UiField label="Qty terjual" for-id="sale-qty" required :error="saleErrors.qty">
          <input id="sale-qty" v-model.number="sale.qty" type="number" min="1" step="1" :class="inputClass" />
        </UiField>
        <UiField label="Harga jual (Rp)" for-id="sale-price" required :error="saleErrors.price">
          <input id="sale-price" v-model.number="sale.price" type="number" min="0" step="any" :class="inputClass" />
        </UiField>
        <UiField label="HPP per unit (Rp)" for-id="sale-hpp" :helper="defaultHpp ? 'Terisi dari batch terakhir' : 'Isi manual jika belum ada batch'">
          <input id="sale-hpp" v-model.number="sale.hpp" type="number" min="0" step="any" :class="inputClass" />
        </UiField>
      </div>
      <div class="mt-4 flex min-w-0 max-w-full flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <UiField label="Tanggal" for-id="sale-date" required class="sm:w-[200px]">
          <input id="sale-date" v-model="sale.date" type="date" :class="inputClass" />
        </UiField>
        <UiButton type="submit" :loading="busy">Simpan Penjualan</UiButton>
      </div>
    </form>

    <p v-if="error" class="mt-4 rounded-control bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">{{ error }}</p>

    <div v-if="rows.length === 0" class="mt-6 min-w-0 max-w-full rounded-card border border-line bg-white px-6 py-10 text-center">
      <p class="text-base font-semibold text-ink">Belum ada penjualan tercatat</p>
      <p class="mx-auto mt-1 max-w-[420px] text-sm text-ink-2">Catat penjualan harian supaya sistem bisa menilai margin tiap produk dan memberi usulan harga.</p>
    </div>

    <ul v-else class="mt-6 grid min-w-0 max-w-full gap-4 max-md:grid-cols-1 lg:grid-cols-2">
      <li v-for="row in rows" :key="row.key" class="flex min-w-0 max-w-full flex-col rounded-card border border-line bg-white p-6 max-md:p-4">
        <div class="flex min-w-0 max-w-full flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h3 class="truncate text-xl font-semibold leading-7 text-ink">{{ row.name }}</h3>
            <p class="text-sm text-ink-2">{{ row.qty }} terjual · harga {{ formatRupiah(row.price) }} · HPP {{ formatRupiah(row.hpp) }}</p>
          </div>
          <span :class="['shrink-0 rounded-full px-3 py-1 text-xs font-semibold', toneClass[ZONE_META[row.advice.zone].tone]]">
            {{ ZONE_META[row.advice.zone].label }}
          </span>
        </div>
        <dl class="mt-4 grid min-w-0 max-w-full grid-cols-2 gap-3">
          <div class="min-w-0 max-w-full rounded-control bg-surface-soft p-3">
            <dt class="micro-label text-ink-3">Margin</dt>
            <dd :class="['mt-1 text-xl font-semibold', row.advice.margin <= 0 ? 'text-danger' : 'text-ink']">{{ row.advice.margin.toFixed(1).replace('.', ',') }}%</dd>
          </div>
          <div class="min-w-0 max-w-full rounded-control bg-surface-soft p-3">
            <dt class="micro-label text-ink-3">Laba bersih</dt>
            <dd :class="['mt-1 text-xl font-semibold', row.profit < 0 ? 'text-danger' : 'text-ink']">{{ formatRupiah(row.profit) }}</dd>
          </div>
        </dl>
        <p class="mt-4 text-sm text-ink-2">{{ row.advice.text }}</p>
        <p v-if="row.advice.zone !== 'stabil'" class="mt-1 text-sm font-medium text-ink">
          Usulan {{ row.advice.zone === 'sehat' ? 'harga promo' : 'harga jual' }}: {{ formatRupiah(row.advice.suggestedPrice) }}
        </p>

        <div v-if="row.decided" class="mt-4 text-sm text-ink-3">{{ row.decided }}</div>
        <div v-else-if="row.advice.zone !== 'stabil'" class="mt-auto flex min-w-0 max-w-full flex-wrap gap-2 pt-4">
          <template v-if="adjusting === row.key">
            <input v-model.number="adjustPrice" type="number" min="0" :class="[inputClass, 'w-36']" aria-label="Harga baru" />
            <UiButton size="sm" :loading="busy" @click="decide(row, 'approve', adjustPrice)">Simpan harga</UiButton>
            <UiButton size="sm" variant="ghost" @click="adjusting = ''">Batal</UiButton>
          </template>
          <template v-else>
            <UiButton size="sm" :disabled="!row.productId" :loading="busy" @click="decide(row, 'approve')">
              {{ row.advice.zone === 'rugi' ? 'Setujui Naik Harga' : row.advice.zone === 'sehat' ? 'Setujui Promo' : 'Setujui' }}
            </UiButton>
            <UiButton v-if="row.advice.zone === 'tipis'" size="sm" variant="secondary" :disabled="!row.productId" @click="startAdjust(row)">Sesuaikan</UiButton>
            <UiButton v-if="row.advice.zone === 'rugi' || row.advice.zone === 'tipis'" size="sm" variant="secondary" @click="$emit('find-materials')">Cari Bahan Lebih Murah</UiButton>
            <UiButton size="sm" variant="ghost" :loading="busy" @click="decide(row, 'dismiss')">Abaikan</UiButton>
          </template>
          <p v-if="!row.productId" class="w-full text-xs text-ink-3">Hubungkan ke produk di etalase agar harga bisa diubah otomatis.</p>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { DailySalesLog, PricingProposal, ShowcaseProduct, UserProfile } from '../../types';
import { ZONE_META, netProfit, pricingAdvice, type PricingAdvice } from '../../lib/cashbook';
import { formatRupiah } from '../../lib/format';
import { useTemuFeatures } from '../../composables/useTemuFeatures';
import UiButton from '../ui/UiButton.vue';
import UiField from '../ui/UiField.vue';
import { inputClass } from '../ui/inputClass';

const props = defineProps<{
  user: UserProfile | null;
  products: ShowcaseProduct[];
  logs: DailySalesLog[];
  proposals: PricingProposal[];
  defaultHpp: number;
}>();
defineEmits<{ (e: 'find-materials'): void }>();

const { addDailySalesLog, createPricingProposal, approvePricingProposal, dismissPricingProposal } = useTemuFeatures();

const toneClass = {
  danger: 'bg-danger-bg text-danger',
  warning: 'bg-warning-bg text-warning',
  neutral: 'bg-surface-soft text-ink-2 border border-line',
  success: 'bg-mint-tint text-brand'
};

const showForm = ref(false);
const busy = ref(false);
const error = ref('');
const adjusting = ref('');
const adjustPrice = ref(0);
const sale = reactive({ productId: '', productName: '', qty: 1, price: 0, hpp: props.defaultHpp || 0, date: new Date().toISOString().slice(0, 10) });
const saleErrors = reactive<{ product?: string; qty?: string; price?: string }>({});

watch(() => props.defaultHpp, (value) => { if (!sale.hpp) sale.hpp = Math.round(value || 0); });

function onProductChange() {
  const product = props.products.find((item) => item.id === sale.productId);
  if (product) sale.price = Number(product.harga) || 0;
}

interface AdvisorRow {
  key: string;
  productId: string | null;
  name: string;
  qty: number;
  price: number;
  hpp: number;
  profit: number;
  advice: PricingAdvice;
  decided: string;
}

const rows = computed<AdvisorRow[]>(() => {
  const groups = new Map<string, DailySalesLog[]>();
  for (const log of props.logs) {
    const key = log.product_id || log.product_name.trim().toLowerCase();
    groups.set(key, [...(groups.get(key) || []), log]);
  }
  return [...groups.entries()].map(([key, logs]) => {
    const qty = logs.reduce((total, log) => total + Number(log.qty_sold || 0), 0);
    const revenue = logs.reduce((total, log) => total + Number(log.qty_sold || 0) * Number(log.selling_price || 0), 0);
    const cost = logs.reduce((total, log) => total + Number(log.qty_sold || 0) * Number(log.unit_hpp || 0), 0);
    const price = qty > 0 ? revenue / qty : 0;
    const hpp = qty > 0 ? cost / qty : 0;
    const latestLog = logs.reduce((a, b) => (a.created_at > b.created_at ? a : b));
    const decision = props.proposals.find(
      (proposal) => proposal.status !== 'pending' && (proposal.product_id ? proposal.product_id === latestLog.product_id : proposal.product_name === latestLog.product_name) && proposal.created_at >= latestLog.created_at
    );
    return {
      key,
      productId: latestLog.product_id || null,
      name: latestLog.product_name,
      qty,
      price,
      hpp,
      profit: netProfit(price, hpp, qty),
      advice: pricingAdvice(price, hpp),
      decided: decision ? (decision.status === 'approved' ? `Disetujui: ${formatRupiah(decision.suggested_price)}` : 'Usulan diabaikan') : ''
    };
  });
});

async function submitSale() {
  Object.keys(saleErrors).forEach((key) => delete saleErrors[key as keyof typeof saleErrors]);
  const product = props.products.find((item) => item.id === sale.productId);
  const name = product?.judul_produk || sale.productName.trim();
  if (!name) saleErrors.product = 'Pilih produk atau ketik namanya.';
  if (!(Number(sale.qty) >= 1)) saleErrors.qty = 'Qty minimal 1.';
  if (!(Number(sale.price) > 0)) saleErrors.price = 'Harga jual harus lebih dari 0.';
  if (Object.keys(saleErrors).length || !props.user) return;
  busy.value = true;
  error.value = '';
  try {
    await addDailySalesLog(props.user, {
      product_id: product?.id || null,
      product_name: name,
      qty_sold: Number(sale.qty),
      selling_price: Number(sale.price),
      unit_hpp: Number(sale.hpp) || 0,
      sale_date: sale.date
    });
    sale.qty = 1;
    showForm.value = false;
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Penjualan belum dapat disimpan.';
  } finally {
    busy.value = false;
  }
}

function startAdjust(row: AdvisorRow) {
  adjusting.value = row.key;
  adjustPrice.value = row.advice.suggestedPrice;
}

async function decide(row: AdvisorRow, action: 'approve' | 'dismiss', customPrice?: number) {
  if (!props.user) return;
  const suggested = customPrice && customPrice > 0 ? customPrice : row.advice.suggestedPrice;
  busy.value = true;
  error.value = '';
  try {
    const proposal = await createPricingProposal(props.user, {
      product_id: row.productId,
      product_name: row.name,
      current_price: row.price,
      unit_hpp: row.hpp,
      margin_pct: row.advice.margin,
      status_category: row.advice.zone,
      suggested_price: suggested,
      recommendation_text: row.advice.text
    });
    if (action === 'approve') await approvePricingProposal(props.user, proposal.id);
    else await dismissPricingProposal(props.user, proposal.id);
    adjusting.value = '';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Usulan belum dapat diproses.';
  } finally {
    busy.value = false;
  }
}
</script>
