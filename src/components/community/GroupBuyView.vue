<template>
  <!-- Paket Beli Bareng sesuai Figma DESAIN FIKS: Terbuka (21:3973), Dikunci & Negosiasi (21:4422), Selesai (21:4910). -->
  <div class="pt-4 lg:pt-8">
    <div class="flex flex-wrap items-center justify-between gap-3 text-sm">
      <nav aria-label="Breadcrumb" class="flex min-w-0 flex-wrap items-center gap-1.5 text-ink-2">
        <button type="button" class="hover:text-brand" @click="$emit('to-list')">Komunitas</button>
        <UiIcon name="chevron-right" :size="14" />
        <button type="button" class="hover:text-brand" @click="$emit('back')">{{ community.name }}</button>
        <UiIcon name="chevron-right" :size="14" />
        <span class="truncate font-medium text-ink" aria-current="page">{{ buy.title }}</span>
      </nav>
      <button type="button" class="inline-flex items-center gap-1.5 text-ink-2 hover:text-brand" @click="$emit('back')">
        <UiIcon name="arrow-left" :size="14" />Kembali ke Komunitas
      </button>
    </div>

    <header class="mt-6">
      <p class="micro-label text-ink-3">Paket beli bareng</p>
      <h1 class="mt-2 text-[32px] font-semibold leading-10 text-ink sm:text-[40px] sm:leading-[48px]">{{ buy.product_name }}</h1>
      <p class="mt-1 text-sm text-ink-2">{{ formatQty(summary.totalQty) }} {{ buy.unit }} · Penghubung: {{ nameOf(sharerId) }}{{ sharerId === community.leader_id ? ' (Ketua)' : '' }} · {{ community.name }}</p>
      <!-- Stepper status -->
      <ol class="mt-5 flex flex-wrap items-center gap-2 text-sm">
        <li v-for="(step, index) in steps" :key="step.key" class="flex items-center gap-2">
          <span v-if="index" class="h-px w-6 bg-line" aria-hidden="true" />
          <span :class="['inline-flex items-center gap-2 rounded-full px-3 py-1.5', step.state === 'current' ? 'bg-mint-tint font-semibold text-brand' : step.state === 'done' ? 'text-ink' : 'text-ink-2']" :aria-current="step.state === 'current' ? 'step' : undefined">
            <span :class="['flex h-5 w-5 items-center justify-center rounded-full text-xs', step.state === 'todo' ? 'border border-line bg-white text-ink-2' : 'bg-brand text-white']">
              <UiIcon v-if="step.state === 'done' || (step.state === 'current' && status === 'completed')" name="check" :size="12" />
              <template v-else>{{ index + 1 }}</template>
            </span>
            {{ step.label }}
          </span>
        </li>
      </ol>
    </header>

    <SupplierCompareCard
      class="mt-5"
      :supplier-name="compareSupplierName"
      :unit-price="Number(buy.unit_price) || 0"
      :shipping-cost="Number(buy.shipping_cost) || 0"
      :total-qty="summary.totalQty"
      :unit="buy.unit"
    />

    <p v-if="error" class="mt-4 rounded-control bg-danger-bg px-4 py-3 text-sm text-danger" role="alert">{{ error }}</p>

    <div class="mt-6 grid items-start gap-6 lg:grid-cols-12">
      <!-- Kolom kiri -->
      <div class="min-w-0 space-y-6 lg:col-span-7">
        <!-- Barang -->
        <section class="rounded-card border border-line bg-white p-6">
          <p class="micro-label text-ink-3">Barang</p>
          <div class="mt-4 flex items-center gap-4 border-b border-line pb-4">
            <img v-if="product?.foto_produk" :src="product.foto_produk" alt="" class="h-14 w-14 shrink-0 rounded-control border border-line object-cover" />
            <span v-else class="flex h-14 w-14 shrink-0 items-center justify-center rounded-control border border-line bg-surface-soft text-ink-3"><UiIcon name="package" :size="22" /></span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-lg font-semibold text-ink">{{ buy.product_name }}</p>
              <p class="truncate text-sm text-ink-2">{{ sellerLine }}</p>
            </div>
            <button v-if="product" type="button" class="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand hover:underline" @click="$emit('open-product', product)">
              Lihat Barang<UiIcon name="arrow-up-right" :size="14" />
            </button>
          </div>
          <p class="mt-4 text-sm text-ink-2">{{ priceLine }}</p>
        </section>

        <!-- Porsi anggota -->
        <section class="rounded-card border border-line bg-white p-6">
          <div class="flex items-center justify-between gap-3">
            <p class="micro-label text-ink-3">Porsi anggota</p>
            <p class="text-sm text-ink-2">Terkumpul {{ formatQty(summary.totalQty) }}<template v-if="quota"> dari {{ formatQty(quota) }}</template> {{ buy.unit }}</p>
          </div>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-mint" :style="{ width: `${progressPct}%` }" /></div>

          <div class="mt-4 overflow-x-auto rounded-control border border-line">
            <table class="w-full min-w-[560px] text-sm">
              <thead class="bg-surface-soft text-left">
                <tr class="micro-label text-ink-3">
                  <th class="px-3 py-2.5 font-medium">Anggota</th>
                  <th class="px-3 py-2.5 text-right font-medium">Porsi</th>
                  <th class="px-3 py-2.5 text-right font-medium">Persen</th>
                  <th class="px-3 py-2.5 text-right font-medium">Barang</th>
                  <th class="px-3 py-2.5 text-right font-medium">Ongkir</th>
                  <th class="px-3 py-2.5 text-right font-medium">Total bayar</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="canEditPortion && !myShare" class="border-t border-line bg-mint-tint/60">
                  <td class="px-3 py-3"><p class="font-semibold text-ink">{{ myName }} (Kamu)</p><p class="text-xs text-ink-2">Belum mengisi porsi</p></td>
                  <td class="px-3 py-3" colspan="5">
                    <div class="flex items-center justify-end gap-2">
                      <QtyStepper v-model="draftQty" :unit="buy.unit" :max="maxQty" />
                      <UiButton size="sm" :disabled="!(draftQty > 0)" :loading="busy === 'qty'" @click="saveQty">Simpan porsi</UiButton>
                    </div>
                  </td>
                </tr>
                <tr v-for="share in shares" :key="share.item.id" :class="['border-t border-line', share.item.user_id === user.id ? 'bg-mint-tint/60' : '']">
                  <td class="px-3 py-3">
                    <p class="font-semibold text-ink">{{ nameOf(share.item.user_id) }}<template v-if="share.item.user_id === user.id"> (Kamu)</template></p>
                    <p class="text-xs text-ink-2">{{ personOf(share.item.user_id) }}</p>
                  </td>
                  <td class="px-3 py-3 text-right">
                    <div v-if="share.item.user_id === user.id && canEditPortion" class="flex items-center justify-end gap-2">
                      <QtyStepper v-model="draftQty" :unit="buy.unit" :max="maxQty" />
                      <UiButton v-if="draftQty !== share.qty" size="sm" :disabled="!(draftQty > 0)" :loading="busy === 'qty'" @click="saveQty">Simpan</UiButton>
                    </div>
                    <template v-else>{{ formatQty(share.qty) }} {{ buy.unit }}</template>
                  </td>
                  <td class="px-3 py-3 text-right text-ink-2">{{ share.pct }}%</td>
                  <td class="px-3 py-3 text-right text-ink-2">{{ formatRupiah(share.goods) }}</td>
                  <td class="px-3 py-3 text-right text-ink-2">{{ formatRupiah(share.shipping) }}</td>
                  <td class="px-3 py-3 text-right font-semibold text-ink">{{ formatRupiah(share.total) }}</td>
                </tr>
                <tr v-if="!shares.length && !canEditPortion" class="border-t border-line"><td colspan="6" class="px-3 py-6 text-center text-ink-3">Belum ada anggota yang mengisi porsi.</td></tr>
                <tr class="border-t border-line bg-surface-soft font-semibold text-ink">
                  <td class="px-3 py-3">Total grup</td>
                  <td class="px-3 py-3 text-right">{{ formatQty(summary.totalQty) }} {{ buy.unit }}</td>
                  <td class="px-3 py-3 text-right">{{ shares.length ? '100%' : '0%' }}</td>
                  <td class="px-3 py-3 text-right">{{ formatRupiah(summary.goods) }}</td>
                  <td class="px-3 py-3 text-right">{{ formatRupiah(summary.shipping) }}</td>
                  <td class="px-3 py-3 text-right">{{ formatRupiah(summary.total) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul class="mt-3 space-y-1 text-sm text-ink-2">
            <li v-if="quota" class="flex gap-1.5"><UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />Total porsi tidak boleh melebihi kuota paket {{ formatQty(quota) }} {{ buy.unit }}. Stok divalidasi otomatis.</li>
            <li v-if="status === 'open'" class="flex gap-1.5"><UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />Mengubah porsimu akan membatalkan persetujuanmu.</li>
          </ul>
        </section>

        <!-- Setuju & siap bayar -->
        <section class="rounded-card border border-line bg-white p-6">
          <div class="flex items-center justify-between gap-3">
            <p class="micro-label text-ink-3">Setuju &amp; siap bayar</p>
            <p class="text-sm text-ink-2">{{ summary.committedCount }} dari {{ summary.memberCount }} anggota</p>
          </div>
          <ul v-if="shares.length" class="mt-4 overflow-hidden rounded-control border border-line">
            <li v-for="(share, index) in shares" :key="share.item.id" :class="['flex items-center gap-3 px-4 py-3', index ? 'border-t border-line' : '', share.item.user_id === user.id ? 'bg-mint-tint/60' : '']">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-xs font-semibold text-brand">{{ initialsOf(nameOf(share.item.user_id)) }}</span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-ink">{{ nameOf(share.item.user_id) }}<template v-if="share.item.user_id === user.id"> (Kamu)</template></p>
                <p class="truncate text-xs text-ink-2">
                  {{ commitNote(share) }}
                  <template v-if="status === 'locked'"> · <span :class="share.item.received_at ? 'font-medium text-brand' : 'text-warning'">{{ share.item.received_at ? 'Barang diterima' : 'Belum konfirmasi terima' }}</span></template>
                </p>
              </div>
              <UiChip :status="share.commitState === 'setuju' ? 'setuju' : share.commitState === 'konfirmasi-ulang' ? 'konfirmasi-ulang' : 'belum-setuju'">
                {{ share.commitState === 'setuju' ? 'Setuju' : share.commitState === 'konfirmasi-ulang' ? 'Konfirmasi ulang' : 'Belum setuju' }}
              </UiChip>
            </li>
          </ul>
          <p v-else class="mt-4 text-sm text-ink-3">Belum ada porsi yang perlu disetujui.</p>
          <p class="mt-3 flex gap-1.5 text-sm text-ink-2">
            <UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />
            {{ status === 'open' ? 'Jika porsi atau ongkir berubah, persetujuan diminta ulang sebelum pesanan dikunci.' : status === 'locked' ? 'Setiap persetujuan tersimpan sebagai bukti: waktu, porsi, subtotal barang, dan porsi ongkir.' : 'Bukti persetujuan terkunci sejak pesanan dikunci.' }}
          </p>
        </section>

        <!-- Ongkir -->
        <section class="rounded-card border border-line bg-white p-6">
          <div class="flex items-center justify-between gap-3">
            <p class="micro-label text-ink-3">Ongkir</p>
            <p v-if="!canEditShipping" class="flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="lock" :size="14" />Hanya Ketua yang dapat mengubah.</p>
          </div>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <UiField label="Estimasi Ongkir" for-id="gb-ship">
              <div class="relative">
                <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-2">Rp</span>
                <input id="gb-ship" v-model.number="shipForm.shipping_cost" type="number" min="0" step="500" :readonly="!canEditShipping" :class="[inputClass, 'pl-9 pr-9']" />
                <UiIcon v-if="!canEditShipping" name="lock" :size="14" class="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3" />
              </div>
            </UiField>
            <UiField label="Harga Referensi Eceran" for-id="gb-retail">
              <div class="relative">
                <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-2">Rp</span>
                <input id="gb-retail" v-model.number="shipForm.retail_ref_price" type="number" min="0" step="100" :readonly="!canEditShipping" :class="[inputClass, 'pl-9 pr-16']" />
                <span class="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5 text-sm text-ink-2">/{{ buy.unit }}<UiIcon v-if="!canEditShipping" name="lock" :size="14" /></span>
              </div>
            </UiField>
          </div>
          <fieldset class="mt-5">
            <legend class="text-sm font-medium text-ink">Metode Bagi Ongkir</legend>
            <div class="mt-2 space-y-3">
              <label
                v-for="(meta, mode) in SPLIT_LABEL"
                :key="mode"
                :class="['flex cursor-pointer items-start gap-3 rounded-control border px-4 py-3', shipForm.shipping_split_mode === mode ? 'border-brand bg-mint-tint' : 'border-line bg-white', !canEditShipping ? 'cursor-default' : '']"
              >
                <input v-model="shipForm.shipping_split_mode" type="radio" name="gb-split" :value="mode" :disabled="!canEditShipping" class="mt-1 h-4 w-4 accent-brand" />
                <span><span class="block text-sm font-semibold text-ink">{{ meta.title }}</span><span class="block text-sm text-ink-2">{{ meta.desc }}</span></span>
              </label>
            </div>
          </fieldset>
          <div v-if="canEditShipping" class="mt-5 flex justify-end">
            <UiButton variant="secondary" :disabled="!shipDirty" :loading="busy === 'ship'" @click="saveShipping">Simpan Ongkir</UiButton>
          </div>
          <div v-if="user?.id === buy.seller_id && status === 'open'" class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <span class="text-xs font-medium text-ink-2">Persetujuan Penjual / Pemasok:</span>
            <p v-if="buy.seller_accepted === true" class="text-sm font-semibold text-brand">Permintaan sudah disetujui.</p>
            <div v-else class="flex flex-wrap gap-2">
              <UiButton variant="secondary" :loading="busy === 'reject'" @click="sellerRespond(false)">Tolak Pengajuan</UiButton>
              <UiButton :loading="busy === 'accept'" @click="sellerRespond(true)">Setujui Pengajuan</UiButton>
            </div>
          </div>
        </section>

        <!-- Room penjual -->
        <section v-if="status === 'locked'" class="overflow-hidden rounded-card border border-line bg-white">
          <div class="border-b border-line px-6 py-4">
            <p class="flex items-center gap-2"><span class="micro-label text-ink-3">Room penjual</span><span class="rounded-full bg-mint-tint px-2 py-0.5 text-xs font-medium text-brand">Sementara</span></p>
            <p class="mt-1 text-sm text-ink-2">Percakapan Ketua dengan {{ nameOf(buy.seller_id || '') }}.</p>
            <p class="mt-0.5 flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="eye" :size="14" />Pesan akan hilang otomatis setelah pesanan Selesai.</p>
          </div>
          <ChatPanel
            v-if="negotiationRoom"
            class="h-[420px]"
            :room="negotiationRoom"
            :user="user"
            :profiles="profiles"
            show-sender
            :read-only="!canTypeInRoom"
            read-only-note="Kamu hanya bisa membaca. Hanya Penjual, Penghubung, dan Ketua yang bisa mengetik di Room ini."
            placeholder="Tulis pesan ke penjual"
          />
          <div v-else class="px-6 py-6">
            <p v-if="!buy.seller_id" class="text-sm text-ink-2">Paket ini belum terhubung ke penjual di katalog, jadi Room Penjual belum tersedia.</p>
            <UiButton v-else variant="secondary" :loading="busy === 'room'" @click="openRoom">Buka Room Penjual</UiButton>
          </div>
        </section>
        <section v-else-if="status === 'completed'" class="rounded-card border border-line bg-white p-6">
          <p class="flex items-center gap-2 text-lg font-semibold text-ink"><UiIcon name="package" :size="18" class="text-brand" />Room Penjual sudah diarsipkan</p>
          <p class="mt-2 text-sm text-ink-2">Kesepakatan akhir: harga {{ formatRupiah(buy.unit_price) }}/{{ buy.unit }}, ongkir {{ formatRupiah(summary.shipping) }}, total {{ formatQty(summary.totalQty) }} {{ buy.unit }}. Room tidak lagi tampil di obrolan aktif.</p>
        </section>
      </div>

      <!-- Kolom kanan -->
      <aside class="space-y-6 lg:col-span-5">
        <!-- Selesai: yang akan dicatat -->
        <template v-if="status === 'completed'">
          <div v-if="myShare" class="rounded-card bg-brand p-6 text-white">
            <p class="micro-label text-white/70">Yang akan dicatat</p>
            <p class="mt-2 text-[40px] font-semibold leading-[48px]">{{ formatRupiah(myShare.total) }}</p>
            <p class="mt-2 text-sm text-white/80">Harga efektif {{ formatRupiah(effectiveUnit) }}/{{ buy.unit }} · {{ buy.product_name }} {{ formatQty(myShare.qty) }} {{ buy.unit }} (barang {{ formatRupiah(myShare.goods) }} + ongkir {{ formatRupiah(myShare.shipping) }})</p>
          </div>
          <div v-if="myShare">
            <UiButton block @click="recordToCashbook"><template #icon><UiIcon name="book-open" :size="16" /></template>Catat ke Buku Kas</UiButton>
            <p class="mt-3 text-center text-sm text-ink-2">Dicatat sebagai Belanja Bahan dengan harga efektif per satuan {{ formatRupiah(effectiveUnit) }}/{{ buy.unit }} di Buku Kas pribadimu.</p>
          </div>
          <div class="rounded-card border border-line bg-white p-6">
            <div class="flex items-center justify-between">
              <p class="micro-label text-ink-3">Hasil akhir patungan</p>
              <UiChip status="selesai">Selesai</UiChip>
            </div>
            <dl class="mt-4 text-sm">
              <div class="flex justify-between border-b border-line py-2.5"><dt class="text-ink-2">Total patungan + ongkir</dt><dd class="font-semibold text-ink">{{ formatRupiah(summary.total) }}</dd></div>
              <div v-if="summary.retail" class="flex justify-between border-b border-line py-2.5"><dt class="text-ink-2">Harga eceran</dt><dd class="text-ink">{{ formatRupiah(summary.retail) }}</dd></div>
              <div v-if="summary.retail" class="flex justify-between border-b border-line py-2.5"><dt class="text-ink-2">{{ summary.saving >= 0 ? 'Hemat grup' : 'Lebih mahal' }}</dt><dd :class="summary.saving >= 0 ? 'font-semibold text-brand' : 'font-semibold text-danger'">{{ formatRupiah(Math.abs(summary.saving)) }}</dd></div>
              <div class="flex justify-between py-2.5"><dt class="text-ink-2">Dibuat</dt><dd class="text-ink">{{ formatDate(buy.created_at) }}</dd></div>
            </dl>
          </div>
        </template>

        <template v-else>
          <!-- Smart Cost Check -->
          <div class="rounded-card border border-line bg-white p-6">
            <div class="flex items-center justify-between gap-3">
              <p class="micro-label text-ink-3">Smart Cost Check</p>
              <span v-if="summary.retail && summary.saving > 0" class="rounded-full bg-spark px-3 py-1 text-xs font-semibold text-ink">Hemat {{ formatRupiah(summary.saving) }}</span>
            </div>
            <div v-if="!summary.retail" class="mt-4 rounded-control bg-surface-soft px-4 py-3 text-sm text-ink-2">Ketua belum mengisi harga referensi eceran, jadi penghematan belum bisa dihitung.</div>
            <div v-else-if="summary.saving < 0" class="mt-4 flex gap-2 rounded-control bg-warning-bg px-4 py-3 text-sm text-warning">
              <UiIcon name="alert-triangle" :size="16" class="mt-0.5 shrink-0" />
              <p><span class="block font-semibold">Peringatan</span>Total biaya + ongkir lebih mahal {{ formatRupiah(-summary.saving) }} dibanding beli eceran.</p>
            </div>
            <div v-else class="mt-4 flex gap-2 rounded-control bg-mint-tint px-4 py-3 text-sm text-brand">
              <UiIcon name="check-circle" :size="16" class="mt-0.5 shrink-0" />
              <p><span class="block font-semibold">Patungan lebih hemat</span>Total patungan + ongkir lebih murah dari beli eceran.</p>
            </div>
            <dl class="mt-4 text-sm">
              <div v-if="summary.retail" class="flex justify-between border-b border-line py-2.5"><dt class="text-ink-2">Harga eceran {{ formatQty(summary.totalQty) }} {{ buy.unit }}</dt><dd class="text-ink">{{ formatRupiah(summary.retail) }}</dd></div>
              <div class="flex justify-between border-b border-line py-2.5"><dt class="text-ink-2">Harga grosir {{ formatQty(summary.totalQty) }} {{ buy.unit }}</dt><dd class="text-ink">{{ formatRupiah(summary.goods) }}</dd></div>
              <div class="flex justify-between border-b border-line py-2.5"><dt class="text-ink-2">Ongkir</dt><dd class="text-ink">{{ formatRupiah(summary.shipping) }}</dd></div>
              <div class="flex justify-between border-b border-line py-2.5 font-semibold"><dt class="text-ink">Total patungan + ongkir</dt><dd class="text-ink">{{ formatRupiah(summary.total) }}</dd></div>
              <div v-if="summary.retail" class="flex justify-between py-2.5"><dt class="text-ink-2">Selisih</dt><dd :class="summary.saving >= 0 ? 'font-semibold text-brand' : 'font-semibold text-danger'">{{ summary.saving >= 0 ? '−' : '+' }}{{ formatRupiah(Math.abs(summary.saving)) }}</dd></div>
            </dl>
            <p v-if="summary.maxShipping !== null && summary.saving < 0" class="mt-2 flex gap-1.5 text-sm text-ink-2"><UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />Ongkir maksimal {{ formatRupiah(summary.maxShipping) }} agar patungan tidak lebih mahal dari eceran.</p>
          </div>

          <!-- Porsimu -->
          <div v-if="user.id === buy.seller_id" class="rounded-card border border-line bg-white p-6">
            <p class="micro-label text-ink-3">Porsimu</p>
            <p class="mt-2 text-sm text-ink-2">Penjual tidak dapat membeli produk miliknya sendiri pada paket Beli Bareng.</p>
          </div>
          <div v-else-if="myShare" class="rounded-card border border-line bg-white p-6">
            <p class="micro-label text-ink-3">Porsimu</p>
            <p class="mt-2 text-[40px] font-semibold leading-[48px] text-ink">{{ formatRupiah(myShare.total) }}</p>
            <p class="mt-1 text-sm text-ink-2">{{ formatQty(myShare.qty) }} {{ buy.unit }} · barang {{ formatRupiah(myShare.goods) }} + ongkir {{ formatRupiah(myShare.shipping) }}</p>
            <p v-if="myShare.retail" :class="['mt-1 text-sm font-medium', myShare.saving >= 0 ? 'text-brand' : 'text-warning']">
              {{ myShare.saving >= 0 ? 'Hemat' : 'Lebih mahal' }} {{ formatRupiah(Math.abs(myShare.saving)) }} dari eceran ({{ formatRupiah(myShare.retail) }})
            </p>
            <template v-if="status === 'open'">
              <p v-if="buy.seller_id && !buy.seller_accepted" class="mt-3 rounded-control border border-warning/30 bg-warning-bg px-3 py-2 text-xs text-ink">
                Menunggu persetujuan penjual / pemasok sebelum anggota dapat menekan Setuju &amp; Siap Bayar.
              </p>
              <UiButton v-if="myShare.commitState !== 'setuju'" class="mt-5" block :disabled="Boolean(buy.seller_id && !buy.seller_accepted)" :loading="busy === 'commit'" @click="commit">
                <template #icon><UiIcon name="check-circle" :size="16" /></template>{{ myShare.commitState === 'konfirmasi-ulang' ? 'Konfirmasi Ulang' : 'Setuju & Siap Bayar' }}
              </UiButton>
              <p v-else class="mt-5 flex items-center gap-1.5 text-sm text-brand"><UiIcon name="check-circle" :size="16" />Kamu menyetujui pada {{ formatDateTime(myShare.item.committed_at) }}.</p>
              <div class="mt-4 flex gap-2 rounded-control bg-surface-soft px-4 py-3 text-sm text-ink-2">
                <UiIcon name="receipt" :size="16" class="mt-0.5 shrink-0" />
                <p>Yang dicatat: waktu, porsi {{ formatQty(myShare.qty) }} {{ buy.unit }}, barang {{ formatRupiah(myShare.goods) }}, porsi ongkir {{ formatRupiah(myShare.shipping) }}.</p>
              </div>
              <button type="button" class="mt-4 block w-full text-center text-sm font-medium text-danger hover:underline" :disabled="busy === 'cancel'" @click="cancelPortion">Batalkan porsi</button>
            </template>
            <template v-else>
              <p class="mt-3 flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="check-circle" :size="16" />{{ myShare.commitState === 'setuju' ? `Kamu menyetujui pada ${formatDateTime(myShare.item.committed_at)}.` : 'Porsimu ikut terkunci bersama pesanan.' }}</p>
              <UiButton v-if="status === 'locked' && !myShare.item.received_at" class="mt-4" block :loading="busy === 'receipt'" @click="confirmReceipt"><template #icon><UiIcon name="check-circle" :size="16" /></template>Konfirmasi Barang Diterima</UiButton>
              <p v-else-if="myShare.item.received_at" class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-mint-tint px-3 py-1 text-xs font-semibold text-brand"><UiIcon name="check-circle" :size="14" />Barang Diterima · {{ formatDateTime(myShare.item.received_at) }}</p>
              <UiButton class="mt-4" block variant="secondary" disabled><template #icon><UiIcon name="book-open" :size="16" /></template>Catat ke Buku Kas</UiButton>
              <p class="mt-2 flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="lock" :size="14" />Aktif setelah Ketua menandai pesanan Selesai.</p>
            </template>
          </div>
          <div v-else-if="status === 'open' && isMember" class="rounded-card border border-line bg-white p-6">
            <p class="micro-label text-ink-3">Porsimu</p>
            <p class="mt-2 text-sm text-ink-2">Kamu belum mengisi porsi. Atur jumlahnya di tabel Porsi Anggota, lalu tekan Setuju &amp; Siap Bayar.</p>
          </div>

          <!-- Aksi ketua -->
          <div v-if="isLeader" class="rounded-card border border-line bg-white p-6">
            <p class="micro-label text-ink-3">Aksi ketua</p>
            <template v-if="status === 'open'">
              <p class="mt-2 text-sm text-ink-2">{{ summary.committedCount }} dari {{ summary.memberCount }} anggota sudah Setuju &amp; Siap Bayar. Kunci pesanan bila semua porsi sudah final.</p>
              <UiButton class="mt-4" block :disabled="!summary.memberCount" :loading="busy === 'lock'" @click="lockOrder"><template #icon><UiIcon name="lock" :size="16" /></template>Kunci Pesanan</UiButton>
            </template>
            <template v-else>
              <p class="mt-2 text-sm text-ink-2">Setelah barang diterima, tandai Selesai agar anggota bisa mencatat ke Buku Kas.</p>
              <UiButton class="mt-4" block :loading="busy === 'complete'" @click="completeOrder"><template #icon><UiIcon name="check-circle" :size="16" /></template>Tandai Selesai</UiButton>
              <UiButton class="mt-3" block variant="ghost" :loading="busy === 'reopen'" @click="reopenOrder">Buka Kembali Paket</UiButton>
            </template>
          </div>
        </template>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { ChatRoom, CommunityGroup, CommunityGroupBuy, ShowcaseProduct, UserProfile } from '../../types';
import { useTemuFeatures } from '../../composables/useTemuFeatures';
import { showToast } from '../../composables/useToast';
import { mapSafeErrorMessage } from '../../lib/safeError';
import { formatRupiah } from '../../lib/format';
import { SPLIT_LABEL, buyStatus, buySummary, formatQty, memberShares, type MemberShare } from '../../lib/groupBuy';
import ChatPanel from '../chat/ChatPanel.vue';
import SupplierCompareCard from './SupplierCompareCard.vue';
import QtyStepper from './QtyStepper.vue';
import UiButton from '../ui/UiButton.vue';
import UiChip from '../ui/UiChip.vue';
import UiField from '../ui/UiField.vue';
import UiIcon from '../ui/UiIcon.vue';
import { inputClass } from '../ui/inputClass';

const props = defineProps<{
  buy: CommunityGroupBuy;
  community: CommunityGroup;
  user: UserProfile;
  profiles: UserProfile[];
  products: ShowcaseProduct[];
}>();
const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'to-list'): void;
  (e: 'open-product', product: ShowcaseProduct): void;
  (e: 'record-cashbook'): void;
}>();

const {
  groupBuyItems, members, setGroupBuyQuantity, removeGroupBuyItem, commitGroupBuyItem, finalizeGroupBuy,
  updateGroupBuyShippingAndPricing, completeGroupBuyOrder, reopenGroupBuyOrder, confirmGroupBuyReceipt, openOrderNegotiationRoom, setPendingCashbookDraft, respondGroupBuy
} = useTemuFeatures();

const error = ref('');
const busy = ref('');
const negotiationRoom = ref<ChatRoom | null>(null);

const items = computed(() => groupBuyItems.value.filter((item) => item.group_buy_id === props.buy.id));
const shares = computed(() => memberShares(props.buy, items.value));
const summary = computed(() => buySummary(props.buy, items.value));
const status = computed(() => buyStatus(props.buy));
const myShare = computed(() => shares.value.find((share) => share.item.user_id === props.user.id) || null);
const isLeader = computed(() => props.community.leader_id === props.user.id);
const isMember = computed(() => isLeader.value || members.value.some((m) => m.community_id === props.community.id && m.user_id === props.user.id && m.status === 'approved'));
const sharerId = computed(() => props.buy.sharer_id || props.buy.created_by);
const canEditPortion = computed(() => status.value === 'open' && isMember.value);
const canEditShipping = computed(() => isLeader.value && status.value === 'open');
const canTypeInRoom = computed(() => [props.buy.seller_id, sharerId.value, props.community.leader_id].includes(props.user.id));
const product = computed(() => props.products.find((item) => item.id === props.buy.product_id) || null);
const quota = computed(() => (props.buy.available_stock != null ? Number(props.buy.available_stock) : 0));
const maxQty = computed(() => (quota.value ? Math.max(0, quota.value - summary.value.totalQty + (myShare.value?.qty || 0)) : undefined));
const progressPct = computed(() => (quota.value ? Math.min(100, Math.round((summary.value.totalQty / quota.value) * 100)) : summary.value.totalQty > 0 ? 100 : 0));
const effectiveUnit = computed(() => (myShare.value && myShare.value.qty > 0 ? Math.round(myShare.value.total / myShare.value.qty) : 0));
const myName = computed(() => props.user.nama_toko_profesi || props.user.nama_tampilan);

const steps = computed(() => {
  const order = ['open', 'locked', 'completed'] as const;
  const current = order.indexOf(status.value === 'cancelled' ? 'open' : status.value);
  return [
    { key: 'open', label: 'Terbuka' },
    { key: 'locked', label: 'Dikunci & Negosiasi' },
    { key: 'completed', label: 'Selesai' }
  ].map((step, index) => ({ ...step, state: index < current ? 'done' : index === current ? 'current' : 'todo' }));
});

const compareSupplierName = computed(() => {
  if (!props.buy.seller_id) return 'Pemasok eksternal';
  const seller = props.profiles.find((item) => item.id === props.buy.seller_id);
  return seller?.nama_toko_profesi || seller?.nama_tampilan || 'Penjual';
});
const sellerLine = computed(() => {
  if (!props.buy.seller_id) return 'Penjual belum terhubung ke katalog';
  const seller = props.profiles.find((item) => item.id === props.buy.seller_id);
  return [compareSupplierName.value, seller?.area_kota].filter(Boolean).join(' · ');
});
const priceLine = computed(() => {
  const parts: string[] = [];
  if (props.buy.retail_ref_price) parts.push(`Eceran ${formatRupiah(props.buy.retail_ref_price)}/${props.buy.unit}`);
  parts.push(`Grosir ${formatRupiah(props.buy.unit_price)}/${props.buy.unit}`);
  if (product.value?.min_group_qty) parts.push(`Min. grup ${product.value.min_group_qty} ${props.buy.unit}`);
  return parts.join(' · ');
});

// Porsi: stepper lokal
const draftQty = ref(0);
watch(myShare, (share) => { draftQty.value = share?.qty || 0; }, { immediate: true });

// Ongkir (ketua)
const shipForm = reactive({ shipping_cost: 0, retail_ref_price: 0 as number | null, shipping_split_mode: 'proportional_qty' as NonNullable<CommunityGroupBuy['shipping_split_mode']> });
function syncShipForm() {
  shipForm.shipping_cost = Number(props.buy.shipping_cost) || 0;
  shipForm.retail_ref_price = props.buy.retail_ref_price != null ? Number(props.buy.retail_ref_price) : null;
  shipForm.shipping_split_mode = props.buy.shipping_split_mode || 'proportional_qty';
}
watch(() => [props.buy.shipping_cost, props.buy.retail_ref_price, props.buy.shipping_split_mode], syncShipForm, { immediate: true });
const shipDirty = computed(() =>
  Number(shipForm.shipping_cost || 0) !== Number(props.buy.shipping_cost || 0)
  || Number(shipForm.retail_ref_price || 0) !== Number(props.buy.retail_ref_price || 0)
  || shipForm.shipping_split_mode !== (props.buy.shipping_split_mode || 'proportional_qty'));

function nameOf(id: string) {
  if (id === props.user.id) return myName.value;
  const profile = props.profiles.find((item) => item.id === id);
  return profile?.nama_toko_profesi || profile?.nama_tampilan || 'Anggota';
}
function personOf(id: string) {
  const profile = id === props.user.id ? props.user : props.profiles.find((item) => item.id === id);
  return profile?.nama_toko_profesi ? profile.nama_tampilan : '';
}
function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase();
}
function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
}
function formatDateTime(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  return `${date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
}
function commitNote(share: MemberShare) {
  if (share.commitState === 'setuju') return `Disetujui ${formatDateTime(share.item.committed_at)}`;
  if (share.commitState === 'konfirmasi-ulang') return `Total berubah dari ${formatRupiah(share.item.committed_total_amount)} ke ${formatRupiah(share.total)}`;
  return 'Belum menekan Setuju & Siap Bayar';
}

async function run(key: string, action: () => Promise<unknown>, success?: string) {
  error.value = '';
  busy.value = key;
  try {
    await action();
    if (success) showToast(success, 'success');
  } catch (cause) {
    error.value = mapSafeErrorMessage(cause, 'Perubahan belum dapat disimpan.');
  } finally {
    busy.value = '';
  }
}

const saveQty = () => run('qty', () => setGroupBuyQuantity(props.user, props.buy, Number(draftQty.value)), 'Porsi disimpan. Tekan Setuju & Siap Bayar untuk mengonfirmasi.');
const cancelPortion = () => run('cancel', () => removeGroupBuyItem(props.user, props.buy), 'Porsimu dibatalkan.');
const commit = () => run('commit', () => commitGroupBuyItem(props.user, props.buy, myShare.value?.total || 0), 'Kamu sudah Setuju & Siap Bayar.');
const lockOrder = () => run('lock', () => finalizeGroupBuy(props.user, props.buy), 'Pesanan dikunci. Lanjutkan negosiasi di Room Penjual.');
const confirmReceipt = () => run('receipt', () => confirmGroupBuyReceipt(props.user, props.buy.id), 'Penerimaan barang dikonfirmasi.');
const completeOrder = () => run('complete', () => completeGroupBuyOrder(props.user, props.buy.id), 'Pesanan ditandai Selesai.');
const reopenOrder = () => run('reopen', () => reopenGroupBuyOrder(props.user, props.buy.id), 'Paket dibuka kembali.');
const sellerRespond = (accept: boolean) => run(accept ? 'accept' : 'reject', () => respondGroupBuy(props.user, props.buy.id, accept), accept ? 'Pengajuan disetujui penjual.' : 'Pengajuan ditolak penjual.');
const saveShipping = () => run('ship', () => updateGroupBuyShippingAndPricing(props.user, props.buy.id, {
  shipping_cost: Number(shipForm.shipping_cost) || 0,
  shipping_split_mode: shipForm.shipping_split_mode
}), 'Ongkir disimpan. Anggota diminta menyetujui ulang.');

async function openRoom() {
  await run('room', async () => {
    negotiationRoom.value = await openOrderNegotiationRoom(props.user, props.buy);
  });
}
watch(status, (value) => { if (value === 'locked' && props.buy.seller_id && !negotiationRoom.value) void openRoom(); }, { immediate: true });

function recordToCashbook() {
  if (!myShare.value) return;
  setPendingCashbookDraft({
    entry_type: 'pengeluaran',
    cost_scope: 'belanja_bahan',
    qty_purchased: myShare.value.qty,
    unit_label: props.buy.unit,
    title: `Belanja ${props.buy.product_name}`.slice(0, 160),
    amount: myShare.value.total,
    units_produced: myShare.value.qty,
    entry_date: new Date().toISOString().slice(0, 10)
  });
  emit('record-cashbook');
}
</script>
