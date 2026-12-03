<template>
  <div class="mx-auto min-w-0 max-w-5xl space-y-4">
    <section class="min-w-0 rounded-2xl border border-[#D7E0DD] bg-white p-3 sm:p-5 shadow-sm">
      <p class="text-xs font-semibold text-[#065F46]">Aktivitas jejaring</p>
      <h1 class="mt-1 text-xl font-semibold text-slate-900">Ringkasan Kolaborasi UMKM</h1>
      <p class="mt-1.5 max-w-2xl text-sm text-slate-600">Pantau pertumbuhan jejaring, katalog, dan pesanan bersama antar pelaku usaha.</p>
      <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article v-for="metric in metrics" :key="metric.label" class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3.5">
          <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-600">{{ metric.label }}</p>
          <p class="mt-1 text-xl font-bold text-slate-900">{{ metric.value }}</p>
          <p class="mt-1 text-[11px] text-slate-600">{{ metric.help }}</p>
        </article>
      </div>
    </section>
    <section v-if="isAuthenticated" class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:p-5">
      <h2 class="text-base font-semibold text-slate-900">Aktivitas Kolaborasi Saya</h2>
      <p class="mt-1.5 text-sm text-slate-600">{{ personalTransactions }} transaksi usaha telah selesai melalui TemuUsaha.</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { useTemuFeatures } from '../composables/useTemuFeatures';

const { profiles, showcaseProducts, impactMetrics, myPersonalImpact, isAuthenticated } = useWasteApp();
const { groups, groupBuys } = useTemuFeatures();
const activeProducts = computed(() => showcaseProducts.value.filter((product) => product.status === 'aktif').length);
const activeProfiles = computed(() => profiles.value.filter((profile) => profile.status_akun === 'aktif').length);
const completedOrders = computed(() => groupBuys.value.filter((buy) => buy.is_finalized).length);
const listedSupplies = computed(() => Math.max(0, Number(impactMetrics.value.total_postingan_aktif) || 0));
const personalTransactions = computed(() => Math.max(0, Number(myPersonalImpact.value.total_transaksi) || 0));
const metrics = computed(() => [
  { label: 'UMKM Bergabung', value: `${activeProfiles.value} UMKM`, help: 'Profil usaha aktif di jejaring' },
  { label: 'Komunitas Patungan Aktif', value: `${groups.value.length} komunitas`, help: 'Ruang kerja bersama antar usaha' },
  { label: 'Produk & Pasokan Terdaftar', value: `${activeProducts.value + listedSupplies.value} item`, help: 'Item aktif dalam katalog' },
  { label: 'Pesanan Patungan Selesai', value: `${completedOrders.value} pesanan`, help: 'Pesanan komunitas yang telah difiks' }
]);
</script>
