<template>
  <!-- Aktivitas sesuai Figma DESAIN FIKS 21:2394 (Berjalan), 21:2641 (Notifikasi), 21:2988 (Selesai) -->
  <div class="mx-auto max-w-content pb-16 pt-4 lg:pt-8">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="micro-label text-ink-3">Aktivitas</p>
        <h1 class="mt-2 text-[32px] font-semibold leading-10 text-ink lg:text-[40px] lg:leading-[48px]">Pantau semua yang sedang berjalan</h1>
        <p class="mt-2 max-w-[560px] text-base text-ink-2">Lihat paket beli bareng, notifikasi, dan transaksi yang sudah selesai di satu tempat.</p>
      </div>
      <UiButton v-if="section === 'notifikasi' && unreadNotificationsCount" variant="secondary" @click="markAllNotificationsRead"><template #icon><UiIcon name="check-check" :size="16" /></template>Tandai semua dibaca</UiButton>
      <label v-else-if="section === 'selesai'" class="relative inline-flex">
        <span class="sr-only">Rentang waktu</span>
        <UiIcon name="calendar" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand" />
        <select v-model.number="rangeDays" class="h-11 appearance-none rounded-control border border-line bg-white pl-9 pr-9 text-sm font-medium text-brand">
          <option :value="30">30 hari terakhir</option>
          <option :value="90">90 hari terakhir</option>
          <option :value="365">1 tahun terakhir</option>
        </select>
        <UiIcon name="chevron-down" :size="14" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-brand" />
      </label>
    </header>

    <UiTabs v-model="section" class="mt-6" :tabs="tabs" />
    <p v-if="error" class="mt-4 rounded-control bg-danger-bg px-4 py-3 text-sm text-danger" role="alert">{{ error }}</p>

    <!-- BERJALAN -->
    <div v-if="section === 'berjalan'" class="mt-6 grid items-start gap-6 lg:grid-cols-12">
      <section class="overflow-hidden rounded-[16px] border border-[#D7E0DD] bg-white lg:col-span-8">
        <div class="flex items-center justify-between border-b border-[#D7E0DD] px-6 py-4"><p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">SEDANG BERJALAN</p><span class="text-[13px] text-[#4B5F59]">{{ runningCount }} aktivitas</span></div>
        <ul v-if="runningCount" class="divide-y divide-[#D7E0DD]">
          <li v-for="row in runningBuys" :key="row.buy.id" class="flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F7FAF9] text-[#065F46]"><UiIcon name="package" :size="18" /></span>
            <div class="min-w-0 flex-1">
              <p class="text-[14px] font-semibold text-[#0F2A24]">{{ row.buy.product_name }} {{ formatQty(row.summary.totalQty) }} {{ row.buy.unit }}</p>
              <p class="mt-1 text-[13px] leading-[20px] text-[#4B5F59]">{{ row.communityName }} · {{ row.mine ? `Porsimu ${formatQty(row.mine.qty)} ${row.buy.unit} · ${formatRupiah(row.mine.total)}` : `Terkumpul ${formatQty(row.summary.totalQty)}${row.buy.available_stock != null ? ` dari ${formatQty(Number(row.buy.available_stock))}` : ''} ${row.buy.unit}` }}<template v-if="row.mine"> · {{ row.mine.commitState === 'setuju' ? 'Sudah Setuju & Siap Bayar' : row.mine.commitState === 'konfirmasi-ulang' ? 'Perlu konfirmasi ulang' : 'Belum Setuju & Siap Bayar' }}</template></p>
              <p v-if="row.status === 'locked'" class="mt-1 text-[13px] leading-[20px] text-[#4B5F59]">Room Penjual aktif{{ row.canType ? '' : ' · kamu hanya bisa membaca' }}</p>
              <p v-else-if="!row.mine" class="mt-1 flex items-center gap-1.5 text-[13px] leading-[20px] text-[#4B5F59]"><UiIcon name="clock" :size="14" />Porsimu belum diisi dan belum Setuju &amp; Siap Bayar</p>
            </div>
            <div class="flex shrink-0 flex-wrap items-center gap-2.5">
              <span :class="['inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium', row.status === 'locked' ? 'bg-[#E3F1EC] text-[#065F46]' : 'border border-[#D7E0DD] text-[#4B5F59]']"><UiIcon :name="row.status === 'locked' ? 'lock' : 'clock'" :size="12" />{{ STATUS_LABEL[row.status] }}</span>
              <button type="button" class="inline-flex h-[36px] items-center gap-1.5 rounded-[10px] border border-[#D7E0DD] bg-white px-3.5 text-xs font-medium text-[#065F46] hover:bg-[#F7FAF9]" @click="$emit('open-buy', row.buy.community_id, row.buy.id)">
                <UiIcon v-if="row.status === 'open' && !row.mine" name="plus" :size="14" />
                {{ row.status === 'open' && !row.mine ? 'Isi Porsi' : 'Buka Paket' }}<UiIcon v-if="row.status === 'locked' || row.mine" name="arrow-up-right" :size="14" />
              </button>
            </div>
          </li>
          <li v-for="req in myPendingRequests" :key="req.id" class="flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F7FAF9] text-[#065F46]"><UiIcon name="user-plus" :size="18" /></span>
            <div class="min-w-0 flex-1">
              <p class="text-[14px] font-semibold text-[#0F2A24]">Permintaan gabung ke {{ communityName(req.community_id) }}</p>
              <p class="mt-1 text-[13px] leading-[20px] text-[#4B5F59]">Menunggu persetujuan {{ leaderName(req.community_id) }} · Diajukan {{ relativeDay(req.created_at) }}</p>
            </div>
            <div class="flex shrink-0 flex-wrap items-center gap-2.5">
              <span class="inline-flex items-center rounded-full bg-[#F7FAF9] px-3 py-1 text-xs font-medium text-[#4B5F59]">Menunggu</span>
              <button type="button" class="text-xs font-medium text-[#065F46] hover:underline disabled:opacity-50" :disabled="busy === req.id" @click="cancelRequest(req.community_id, req.id)">Batalkan permintaan</button>
            </div>
          </li>
          <li v-for="deal in myActiveDeals" :key="deal.id" class="flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F7FAF9] text-[#065F46]"><UiIcon name="package" :size="18" /></span>
            <div class="min-w-0 flex-1">
              <p class="text-[14px] font-semibold text-[#0F2A24]">{{ deal.listing_judul }}</p>
              <p class="mt-1 text-[13px] leading-[20px] text-[#4B5F59]">{{ deal.jumlah_diminta }} {{ deal.satuan || 'kg' }} · Pemasok {{ deal.pemasok_nama }} · Pencari {{ deal.pencari_nama }} · Dimulai {{ relativeDay(deal.dibuat_pada) }}</p>
            </div>
            <div class="flex shrink-0 flex-wrap items-center gap-2.5">
              <span class="inline-flex items-center rounded-full bg-[#F7FAF9] px-3 py-1 text-xs font-medium text-[#4B5F59]">{{ deal.status === 'menunggu_otomatis' ? 'Menunggu konfirmasi' : deal.status === 'dalam_aduan' ? 'Dalam aduan' : 'Berjalan' }}</span>
              <button type="button" class="inline-flex h-[36px] items-center rounded-[10px] border border-[#D7E0DD] bg-white px-3.5 text-xs font-medium text-[#065F46] hover:bg-[#F7FAF9]" @click="$emit('open-confirm', deal)">Konfirmasi</button>
            </div>
          </li>
        </ul>
        <div v-else class="px-6 py-12 text-center">
          <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="activity" :size="22" /></span>
          <p class="mt-4 font-semibold text-ink">Belum ada yang berjalan</p>
          <p class="mt-1 text-sm text-ink-2">Ikut paket beli bareng di komunitasmu untuk mulai belanja lebih hemat.</p>
          <UiButton class="mt-4" variant="secondary" @click="$emit('go-community')">Buka Komunitas</UiButton>
        </div>
      </section>
      <aside class="space-y-6 lg:col-span-4">
        <section class="rounded-[16px] border border-[#D7E0DD] bg-white p-6">
          <div class="mb-3 flex items-center justify-between"><p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">PERLU TINDAKANMU</p><span class="text-[13px] text-[#4B5F59]">{{ todos.length }} hal</span></div>
          <ul v-if="todos.length" class="divide-y divide-[#D7E0DD]">
            <li v-for="todo in todos" :key="todo.key" class="flex items-start gap-3 py-4">
              <UiIcon :name="todo.icon" :size="18" class="mt-0.5 shrink-0 text-[#4B5F59]" />
              <div class="min-w-0 flex-1"><p class="text-[14px] font-semibold text-[#0F2A24]">{{ todo.title }}</p><p class="mt-0.5 text-[13px] leading-[20px] text-[#4B5F59]">{{ todo.desc }}</p></div>
              <button type="button" class="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#065F46] hover:underline" @click="todo.action()">{{ todo.cta }}<UiIcon name="arrow-right" :size="14" /></button>
            </li>
          </ul>
          <p v-else class="mt-4 text-[13px] text-[#7A8C86]">Tidak ada yang perlu kamu tindak lanjuti.</p>
        </section>
        <p class="flex items-start gap-3 rounded-[14px] border border-[#8BCDB6] bg-[#E3F1EC] p-4 text-[13px] text-[#0F2A24]"><UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0 text-[#065F46]" />Room Penjual hilang otomatis setelah pesanan Selesai. Hanya Penjual, Penghubung, dan Ketua yang bisa mengetik.</p>
      </aside>
    </div>

    <!-- NOTIFIKASI -->
    <div v-else-if="section === 'notifikasi'" class="mt-6 grid items-start gap-6 lg:grid-cols-12">
      <section class="overflow-hidden rounded-[16px] border border-[#D7E0DD] bg-white lg:col-span-8">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7E0DD] px-6 py-4">
          <p class="flex items-center gap-2"><span class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">NOTIFIKASI</span><span class="text-[13px] text-[#4B5F59]">{{ unreadNotificationsCount }} belum dibaca</span></p>
          <div class="flex items-center gap-1 rounded-full border border-[#D7E0DD] bg-[#F7FAF9] p-1">
            <button type="button" :class="['rounded-full px-3 py-1.5 text-xs', notifFilter === 'semua' ? 'bg-[#E3F1EC] font-semibold text-[#065F46]' : 'text-[#4B5F59]']" @click="notifFilter = 'semua'">Semua</button>
            <button type="button" :class="['rounded-full px-3 py-1.5 text-xs', notifFilter === 'unread' ? 'bg-[#E3F1EC] font-semibold text-[#065F46]' : 'text-[#4B5F59]']" @click="notifFilter = 'unread'">Belum dibaca</button>
          </div>
        </div>
        <template v-if="visibleNotifs.length">
          <template v-for="group in groupedNotifs" :key="group.label">
            <p class="border-b border-[#D7E0DD] bg-[#F7FAF9] px-6 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#7A8C86]">{{ group.label }}</p>
            <div v-for="notif in group.items" :key="notif.id" class="flex w-full items-center gap-3 border-b border-[#D7E0DD] px-6 py-5 hover:bg-[#F7FAF9]">
              <button type="button" class="flex min-w-0 flex-1 items-center gap-3 text-left" @click="markNotificationRead(notif.id)">
                <span :class="['h-2 w-2 shrink-0 rounded-full', notif.dibaca ? 'bg-transparent' : 'bg-[#065F46]']" />
                <span :class="['flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]', notif.dibaca ? 'bg-[#F7FAF9] text-[#7A8C86]' : 'bg-[#E3F1EC] text-[#065F46]']"><UiIcon :name="notifMeta(notif).icon" :size="18" /></span>
                <span class="min-w-0 flex-1"><span class="block text-[14px] font-semibold text-[#0F2A24]">{{ notif.judul }}</span><span class="mt-0.5 block text-[13px] text-[#4B5F59]">{{ notif.isi }}</span></span>
              </button>
              <div class="flex shrink-0 items-center gap-3 text-xs">
                <span class="text-[#7A8C86]">{{ notifTime(notif.dibuat_pada) }}</span>
                <button type="button" class="font-semibold text-[#065F46] hover:underline" @click="openNotif(notif)">{{ notifCta(notif) }}</button>
              </div>
            </div>
          </template>
          <div class="flex items-center justify-between border-t border-[#D7E0DD] px-6 py-3.5 text-[13px]">
            <span class="text-[#4B5F59]">Menampilkan {{ visibleNotifs.length }} dari {{ filteredNotifs.length }} notifikasi</span>
            <button v-if="visibleNotifs.length < filteredNotifs.length" type="button" class="inline-flex items-center gap-1 font-medium text-[#065F46] hover:underline" @click="notifLimit += 10">Muat lebih banyak<UiIcon name="chevron-down" :size="14" /></button>
          </div>
        </template>
        <div v-else class="px-6 py-14 text-center">
          <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7FAF9] text-[#065F46]">
            <UiIcon name="bell" :size="24" />
          </span>
          <h3 class="mt-5 text-[20px] font-semibold leading-[28px] text-[#0F2A24]">
            {{ notifFilter === 'unread' ? 'Semua sudah dibaca' : 'Belum ada notifikasi' }}
          </h3>
          <p class="mx-auto mt-2 max-w-[340px] text-[14px] leading-[22px] text-[#4B5F59]">
            Kabar paket beli bareng, pesan, dan permintaan gabung akan muncul di sini.
          </p>
          <button
            type="button"
            class="mt-5 inline-flex h-[40px] items-center justify-center gap-2 rounded-[10px] border border-[#D7E0DD] bg-white px-4 text-[13px] font-medium text-[#0F2A24] transition-colors hover:bg-[#F7FAF9]"
            @click="notifFilter = 'semua'"
          >
            <UiIcon name="settings" :size="16" class="h-4 w-4 text-[#4B5F59]" />
            Pengaturan notifikasi
          </button>
        </div>
      </section>
      <aside class="rounded-[16px] border border-[#D7E0DD] bg-white p-5 lg:col-span-4">
        <p class="mb-3 px-2 text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">JENIS NOTIFIKASI</p>
        <ul class="space-y-1">
          <template v-for="kind in notifKinds" :key="kind.value">
            <li v-if="['semua', 'paket', 'komunitas', 'pesan'].includes(kind.value) || kind.count > 0">
              <button type="button" :class="['flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13px]', notifKind === kind.value ? 'bg-[#E3F1EC] font-semibold text-[#065F46]' : 'text-[#4B5F59] hover:bg-[#F7FAF9]']" @click="notifKind = kind.value">
                <UiIcon :name="kind.icon" :size="16" /><span class="flex-1 text-left">{{ kind.label }}</span><span>{{ kind.count }}</span>
              </button>
            </li>
          </template>
        </ul>
        <div class="my-4 border-t border-[#D7E0DD]" />
        <button type="button" class="flex w-full items-center gap-2 px-2 py-2 text-[13px] font-medium text-[#065F46] hover:underline"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 text-[#4B5F59]"><path d="M10.4 2h3.2l.5 2.1a8.3 8.3 0 0 1 1.7.7l1.9-1L20 6.1l-1 1.9c.3.5.6 1.1.7 1.7l2.1.5v3.2l-2.1.5a8.3 8.3 0 0 1-.7 1.7l1 1.9-2.3 2.3-1.9-1a8.3 8.3 0 0 1-1.7.7l-.5 2.1h-3.2l-.5-2.1a8.3 8.3 0 0 1-1.7-.7l-1.9 1L4 18l1-1.9a8.3 8.3 0 0 1-.7-1.7l-2.1-.5v-3.2l2.1-.5A8.3 8.3 0 0 1 5 8.5L4 6.6l2.3-2.3 1.9 1a8.3 8.3 0 0 1 1.7-.7L10.4 2z" /><circle cx="12" cy="12" r="3" /></svg>Pengaturan notifikasi</button>
      </aside>
    </div>

    <!-- LAPORAN SAYA: status laporan yang pernah dikirim pengguna -->
    <div v-else-if="section === 'laporan'" class="mt-6 grid items-start gap-6 lg:grid-cols-12">
      <section class="overflow-hidden rounded-[16px] border border-[#D7E0DD] bg-white lg:col-span-8">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7E0DD] px-6 py-4">
          <p class="flex items-center gap-2"><span class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">LAPORAN SAYA</span><span class="text-[13px] text-[#4B5F59]">{{ myReportRows.length }} laporan</span></p>
          <div class="flex items-center gap-1 rounded-full border border-[#D7E0DD] bg-[#F7FAF9] p-1">
            <button v-for="opt in REPORT_FILTERS" :key="opt.value" type="button" :class="['rounded-full px-3 py-1.5 text-xs', reportFilter === opt.value ? 'bg-[#E3F1EC] font-semibold text-[#065F46]' : 'text-[#4B5F59]']" @click="reportFilter = opt.value">{{ opt.label }}</button>
          </div>
        </div>
        <p v-if="myReportsLoading" class="px-6 py-10 text-center text-[13px] text-[#4B5F59]">Memuat laporan…</p>
        <ul v-else-if="filteredReportRows.length" class="divide-y divide-[#D7E0DD]">
          <li v-for="row in filteredReportRows" :key="row.key" class="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-start">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F7FAF9] text-[#4B5F59]"><UiIcon name="flag" :size="18" /></span>
            <div class="min-w-0 flex-1">
              <p class="text-[14px] font-semibold text-[#0F2A24]">{{ row.title }}</p>
              <p class="mt-1 text-[13px] text-[#4B5F59]">{{ row.kindLabel }} · Alasan: {{ row.reason }}</p>
              <p class="mt-1 text-[12px] text-[#7A8C86]">Dikirim {{ shortDate(row.createdAt) }}<template v-if="row.decidedAt"> · Diputus {{ shortDate(row.decidedAt) }}</template></p>
              <p class="mt-2 text-[13px] text-[#0F2A24]">{{ REPORT_STATE[row.state].desc }}</p>
            </div>
            <span :class="['inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium', REPORT_STATE[row.state].cls]"><UiIcon :name="REPORT_STATE[row.state].icon" :size="12" />{{ REPORT_STATE[row.state].label }}</span>
          </li>
        </ul>
        <div v-else class="px-6 py-12 text-center">
          <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="flag" :size="22" /></span>
          <p class="mt-4 font-semibold text-ink">{{ myReportRows.length ? 'Tidak ada laporan di filter ini' : 'Belum ada laporan' }}</p>
          <p class="mx-auto mt-1 max-w-[360px] text-sm text-ink-2">Laporan yang Anda kirim lewat tombol Laporkan pada barang, toko, atau komunitas akan tampil di sini beserta hasil peninjauannya.</p>
        </div>
      </section>
      <aside class="rounded-[16px] border border-[#D7E0DD] bg-white p-6 lg:col-span-4">
        <p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">CARA KERJA</p>
        <ol class="mt-3 space-y-3 text-[13px] leading-[20px] text-[#4B5F59]">
          <li><span class="font-semibold text-[#0F2A24]">Menunggu</span> berarti laporan sudah masuk antrean pengawas.</li>
          <li><span class="font-semibold text-[#0F2A24]">Ditinjau</span> berarti pengawas sedang memeriksa bukti.</li>
          <li><span class="font-semibold text-[#0F2A24]">Ditindaklanjuti</span> atau <span class="font-semibold text-[#0F2A24]">Ditutup</span> adalah hasil akhir. Anda juga mendapat notifikasi.</li>
        </ol>
        <p class="mt-4 text-[12px] text-[#7A8C86]">Identitas Anda sebagai pelapor tidak ditampilkan kepada pihak yang dilaporkan.</p>
      </aside>
    </div>

    <!-- SELESAI -->
    <div v-else class="mt-6 grid items-start gap-6 lg:grid-cols-12">
      <section class="overflow-hidden rounded-[16px] border border-[#D7E0DD] bg-white lg:col-span-8">
        <div class="flex items-center justify-between border-b border-[#D7E0DD] px-6 py-4"><p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">SELESAI</p><span class="text-[13px] text-[#4B5F59]">{{ doneCount }} aktivitas</span></div>
        <ul v-if="doneCount" class="divide-y divide-[#D7E0DD]">
          <li v-for="row in doneBuys" :key="row.buy.id" class="flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F7FAF9] text-[#4B5F59]"><UiIcon name="package" :size="18" /></span>
            <div class="min-w-0 flex-1">
              <p class="text-[14px] font-semibold text-[#0F2A24]">{{ row.buy.product_name }}</p>
              <p class="mt-1 text-[13px] text-[#4B5F59]">{{ row.communityName }} · {{ formatQty(row.mine.qty) }} {{ row.buy.unit }} · Selesai {{ shortDate(row.buy.created_at) }}</p>
              <p v-if="row.mine.saving > 0" class="mt-1 text-[13px] font-semibold text-[#065F46]">Hemat {{ formatRupiah(row.mine.saving) }}</p>
            </div>
            <div class="flex shrink-0 flex-wrap items-center gap-2.5">
              <span class="inline-flex items-center gap-1 rounded-full bg-[#065F46] px-3 py-1 text-xs font-medium text-white"><UiIcon name="check" :size="12" />Selesai</span>
              <button type="button" class="inline-flex h-[36px] items-center gap-1.5 rounded-[10px] border border-[#D7E0DD] bg-white px-3.5 text-xs font-medium text-[#065F46] hover:bg-[#F7FAF9]" @click="$emit('open-buy', row.buy.community_id, row.buy.id)"><UiIcon name="book-open" :size="14" />Catat ke Buku Kas</button>
            </div>
          </li>
          <li v-for="deal in completedDeals" :key="deal.id" class="flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F7FAF9] text-[#4B5F59]"><UiIcon :name="deal.status === 'selesai' ? 'receipt' : 'x'" :size="18" /></span>
            <div class="min-w-0 flex-1">
              <p class="text-[14px] font-semibold text-[#0F2A24]">{{ deal.listing_judul }}</p>
              <p class="mt-1 text-[13px] text-[#4B5F59]">{{ deal.jumlah_akhir || deal.jumlah_diminta }} {{ deal.satuan || 'kg' }} · {{ deal.status === 'selesai' ? 'Selesai' : 'Dibatalkan' }} {{ shortDate(deal.selesai_pada || deal.dibuat_pada) }}</p>
            </div>
            <span :class="['inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium', deal.status === 'selesai' ? 'bg-[#065F46] text-white' : 'bg-[#F7FAF9] text-[#4B5F59]']"><UiIcon :name="deal.status === 'selesai' ? 'check' : 'x'" :size="12" />{{ deal.status === 'selesai' ? 'Selesai' : 'Batal' }}</span>
          </li>
        </ul>
        <div v-else class="px-6 py-12 text-center">
          <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="check-circle" :size="22" /></span>
          <p class="mt-4 font-semibold text-ink">Belum ada yang selesai</p>
          <p class="mt-1 text-sm text-ink-2">Paket beli bareng yang ditandai Selesai oleh ketua tampil di sini.</p>
        </div>
        <p v-if="doneCount" class="border-t border-[#D7E0DD] px-6 py-3.5 text-[13px] text-[#7A8C86]">Menampilkan {{ doneCount }} dari {{ doneCount }} aktivitas</p>
      </section>
      <aside class="space-y-6 lg:col-span-4">
        <section class="rounded-[16px] border border-[#D7E0DD] bg-white p-6">
          <p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">TOTAL HEMAT</p>
          <p class="mt-3 text-[32px] font-semibold leading-[40px] text-[#065F46]">{{ formatRupiah(totalSaving) }}</p>
          <p class="mt-2 text-[13px] text-[#4B5F59]">dari {{ doneBuys.length }} pesanan beli bareng, {{ rangeLabel }}</p>
          <div class="my-5 border-t border-[#D7E0DD]" />
          <button type="button" class="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#065F46] hover:underline" @click="$emit('go-impact')">Lihat di Dampak<UiIcon name="arrow-right" :size="14" /></button>
        </section>
        <p v-if="doneBuys.length" class="flex items-start gap-3 rounded-[14px] border border-[#8BCDB6] bg-[#E3F1EC] p-4 text-[13px] text-[#0F2A24]"><UiIcon name="book-open" :size="16" class="mt-0.5 shrink-0 text-[#065F46]" />{{ doneBuys.length }} pesanan selesai belum dicatat ke Buku Kas.</p>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, ref, watch } from 'vue';
import type { AppNotification, CommunityGroupBuy } from '../types';
import { supabase } from '../lib/supabase';
import { useWasteApp } from '../composables/useWasteApp';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { showToast } from '../composables/useToast';
import { formatRupiah } from '../lib/format';
import { STATUS_LABEL, buyStatus, buySummary, formatQty, memberShares } from '../lib/groupBuy';
import UiButton from './ui/UiButton.vue';
import UiChip from './ui/UiChip.vue';
import UiIcon from './ui/UiIcon.vue';
import UiTabs from './ui/UiTabs.vue';

const props = defineProps<{ notificationRequest?: number }>();
const emit = defineEmits<{
  (e: 'open-confirm', deal: any): void;
  (e: 'open-buy', communityId: string, buyId: string): void;
  (e: 'open-community', communityId: string, tab?: 'obrolan' | 'paket' | 'anggota'): void;
  (e: 'go-community'): void;
  (e: 'go-impact'): void;
}>();

const { currentUser, profiles: publicProfiles, myActiveDeals, myCompletedDeals, myNotifications, unreadNotificationsCount, markNotificationRead, markAllNotificationsRead } = useWasteApp();
const { groups, members, groupBuys, groupBuyItems, loadCommunities, leaveCommunity } = useTemuFeatures();

const section = ref<'berjalan' | 'notifikasi' | 'laporan' | 'selesai'>('berjalan');
watch(() => props.notificationRequest, (request) => {
  if (request) section.value = 'notifikasi';
}, { immediate: true });
const notifFilter = ref('semua');
const notifKind = ref('semua');
const notifLimit = ref(8);
const rangeDays = ref(30);
const error = ref('');
const busy = ref('');

const RowIcon = defineComponent({
  props: { name: { type: String, required: true }, muted: Boolean },
  setup(p) {
    return () => h('span', { class: ['flex h-10 w-10 shrink-0 items-center justify-center rounded-control', p.muted ? 'bg-surface-soft text-ink-2' : 'bg-mint-tint text-brand'] }, [h(UiIcon, { name: p.name, size: 18 })]);
  }
});

async function refresh() {
  if (!currentUser.value) return;
  try { await loadCommunities(currentUser.value); }
  catch (cause) { error.value = cause instanceof Error ? cause.message : 'Aktivitas komunitas belum dapat dimuat.'; }
}
onMounted(refresh);
watch(() => currentUser.value?.id, refresh);

// Laporan saya: laporan konten (reports) dan laporan jejaring (network_reports) milik pengguna.
type ReportState = 'menunggu' | 'ditinjau' | 'ditindak' | 'ditutup';
type MyReportRow = { key: string; title: string; kindLabel: string; reason: string; state: ReportState; createdAt: string; decidedAt: string };
const REPORT_STATE: Record<ReportState, { label: string; icon: string; cls: string; desc: string }> = {
  menunggu: { label: 'Menunggu', icon: 'clock', cls: 'bg-[#FEF3C7] text-[#92400E]', desc: 'Laporan sudah masuk dan menunggu ditinjau pengawas.' },
  ditinjau: { label: 'Ditinjau', icon: 'eye', cls: 'bg-[#E3F1EC] text-[#065F46]', desc: 'Pengawas sedang memeriksa laporan dan bukti Anda.' },
  ditindak: { label: 'Ditindaklanjuti', icon: 'check', cls: 'bg-[#065F46] text-white', desc: 'Pengawas sudah mengambil tindakan atas laporan ini. Terima kasih sudah membantu menjaga TemuUsaha.' },
  ditutup: { label: 'Ditutup', icon: 'x', cls: 'bg-[#F7FAF9] text-[#4B5F59]', desc: 'Sudah ditinjau. Pengawas tidak menemukan pelanggaran yang perlu ditindak.' }
};
const REPORT_FILTERS = [
  { value: 'semua', label: 'Semua' },
  { value: 'proses', label: 'Diproses' },
  { value: 'selesai', label: 'Selesai' }
] as const;
const KIND_LABEL: Record<string, string> = {
  listing: 'Postingan', product: 'Barang', profile: 'Akun atau toko', deal: 'Transaksi',
  community: 'Komunitas', purchase_request: 'Permintaan beli', group_buy: 'Pesanan beli bareng'
};
const reportFilter = ref<'semua' | 'proses' | 'selesai'>('semua');
const myReportRows = ref<MyReportRow[]>([]);
const myReportsLoading = ref(false);
let myReportsLoadedFor = '';
const openReportCount = computed(() => myReportRows.value.filter((r) => r.state === 'menunggu' || r.state === 'ditinjau').length);
const filteredReportRows = computed(() => myReportRows.value.filter((r) =>
  reportFilter.value === 'semua' || (reportFilter.value === 'proses' ? ['menunggu', 'ditinjau'].includes(r.state) : ['ditindak', 'ditutup'].includes(r.state))));

async function loadMyReports(force = false) {
  const me = currentUser.value?.id;
  if (!me || !supabase || (!force && myReportsLoadedFor === me)) return;
  myReportsLoading.value = true;
  try {
    const [content, network] = await Promise.all([
      supabase.from('reports').select('id,target_type,target_id,alasan,status,dibuat_pada,ditangani_pada').eq('reporter_id', me).order('dibuat_pada', { ascending: false }).limit(200),
      supabase.from('network_reports').select('id,target_kind,target_title,reason,status,created_at,decided_at').eq('reporter_id', me).order('created_at', { ascending: false }).limit(200)
    ]);
    const rows = (content.data || []) as any[];
    const idsOf = (t: string) => rows.filter((r) => r.target_type === t).map((r) => String(r.target_id));
    const titles = new Map<string, string>();
    const listingIds = idsOf('listing');
    const productIds = idsOf('product');
    const [ls, ps] = await Promise.all([
      listingIds.length ? supabase.from('listings').select('id,judul').in('id', listingIds) : Promise.resolve({ data: [] as any[] }),
      productIds.length ? supabase.from('showcase_products').select('id,judul_produk').in('id', productIds) : Promise.resolve({ data: [] as any[] })
    ]);
    (ls.data || []).forEach((r: any) => titles.set(String(r.id), r.judul));
    (ps.data || []).forEach((r: any) => titles.set(String(r.id), r.judul_produk));
    publicProfiles.value.forEach((p: any) => titles.set(String(p.id), p.nama_toko_profesi || p.nama_tampilan));
    const stateOf = (s: string): ReportState => (s === 'selesai' || s === 'resolved' ? 'ditindak' : s === 'diabaikan' || s === 'dismissed' ? 'ditutup' : s === 'dalam_tinjauan' ? 'ditinjau' : 'menunggu');
    const out: MyReportRow[] = rows.map((r) => ({
      key: `r-${r.id}`,
      title: titles.get(String(r.target_id)) || `${KIND_LABEL[r.target_type] || 'Konten'} yang dilaporkan`,
      kindLabel: KIND_LABEL[r.target_type] || 'Konten',
      reason: r.alasan,
      state: stateOf(r.status),
      createdAt: r.dibuat_pada,
      decidedAt: ['selesai', 'diabaikan'].includes(r.status) ? r.ditangani_pada || '' : ''
    }));
    ((network.error ? [] : network.data) || []).forEach((r: any) => out.push({
      key: `n-${r.id}`,
      title: r.target_title,
      kindLabel: KIND_LABEL[r.target_kind] || 'Jejaring',
      reason: r.reason,
      state: stateOf(r.status),
      createdAt: r.created_at,
      decidedAt: r.decided_at || ''
    }));
    myReportRows.value = out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    myReportsLoadedFor = me;
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Laporan Anda belum dapat dimuat.';
  } finally {
    myReportsLoading.value = false;
  }
}
onMounted(() => loadMyReports());
watch(() => currentUser.value?.id, () => loadMyReports());
watch(section, (v) => { if (v === 'laporan') loadMyReports(true); });

function notifCta(notif: AppNotification) {
  const t = String(notif.tipe || '');
  if (t === 'laporan_diputuskan') return 'Lihat laporan →';
  if (t === 'sanksi_admin') return notif.dibaca ? 'Sudah dibaca' : 'Tandai dibaca';
  if (t === 'keputusan_aduan') return 'Lihat transaksi →';
  const k = kindOf(notif);
  return k === 'paket' ? 'Buka Paket →' : k === 'komunitas' ? 'Tinjau →' : k === 'pesan' ? 'Buka Chat →' : k === 'transaksi' ? 'Catat ke Buku Kas →' : 'Buka Room →';
}
function openNotif(notif: AppNotification) {
  markNotificationRead(notif.id);
  const t = String(notif.tipe || '');
  if (t === 'laporan_diputuskan') section.value = 'laporan';
  else if (t === 'keputusan_aduan') section.value = 'selesai';
  else if (t === 'persetujuan_beli_bareng' && notif.link_target) {
    const target = new URL(notif.link_target, window.location.origin);
    const communityId = target.searchParams.get('communityId');
    const buyId = target.searchParams.get('buyId');
    if (communityId && buyId) emit('open-buy', communityId, buyId);
  }
}

const me = computed(() => currentUser.value?.id || '');
function communityName(id: string) { return groups.value.find((g) => g.id === id)?.name || 'Komunitas'; }
function profileName(id?: string | null) {
  if (!id) return 'Anggota';
  if (id === me.value) return 'kamu';
  const p = publicProfiles.value.find((item) => item.id === id);
  return p?.nama_tampilan || p?.nama_toko_profesi || 'Anggota';
}
function leaderName(communityId: string) { return `ketua ${profileName(groups.value.find((g) => g.id === communityId)?.leader_id)}`; }
function isMemberOf(communityId: string) {
  const group = groups.value.find((g) => g.id === communityId);
  return group?.leader_id === me.value || members.value.some((m) => m.community_id === communityId && m.user_id === me.value && m.status === 'approved');
}
function rowOf(buy: CommunityGroupBuy) {
  const items = groupBuyItems.value.filter((item) => item.group_buy_id === buy.id);
  const mine = memberShares(buy, items).find((share) => share.item.user_id === me.value) || null;
  const leaderId = groups.value.find((g) => g.id === buy.community_id)?.leader_id;
  return {
    buy, mine, status: buyStatus(buy), summary: buySummary(buy, items), communityName: communityName(buy.community_id),
    canType: [buy.seller_id, buy.sharer_id, leaderId].includes(me.value)
  };
}

const runningBuys = computed(() => groupBuys.value
  .filter((buy) => ['open', 'locked'].includes(buyStatus(buy)) && isMemberOf(buy.community_id))
  .map(rowOf)
  .sort((a, b) => Number(b.status === 'locked') - Number(a.status === 'locked')));
const myPendingRequests = computed(() => members.value.filter((m) => m.user_id === me.value && m.status === 'pending'));
const runningCount = computed(() => runningBuys.value.length + myPendingRequests.value.length + myActiveDeals.value.length);

const todos = computed(() => {
  const list: Array<{ key: string; icon: string; title: string; desc: string; cta: string; action: () => void }> = [];
  runningBuys.value.filter((row) => row.status === 'open' && !row.mine).forEach((row) => list.push({
    key: `fill-${row.buy.id}`, icon: 'clock', title: `Isi porsi ${row.buy.product_name}`, desc: row.communityName, cta: 'Isi',
    action: () => emit('open-buy', row.buy.community_id, row.buy.id)
  }));
  runningBuys.value.filter((row) => row.mine && row.mine.commitState !== 'setuju' && row.status === 'open').forEach((row) => list.push({
    key: `commit-${row.buy.id}`, icon: 'check-circle', title: `Setuju & Siap Bayar ${row.buy.product_name}`, desc: row.communityName, cta: 'Buka',
    action: () => emit('open-buy', row.buy.community_id, row.buy.id)
  }));
  groups.value.filter((g) => g.leader_id === me.value).forEach((g) => {
    const pending = members.value.filter((m) => m.community_id === g.id && m.status === 'pending').length;
    if (pending) list.push({ key: `review-${g.id}`, icon: 'user-plus', title: `${pending} permintaan gabung`, desc: g.name, cta: 'Tinjau', action: () => emit('open-community', g.id, 'anggota') });
  });
  members.value.filter((m) => m.user_id === me.value && m.status === 'invited').forEach((m) => list.push({
    key: `invite-${m.id}`, icon: 'mail', title: 'Undangan komunitas', desc: communityName(m.community_id), cta: 'Lihat', action: () => emit('open-community', m.community_id)
  }));
  myActiveDeals.value.filter((d: any) => d.status === 'menunggu_otomatis').forEach((d: any) => list.push({
    key: `deal-${d.id}`, icon: 'receipt', title: 'Konfirmasi serah terima', desc: d.listing_judul, cta: 'Konfirmasi', action: () => emit('open-confirm', d)
  }));
  return list;
});

async function cancelRequest(communityId: string, id: string) {
  if (!currentUser.value) return;
  busy.value = id;
  try { await leaveCommunity(currentUser.value, communityId); showToast('Permintaan gabung dibatalkan.', 'success'); }
  catch (cause) { error.value = cause instanceof Error ? cause.message : 'Permintaan belum dapat dibatalkan.'; }
  finally { busy.value = ''; }
}

// Notifikasi
type Kind = 'paket' | 'komunitas' | 'pesan' | 'transaksi' | 'sistem';
const KIND_META: Record<Kind, { label: string; icon: string }> = {
  paket: { label: 'Paket Beli Bareng', icon: 'package' },
  komunitas: { label: 'Komunitas', icon: 'users' },
  pesan: { label: 'Pesan', icon: 'message-square' },
  transaksi: { label: 'Transaksi', icon: 'receipt' },
  sistem: { label: 'Sistem', icon: 'shield' }
};
function kindOf(notif: AppNotification): Kind {
  const t = String(notif.tipe || notif.jenis || '');
  if (/paket|group_buy|patungan|persetujuan_beli_bareng/.test(t)) return 'paket';
  if (/komunitas|community|anggota|pengikut/.test(t)) return 'komunitas';
  if (/chat|pesan/.test(t)) return 'pesan';
  if (/deal|konfirmasi|selesai|listing|aduan/.test(t)) return 'transaksi';
  return 'sistem';
}
function notifMeta(notif: AppNotification) { return KIND_META[kindOf(notif)]; }
const sortedNotifs = computed(() => [...myNotifications.value].sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada)));
const notifKinds = computed(() => {
  const counts = (k: Kind) => sortedNotifs.value.filter((n) => kindOf(n) === k).length;
  return [
    { value: 'semua', label: 'Semua', icon: 'bell', count: sortedNotifs.value.length },
    ...(Object.keys(KIND_META) as Kind[]).map((k) => ({ value: k, label: KIND_META[k].label, icon: KIND_META[k].icon, count: counts(k) })).filter((k) => k.count > 0 || ['paket', 'komunitas', 'pesan'].includes(k.value))
  ];
});
const filteredNotifs = computed(() => sortedNotifs.value.filter((n) => (notifFilter.value === 'semua' || !n.dibaca) && (notifKind.value === 'semua' || kindOf(n) === notifKind.value)));
const visibleNotifs = computed(() => filteredNotifs.value.slice(0, notifLimit.value));
const groupedNotifs = computed(() => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today.getTime() - 86400000);
  const groupsOut: Array<{ label: string; items: AppNotification[] }> = [];
  for (const n of visibleNotifs.value) {
    const d = new Date(n.dibuat_pada);
    const label = d >= today ? 'Hari ini' : d >= yesterday ? 'Kemarin' : 'Sebelumnya';
    const last = groupsOut[groupsOut.length - 1];
    if (last?.label === label) last.items.push(n); else groupsOut.push({ label, items: [n] });
  }
  return groupsOut;
});
function notifTime(value: string) {
  const d = new Date(value);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return d.getTime() >= today.getTime() - 86400000 ? d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : shortDate(value);
}

// Selesai
const rangeLabel = computed(() => (rangeDays.value === 365 ? '1 tahun terakhir' : `${rangeDays.value} hari terakhir`));
const since = computed(() => Date.now() - rangeDays.value * 86400000);
const doneBuys = computed(() => groupBuys.value
  .filter((buy) => buyStatus(buy) === 'completed' && new Date(buy.created_at).getTime() >= since.value)
  .map(rowOf)
  .filter((row): row is ReturnType<typeof rowOf> & { mine: NonNullable<ReturnType<typeof rowOf>['mine']> } => Boolean(row.mine)));
const completedDeals = computed(() => myCompletedDeals.value.filter((d: any) => new Date(d.selesai_pada || d.dibuat_pada).getTime() >= since.value));
const doneCount = computed(() => doneBuys.value.length + completedDeals.value.length);
const totalSaving = computed(() => doneBuys.value.reduce((sum, row) => sum + Math.max(0, row.mine.saving), 0));

const tabs = computed(() => [
  { value: 'berjalan', label: 'Berjalan', icon: 'loader', count: runningCount.value },
  { value: 'notifikasi', label: 'Notifikasi', icon: 'bell', count: unreadNotificationsCount.value },
  { value: 'laporan', label: 'Laporan saya', icon: 'flag', count: openReportCount.value || undefined },
  { value: 'selesai', label: 'Selesai', icon: 'check-circle' }
]);

function shortDate(value?: string) {
  return value ? new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '';
}
function relativeDay(value?: string) {
  if (!value) return '';
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000);
  return days < 1 ? 'hari ini' : days < 2 ? 'kemarin' : shortDate(value);
}
</script>
