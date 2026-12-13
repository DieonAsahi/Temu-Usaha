<template>
<<<<<<< HEAD
  <!--
    Buku Kas & HPP sesuai Figma (8:8952 data, 8:9577 kosong, Modal Catat Transaksi)
    dengan logika Blueprint v2.4: catat 1-klik harga efektif, HPP multi-bahan, simulasi margin sejati, Pricing Advisor 4 zona.
  -->
  <div class="min-w-0 space-y-12 pb-16 pt-4 lg:pt-12">
    <!-- Header 8/4 -->
    <header class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div class="max-w-[760px]">
        <p class="micro-label text-ink-3">Buku Kas &amp; HPP</p>
        <h1 class="mt-2 text-[28px] font-semibold leading-9 text-ink lg:text-[40px] lg:leading-[48px]">Ketahui untung usahamu dengan jelas</h1>
        <p class="mt-2 text-base text-ink-2">Catat pemasukan, belanja bahan, dan pemakaian batch. HPP dan harga jual dihitung otomatis.</p>
      </div>
      <div class="flex shrink-0 flex-wrap gap-3">
        <label class="relative block">
          <span class="sr-only">Periode</span>
          <select
            v-model="selectedMonth"
            class="h-11 appearance-none rounded-control border border-line bg-white pl-4 pr-10 text-sm font-medium text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal"
          >
            <option v-for="month in monthOptions" :key="month" :value="month">{{ monthLabel(month) }}</option>
          </select>
          <svg class="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6" /></svg>
        </label>
        <UiButton :disabled="!user" @click="openCreate()">
          <template #icon><UiIcon name="plus" :size="18" /></template>
          Catat Transaksi
        </UiButton>
      </div>
    </header>

    <p v-if="!user" class="rounded-card border border-line bg-white p-6 text-sm text-ink-2">Masuk untuk menyimpan catatan pribadimu. Buku kas tidak pernah ditampilkan ke pengguna lain.</p>
    <p v-if="error" class="rounded-control bg-danger-bg px-4 py-3 text-sm text-danger" role="alert">{{ error }}</p>

    <!-- Banner 1-klik dari paket beli bareng -->
    <section v-if="pendingDraft" class="-mt-6 flex flex-col gap-3 rounded-card border border-mint bg-mint-tint px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-brand"><UiIcon name="shopping-basket" :size="18" /></span>
        <p class="text-sm text-ink">
          <span class="font-semibold">Paket beli bareng belum dicatat.</span>
          {{ pendingDraft.title }} · {{ formatRupiah(pendingDraft.amount) }}
          <template v-if="pendingDraft.qty_purchased"> · harga efektif {{ formatRupiah(pendingDraft.amount / pendingDraft.qty_purchased) }}/{{ pendingDraft.unit_label || 'satuan' }}</template>
        </p>
      </div>
      <UiButton size="sm" @click="openCreate(pendingDraft)">Catat ke Buku Kas</UiButton>
    </section>

    <!-- State kosong -->
    <section v-if="user && !isLoading && entries.length === 0" class="rounded-card border border-line bg-white px-6 py-16 text-center">
      <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="book-open" :size="28" /></span>
      <h3 class="mt-5 text-xl font-semibold text-ink">Buku Kas kamu masih kosong</h3>
      <p class="mx-auto mt-2 max-w-[440px] text-sm text-ink-2">Mulai dari belanja bahan pertamamu. Setelah ada pemakaian batch, HPP per unit dan simulasi harga jual muncul otomatis.</p>
      <div class="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <UiButton @click="openCreate()">Catat Transaksi Pertama</UiButton>
        <UiButton variant="secondary" @click="$emit('open-community')">Cek Paket Beli Bareng</UiButton>
      </div>
    </section>

    <template v-else-if="user">
      <!-- Ringkasan keuangan dan HPP -->
      <section class="grid gap-6 lg:grid-cols-12" aria-label="Ringkasan keuangan dan HPP">
        <article class="flex flex-col rounded-card bg-brand p-8 text-white lg:col-span-5">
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
        <div class="grid gap-6 lg:col-span-7">
          <article class="rounded-card border border-line bg-white p-8">
            <p class="micro-label text-ink-3">Laba bersih</p>
            <p :class="['mt-3 text-[40px] font-semibold leading-[48px]', totals.net < 0 ? 'text-danger' : 'text-ink']">{{ formatRupiah(totals.net) }}</p>
            <p class="mt-2 text-sm text-ink-2">Pemasukan dikurangi pengeluaran, {{ monthLabel(selectedMonth) }}</p>
          </article>
          <div class="grid gap-6 sm:grid-cols-2">
            <article class="rounded-card border border-line bg-white p-6">
              <p class="micro-label text-ink-3">Pemasukan</p>
              <p class="mt-2 text-[28px] font-semibold leading-9 text-ink">{{ formatRupiah(totals.income) }}</p>
              <p class="mt-1 text-sm text-ink-2">{{ totals.incomeCount }} catatan penjualan</p>
            </article>
            <article class="rounded-card border border-line bg-white p-6">
              <p class="micro-label text-ink-3">Pengeluaran</p>
              <p class="mt-2 text-[28px] font-semibold leading-9 text-ink">{{ formatRupiah(totals.expenses) }}</p>
              <p class="mt-1 text-sm text-ink-2">Belanja bahan dan operasional</p>
            </article>
          </div>
        </div>
      </section>

      <!-- Akuntansi bahan -->
      <section aria-labelledby="akuntansi-title">
        <p class="micro-label text-ink-3">Akuntansi bahan</p>
        <h2 id="akuntansi-title" class="mt-1 text-[28px] font-semibold leading-9 text-ink">Belanja bahan dan pemakaian batch dipisah</h2>
        <div class="mt-6 grid gap-6 lg:grid-cols-12">
          <article class="flex flex-col rounded-card border border-line bg-white p-8 lg:col-span-5">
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

          <article class="rounded-card border border-line bg-white p-8 lg:col-span-7">
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                <p class="micro-label text-ink-3">Pemakaian batch terakhir</p>
                <h3 class="mt-1 truncate text-xl font-semibold leading-7 text-ink">{{ batchInfo ? batchInfo.entry.title : 'Belum ada batch' }}</h3>
              </div>
              <UiButton size="sm" variant="secondary" @click="openCreate({ entry_type: 'pengeluaran', cost_scope: 'pemakaian_batch', title: '', amount: 0, entry_date: today })">Hitung Batch</UiButton>
            </div>
            <dl class="mt-6 grid gap-4 sm:grid-cols-3">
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
      <section id="simulasi" aria-labelledby="simulasi-title">
        <p class="micro-label text-ink-3">Simulasi</p>
        <h2 id="simulasi-title" class="mt-1 text-[28px] font-semibold leading-9 text-ink">Tentukan harga jual dari HPP</h2>
        <div class="mt-6 grid gap-6 lg:grid-cols-12">
          <article class="rounded-card border border-line bg-white p-8 lg:col-span-4">
            <p class="micro-label text-ink-3">Target untung</p>
            <div class="mt-3">
              <UiTabs
                :model-value="marginChoice"
                :tabs="[{ value: '20', label: '20%' }, { value: '30', label: '30%' }, { value: '50', label: '50%' }, { value: 'bebas', label: 'Bebas' }]"
                @update:model-value="(value) => (marginChoice = value)"
              />
            </div>
            <UiField class="mt-6" label="Margin bebas" for-id="margin-free" :error="customMarginError" :helper="customMarginError ? undefined : 'Aktif saat memilih Bebas. Isi 0 sampai 99.'">
              <div class="flex">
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

          <article class="rounded-card border border-line bg-white p-8 lg:col-span-8">
            <p class="micro-label text-ink-3">Harga jual disarankan</p>
            <p class="mt-3 text-[40px] font-semibold leading-[48px] text-brand">{{ activePrice === null ? '—' : formatRupiah(activePrice) }}</p>
            <p class="mt-2 text-sm text-ink-2">per unit, margin sejati {{ activeMarginLabel }}. Rumus: HPP ÷ (1 − margin). Dibulatkan ke atas ke Rp100.</p>
            <div class="mt-6 overflow-x-auto rounded-control border border-line">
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
        :user="user"
        :products="myProducts"
        :logs="monthSales"
        :proposals="pricingProposals"
        :default-hpp="batchInfo?.hpp ?? 0"
        @find-materials="$emit('find-materials')"
      />

      <!-- Riwayat kas -->
      <section aria-labelledby="riwayat-title">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p class="micro-label text-ink-3">Riwayat</p>
            <h2 id="riwayat-title" class="mt-1 text-[28px] font-semibold leading-9 text-ink">Riwayat kas {{ monthLabel(selectedMonth) }}</h2>
          </div>
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div class="relative sm:w-[260px]">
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

        <div class="mt-6 overflow-hidden rounded-card border border-line bg-white">
          <div class="overflow-x-auto">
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
=======
  <div class="min-w-0 space-y-5 pb-16">
    <section class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:p-5">
      <p class="text-xs font-semibold text-[#065F46]">Pencatatan usaha</p>
      <h1 class="mt-1 text-xl font-semibold text-slate-900">Buku Kas & HPP</h1>
      <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">Catat arus kas usaha secara privat. Hitung HPP berdasarkan biaya bahan, kemasan, tenaga kerja, overhead, dan jumlah produk jadi per batch.</p>
    </section>

    <p v-if="!user" class="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Masuk untuk menyimpan catatan pribadi Anda. Catatan buku kas tidak ditampilkan kepada pengguna lain.</p>
    <p v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{{ error }}</p>

    <section class="grid grid-cols-2 gap-3 lg:grid-cols-3">
      <article v-for="metric in metrics" :key="metric.label" class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm">
        <p class="text-xs text-slate-600">{{ metric.label }}</p>
        <p class="mt-1 break-words text-base font-bold text-slate-900 sm:text-lg">Rp {{ money(metric.value) }}</p>
      </article>
    </section>

    <BatchCostingView v-if="user" :user="user" @cashbook-changed="refresh" @price-changed="emit('price-changed')" />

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
      <label class="text-xs font-semibold text-slate-700">Unit produk (catatan opsional)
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
            <p v-if="entry.group_buy_id" class="mt-1 text-xs font-semibold text-emerald-700">Otomatis dari patungan selesai · {{ entry.qty_purchased }} unit bahan</p>
            <p class="text-xs text-slate-500">{{ dateText(entry.entry_date) }} · {{ entry.entry_type }}<span v-if="entry.units_produced > 0"> · {{ entry.units_produced }} unit</span></p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <strong :class="entry.entry_type === 'pemasukan' ? 'text-emerald-800' : 'text-slate-800'">Rp {{ money(entry.amount) }}</strong>
            <button v-if="user && !entry.group_buy_id" type="button" @click="startEdit(entry)" class="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Edit</button>
            <button v-if="user && !entry.group_buy_id" type="button" :aria-label="`Hapus catatan ${entry.title}`" @click="removeEntry(entry.id)" class="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Hapus</button>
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
>>>>>>> integrasi-p0-p2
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
<<<<<<< HEAD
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
=======
import BatchCostingView from './BatchCostingView.vue';
>>>>>>> integrasi-p0-p2

const props = defineProps<{
  user: UserProfile | null;
  allowedCategories?: WasteCategory[];
  prohibitedCategories?: WasteCategory[];
}>();
<<<<<<< HEAD
defineEmits<{ (e: 'find-materials'): void; (e: 'open-community'): void }>();
=======
const emit=defineEmits<{(e:'price-changed'):void}>();
const { cashbookEntries, cashbookSummary, pendingCashbookDraft, consumePendingCashbookDraft, loadCashbook, addCashbookEntry, updateCashbookEntry, deleteCashbookEntry } = useTemuFeatures();
const error = ref('');
const patunganNotice = ref('');
const isSaving = ref(false);
const isLoading = ref(false);
const entries = computed(() => cashbookEntries.value);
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
  { label: 'Arus Kas Bersih', value: cashbookSummary.value.net }
]);
>>>>>>> integrasi-p0-p2

const {
  cashbookEntries, dailySalesLogs, pricingProposals, pendingCashbookDraft, consumePendingCashbookDraft,
  loadCashbook, addCashbookEntry, updateCashbookEntry, deleteCashbookEntry, loadDailySalesLogs, loadPricingProposals
} = useTemuFeatures();
const { showcaseProducts } = useWasteApp();

const today = new Date().toISOString().slice(0, 10);
const HISTORY_PAGE = 5;
const error = ref('');
const isLoading = ref(false);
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
const pendingDraft = computed(() => pendingCashbookDraft.value);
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
