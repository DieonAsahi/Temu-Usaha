<template>
  <!--
    Buku Kas & HPP sesuai Figma (8:8952 data, 8:9577 kosong, Modal Catat Transaksi)
    dengan logika Blueprint v2.4: catat 1-klik harga efektif, HPP multi-bahan, simulasi margin sejati, Pricing Advisor 4 zona.
  -->
  <div class="w-full max-w-full min-w-0 overflow-x-hidden space-y-12 pb-16 pt-4 lg:pt-12">
    <!-- Header 8/4 -->
    <header class="flex min-w-0 max-w-full flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div class="min-w-0 max-w-full">
        <h1 class="text-[28px] font-semibold leading-9 tracking-[-0.02em] text-[#0F2A24] lg:text-[40px] lg:leading-[48px]">Ketahui untung usahamu dengan jelas</h1>
        <p class="mt-2 max-w-[540px] text-[16px] leading-[26px] text-[#4B5F59]">Catat belanja bahan dan pemakaian produksi, lihat HPP per unit, lalu tentukan harga jual yang aman.</p>
      </div>
      <div class="flex min-w-0 max-w-full shrink-0 flex-wrap gap-3">
        <label class="relative block">
          <span class="sr-only">Periode</span>
          <UiIcon name="calendar" :size="16" class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4B5F59]" />
          <select
            v-model="selectedMonth"
            class="h-[44px] appearance-none rounded-[10px] border border-[#D7E0DD] bg-white pl-10 pr-10 text-sm font-medium text-[#0F2A24] focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal"
          >
            <option v-for="month in monthOptions" :key="month" :value="month">{{ monthLabel(month) }}</option>
          </select>
          <svg class="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6" /></svg>
        </label>
        <button
          type="button"
          :disabled="!user"
          class="inline-flex h-[44px] items-center gap-2 rounded-[10px] bg-[#065F46] px-4 text-sm font-medium text-white transition hover:bg-[#044E3B] disabled:cursor-not-allowed disabled:opacity-50"
          @click="openCreate()"
        >
          <UiIcon name="plus" :size="18" />
          Catat Transaksi
        </button>
      </div>
    </header>

    <p v-if="!user" class="rounded-card border border-line bg-white p-6 text-sm text-ink-2">Masuk untuk menyimpan catatan pribadimu. Buku kas tidak pernah ditampilkan ke pengguna lain.</p>
    <p v-if="error" class="rounded-control bg-danger-bg px-4 py-3 text-sm text-danger" role="alert">{{ error }}</p>

    <!-- Banner 1-klik dari paket beli bareng -->
    <section v-if="pendingDraft" class="-mt-6 flex w-full max-w-full min-w-0 overflow-x-hidden flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#8BCDB6] bg-[#E3F1EC] px-5 py-3.5">
      <div class="flex min-w-0 max-w-full items-center gap-3">
        <UiIcon name="info" :size="18" class="shrink-0 text-[#065F46]" />
        <p class="min-w-0 break-words text-sm text-[#0F2A24]">
          <span class="font-semibold">Paket beli bareng belum dicatat.</span>
          {{ pendingDraft.title }} · {{ formatRupiah(pendingDraft.amount) }}
          <template v-if="pendingDraft.qty_purchased"> · harga efektif {{ formatRupiah(pendingDraft.amount / pendingDraft.qty_purchased) }}/{{ pendingDraft.unit_label || 'satuan' }}</template>
        </p>
      </div>
      <button
        type="button"
        class="inline-flex h-[36px] items-center rounded-[10px] border border-[#D7E0DD] bg-white px-3.5 text-xs font-medium text-[#0F2A24] transition hover:bg-[#F7FAF9]"
        @click="openCreate(pendingDraft)"
      >
        Catat ke Buku Kas
      </button>
    </section>

    <!-- Loading skeleton -->
    <section v-if="user && isLoading" class="w-full max-w-full min-w-0 overflow-x-hidden space-y-6" aria-label="Memuat Buku Kas">
      <div class="grid min-w-0 max-w-full gap-6 max-md:grid-cols-1 lg:grid-cols-12">
        <div class="h-56 animate-pulse rounded-[16px] bg-white/80 lg:col-span-5" />
        <div class="h-56 animate-pulse rounded-[16px] bg-white/80 lg:col-span-7" />
      </div>
    </section>

    <!-- State kosong -->
    <template v-else-if="user && !isLoading && entries.length === 0">
      <section class="w-full max-w-full min-w-0 overflow-x-hidden rounded-[16px] border border-[#D7E0DD] bg-white px-6 py-16 text-center">
        <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7FAF9] text-[#42A08A]">
          <UiIcon name="book-open" :size="24" />
        </span>
        <h3 class="mt-5 text-[20px] font-semibold leading-[28px] text-[#0F2A24]">Buku Kas kamu masih kosong</h3>
        <p class="mx-auto mt-2 max-w-[440px] text-[14px] leading-[22px] text-[#4B5F59]">
          Catat belanja bahan pertamamu, atau catat otomatis dari paket beli bareng yang sudah selesai.
        </p>
        <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            class="inline-flex h-[44px] items-center rounded-[10px] border border-[#D7E0DD] bg-white px-5 text-sm font-medium text-[#0F2A24] transition hover:bg-[#F7FAF9]"
            @click="$emit('open-community')"
          >
            Lihat Paket Beli Bareng →
          </button>
          <button
            type="button"
            class="inline-flex h-[44px] items-center rounded-[10px] px-4 text-sm font-medium text-[#0F2A24] transition hover:text-[#065F46]"
            @click="openCreate()"
          >
            Pelajari cara hitung HPP
          </button>
        </div>
      </section>
      <p class="mt-5 flex items-center justify-center gap-2 text-[13px] text-[#7A8C86]">
        <UiIcon name="info" :size="16" class="shrink-0" />
        Pemasukan, pengeluaran, laba, dan HPP per unit akan tampil di sini setelah ada catatan.
      </p>
    </template>

    <template v-else-if="user && !isLoading && entries.length > 0">
      <!-- Ringkasan keuangan dan HPP -->
      <section class="grid w-full max-w-full min-w-0 overflow-x-hidden gap-6 max-md:grid-cols-1 max-md:w-full lg:grid-cols-12" aria-label="Ringkasan keuangan dan HPP">
        <article class="flex flex-col rounded-card bg-brand p-8 text-white max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5 lg:col-span-5">
          <p class="micro-label text-mint">HPP per unit · batch terakhir</p>
          <p class="mt-3 text-[40px] font-semibold leading-[48px]">{{ batchInfo ? formatRupiah(batchInfo.hpp) : 'Rp0' }}</p>
          <p class="mt-2 text-sm text-mint-tint">
            <template v-if="batchInfo">{{ formatRupiah(batchInfo.cost) }} bahan terpakai dibagi {{ batchInfo.units }} unit {{ batchInfo.entry.title }}</template>
            <template v-else>Catat pemakaian batch untuk menghitung HPP per unit.</template>
          </p>
          <button type="button" class="mt-auto inline-flex items-center gap-1 pt-8 text-left text-sm font-medium text-white underline-offset-4 hover:underline" @click="scrollTo('simulasi')">
            Lanjut ke simulasi harga jual
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6 6 6-6 6" /></svg>
          </button>
        </article>
        <div class="grid gap-6 max-md:grid-cols-1 max-md:min-w-0 max-md:w-full max-md:max-w-full lg:col-span-7">
          <article class="rounded-card border border-line bg-white p-8 max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5">
            <p class="micro-label text-ink-3">Laba bersih</p>
            <p :class="['mt-3 text-[40px] font-semibold leading-[48px]', totals.net < 0 ? 'text-danger' : 'text-ink']">{{ formatRupiah(totals.net) }}</p>
            <p class="mt-2 text-sm text-ink-2">Pemasukan dikurangi pengeluaran, {{ monthLabel(selectedMonth) }}</p>
          </article>
          <div class="grid gap-6 max-md:min-w-0 max-md:w-full max-md:max-w-full sm:grid-cols-2">
            <article class="rounded-card border border-line bg-white p-6 max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5">
              <p class="micro-label text-ink-3">Pemasukan</p>
              <p class="mt-2 text-[28px] font-semibold leading-9 text-ink">{{ formatRupiah(totals.income) }}</p>
              <p class="mt-1 text-sm text-ink-2">{{ totals.incomeCount }} catatan penjualan</p>
            </article>
            <article class="rounded-card border border-line bg-white p-6 max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5">
              <p class="micro-label text-ink-3">Pengeluaran</p>
              <p class="mt-2 text-[28px] font-semibold leading-9 text-ink">{{ formatRupiah(totals.expenses) }}</p>
              <p class="mt-1 text-sm text-ink-2">Belanja bahan dan operasional</p>
            </article>
          </div>
        </div>
      </section>

      <!-- Akuntansi bahan -->
      <section class="w-full max-w-full min-w-0 overflow-x-hidden" aria-labelledby="akuntansi-title">
        <p class="micro-label text-ink-3">Akuntansi bahan</p>
        <h2 id="akuntansi-title" class="mt-1 text-[28px] font-semibold leading-9 text-ink">Belanja bahan dan pemakaian batch dipisah</h2>
        <div class="mt-6 grid min-w-0 max-w-full gap-6 max-md:grid-cols-1 max-md:w-full lg:grid-cols-12">
          <article class="flex flex-col rounded-card border border-line bg-white p-8 max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5 lg:col-span-5">
            <p class="micro-label text-ink-3">Belanja bahan / persediaan</p>
            <p class="mt-3 text-[40px] font-semibold leading-[48px] text-ink">{{ formatRupiah(totals.materialPurchases) }}</p>
            <p class="mt-2 text-sm text-ink-2">Total belanja bahan bulan ini</p>
            <div
              class="mt-6 flex h-3 w-full overflow-hidden rounded-full bg-surface-soft"
              role="img"
              :aria-label="`${Math.round(totals.usedPct)} persen terpakai di batch, ${100 - Math.round(totals.usedPct)} persen sisa persediaan`"
            >
              <div class="h-full bg-brand" :style="{ width: `${totals.usedPct}%` }" />
              <div class="h-full flex-1 bg-mint" />
            </div>
            <div class="mt-auto flex justify-between gap-4 border-t border-line pt-4 text-sm">
              <span class="inline-flex items-center gap-2 text-ink-2"><span class="h-2.5 w-2.5 rounded-full bg-brand" />Terpakai {{ Math.round(totals.usedPct) }}%</span>
              <span class="inline-flex items-center gap-2 text-ink-2"><span class="h-2.5 w-2.5 rounded-full bg-mint" />Sisa persediaan {{ 100 - Math.round(totals.usedPct) }}%</span>
            </div>
          </article>

          <article class="rounded-card border border-line bg-white p-8 max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5 lg:col-span-7">
            <div class="flex min-w-0 items-start justify-between gap-4 max-md:flex-wrap">
              <div class="min-w-0">
                <p class="micro-label text-ink-3">Pemakaian batch terakhir</p>
                <h3 class="mt-1 truncate text-xl font-semibold leading-7 text-ink">{{ batchInfo ? batchInfo.entry.title : 'Belum ada batch' }}</h3>
              </div>
              <UiButton size="sm" variant="secondary" @click="openCreate({ entry_type: 'pengeluaran', cost_scope: 'pemakaian_batch', title: '', amount: 0, entry_date: today })">Hitung Batch</UiButton>
            </div>
            <dl class="mt-6 grid min-w-0 max-w-full gap-4 max-md:grid-cols-1 sm:grid-cols-3">
              <div class="rounded-control bg-surface-soft p-4">
                <dt class="micro-label text-ink-3">Bahan terpakai</dt>
                <dd class="mt-2 text-[28px] font-semibold leading-9 text-ink">{{ formatRupiah(batchInfo?.cost ?? 0) }}</dd>
              </div>
              <div class="rounded-control bg-surface-soft p-4">
                <dt class="micro-label text-ink-3">Unit produksi</dt>
                <dd class="mt-2 text-[28px] font-semibold leading-9 text-ink">{{ batchInfo?.units ?? 0 }} unit</dd>
              </div>
              <div class="rounded-control bg-mint-tint p-4">
                <dt class="micro-label text-brand">HPP per unit</dt>
                <dd class="mt-2 text-[28px] font-semibold leading-9 text-brand">{{ formatRupiah(batchInfo?.hpp ?? 0) }}</dd>
              </div>
            </dl>
            <p v-if="batchRecipeText" class="mt-4 text-sm text-ink-2">Bahan terpakai: {{ batchRecipeText }}</p>
            <p class="mt-4 rounded-control border border-line px-4 py-3 text-sm text-ink-2">
              Pemakaian batch dipakai untuk menghitung HPP dan tidak menambah total pengeluaran.
            </p>
          </article>
        </div>
      </section>

      <!-- Simulasi harga jual (margin sejati) -->
      <section id="simulasi" class="w-full max-w-full min-w-0 overflow-x-hidden" aria-labelledby="simulasi-title">
        <p class="micro-label text-ink-3">Simulasi</p>
        <h2 id="simulasi-title" class="mt-1 text-[28px] font-semibold leading-9 text-ink">Tentukan harga jual dari HPP</h2>
        <div class="mt-6 grid min-w-0 max-w-full gap-6 max-md:grid-cols-1 max-md:w-full lg:grid-cols-12">
          <article class="rounded-card border border-line bg-white p-8 max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5 lg:col-span-4">
            <p class="micro-label text-ink-3">Target untung</p>
            <div class="mt-3">
              <UiTabs
                :model-value="marginChoice"
                :tabs="[{ value: '20', label: '20%' }, { value: '30', label: '30%' }, { value: '50', label: '50%' }, { value: 'bebas', label: 'Bebas' }]"
                @update:model-value="(value) => (marginChoice = value)"
              />
            </div>
            <UiField class="mt-6" label="Margin bebas" for-id="margin-free" :error="customMarginError" :helper="customMarginError ? undefined : 'Aktif saat memilih Bebas. Isi 0 sampai 99.'">
              <div class="flex min-w-0">
                <input
                  id="margin-free"
                  v-model.number="customMargin"
                  type="number"
                  min="0"
                  max="99"
                  step="0.5"
                  :disabled="marginChoice !== 'bebas'"
                  placeholder="0 sampai 99"
                  :class="[inputClass, 'rounded-r-none', customMarginError ? inputErrorClass : '']"
                />
                <span class="flex w-11 shrink-0 items-center justify-center rounded-r-control border border-l-0 border-line bg-surface-soft text-sm text-ink-2">%</span>
              </div>
            </UiField>
            <UiField v-if="!batchInfo" class="mt-6" label="HPP per unit manual (Rp)" for-id="hpp-manual">
              <input id="hpp-manual" v-model.number="manualHpp" type="number" min="0" step="any" :class="inputClass" />
            </UiField>
            <p class="mt-6 text-sm text-ink-2">
              <template v-if="batchInfo">HPP per unit {{ formatRupiah(batchInfo.hpp) }} dari batch {{ batchInfo.entry.title }}.</template>
              <template v-else>Belum ada batch. Isi HPP manual untuk mencoba simulasi.</template>
            </p>
          </article>

          <article class="rounded-card border border-line bg-white p-8 max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-5 lg:col-span-8">
            <p class="micro-label text-ink-3">Harga jual disarankan</p>
            <p class="mt-3 text-[40px] font-semibold leading-[48px] text-brand">{{ activePrice === null ? '—' : formatRupiah(activePrice) }}</p>
            <p class="mt-2 text-sm text-ink-2">per unit, margin sejati {{ activeMarginLabel }}. Rumus: HPP ÷ (1 − margin). Dibulatkan ke atas ke Rp100.</p>
            <div class="mt-6 w-full min-w-0 max-w-full overflow-x-auto rounded-control border border-line">
              <table class="w-full min-w-[520px] text-left text-sm">
                <thead class="bg-surface-soft text-ink-2">
                  <tr>
                    <th scope="col" class="px-4 py-2.5 font-medium">Target untung</th>
                    <th scope="col" class="px-4 py-2.5 font-medium">Harga jual</th>
                    <th scope="col" class="px-4 py-2.5 font-medium">Untung per unit</th>
                    <th scope="col" class="px-4 py-2.5 font-medium">Untung {{ simUnits }} unit</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-line">
                  <tr v-for="row in simulationRows" :key="row.margin" :class="row.active ? 'bg-mint-tint/60' : ''">
                    <td class="px-4 py-3 font-medium text-ink">{{ row.margin }}%</td>
                    <td class="px-4 py-3 text-ink">{{ formatRupiah(row.price) }}</td>
                    <td class="px-4 py-3 text-ink">{{ formatRupiah(row.profit) }}</td>
                    <td class="px-4 py-3 text-ink">{{ formatRupiah(row.profit * simUnits) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>
        </div>
      </section>

      <!-- Pricing Advisor -->
      <PricingAdvisorPanel
        class="min-w-0 max-w-full"
        :user="user"
        :products="myProducts"
        :logs="monthSales"
        :proposals="pricingProposals"
        :default-hpp="batchInfo?.hpp ?? 0"
        @find-materials="$emit('find-materials')"
      />

      <!-- Riwayat kas -->
      <section class="w-full max-w-full min-w-0 overflow-x-hidden" aria-labelledby="riwayat-title">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p class="micro-label text-ink-3">Riwayat</p>
            <h2 id="riwayat-title" class="mt-1 text-[28px] font-semibold leading-9 text-[#0F2A24]">Catatan kas {{ monthLabel(selectedMonth) }}</h2>
          </div>
          <div class="flex min-w-0 max-w-full flex-col gap-3 sm:flex-row sm:items-center">
            <div class="relative w-full min-w-0 max-w-full sm:w-[260px]">
              <svg class="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path stroke-linecap="round" d="m20 20-4-4" /></svg>
              <input v-model="historyQuery" type="search" aria-label="Cari catatan" placeholder="Cari catatan" :class="[inputClass, 'pl-10']" />
            </div>
            <UiTabs
              :model-value="historyFilter"
              :tabs="[{ value: 'semua', label: 'Semua' }, { value: 'masuk', label: 'Masuk' }, { value: 'keluar', label: 'Keluar' }]"
              @update:model-value="(value) => (historyFilter = value as 'semua' | 'masuk' | 'keluar')"
            />
          </div>
        </div>

        <div class="mt-6 w-full min-w-0 max-w-full overflow-hidden rounded-card border border-line bg-white">
          <div class="w-full min-w-0 max-w-full overflow-x-auto">
            <table class="w-full min-w-[760px] text-left text-sm">
              <thead class="bg-surface-soft text-ink-2">
                <tr>
                  <th scope="col" class="w-[156px] px-6 py-2.5 font-medium">Tanggal</th>
                  <th scope="col" class="px-6 py-2.5 font-medium">Catatan</th>
                  <th scope="col" class="w-[230px] px-6 py-2.5 font-medium">Jenis</th>
                  <th scope="col" class="w-[208px] px-6 py-2.5 text-right font-medium">Nominal</th>
                  <th scope="col" class="w-[88px] px-4 py-2.5"><span class="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-line">
                <tr v-if="visibleHistory.length === 0">
                  <td colspan="5" class="px-6 py-10 text-center text-ink-2">Tidak ada catatan yang cocok.</td>
                </tr>
                <tr v-for="entry in visibleHistory" :key="entry.id">
                  <td class="px-6 py-4 text-ink-2">{{ dateText(entry.entry_date) }}</td>
                  <td class="px-6 py-4">
                    <p class="font-medium text-ink">{{ entry.title }}</p>
                    <p class="text-ink-3">{{ entrySubtitle(entry) }}</p>
                  </td>
                  <td class="px-6 py-4">
                    <span :class="['inline-flex rounded-full px-3 py-1 text-xs font-medium', scopeChip(entry)]">{{ COST_SCOPE_LABEL[scopeOf(entry)] }}</span>
                  </td>
                  <td class="px-6 py-4 text-right">
                    <span :class="['font-semibold', scopeOf(entry) === 'pemakaian_batch' ? 'text-ink-3' : entry.entry_type === 'pemasukan' ? 'text-brand' : 'text-ink']">
                      {{ scopeOf(entry) === 'pemakaian_batch' ? '' : entry.entry_type === 'pemasukan' ? '+' : '−' }}{{ formatRupiah(entry.amount) }}
                    </span>
                    <p v-if="scopeOf(entry) === 'pemakaian_batch'" class="text-xs text-ink-3">tidak dihitung pengeluaran</p>
                  </td>
                  <td class="px-4 py-4">
                    <div class="flex justify-end gap-1">
                      <button type="button" class="flex h-9 w-9 items-center justify-center rounded-control text-ink-3 hover:bg-surface-soft hover:text-ink" :aria-label="`Ubah ${entry.title}`" @click="openEdit(entry)">
                        <svg class="h-[18px] w-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M16.86 4.49a2.1 2.1 0 1 1 2.97 2.97L8.5 18.79 4 20l1.21-4.5L16.86 4.49Z" /></svg>
                      </button>
                      <button type="button" class="flex h-9 w-9 items-center justify-center rounded-control text-ink-3 hover:bg-danger-bg hover:text-danger" :aria-label="`Hapus ${entry.title}`" @click="pendingDelete = entry">
                        <svg class="h-[18px] w-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="filteredHistory.length > HISTORY_PAGE" class="flex justify-end border-t border-line px-6 py-4">
            <button type="button" class="text-sm font-medium text-brand hover:underline" @click="showAllHistory = !showAllHistory">
              {{ showAllHistory ? 'Tampilkan lebih sedikit' : `Lihat semua catatan (${filteredHistory.length})` }}
            </button>
          </div>
        </div>
      </section>
    </template>

    <CashbookEntryModal
      v-if="modalOpen"
      :key="modalKey"
      :initial="editing"
      :initial-recipe="editingRecipe"
      :draft="modalDraft"
      :materials="materials"
      :saving="isSaving"
      :server-error="modalError"
      @close="closeModal"
      @save="saveEntry"
    />

    <!-- Konfirmasi hapus -->
    <Teleport to="body">
    <div v-if="pendingDelete" class="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A24]/40 p-6" @click.self="pendingDelete = null">
      <div role="alertdialog" aria-modal="true" aria-labelledby="cb-delete-title" class="w-full max-w-[420px] rounded-modal border border-line bg-white p-6 shadow-overlay">
        <h2 id="cb-delete-title" class="text-xl font-semibold text-ink">Hapus catatan ini?</h2>
        <p class="mt-2 text-sm text-ink-2">"{{ pendingDelete.title }}" akan dihapus dari buku kas dan tidak bisa dikembalikan.</p>
        <div class="mt-6 flex justify-end gap-3">
          <UiButton variant="ghost" @click="pendingDelete = null">Batal</UiButton>
          <UiButton variant="danger" :loading="isSaving" @click="confirmDelete">Hapus</UiButton>
        </div>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { CashbookCostScope, CashbookEntry, CashbookEntryType, UserProfile, WasteCategory } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { useWasteApp } from '../composables/useWasteApp';
import { useModalDismiss } from '../composables/useModalDismiss';
import { COST_SCOPE_LABEL, cashbookTotals, latestBatch, roundUpPrice, scopeOf, sellingPriceForMargin, isValidMargin } from '../lib/cashbook';
import { loadRecipe, removeRecipe, saveRecipe, syncRecipes, type StoredRecipe } from '../lib/recipeStore';
import { formatRupiah } from '../lib/format';
import CashbookEntryModal, { type CashbookEntryPayload } from './cashbook/CashbookEntryModal.vue';
import PricingAdvisorPanel from './cashbook/PricingAdvisorPanel.vue';
import UiButton from './ui/UiButton.vue';
import UiField from './ui/UiField.vue';
import UiIcon from './ui/UiIcon.vue';
import UiTabs from './ui/UiTabs.vue';
import { inputClass, inputErrorClass } from './ui/inputClass';

type Draft = {
  entry_type: CashbookEntryType;
  cost_scope?: CashbookCostScope;
  title: string;
  amount: number;
  qty_purchased?: number | null;
  unit_label?: string;
  entry_date: string;
};

const props = defineProps<{
  user: UserProfile | null;
  allowedCategories?: WasteCategory[];
  prohibitedCategories?: WasteCategory[];
}>();
defineEmits<{ (e: 'find-materials'): void; (e: 'open-community'): void }>();

const {
  cashbookEntries, dailySalesLogs, pricingProposals, pendingCashbookDraft, consumePendingCashbookDraft,
  loadCashbook, addCashbookEntry, updateCashbookEntry, deleteCashbookEntry, loadDailySalesLogs, loadPricingProposals
} = useTemuFeatures();
const { showcaseProducts } = useWasteApp();

const today = new Date().toISOString().slice(0, 10);
const HISTORY_PAGE = 5;
const error = ref('');
const isLoading = ref(true);
const isSaving = ref(false);
const entries = computed(() => cashbookEntries.value);

// Periode bulanan
const selectedMonth = ref(today.slice(0, 7));
const monthOptions = computed(() => {
  const months = new Set<string>([today.slice(0, 7), ...entries.value.map((entry) => entry.entry_date.slice(0, 7))]);
  return [...months].sort().reverse();
});
const monthEntries = computed(() => entries.value.filter((entry) => entry.entry_date.startsWith(selectedMonth.value)));
const totals = computed(() => cashbookTotals(monthEntries.value));
const batchInfo = computed(() => latestBatch(entries.value));
const batchRecipeText = computed(() => {
  if (!batchInfo.value) return '';
  const recipe = loadRecipe(batchInfo.value.entry.id);
  if (!recipe) return '';
  const parts = recipe.items.map((item) => `${item.name} ${formatQty(item.qty)} ${item.unit} (${formatRupiah(item.qty * item.unitCost)})`);
  if (recipe.packagingOps > 0) parts.push(`kemasan & operasional (${formatRupiah(recipe.packagingOps)})`);
  return parts.join(' + ') + '.';
});

// Simulasi margin sejati
const marginChoice = ref('30');
const customMargin = ref<number | null>(null);
const manualHpp = ref<number>(0);
const simHpp = computed(() => batchInfo.value?.hpp ?? (Number(manualHpp.value) || 0));
const simUnits = computed(() => batchInfo.value?.units ?? 1);
const activeMargin = computed<number | null>(() => {
  if (marginChoice.value !== 'bebas') return Number(marginChoice.value);
  return customMargin.value === null || customMargin.value === undefined || (customMargin.value as unknown) === '' ? null : Number(customMargin.value);
});
const customMarginError = computed(() => {
  if (marginChoice.value !== 'bebas' || activeMargin.value === null) return '';
  return isValidMargin(activeMargin.value) ? '' : 'Margin harus 0 sampai kurang dari 100.';
});
const activePrice = computed(() => {
  if (activeMargin.value === null || !isValidMargin(activeMargin.value) || simHpp.value <= 0) return null;
  return roundUpPrice(sellingPriceForMargin(simHpp.value, activeMargin.value) ?? 0);
});
const activeMarginLabel = computed(() => (activeMargin.value === null ? '—' : `${String(activeMargin.value).replace('.', ',')}%`));
const simulationRows = computed(() => {
  const margins = [20, 30, 50];
  if (marginChoice.value === 'bebas' && activeMargin.value !== null && isValidMargin(activeMargin.value) && !margins.includes(activeMargin.value)) {
    margins.push(activeMargin.value);
  }
  return margins.map((margin) => {
    const price = roundUpPrice(sellingPriceForMargin(simHpp.value, margin) ?? 0);
    return { margin, price, profit: Math.max(0, price - simHpp.value), active: margin === activeMargin.value };
  });
});

// Pricing Advisor
const myProducts = computed(() => showcaseProducts.value.filter((product) => product.owner_id === props.user?.id));
const monthSales = computed(() => dailySalesLogs.value.filter((log) => log.sale_date.startsWith(selectedMonth.value)));

// Riwayat
const historyQuery = ref('');
const historyFilter = ref<'semua' | 'masuk' | 'keluar'>('semua');
const showAllHistory = ref(false);
const filteredHistory = computed(() => {
  const q = historyQuery.value.trim().toLowerCase();
  return monthEntries.value
    .filter((entry) => historyFilter.value === 'semua' || (historyFilter.value === 'masuk' ? entry.entry_type === 'pemasukan' : entry.entry_type === 'pengeluaran'))
    .filter((entry) => !q || entry.title.toLowerCase().includes(q))
    .sort((a, b) => b.entry_date.localeCompare(a.entry_date));
});
const visibleHistory = computed(() => (showAllHistory.value ? filteredHistory.value : filteredHistory.value.slice(0, HISTORY_PAGE)));

// Bahan dari catatan belanja (untuk mengisi harga efektif di batch)
const materials = computed(() => {
  const map = new Map<string, { name: string; unit: string; unitCost: number }>();
  for (const entry of [...entries.value].sort((a, b) => a.entry_date.localeCompare(b.entry_date))) {
    if (scopeOf(entry) !== 'belanja_bahan' || !entry.qty_purchased) continue;
    const parsed = parseMaterial(entry.title);
    map.set(parsed.name.toLowerCase(), {
      name: parsed.name,
      unit: parsed.unit,
      unitCost: entry.unit_effective_cost || entry.amount / entry.qty_purchased
    });
  }
  return [...map.values()];
});

function parseMaterial(title: string) {
  const cleaned = title.replace(/^(belanja|beli|patungan:?)\s+/i, '').trim();
  const match = cleaned.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*([a-zA-Z]+)$/);
  if (match) return { name: match[1], unit: match[3] };
  return { name: cleaned, unit: '' };
}

// Modal
const modalOpen = ref(false);
const modalKey = ref(0);
const editing = ref<CashbookEntry | null>(null);
const editingRecipe = ref<StoredRecipe | null>(null);
const modalDraft = ref<Draft | null>(null);
const modalError = ref('');
const pendingDelete = ref<CashbookEntry | null>(null);
const pendingDraft = computed(() => {
  const draft = pendingCashbookDraft.value;
  if (!draft) return null;
  const draftProductName = draft.title.replace(/^belanja\s+/i, '').trim().toLowerCase();
  const draftGroupBuyId = (draft as { group_buy_id?: string | null; groupBuyId?: string | null }).group_buy_id
    ?? (draft as { groupBuyId?: string | null }).groupBuyId;
  const alreadyRecorded = cashbookEntries.value.some((entry) => {
    const entryGroupBuyId = (entry as { group_buy_id?: string | null }).group_buy_id;
    if (draftGroupBuyId && entryGroupBuyId && entryGroupBuyId === draftGroupBuyId) return true;
    const sameAmount = Math.abs(Number(entry.amount)) === Math.abs(Number(draft.amount));
    if (!sameAmount || entry.entry_type !== 'pengeluaran') return false;
    return entry.title === draft.title || (draftProductName.length > 0 && entry.title.toLowerCase().includes(draftProductName));
  });
  return alreadyRecorded ? null : draft;
});
const isAnyModalOpen = computed(() => modalOpen.value || pendingDelete.value !== null);
useModalDismiss(isAnyModalOpen, () => {
  if (pendingDelete.value) pendingDelete.value = null;
  else closeModal();
});

function openCreate(draft?: Draft | null) {
  editing.value = null;
  editingRecipe.value = null;
  modalDraft.value = draft ?? null;
  modalError.value = '';
  modalKey.value += 1;
  modalOpen.value = true;
}

function openEdit(entry: CashbookEntry) {
  editing.value = entry;
  editingRecipe.value = scopeOf(entry) === 'pemakaian_batch' ? loadRecipe(entry.id) : null;
  modalDraft.value = null;
  modalError.value = '';
  modalKey.value += 1;
  modalOpen.value = true;
}

function closeModal() {
  modalOpen.value = false;
  editing.value = null;
}

async function saveEntry(payload: CashbookEntryPayload) {
  if (!props.user) return;
  isSaving.value = true;
  modalError.value = '';
  const { recipe, ...data } = payload;
  try {
    if (editing.value) {
      await updateCashbookEntry(props.user, editing.value.id, data);
      if (recipe) await saveRecipe(props.user.id, editing.value.id, recipe, data.units_produced || 1);
    } else {
      const saved = await addCashbookEntry(props.user, data);
      if (recipe && saved?.id) await saveRecipe(props.user.id, saved.id, recipe, data.units_produced || 1);
      if (modalDraft.value && pendingCashbookDraft.value && modalDraft.value.title === pendingCashbookDraft.value.title) {
        consumePendingCashbookDraft();
      }
    }
    selectedMonth.value = data.entry_date.slice(0, 7);
    closeModal();
  } catch (cause) {
    modalError.value = cause instanceof Error ? cause.message : 'Catatan belum dapat disimpan.';
  } finally {
    isSaving.value = false;
  }
}

async function confirmDelete() {
  if (!props.user || !pendingDelete.value) return;
  isSaving.value = true;
  error.value = '';
  const target = pendingDelete.value;
  try {
    if (scopeOf(target) === 'pemakaian_batch') await removeRecipe(props.user.id, target.id);
    await deleteCashbookEntry(props.user, target.id);
    pendingDelete.value = null;
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Catatan gagal dihapus.';
  } finally {
    isSaving.value = false;
  }
}

// Data
async function refresh() {
  if (!props.user) {
    cashbookEntries.value = [];
    return;
  }
  isLoading.value = true;
  error.value = '';
  try {
    await loadCashbook(props.user);
    await Promise.allSettled([loadDailySalesLogs(props.user), loadPricingProposals(props.user), syncRecipes(props.user.id)]);
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Buku kas gagal dimuat.';
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => { void refresh(); });
watch(() => props.user?.id, () => { void refresh(); });

// Tampilan
function entrySubtitle(entry: CashbookEntry) {
  const scope = scopeOf(entry);
  if (scope === 'pemakaian_batch') {
    const units = Number(entry.units_produced) || 0;
    return units > 0 ? `${units} unit · HPP ${formatRupiah(entry.amount / units)} per unit` : 'Unit produksi belum diisi';
  }
  if (scope === 'belanja_bahan' && entry.qty_purchased) {
    return `Harga efektif ${formatRupiah(entry.unit_effective_cost || entry.amount / entry.qty_purchased)} per satuan`;
  }
  return entry.entry_type === 'pemasukan' ? 'Pemasukan' : 'Biaya operasional';
}

function scopeChip(entry: CashbookEntry) {
  const scope = scopeOf(entry);
  if (scope === 'penjualan') return 'bg-mint-tint text-brand';
  if (scope === 'belanja_bahan') return 'bg-warning-bg text-warning';
  if (scope === 'pemakaian_batch') return 'border border-line bg-white text-ink-2';
  return 'bg-surface-soft text-ink-2';
}

function monthLabel(month: string) {
  const [year, m] = month.split('-').map(Number);
  const date = new Date(year, (m || 1) - 1, 1);
  return Number.isNaN(date.getTime()) ? month : date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

function dateText(value: string) {
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatQty(value: number) {
  return String(Math.round(value * 100) / 100).replace('.', ',');
}

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>
