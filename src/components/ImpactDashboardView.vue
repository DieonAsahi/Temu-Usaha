<template>
  <!-- Dampak sesuai Figma (8:9696 data, 8:10040 bagian pribadi kosong). -->
  <div class="min-w-0 space-y-12 pb-16 pt-4 lg:pt-12">
    <header class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div class="max-w-[760px]">
        <p class="micro-label text-ink-3">Dampak</p>
        <h1 class="mt-2 text-[28px] font-semibold leading-9 text-ink lg:text-[40px] lg:leading-[48px]">Hasil belanja bersama, terlihat nyata</h1>
        <p class="mt-2 text-base text-ink-2">Angka kolaborasi di TemuUsaha dan penghematan dari pesanan beli bareng milikmu.</p>
      </div>
      <UiButton variant="secondary" :disabled="savingsRows.length === 0" @click="downloadCsv">
        <template #icon><UiIcon name="file-text" :size="18" /></template>
        Unduh Ringkasan
      </UiButton>
    </header>

    <!-- Dampak kolaborasi platform -->
    <section aria-labelledby="platform-title">
      <p class="micro-label text-ink-3">Dampak kolaborasi</p>
      <h2 id="platform-title" class="mt-1 text-[28px] font-semibold leading-9 text-ink">Pertumbuhan komunitas UMKM</h2>

      <div class="mt-6 grid gap-6 lg:grid-cols-12">
        <article class="rounded-card border border-line bg-white p-8 lg:col-span-7">
          <p class="micro-label text-ink-3">Pesanan selesai</p>
          <p class="mt-3 text-[40px] font-semibold leading-[48px] text-ink">{{ number(completedBuys.length) }}</p>
          <p class="mt-2 text-sm text-ink-2">pesanan beli bareng selesai sejak awal</p>
          <div class="mt-6 border-b border-line" role="img" :aria-label="`Grafik pesanan selesai per bulan: ${monthlyCompleted.map((m) => `${m.label} ${m.count}`).join(', ')}`">
            <div class="flex h-[132px] items-end gap-3">
              <div v-for="(month, index) in monthlyCompleted" :key="month.key" class="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span class="text-xs font-medium text-ink-2">{{ month.count }}</span>
                <div
                  :class="['w-full rounded-t-[4px]', index === monthlyCompleted.length - 1 ? 'bg-brand' : 'bg-mint']"
                  :style="{ height: `${Math.max(4, (month.count / maxMonthly) * 100)}px` }"
                />
              </div>
            </div>
          </div>
          <div class="mt-2 flex gap-3">
            <span v-for="month in monthlyCompleted" :key="month.key" class="flex-1 text-center text-xs text-ink-3">{{ month.label }}</span>
          </div>
        </article>

        <article class="flex flex-col rounded-card border border-line bg-white p-8 lg:col-span-5">
          <p class="micro-label text-ink-3">UMKM bergabung</p>
          <p class="mt-3 text-[40px] font-semibold leading-[48px] text-ink">{{ number(activeProfiles.length) }}</p>
          <p class="mt-2 text-sm text-ink-2">pelaku usaha terdaftar di TemuUsaha</p>
          <p class="mt-auto border-t border-line pt-4 text-sm text-ink-2">
            <span class="font-semibold text-brand">+{{ number(newProfilesThisMonth) }}</span> bergabung bulan ini
          </p>
        </article>

        <article class="flex flex-col rounded-card border border-line bg-white p-8 lg:col-span-5">
          <p class="micro-label text-ink-3">Komunitas aktif</p>
          <p class="mt-3 text-[40px] font-semibold leading-[48px] text-ink">{{ number(activeCommunities) }}</p>
          <p class="mt-2 text-sm text-ink-2">komunitas punya paket beli bareng dalam 30 hari terakhir</p>
          <p class="mt-auto border-t border-line pt-4 text-sm text-ink-2">dari {{ number(groups.length) }} komunitas yang terbentuk</p>
        </article>

        <article class="rounded-card border border-line bg-white p-8 lg:col-span-7">
          <p class="micro-label text-ink-3">Item katalog</p>
          <p class="mt-3 text-[40px] font-semibold leading-[48px] text-ink">{{ number(catalogTotal) }}</p>
          <p class="mt-2 text-sm text-ink-2">barang dan bahan baku dipajang</p>
          <ul class="mt-6 space-y-4">
            <li v-for="row in categoryRows" :key="row.label">
              <div class="flex justify-between text-sm"><span class="text-ink">{{ row.label }}</span><span class="text-ink-2">{{ number(row.count) }}</span></div>
              <div class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-soft">
                <div class="h-full rounded-full bg-teal" :style="{ width: `${catalogTotal ? (row.count / catalogTotal) * 100 : 0}%` }" />
              </div>
            </li>
          </ul>
        </article>
      </div>
    </section>

    <!-- Ringkasan pribadi -->
    <section aria-labelledby="personal-title">
      <p class="micro-label text-ink-3">Ringkasanmu</p>
      <h2 id="personal-title" class="mt-1 text-[28px] font-semibold leading-9 text-ink">Penghematan dan transaksi pribadimu</h2>

      <div v-if="!currentUser || savingsRows.length === 0" class="mt-6 rounded-card border border-line bg-white px-6 py-16 text-center">
        <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="bar-chart" :size="28" /></span>
        <h3 class="mt-5 text-xl font-semibold text-ink">Belum ada penghematan</h3>
        <p class="mx-auto mt-2 max-w-[440px] text-sm text-ink-2">Ikut paket beli bareng di komunitas. Setelah pesanan selesai, selisih harga dengan beli eceran muncul di sini.</p>
        <div class="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <UiButton @click="$emit('go', 'patungan')">Cari Komunitas</UiButton>
          <UiButton variant="secondary" @click="$emit('go', 'cari')">Lihat Katalog Grosir</UiButton>
        </div>
      </div>

      <div v-else class="mt-6 grid gap-6 lg:grid-cols-12">
        <article class="flex flex-col rounded-card bg-brand p-8 text-white lg:col-span-5">
          <p class="micro-label text-mint">Hemat 30 hari terakhir</p>
          <p class="mt-3 text-[40px] font-semibold leading-[48px]">{{ formatRupiah(savings30) }}</p>
          <p class="mt-2 text-sm text-mint-tint">dari {{ savingsRows30.length }} pesanan beli bareng yang selesai</p>
          <button type="button" class="mt-auto pt-8 text-left text-sm font-medium text-white underline-offset-4 hover:underline" @click="$emit('go', 'patungan')">
            Lihat paket beli bareng →
          </button>
        </article>

        <article class="overflow-hidden rounded-card border border-line bg-white lg:col-span-7">
          <div class="border-b border-line px-8 py-6">
            <h3 class="text-xl font-semibold leading-7 text-ink">Rincian penghematan</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[520px] text-left text-sm">
              <thead class="bg-surface-soft text-ink-2">
                <tr>
                  <th scope="col" class="px-8 py-2.5 font-medium">Barang</th>
                  <th scope="col" class="px-4 py-2.5 font-medium">Tanggal</th>
                  <th scope="col" class="px-8 py-2.5 text-right font-medium">Hemat</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-line">
                <tr v-for="row in savingsRows.slice(0, 5)" :key="row.id">
                  <td class="px-8 py-3">
                    <p class="font-medium text-ink">{{ row.product }}</p>
                    <p class="text-ink-3">{{ row.community }} · {{ formatQty(row.qty) }} {{ row.unit }}</p>
                  </td>
                  <td class="px-4 py-3 text-ink-2">{{ row.dateLabel }}</td>
                  <td :class="['px-8 py-3 text-right font-semibold', row.saving >= 0 ? 'text-brand' : 'text-warning']">
                    {{ row.saving >= 0 ? formatRupiah(row.saving) : `Lebih mahal ${formatRupiah(-row.saving)}` }}
                  </td>
                </tr>
              </tbody>
              <tfoot class="border-t border-line">
                <tr>
                  <td class="px-8 py-4 font-semibold text-ink" colspan="2">Total hemat</td>
                  <td class="px-8 py-4 text-right font-semibold text-brand">{{ formatRupiah(totalSavings) }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </article>
      </div>
    </section>

    <!-- Ringkasan transaksi pribadi -->
    <section v-if="currentUser" class="flex flex-col gap-4 rounded-card border border-line bg-white p-8 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="micro-label text-ink-3">Transaksi pribadi</p>
        <p class="mt-2 text-base text-ink">
          <span class="font-semibold">{{ number(personalTransactions) }} transaksi selesai</span>
          dan <span class="font-semibold">{{ number(savingsRows.length) }} pesanan beli bareng</span> tercatat atas namamu.
        </p>
      </div>
      <UiButton variant="secondary" @click="$emit('go', 'aktivitas')">Lihat Aktivitas</UiButton>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { formatRupiah } from '../lib/format';
import type { CommunityGroupBuy } from '../types';
import UiButton from './ui/UiButton.vue';
import UiIcon from './ui/UiIcon.vue';

defineEmits<{ (e: 'go', tab: 'patungan' | 'cari' | 'aktivitas'): void }>();

const { currentUser, profiles, showcaseProducts, impactMetrics, myPersonalImpact } = useWasteApp();
const { groups, groupBuys, groupBuyItems, loadCommunities } = useTemuFeatures();

onMounted(() => {
  if (!groups.value.length) {
    loadCommunities(currentUser.value || undefined).catch(() => { /* data publik belum tersedia */ });
  }
});

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

const isDone = (buy: CommunityGroupBuy) => buy.status === 'completed' || (buy.status === undefined && buy.is_finalized === true);
const completedBuys = computed(() => groupBuys.value.filter(isDone));
const activeProfiles = computed(() => profiles.value.filter((profile) => profile.status_akun === 'aktif' && profile.peran_sistem !== 'admin'));
const newProfilesThisMonth = computed(() => {
  const month = new Date().toISOString().slice(0, 7);
  return activeProfiles.value.filter((profile) => (profile.dibuat_pada || '').startsWith(month)).length;
});
const activeCommunities = computed(() => {
  const ids = new Set(groupBuys.value.filter((buy) => now - new Date(buy.created_at).getTime() <= 30 * DAY).map((buy) => buy.community_id));
  return ids.size;
});

const monthlyCompleted = computed(() => {
  const result: Array<{ key: string; label: string; count: number }> = [];
  const base = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    result.push({
      key,
      label: d.toLocaleDateString('id-ID', { month: 'short' }).replace('.', ''),
      count: completedBuys.value.filter((buy) => buy.created_at.startsWith(key)).length
    });
  }
  return result;
});
const maxMonthly = computed(() => Math.max(1, ...monthlyCompleted.value.map((month) => month.count)));

const activeProducts = computed(() => showcaseProducts.value.filter((product) => product.status === 'aktif'));
const listedSupplies = computed(() => Math.max(0, Number(impactMetrics.value.total_postingan_aktif) || 0));
const catalogTotal = computed(() => activeProducts.value.length + listedSupplies.value);
const categoryRows = computed(() => {
  const counts = new Map<string, number>();
  for (const product of activeProducts.value) counts.set(product.kategori_kreatif, (counts.get(product.kategori_kreatif) || 0) + 1);
  if (listedSupplies.value) counts.set('Pasokan bahan', (counts.get('Pasokan bahan') || 0) + listedSupplies.value);
  return [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 5);
});

/**
 * Penghematan per pesanan (Blueprint 3.2): Selisih = (Harga_Eceran × Qty) − (Harga_Grup × Qty + Ongkir_i).
 * Ongkir_i dibagi sesuai metode paket (proporsional qty/nilai atau rata).
 */
const savingsRows = computed(() => {
  const userId = currentUser.value?.id;
  if (!userId) return [];
  return completedBuys.value
    .map((buy) => {
      const items = groupBuyItems.value.filter((item) => item.group_buy_id === buy.id && (item.is_committed ?? true));
      const mine = items.filter((item) => item.user_id === userId);
      const qty = mine.reduce((total, item) => total + Number(item.quantity || 0), 0);
      if (qty <= 0) return null;
      const totalQty = items.reduce((total, item) => total + Number(item.quantity || 0), 0) || qty;
      const memberCount = new Set(items.map((item) => item.user_id)).size || 1;
      const shipping = Number(buy.shipping_cost || 0);
      const shippingShare = buy.shipping_split_mode === 'equal' ? shipping / memberCount : shipping * (qty / totalQty);
      const retail = Number(buy.retail_ref_price || 0);
      const saving = retail > 0 ? retail * qty - (Number(buy.unit_price || 0) * qty + shippingShare) : 0;
      const community = groups.value.find((group) => group.id === buy.community_id)?.name || 'Komunitas';
      return {
        id: buy.id,
        product: buy.product_name || buy.title,
        community,
        qty,
        unit: buy.unit,
        saving: Math.round(saving),
        date: buy.created_at,
        dateLabel: new Date(buy.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .sort((a, b) => b.date.localeCompare(a.date));
});
const savingsRows30 = computed(() => savingsRows.value.filter((row) => now - new Date(row.date).getTime() <= 30 * DAY));
const savings30 = computed(() => savingsRows30.value.reduce((total, row) => total + Math.max(0, row.saving), 0));
const totalSavings = computed(() => savingsRows.value.reduce((total, row) => total + Math.max(0, row.saving), 0));
const personalTransactions = computed(() => Math.max(0, Number(myPersonalImpact.value.total_transaksi) || 0));

function number(value: number) {
  return Math.round(value).toLocaleString('id-ID');
}

function formatQty(value: number) {
  return String(Math.round(value * 100) / 100).replace('.', ',');
}

function downloadCsv() {
  const header = ['Barang', 'Komunitas', 'Qty', 'Satuan', 'Tanggal', 'Hemat (Rp)'];
  const lines = savingsRows.value.map((row) =>
    [row.product, row.community, row.qty, row.unit, row.date.slice(0, 10), row.saving]
      .map((cell) => {
        const text = String(cell);
        const safe = /^[=+\-@]/.test(text) && typeof cell === 'string' ? `'${text}` : text;
        return `"${safe.replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ringkasan-penghematan-temuusaha.csv';
  link.click();
  URL.revokeObjectURL(url);
}
</script>
