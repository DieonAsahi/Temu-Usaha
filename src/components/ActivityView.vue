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
      <section class="overflow-hidden rounded-card border border-line bg-white lg:col-span-8">
        <div class="flex items-center justify-between border-b border-line px-6 py-5"><p class="micro-label text-ink-3">Sedang berjalan</p><span class="text-sm text-ink-2">{{ runningCount }} aktivitas</span></div>
        <ul v-if="runningCount">
          <li v-for="row in runningBuys" :key="row.buy.id" class="flex flex-col gap-4 border-b border-line px-6 py-5 last:border-b-0 sm:flex-row sm:items-center">
            <RowIcon name="package" />
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-ink">{{ row.buy.product_name }} {{ formatQty(row.summary.totalQty) }} {{ row.buy.unit }}</p>
              <p class="text-sm text-ink-2">{{ row.communityName }} · {{ row.mine ? `Porsimu ${formatQty(row.mine.qty)} ${row.buy.unit} · ${formatRupiah(row.mine.total)}` : `Terkumpul ${formatQty(row.summary.totalQty)}${row.buy.available_stock != null ? ` dari ${formatQty(Number(row.buy.available_stock))}` : ''} ${row.buy.unit}` }}<template v-if="row.mine"> · {{ row.mine.commitState === 'setuju' ? 'Sudah Setuju & Siap Bayar' : row.mine.commitState === 'konfirmasi-ulang' ? 'Perlu konfirmasi ulang' : 'Belum Setuju & Siap Bayar' }}</template></p>
              <p v-if="row.status === 'locked'" class="text-sm text-ink-2">Room Penjual aktif{{ row.canType ? '' : ' · kamu hanya bisa membaca' }}</p>
              <p v-else-if="!row.mine" class="flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="clock" :size="14" />Porsimu belum diisi dan belum Setuju &amp; Siap Bayar</p>
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <UiChip :status="row.status === 'locked' ? 'negosiasi' : 'terbuka'"><UiIcon :name="row.status === 'locked' ? 'lock' : 'clock'" :size="12" />{{ STATUS_LABEL[row.status] }}</UiChip>
              <UiButton size="sm" variant="secondary" @click="$emit('open-buy', row.buy.community_id, row.buy.id)">
                <template v-if="row.status === 'open' && !row.mine" #icon><UiIcon name="plus" :size="14" /></template>
                {{ row.status === 'open' && !row.mine ? 'Isi Porsi' : 'Buka Paket' }}<UiIcon v-if="row.status === 'locked' || row.mine" name="arrow-up-right" :size="14" />
              </UiButton>
            </div>
          </li>
          <li v-for="req in myPendingRequests" :key="req.id" class="flex flex-col gap-4 border-b border-line px-6 py-5 last:border-b-0 sm:flex-row sm:items-center">
            <RowIcon name="user-plus" />
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-ink">Permintaan gabung ke {{ communityName(req.community_id) }}</p>
              <p class="text-sm text-ink-2">Menunggu persetujuan {{ leaderName(req.community_id) }}</p>
              <p class="text-sm text-ink-2">Diajukan {{ relativeDay(req.created_at) }}</p>
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <UiChip status="menunggu">Menunggu</UiChip>
              <UiButton size="sm" variant="ghost" :loading="busy === req.id" @click="cancelRequest(req.community_id, req.id)">Batalkan permintaan</UiButton>
            </div>
          </li>
          <li v-for="deal in myActiveDeals" :key="deal.id" class="flex flex-col gap-4 border-b border-line px-6 py-5 last:border-b-0 sm:flex-row sm:items-center">
            <RowIcon name="receipt" />
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-ink">{{ deal.listing_judul }}</p>
              <p class="text-sm text-ink-2">{{ deal.jumlah_diminta }} {{ deal.satuan || 'kg' }} · Pemasok {{ deal.pemasok_nama }} · Pencari {{ deal.pencari_nama }}</p>
              <p class="text-sm text-ink-2">Dimulai {{ relativeDay(deal.dibuat_pada) }}</p>
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <UiChip :status="deal.status === 'dalam_aduan' ? 'konfirmasi-ulang' : 'menunggu'">{{ deal.status === 'menunggu_otomatis' ? 'Menunggu konfirmasi' : deal.status === 'dalam_aduan' ? 'Dalam aduan' : 'Berjalan' }}</UiChip>
              <UiButton size="sm" variant="secondary" @click="$emit('open-confirm', deal)">Konfirmasi</UiButton>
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
        <section class="rounded-card border border-line bg-white p-6">
          <div class="flex items-center justify-between"><p class="micro-label text-ink-3">Perlu tindakanmu</p><span class="text-sm text-ink-2">{{ todos.length }} hal</span></div>
          <ul v-if="todos.length" class="mt-2 divide-y divide-line">
            <li v-for="todo in todos" :key="todo.key" class="flex items-start gap-3 py-4">
              <UiIcon :name="todo.icon" :size="18" class="mt-0.5 shrink-0 text-brand" />
              <div class="min-w-0 flex-1"><p class="text-sm font-semibold text-ink">{{ todo.title }}</p><p class="text-sm text-ink-2">{{ todo.desc }}</p></div>
              <button type="button" class="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand hover:underline" @click="todo.action()">{{ todo.cta }}<UiIcon name="arrow-right" :size="14" /></button>
            </li>
          </ul>
          <p v-else class="mt-4 text-sm text-ink-3">Tidak ada yang perlu kamu tindak lanjuti.</p>
        </section>
        <p class="flex gap-2 rounded-card bg-mint-tint px-6 py-5 text-sm text-brand"><UiIcon name="alert-circle" :size="16" class="mt-0.5 shrink-0" />Room Penjual hilang otomatis setelah pesanan Selesai. Hanya Penjual, Penghubung, dan Ketua yang bisa mengetik.</p>
      </aside>
    </div>

    <!-- NOTIFIKASI -->
    <div v-else-if="section === 'notifikasi'" class="mt-6 grid items-start gap-6 lg:grid-cols-12">
      <section class="overflow-hidden rounded-card border border-line bg-white lg:col-span-8">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-3">
          <p class="flex items-center gap-2"><span class="micro-label text-ink-3">Notifikasi</span><span class="text-sm text-ink-2">{{ unreadNotificationsCount }} belum dibaca</span></p>
          <UiTabs v-model="notifFilter" :tabs="[{ value: 'semua', label: 'Semua' }, { value: 'unread', label: 'Belum dibaca' }]" />
        </div>
        <template v-if="visibleNotifs.length">
          <template v-for="group in groupedNotifs" :key="group.label">
            <p class="micro-label border-b border-line bg-surface-soft px-6 py-2 text-ink-3">{{ group.label }}</p>
            <button v-for="notif in group.items" :key="notif.id" type="button" class="flex w-full items-start gap-3 border-b border-line px-6 py-4 text-left hover:bg-surface-soft" @click="markNotificationRead(notif.id)">
              <span :class="['mt-4 h-1.5 w-1.5 shrink-0 rounded-full', notif.dibaca ? 'bg-transparent' : 'bg-brand']" />
              <span :class="['flex h-9 w-9 shrink-0 items-center justify-center rounded-control', notif.dibaca ? 'text-ink-2' : 'bg-mint-tint text-brand']"><UiIcon :name="notifMeta(notif).icon" :size="18" /></span>
              <span class="min-w-0 flex-1"><span :class="['block text-sm', notif.dibaca ? 'text-ink' : 'font-semibold text-ink']">{{ notif.judul }}</span><span class="block text-sm text-ink-2">{{ notif.isi }}</span></span>
              <span class="shrink-0 text-sm text-ink-2">{{ notifTime(notif.dibuat_pada) }}</span>
            </button>
          </template>
          <div class="flex items-center justify-between bg-surface-soft px-6 py-3 text-sm">
            <span class="text-ink-2">Menampilkan {{ visibleNotifs.length }} dari {{ filteredNotifs.length }} notifikasi</span>
            <button v-if="visibleNotifs.length < filteredNotifs.length" type="button" class="inline-flex items-center gap-1 font-medium text-brand hover:underline" @click="notifLimit += 10">Muat lebih banyak<UiIcon name="chevron-down" :size="14" /></button>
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
      <aside class="rounded-card border border-line bg-white p-6 lg:col-span-4">
        <p class="micro-label text-ink-3">Jenis notifikasi</p>
        <ul class="mt-3 space-y-1">
          <li v-for="kind in notifKinds" :key="kind.value">
            <button type="button" :class="['flex h-10 w-full items-center gap-3 rounded-control px-3 text-sm', notifKind === kind.value ? 'bg-mint-tint font-medium text-brand' : 'text-ink hover:bg-surface-soft']" @click="notifKind = kind.value">
              <UiIcon :name="kind.icon" :size="16" /><span class="flex-1 text-left">{{ kind.label }}</span><span class="text-ink-2">{{ kind.count }}</span>
            </button>
          </li>
        </ul>
      </aside>
    </div>

    <!-- SELESAI -->
    <div v-else class="mt-6 grid items-start gap-6 lg:grid-cols-12">
      <section class="overflow-hidden rounded-card border border-line bg-white lg:col-span-8">
        <div class="flex items-center justify-between border-b border-line px-6 py-5"><p class="micro-label text-ink-3">Selesai</p><span class="text-sm text-ink-2">{{ doneCount }} aktivitas</span></div>
        <ul v-if="doneCount">
          <li v-for="row in doneBuys" :key="row.buy.id" class="flex flex-col gap-4 border-b border-line px-6 py-5 sm:flex-row sm:items-center">
            <RowIcon name="package" muted />
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-ink">{{ row.buy.product_name }}</p>
              <p class="text-sm text-ink-2">{{ row.communityName }} · {{ formatQty(row.mine.qty) }} {{ row.buy.unit }} · Selesai {{ shortDate(row.buy.created_at) }}</p>
              <p v-if="row.mine.saving > 0" class="text-sm font-medium text-brand">Hemat {{ formatRupiah(row.mine.saving) }}</p>
            </div>
            <div class="flex shrink-0 items-center gap-3">
              <span class="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white"><UiIcon name="check" :size="12" />Selesai</span>
              <UiButton size="sm" variant="secondary" @click="$emit('open-buy', row.buy.community_id, row.buy.id)"><template #icon><UiIcon name="book-open" :size="14" /></template>Catat ke Buku Kas</UiButton>
            </div>
          </li>
          <li v-for="deal in completedDeals" :key="deal.id" class="flex flex-col gap-4 border-b border-line px-6 py-5 sm:flex-row sm:items-center">
            <RowIcon :name="deal.status === 'selesai' ? 'receipt' : 'x'" muted />
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-ink">{{ deal.listing_judul }}</p>
              <p class="text-sm text-ink-2">{{ deal.jumlah_akhir || deal.jumlah_diminta }} {{ deal.satuan || 'kg' }} · {{ deal.status === 'selesai' ? 'Selesai' : 'Dibatalkan' }} {{ shortDate(deal.selesai_pada || deal.dibuat_pada) }}</p>
            </div>
            <span :class="['inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold', deal.status === 'selesai' ? 'bg-brand text-white' : 'bg-surface-soft text-ink-2']"><UiIcon :name="deal.status === 'selesai' ? 'check' : 'x'" :size="12" />{{ deal.status === 'selesai' ? 'Selesai' : 'Batal' }}</span>
          </li>
        </ul>
        <div v-else class="px-6 py-12 text-center">
          <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="check-circle" :size="22" /></span>
          <p class="mt-4 font-semibold text-ink">Belum ada yang selesai</p>
          <p class="mt-1 text-sm text-ink-2">Paket beli bareng yang ditandai Selesai oleh ketua tampil di sini.</p>
        </div>
        <p v-if="doneCount" class="bg-surface-soft px-6 py-3 text-sm text-ink-2">Menampilkan {{ doneCount }} dari {{ doneCount }} aktivitas</p>
      </section>
      <aside class="space-y-6 lg:col-span-4">
        <section class="rounded-card border border-line bg-white p-6">
          <p class="micro-label text-ink-3">Total hemat</p>
          <p class="mt-2 text-[40px] font-semibold leading-[48px] text-brand">{{ formatRupiah(totalSaving) }}</p>
          <p class="text-sm text-ink-2">dari {{ doneBuys.length }} pesanan beli bareng, {{ rangeLabel }}</p>
          <button type="button" class="mt-5 inline-flex w-full items-center gap-1 border-t border-line pt-4 text-sm font-medium text-brand hover:underline" @click="$emit('go-impact')">Lihat di Dampak<UiIcon name="arrow-right" :size="14" /></button>
        </section>
        <p v-if="doneBuys.length" class="flex gap-2 rounded-card bg-mint-tint px-6 py-5 text-sm text-brand"><UiIcon name="book-open" :size="16" class="mt-0.5 shrink-0" />Catat pesanan selesai ke Buku Kas agar HPP dan harga jualmu ikut terhitung.</p>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, ref, watch } from 'vue';
import type { AppNotification, CommunityGroupBuy } from '../types';
import { useWasteApp } from '../composables/useWasteApp';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { showToast } from '../composables/useToast';
import { formatRupiah } from '../lib/format';
import { STATUS_LABEL, buyStatus, buySummary, formatQty, memberShares } from '../lib/groupBuy';
import UiButton from './ui/UiButton.vue';
import UiChip from './ui/UiChip.vue';
import UiIcon from './ui/UiIcon.vue';
import UiTabs from './ui/UiTabs.vue';

const emit = defineEmits<{
  (e: 'open-confirm', deal: any): void;
  (e: 'open-buy', communityId: string, buyId: string): void;
  (e: 'open-community', communityId: string, tab?: 'obrolan' | 'paket' | 'anggota'): void;
  (e: 'go-community'): void;
  (e: 'go-impact'): void;
}>();

const { currentUser, profiles: publicProfiles, myActiveDeals, myCompletedDeals, myNotifications, unreadNotificationsCount, markNotificationRead, markAllNotificationsRead } = useWasteApp();
const { groups, members, groupBuys, groupBuyItems, loadCommunities, leaveCommunity } = useTemuFeatures();

const section = ref<'berjalan' | 'notifikasi' | 'selesai'>('berjalan');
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
  if (/paket|group_buy|patungan/.test(t)) return 'paket';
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
