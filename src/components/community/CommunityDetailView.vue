<template>
  <!-- Detail Komunitas sesuai Figma DESAIN FIKS: tab Obrolan (21:5329), Paket Beli Bareng (21:5600), Anggota/Ketua (21:5867). -->
  <div class="pt-4 lg:pt-8">
    <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-1.5 text-sm text-ink-2">
      <button type="button" class="hover:text-brand" @click="$emit('back')">Komunitas</button>
      <UiIcon name="chevron-right" :size="14" />
      <span class="font-medium text-ink" aria-current="page">{{ community.name }}</span>
    </nav>

    <header class="mt-6 flex items-center gap-4">
      <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-white text-brand"><UiIcon name="users" :size="20" /></span>
      <div class="min-w-0">
        <h1 class="text-[32px] font-semibold leading-10 text-ink sm:text-[40px] sm:leading-[48px]">{{ community.name }}</h1>
        <p class="text-sm text-ink-2">Ketua: {{ isLeader ? 'Kamu' : nameOf(community.leader_id) }} · {{ approvedMembers.length }} anggota<template v-if="isLeader"> · Ketua menyetujui anggota baru</template></p>
      </div>
    </header>

    <div class="mt-6 flex flex-col gap-4 max-md:min-w-0 max-md:w-full max-md:max-w-full sm:flex-row sm:items-center sm:justify-between">
      <UiTabs v-if="isMember" v-model="tab" :tabs="tabs" class="max-md:w-full max-md:max-w-full max-md:overflow-x-auto max-md:flex-nowrap max-md:gap-1 max-md:[&_button]:shrink-0 max-md:[&_button]:whitespace-nowrap max-md:[&_button]:px-3 max-md:[&_button]:text-xs" />
      <p v-else class="text-sm text-ink-2">{{ community.description || 'Komunitas belanja bareng UMKM.' }}</p>
      <div class="flex shrink-0 gap-3">
        <template v-if="!isMember">
          <UiChip v-if="myStatus === 'pending'" status="menunggu">Menunggu persetujuan</UiChip>
          <UiButton v-else-if="myStatus === 'invited'" @click="$emit('accept-invite')">Terima Undangan</UiButton>
          <UiButton v-else :loading="joining" @click="$emit('join')"><template #icon><UiIcon name="user-plus" :size="16" /></template>{{ community.require_approval === false ? 'Gabung Komunitas' : 'Minta Bergabung' }}</UiButton>
        </template>
        <UiButton v-else-if="isLeader && tab === 'anggota'" @click="inviteOpen = true"><template #icon><UiIcon name="user-plus" :size="16" /></template>Undang Anggota</UiButton>
        <UiButton v-else-if="!isLeader" variant="secondary" :loading="busy === 'leave'" @click="leave"><template #icon><UiIcon name="log-out" :size="16" /></template>Keluar dari Komunitas</UiButton>
        <UiButton v-if="!isLeader" variant="ghost" @click="reportOpen = true"><template #icon><UiIcon name="flag" :size="16" /></template>Laporkan</UiButton>
      </div>
    </div>

    <p v-if="externalError || error" class="mt-4 rounded-control bg-danger-bg px-4 py-3 text-sm text-danger" role="alert">{{ externalError || error }}</p>

    <!-- Bukan anggota -->
    <div v-if="!isMember" class="mt-6 rounded-card border border-line bg-white px-6 py-12 text-center">
      <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="lock" :size="22" /></span>
      <p class="mt-4 text-base font-semibold text-ink">Obrolan dan paket hanya untuk anggota</p>
      <p class="mt-1 text-sm text-ink-2">{{ community.require_approval === false ? 'Klik Gabung Komunitas untuk langsung masuk dan mengikuti obrolan maupun paket beli bareng.' : 'Bergabung memerlukan persetujuan ketua komunitas.' }}</p>
    </div>

    <!-- Tab Obrolan -->
    <div v-else-if="tab === 'obrolan'" class="mt-6 grid items-start gap-6 max-md:min-w-0 max-md:w-full max-md:max-w-full lg:grid-cols-12">
      <div class="overflow-hidden rounded-card border border-line max-md:min-w-0 max-md:w-full max-md:max-w-full lg:col-span-8">
        <ChatPanel
          v-if="communityRoom"
          class="h-[560px] max-md:h-[calc(100dvh-15rem)] max-md:min-h-[360px] max-md:w-full max-md:max-w-full"
          :room="communityRoom"
          :user="user"
          :profiles="profiles"
          show-sender
          :can-pin="isLeader"
          placeholder="Tulis pesan ke komunitas"
        />
        <p v-else class="bg-white p-8 text-center text-sm text-ink-3">{{ roomError || 'Memuat obrolan…' }}</p>
      </div>
      <aside class="space-y-6 lg:col-span-4">
        <div v-if="runningBuy" class="rounded-card border border-line bg-white p-6">
          <p class="micro-label text-ink-3">Paket berjalan</p>
          <p class="mt-2 text-lg font-semibold text-ink">{{ runningBuy.product_name }}</p>
          <UiChip class="mt-2" :status="buyStatus(runningBuy) === 'locked' ? 'negosiasi' : 'terbuka'">
            <UiIcon v-if="buyStatus(runningBuy) === 'locked'" name="lock" :size="12" />{{ STATUS_LABEL[buyStatus(runningBuy)] }}
          </UiChip>
          <div class="mt-4 h-1.5 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-mint" :style="{ width: `${progressOf(runningBuy)}%` }" /></div>
          <p class="mt-2 text-sm text-ink-2">{{ quotaText(runningBuy) }}</p>
          <p class="mt-1 flex gap-1.5 text-sm text-ink-2"><UiIcon name="check-circle" :size="14" class="mt-0.5 shrink-0" />{{ summaryOf(runningBuy).committedCount }} dari {{ summaryOf(runningBuy).memberCount }} anggota sudah Setuju &amp; Siap Bayar.</p>
          <UiButton class="mt-4" block variant="secondary" @click="$emit('open-buy', runningBuy.id)">Buka Paket<UiIcon name="arrow-up-right" :size="14" /></UiButton>
        </div>
        <div v-if="lockedBuy && lockedBuy.seller_id" class="rounded-card border border-line bg-white p-6">
          <p class="flex items-center gap-2"><span class="micro-label text-ink-3">Room penjual</span><span class="rounded-full bg-mint-tint px-2 py-0.5 text-xs font-medium text-brand">Sementara</span></p>
          <p class="mt-2 text-sm text-ink">{{ lockedBuy.product_name }} · {{ nameOf(lockedBuy.seller_id) }}</p>
          <button type="button" class="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline" @click="$emit('open-buy', lockedBuy.id)">Buka Room Penjual<UiIcon name="arrow-right" :size="14" /></button>
          <p class="mt-3 text-sm text-ink-2">Hanya Penjual, Penghubung, dan Ketua yang bisa mengetik. Anggota lain membaca. Hilang otomatis setelah pesanan Selesai.</p>
        </div>
        <div class="rounded-card border border-line bg-white p-6">
          <p class="micro-label text-ink-3">Anggota</p>
          <div class="mt-3 flex -space-x-2">
            <span v-for="member in approvedMembers.slice(0, 5)" :key="member.user_id" class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-surface-soft text-xs font-semibold text-brand">{{ initialsOf(nameOf(member.user_id)) }}</span>
            <span v-if="approvedMembers.length > 5" class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-mint-tint text-xs font-semibold text-brand">+{{ approvedMembers.length - 5 }}</span>
          </div>
          <div class="mt-3 flex items-center justify-between text-sm">
            <span class="text-ink-2">{{ approvedMembers.length }} anggota</span>
            <button type="button" class="inline-flex items-center gap-1 font-medium text-brand hover:underline" @click="tab = 'anggota'">Lihat semua<UiIcon name="arrow-right" :size="14" /></button>
          </div>
        </div>
      </aside>
    </div>

    <!-- Tab Paket Beli Bareng -->
    <div v-else-if="tab === 'paket'" class="mt-6">
      <div v-if="activeBuys.length" class="grid gap-6 lg:grid-cols-2">
        <article v-for="buy in activeBuys" :key="buy.id" class="flex flex-col rounded-card border border-line bg-white p-6">
          <UiChip v-if="buyStatus(buy) === 'open'" status="terbuka" class="mb-4 self-start"><UiIcon name="clock" :size="12" />Terbuka</UiChip>
          <div class="flex items-start gap-4">
            <BuyThumb :buy="buy" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-lg font-semibold text-ink">{{ buy.product_name }}</p>
              <p class="truncate text-sm text-ink-2">{{ formatQty(summaryOf(buy).totalQty) }} {{ buy.unit }} · Penghubung: {{ nameOf(buy.sharer_id || buy.created_by) }}</p>
            </div>
            <UiChip v-if="buyStatus(buy) === 'locked'" status="negosiasi" class="shrink-0"><UiIcon name="lock" :size="12" />Dikunci &amp; Negosiasi</UiChip>
          </div>

          <template v-if="buyStatus(buy) === 'locked'">
            <dl class="mt-5 grid grid-cols-2 divide-x divide-line">
              <div class="pr-4"><dt class="micro-label text-ink-3">Terkumpul</dt><dd class="mt-1 text-2xl font-semibold text-ink">{{ formatQty(summaryOf(buy).totalQty) }} {{ buy.unit }}</dd></div>
              <div class="pl-4"><dt class="micro-label text-ink-3">Total grup</dt><dd class="mt-1 text-2xl font-semibold text-brand">{{ formatRupiah(summaryOf(buy).total) }}</dd></div>
            </dl>
            <div class="mt-5 flex items-center justify-between gap-3 rounded-control bg-mint-tint px-4 py-3 text-sm text-brand">
              <span>Sudah termasuk ongkir {{ formatRupiah(summaryOf(buy).shipping) }}</span>
              <span v-if="summaryOf(buy).saving > 0" class="rounded-full bg-spark px-3 py-1 text-xs font-semibold text-ink">Hemat {{ formatRupiah(summaryOf(buy).saving) }}</span>
            </div>
            <p class="mt-4 flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="check-circle" :size="14" />{{ summaryOf(buy).committedCount }} dari {{ summaryOf(buy).memberCount }} anggota Setuju &amp; Siap Bayar.</p>
            <div class="mt-auto flex flex-wrap items-center gap-4 pt-5">
              <UiButton variant="secondary" @click="$emit('open-buy', buy.id)">Buka Paket<UiIcon name="arrow-up-right" :size="14" /></UiButton>
              <button v-if="buy.seller_id" type="button" class="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline" @click="$emit('open-buy', buy.id)">Buka Room Penjual<UiIcon name="arrow-right" :size="14" /></button>
            </div>
          </template>
          <template v-else>
            <p class="mt-5 text-sm font-medium text-ink">Terkumpul {{ formatQty(summaryOf(buy).totalQty) }}<template v-if="buy.available_stock != null"> dari {{ formatQty(Number(buy.available_stock)) }}</template> {{ buy.unit }}</p>
            <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-mint" :style="{ width: `${progressOf(buy)}%` }" /></div>
            <p class="mt-3 flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="clock" :size="14" />{{ myShareOf(buy) ? `Porsimu ${formatQty(myShareOf(buy)!.qty)} ${buy.unit}` : 'Porsimu belum diisi' }}</p>
            <p class="mt-1 flex gap-1.5 text-sm text-ink-2"><UiIcon name="alert-circle" :size="14" class="mt-0.5 shrink-0" />Setelah mengisi porsi, tekan Setuju &amp; Siap Bayar di halaman paket.</p>
            <UiButton class="mt-auto" block @click="$emit('open-buy', buy.id)"><template #icon><UiIcon :name="myShareOf(buy) ? 'arrow-right' : 'plus'" :size="16" /></template>{{ myShareOf(buy) ? 'Buka Paket' : 'Isi Porsi Saya' }}</UiButton>
          </template>
        </article>
      </div>
      <div v-else class="rounded-[16px] border border-[#D7E0DD] bg-white px-6 py-14 text-center">
        <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7FAF9] text-[#065F46]">
          <UiIcon name="package" :size="24" />
        </span>
        <h3 class="mt-5 text-[20px] font-semibold leading-[28px] text-[#0F2A24]">Belum ada paket beli bareng</h3>
        <p class="mx-auto mt-2 max-w-[380px] text-[14px] leading-[22px] text-[#4B5F59]">
          Bagikan barang dari Katalog ke komunitas untuk membuka paket pertama.
        </p>
        <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            class="inline-flex h-[44px] items-center gap-2 rounded-[10px] border border-[#D7E0DD] bg-white px-5 text-[14px] font-medium text-[#065F46] transition hover:bg-[#F7FAF9]"
            @click="$emit('go-catalog')"
          >
            Buka Katalog →
          </button>
        </div>
      </div>

      <section v-if="completedBuys.length" class="mt-16">
        <p class="flex items-center gap-2"><span class="micro-label text-ink-3">Paket selesai</span><span class="text-sm text-ink-2">{{ completedBuys.length }} paket</span></p>
        <ul class="mt-4 overflow-hidden rounded-card border border-line bg-white">
          <li v-for="(buy, index) in completedBuys" :key="buy.id" :class="['flex flex-wrap items-center gap-4 px-6 py-4', index ? 'border-t border-line' : '']">
            <BuyThumb :buy="buy" />
            <div class="min-w-0 flex-1">
              <p class="flex flex-wrap items-center gap-2 text-lg font-semibold text-ink">{{ buy.product_name }}<UiChip status="selesai">Selesai</UiChip></p>
              <p class="text-sm text-ink-2">{{ formatQty(summaryOf(buy).totalQty) }} {{ buy.unit }} · {{ summaryOf(buy).memberCount }} anggota<template v-if="summaryOf(buy).saving > 0"> · <span class="font-medium text-brand">Hemat {{ formatRupiah(summaryOf(buy).saving) }}</span></template></p>
            </div>
            <UiButton v-if="myShareOf(buy)" size="sm" variant="secondary" @click="$emit('open-buy', buy.id)"><template #icon><UiIcon name="book-open" :size="14" /></template>Catat ke Buku Kas</UiButton>
            <button v-else type="button" class="text-sm font-medium text-brand hover:underline" @click="$emit('open-buy', buy.id)">Lihat Rekap</button>
          </li>
        </ul>
      </section>
    </div>

    <!-- Tab Anggota -->
    <div v-else class="mt-6 grid items-start gap-6 lg:grid-cols-12">
      <aside v-if="isLeader" class="space-y-6 lg:col-span-5">
        <div class="rounded-card border border-line bg-white p-6">
          <div class="flex items-center justify-between"><p class="micro-label text-ink-3">Permintaan gabung</p><span class="text-sm text-ink-2">{{ pendingMembers.length }} menunggu</span></div>
          <ul v-if="pendingMembers.length" class="mt-4 divide-y divide-line">
            <li v-for="member in pendingMembers" :key="member.id" class="py-4">
              <div class="flex items-start gap-3">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-soft text-xs font-semibold text-brand">{{ initialsOf(personName(member.user_id)) }}</span>
                <div class="min-w-0"><p class="font-semibold text-ink">{{ personName(member.user_id) }}</p><p class="text-sm text-ink-2">{{ storeLine(member.user_id) }} · {{ relative(member.created_at) }}</p></div>
              </div>
              <div class="mt-3 flex justify-end gap-2 max-md:flex-wrap">
                <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-control px-3 text-sm font-medium text-danger hover:bg-danger-bg" @click="review(member.id, 'rejected')"><UiIcon name="x" :size="14" />Tolak</button>
                <UiButton size="sm" variant="secondary" @click="review(member.id, 'approved')"><template #icon><UiIcon name="check" :size="14" /></template>Terima</UiButton>
              </div>
            </li>
          </ul>
          <p v-else class="mt-4 text-sm text-ink-3">Tidak ada permintaan gabung.</p>
        </div>
        <div class="rounded-card border border-line bg-white p-6">
          <p class="micro-label text-ink-3">Undang UMKM</p>
          <p class="mt-2 text-sm text-ink-2">Undang UMKM yang sudah terdaftar. Mereka tinggal menerima undangan di tab Permintaan.</p>
          <UiButton class="mt-4" block variant="secondary" @click="inviteOpen = true"><template #icon><UiIcon name="user-plus" :size="16" /></template>Pilih UMKM</UiButton>
        </div>
      </aside>
      <section :class="['overflow-hidden rounded-card border border-line bg-white', isLeader ? 'lg:col-span-7' : 'lg:col-span-12']">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
          <p class="flex items-center gap-2"><span class="micro-label text-ink-3">Anggota</span><span class="text-sm text-ink-2">{{ approvedMembers.length }} orang</span></p>
          <div class="relative w-full sm:w-[200px]">
            <UiIcon name="search" :size="14" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input v-model="memberQuery" type="search" placeholder="Cari anggota" aria-label="Cari anggota" :class="[inputClass, 'min-h-[36px] pl-8']" />
          </div>
        </div>
        <ul>
          <li v-for="(member, index) in filteredMembers" :key="member.user_id" :class="['flex items-center gap-3 px-6 py-3', index ? 'border-t border-line' : '']">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-soft text-xs font-semibold text-brand">{{ initialsOf(personName(member.user_id)) }}</span>
            <div class="min-w-0 flex-1"><p class="truncate font-semibold text-ink">{{ personName(member.user_id) }}<template v-if="member.user_id === user.id"> (Kamu)</template></p><p class="truncate text-sm text-ink-2">{{ storeLine(member.user_id) }}</p></div>
            <UiChip v-if="member.user_id === community.leader_id" status="peran">Ketua</UiChip>
            <button
              v-else-if="isLeader && member.user_id !== user.id && member.status === 'approved'"
              type="button"
              :disabled="busy === `transfer-${member.user_id}`"
              class="shrink-0 rounded-[8px] border border-[#D7E0DD] bg-white px-3 py-1.5 text-xs font-medium text-[#065F46] transition-colors hover:bg-[#E3F1EC] disabled:opacity-50"
              @click="transferLeader(member.user_id)"
            >
              {{ busy === `transfer-${member.user_id}` ? 'Memproses...' : 'Jadikan Ketua' }}
            </button>
          </li>
        </ul>
      </section>
    </div>

    <!-- Modal undang -->
    <Teleport to="body">
      <div v-if="reportOpen" class="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4" @click.self="reportOpen = false">
        <section role="dialog" aria-modal="true" aria-labelledby="report-community-title" class="w-full max-w-[480px] rounded-modal border border-line bg-white p-6 shadow-overlay">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 id="report-community-title" class="text-xl font-semibold text-ink">Laporkan komunitas</h2>
              <p class="mt-1 text-sm text-ink-2">{{ community.name }}</p>
            </div>
            <button type="button" aria-label="Tutup" class="flex h-10 w-10 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="reportOpen = false"><UiIcon name="x" :size="18" /></button>
          </div>
          <label for="report-community-reason" class="mt-4 block text-sm font-medium text-ink">Apa masalahnya? <span class="text-danger" aria-hidden="true">*</span></label>
          <textarea id="report-community-reason" v-model="reportReason" rows="4" maxlength="1000" :class="[inputClass, 'mt-1.5 h-28 resize-y py-3']" placeholder="Contoh: komunitas dipakai untuk promosi berulang atau penipuan." />
          <div class="mt-1 flex justify-between text-sm text-ink-2"><span>Hanya kamu dan admin yang bisa membaca laporan ini.</span><span>{{ reportReason.trim().length }}/1000</span></div>
          <p v-if="reportError" class="mt-3 rounded-control bg-danger-bg px-4 py-3 text-sm text-danger" role="alert">{{ reportError }}</p>
          <div class="mt-6 flex justify-end gap-3">
            <UiButton variant="ghost" @click="reportOpen = false">Batal</UiButton>
            <UiButton :disabled="reportReason.trim().length < 5" :loading="busy === 'report'" @click="sendReport">Kirim Laporan</UiButton>
          </div>
        </section>
      </div>
      <div v-if="inviteOpen" class="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4" @click.self="closeInviteModal" @keydown.escape="closeInviteModal">
        <section role="dialog" aria-modal="true" aria-labelledby="invite-title" class="w-full max-w-[480px] rounded-modal border border-line bg-white p-6 shadow-overlay">
          <div class="flex items-start justify-between gap-3">
            <h2 id="invite-title" class="text-xl font-semibold text-ink">Undang Anggota</h2>
            <button type="button" aria-label="Tutup" class="flex h-10 w-10 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="closeInviteModal"><UiIcon name="x" :size="18" /></button>
          </div>
          <UiField class="mt-4" label="Pilih UMKM" for-id="invite-user">
            <div ref="comboboxRef" class="relative">
              <div class="relative flex items-center">
                <input
                  id="invite-user"
                  v-model="inviteQuery"
                  type="text"
                  autocomplete="off"
                  placeholder="Ketik nama atau toko UMKM..."
                  :class="[inputClass, inviteeId ? 'pr-9' : '']"
                  @focus="dropdownOpen = true; void searchInviteCandidates(inviteQuery)"
                  @input="onInviteQueryInput"
                  @keydown.escape="onComboboxEscape"
                />
                <button
                  v-if="inviteeId"
                  type="button"
                  aria-label="Hapus pilihan UMKM"
                  class="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft hover:text-ink"
                  @click="clearInviteSelection"
                >
                  <UiIcon name="x" :size="15" />
                </button>
              </div>
              <div
                v-if="dropdownOpen"
                class="absolute left-0 right-0 top-[calc(100%+4px)] z-20 max-h-60 overflow-y-auto rounded-[12px] border border-line bg-white py-1 shadow-lg"
              >
                <p v-if="inviteSearching" class="px-3 py-2.5 text-sm text-ink-2">Mencari UMKM...</p>
                <p v-else-if="inviteSearchError" class="px-3 py-2.5 text-sm text-[#B42318]">{{ inviteSearchError }}</p>
                <p v-else-if="inviteResults.length === 0" class="px-3 py-2.5 text-sm text-ink-2">UMKM tidak ditemukan.</p>
                <button
                  v-for="profile in inviteResults"
                  :key="profile.id"
                  type="button"
                  class="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition hover:bg-surface-soft"
                  @click="selectInviteCandidate(profile)"
                >
                  <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint-tint text-xs font-semibold text-brand">
                    {{ (profile.nama_toko_profesi || profile.nama_tampilan || 'U').slice(0, 1).toUpperCase() }}
                  </span>
                  <span class="min-w-0 truncate text-ink">
                    {{ profile.nama_toko_profesi || profile.nama_tampilan }}{{ profile.area_kota ? ` · ${profile.area_kota}` : '' }}
                  </span>
                </button>
              </div>
            </div>
          </UiField>
          <div class="mt-6 flex justify-end gap-3">
            <UiButton variant="ghost" @click="closeInviteModal">Batal</UiButton>
            <UiButton :disabled="!inviteeId" :loading="busy === 'invite'" @click="invite">Kirim Undangan</UiButton>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue';
import type { ChatRoom, CommunityGroup, CommunityGroupBuy, CommunityMemberStatus, ShowcaseProduct, UserProfile } from '../../types';
import { supabase } from '../../lib/supabase';
import { useTemuFeatures } from '../../composables/useTemuFeatures';
import { showToast } from '../../composables/useToast';
import { submitNetworkReport } from '../../composables/useP1Features';
import { formatRupiah } from '../../lib/format';
import { STATUS_LABEL, buyStatus, buySummary, formatQty, memberShares } from '../../lib/groupBuy';
import ChatPanel from '../chat/ChatPanel.vue';
import UiButton from '../ui/UiButton.vue';
import UiChip from '../ui/UiChip.vue';
import UiField from '../ui/UiField.vue';
import UiIcon from '../ui/UiIcon.vue';
import UiTabs from '../ui/UiTabs.vue';
import { inputClass } from '../ui/inputClass';

type DetailTab = 'obrolan' | 'paket' | 'anggota';
const props = defineProps<{
  community: CommunityGroup;
  user: UserProfile;
  profiles: UserProfile[];
  products: ShowcaseProduct[];
  initialTab?: DetailTab;
  joining?: boolean;
  externalError?: string;
}>();
const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'open-buy', buyId: string): void;
  (e: 'join'): void;
  (e: 'accept-invite'): void;
  (e: 'go-catalog'): void;
  (e: 'left'): void;
}>();

const { members, groupBuys, groupBuyItems, loadCommunities, openCommunityRoom, reviewCommunityMember, inviteCommunityMember, leaveCommunity } = useTemuFeatures();
const tab = ref<DetailTab>(props.initialTab || 'obrolan');
watch(() => props.initialTab, (value) => { if (value) tab.value = value; });
const error = ref('');
const busy = ref('');
const roomError = ref('');
const communityRoom = ref<ChatRoom | null>(null);
const memberQuery = ref('');
const inviteOpen = ref(false);
const reportOpen = ref(false);
const reportReason = ref('');
const reportError = ref('');

async function sendReport() {
  const reason = reportReason.value.trim();
  if (reason.length < 5) return;
  busy.value = 'report';
  reportError.value = '';
  try {
    await submitNetworkReport('community', props.community.id, reason);
    showToast('Laporan dikirim ke admin.', 'success');
    reportOpen.value = false;
    reportReason.value = '';
  } catch (err) {
    reportError.value = err instanceof Error ? err.message : 'Laporan gagal dikirim.';
  } finally {
    busy.value = '';
  }
}
const inviteeId = ref('');
const inviteQuery = ref('');
const dropdownOpen = ref(false);
const comboboxRef = ref<HTMLElement | null>(null);
type InviteCandidate = { id: string; nama_tampilan: string | null; nama_toko_profesi?: string | null; area_kota?: string | null };
const inviteResults = ref<InviteCandidate[]>([]);
const inviteSearching = ref(false);
const inviteSearchError = ref('');
let inviteDebounceTimer: ReturnType<typeof setTimeout> | null = null;

function sanitizeSearchKeyword(raw: string): string {
  return raw.replace(/[,()*%\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

async function searchInviteCandidates(rawQuery: string) {
  const excludedIds = new Set<string>([
    props.user.id,
    ...members.value.filter((m) => m.community_id === props.community.id).map((m) => m.user_id)
  ]);
  const kw = sanitizeSearchKeyword(rawQuery);
  inviteSearchError.value = '';
  if (!supabase) {
    const q = kw.toLowerCase();
    inviteResults.value = props.profiles
      .filter((p) => !excludedIds.has(p.id))
      .filter((p) => !q || `${p.nama_tampilan || ''} ${p.nama_toko_profesi || ''} ${p.area_kota || ''}`.toLowerCase().includes(q))
      .slice(0, 20);
    return;
  }
  inviteSearching.value = true;
  try {
    let query = supabase
      .from('public_profiles')
      .select('id, nama_tampilan, nama_toko_profesi, area_kota')
      .neq('id', props.user.id)
      .limit(20);
    if (kw) {
      query = query.or(`nama_tampilan.ilike.%${kw}%,nama_toko_profesi.ilike.%${kw}%,area_kota.ilike.%${kw}%`);
    }
    const { data, error } = await query;
    if (error) {
      inviteSearchError.value = error.message || 'Gagal mencari daftar UMKM.';
      inviteResults.value = [];
      return;
    }
    inviteResults.value = ((data || []) as InviteCandidate[])
      .filter((p) => !excludedIds.has(p.id));
  } catch (err) {
    inviteSearchError.value = err instanceof Error ? err.message : 'Gagal mencari daftar UMKM.';
    inviteResults.value = [];
  } finally {
    inviteSearching.value = false;
  }
}

function onInviteQueryInput() {
  inviteeId.value = '';
  dropdownOpen.value = true;
  if (inviteDebounceTimer) clearTimeout(inviteDebounceTimer);
  inviteDebounceTimer = setTimeout(() => {
    void searchInviteCandidates(inviteQuery.value);
  }, 250);
}

function selectInviteCandidate(profile: InviteCandidate) {
  inviteeId.value = profile.id;
  const label = profile.nama_toko_profesi || profile.nama_tampilan || '';
  inviteQuery.value = profile.area_kota ? `${label} · ${profile.area_kota}` : label;
  dropdownOpen.value = false;
}

function clearInviteSelection() {
  inviteeId.value = '';
  inviteQuery.value = '';
  dropdownOpen.value = true;
  void searchInviteCandidates('');
}

function onComboboxEscape(event: KeyboardEvent) {
  if (dropdownOpen.value) {
    event.stopPropagation();
    dropdownOpen.value = false;
  }
}

function closeInviteModal() {
  inviteOpen.value = false;
  dropdownOpen.value = false;
  inviteeId.value = '';
  inviteQuery.value = '';
  inviteSearchError.value = '';
}

function handleDocumentClick(event: MouseEvent) {
  if (!dropdownOpen.value || !comboboxRef.value) return;
  if (!comboboxRef.value.contains(event.target as Node)) {
    dropdownOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick);
  if (inviteDebounceTimer) clearTimeout(inviteDebounceTimer);
});

const isLeader = computed(() => props.community.leader_id === props.user.id);
const myStatus = computed(() => members.value.find((m) => m.community_id === props.community.id && m.user_id === props.user.id)?.status);
const isMember = computed(() => isLeader.value || myStatus.value === 'approved');
const communityMembers = computed(() => members.value.filter((m) => m.community_id === props.community.id));
const approvedMembers = computed(() => {
  const list = communityMembers.value.filter((m) => m.status === 'approved');
  const withLeader = list.some((m) => m.user_id === props.community.leader_id)
    ? list
    : [{ id: `leader-${props.community.id}`, community_id: props.community.id, user_id: props.community.leader_id, status: 'approved' as CommunityMemberStatus, created_at: props.community.created_at }, ...list];
  return [...withLeader].sort((a, b) => Number(b.user_id === props.community.leader_id) - Number(a.user_id === props.community.leader_id));
});
const pendingMembers = computed(() => communityMembers.value.filter((m) => m.status === 'pending'));
const filteredMembers = computed(() => {
  const q = memberQuery.value.trim().toLowerCase();
  return approvedMembers.value.filter((m) => !q || `${personName(m.user_id)} ${storeLine(m.user_id)}`.toLowerCase().includes(q));
});
const inviteable = computed(() => props.profiles.filter((profile) => profile.id !== props.user.id
  && !communityMembers.value.some((m) => m.user_id === profile.id && m.status !== 'rejected')));

const buys = computed(() => groupBuys.value.filter((buy) => buy.community_id === props.community.id));
const activeBuys = computed(() => buys.value.filter((buy) => ['open', 'locked'].includes(buyStatus(buy)))
  .sort((a, b) => Number(buyStatus(b) === 'locked') - Number(buyStatus(a) === 'locked')));
const completedBuys = computed(() => buys.value.filter((buy) => buyStatus(buy) === 'completed'));
const runningBuy = computed(() => activeBuys.value[0] || null);
const lockedBuy = computed(() => activeBuys.value.find((buy) => buyStatus(buy) === 'locked') || null);

const tabs = computed(() => [
  { value: 'obrolan', label: 'Obrolan', icon: 'message-square' },
  { value: 'paket', label: 'Paket Beli Bareng', icon: 'package', count: activeBuys.value.length },
  { value: 'anggota', label: 'Anggota', icon: 'users', count: isLeader.value ? pendingMembers.value.length : 0 }
]);

function profileOf(id: string) {
  return id === props.user.id ? props.user : props.profiles.find((item) => item.id === id);
}
function nameOf(id: string) {
  const profile = profileOf(id);
  return profile?.nama_tampilan || profile?.nama_toko_profesi || 'Anggota';
}
function personName(id: string) {
  return nameOf(id);
}
function storeLine(id: string) {
  const profile = profileOf(id);
  return [profile?.nama_toko_profesi, profile?.area_kota].filter(Boolean).join(' · ') || 'UMKM TemuUsaha';
}
function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase();
}
function relative(value?: string | null) {
  if (!value) return '—';
  const ts = new Date(value).getTime();
  if (!Number.isFinite(ts)) return '—';
  const diff = Math.max(0, Date.now() - ts);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return `${hours} jam lalu`;
  if (hours < 48) return 'Kemarin';
  return new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}
function itemsOf(buy: CommunityGroupBuy) {
  return groupBuyItems.value.filter((item) => item.group_buy_id === buy.id);
}
function summaryOf(buy: CommunityGroupBuy) {
  return buySummary(buy, itemsOf(buy));
}
function myShareOf(buy: CommunityGroupBuy) {
  return memberShares(buy, itemsOf(buy)).find((share) => share.item.user_id === props.user.id) || null;
}
function quotaText(buy: CommunityGroupBuy) {
  const total = summaryOf(buy).totalQty;
  return buy.available_stock != null ? `Stok terpakai ${formatQty(total)} dari ${formatQty(Number(buy.available_stock))} ${buy.unit}` : `Terkumpul ${formatQty(total)} ${buy.unit}`;
}
function progressOf(buy: CommunityGroupBuy) {
  const total = summaryOf(buy).totalQty;
  return buy.available_stock ? Math.min(100, Math.round((total / Number(buy.available_stock)) * 100)) : total > 0 ? 100 : 0;
}

const BuyThumb = defineComponent({
  props: { buy: { type: Object as PropType<CommunityGroupBuy>, required: true } },
  setup(p) {
    return () => {
      const product = props.products.find((item) => item.id === p.buy.product_id);
      return product?.foto_produk
        ? h('img', { src: product.foto_produk, alt: '', class: 'h-12 w-12 shrink-0 rounded-control border border-line object-cover' })
        : h('span', { class: 'flex h-12 w-12 shrink-0 items-center justify-center rounded-control border border-line bg-surface-soft text-ink-3' }, [h(UiIcon, { name: 'package', size: 20 })]);
    };
  }
});

async function loadRoom() {
  if (!isMember.value) return;
  roomError.value = '';
  try {
    communityRoom.value = await openCommunityRoom(props.community.id, props.user);
  } catch (cause) {
    roomError.value = cause instanceof Error ? cause.message : 'Obrolan belum dapat dibuka.';
  }
}
onMounted(loadRoom);
watch(isMember, (value) => { if (value && !communityRoom.value) void loadRoom(); });

async function run(key: string, action: () => Promise<unknown>, success?: string) {
  error.value = '';
  busy.value = key;
  try {
    await action();
    if (success) showToast(success, 'success');
    return true;
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Perubahan belum dapat disimpan.';
    return false;
  } finally {
    busy.value = '';
  }
}
const review = (id: string, status: 'approved' | 'rejected') =>
  run('review', () => reviewCommunityMember(props.user, id, status), status === 'approved' ? 'Anggota diterima.' : 'Permintaan ditolak.');

async function transferLeader(newLeaderId: string) {
  const targetName = personName(newLeaderId);
  if (!window.confirm(`Jadikan ${targetName} sebagai Ketua komunitas ${props.community.name}?`)) return;
  await run(`transfer-${newLeaderId}`, async () => {
    if (!supabase) throw new Error('Layanan tidak tersedia.');
    const { error: rpcErr } = await supabase.rpc('transfer_community_leader', {
      p_community_id: props.community.id,
      p_new_leader_id: newLeaderId
    });
    if (rpcErr) throw new Error(rpcErr.message);
    await loadCommunities(props.user);
  }, `Jabatan Ketua dialihkan ke ${targetName}.`);
}
async function invite() {
  const ok = await run('invite', () => inviteCommunityMember(props.user, props.community.id, inviteeId.value), 'Undangan dikirim.');
  if (ok) { inviteOpen.value = false; inviteeId.value = ''; }
}
async function leave() {
  const hasActiveCommitment = groupBuys.value.some((buy) =>
    buy.community_id === props.community.id
    && ['open', 'locked'].includes(buyStatus(buy))
    && groupBuyItems.value.some((item) =>
      item.group_buy_id === buy.id
      && item.user_id === props.user.id
      && (Number(item.quantity) > 0 || Boolean(item.is_committed))
    )
  );
  if (hasActiveCommitment) {
    error.value = 'Tidak dapat keluar selama masih memiliki pesanan/komitmen aktif di paket Beli Bareng.';
    return;
  }
  const ok = await run('leave', () => leaveCommunity(props.user, props.community.id), 'Kamu keluar dari komunitas.');
  if (ok) emit('left');
}
</script>
