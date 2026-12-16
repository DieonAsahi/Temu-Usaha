<template>
  <!-- Komunitas sesuai Figma DESAIN FIKS (8:6502): header 8/4, cari + tab Diikuti/Temukan/Permintaan,
       kartu komunitas unggulan 7 kolom + kartu inverse "Hemat bulan ini" 5 kolom, lalu komunitas di sekitarmu. -->
  <div class="pt-4 lg:pt-12">
    <header class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div class="min-w-0">
        <h1 class="text-[32px] font-semibold leading-10 text-ink lg:text-[40px] lg:leading-[48px]">Belanja bareng komunitasmu</h1>
        <p class="mt-2 max-w-[526px] text-base text-ink-2">Gabung atau buat komunitas, kumpulkan porsi anggota, dan cek apakah patungan benar-benar lebih hemat.</p>
      </div>
      <UiButton v-if="user" class="shrink-0" @click="$emit('create')"><template #icon><UiIcon name="plus" :size="16" /></template>Buat Komunitas</UiButton>
    </header>

    <div class="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
      <div class="relative min-w-0 flex-1">
        <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
        <input v-model="query" type="search" placeholder="Cari komunitas" aria-label="Cari komunitas" :class="[inputClass, 'pl-9']" />
      </div>
      <UiTabs v-model="tab" class="shrink-0" :tabs="tabs" />
    </div>

    <p v-if="!user" class="mt-6 rounded-card border border-line bg-white p-6 text-sm text-ink-2">Masuk untuk membuat komunitas, meminta bergabung, atau mengikuti paket beli bareng.</p>
    <p v-if="error" class="mt-6 rounded-control bg-danger-bg px-4 py-3 text-sm text-danger" role="alert">{{ error }}</p>
    <p v-if="isLoading" class="mt-6 rounded-card border border-line bg-white p-8 text-center text-sm text-ink-3">Memuat komunitas…</p>

    <!-- Diikuti -->
    <template v-else-if="tab === 'diikuti'">
      <p class="mt-8 flex items-center gap-2"><span class="micro-label text-ink-3">Komunitas diikuti</span><span class="text-sm text-ink-2">{{ followed.length }} komunitas</span></p>

      <div v-if="followed.length" class="mt-4 space-y-6">
        <!-- Baris A: unggulan 7 + inverse 5 -->
        <div class="grid gap-6 lg:grid-cols-12">
          <article class="rounded-card border border-line bg-white p-6 lg:col-span-7">
            <CommunityHead :group="followed[0]" :leader="leaderLabel(followed[0])" :status="activeBuy(followed[0].id) ? statusOf(activeBuy(followed[0].id)!) : ''" />
            <dl class="mt-5 grid grid-cols-3 divide-x divide-line">
              <div class="pr-4"><dt class="micro-label text-ink-3">Anggota</dt><dd class="mt-1 text-2xl font-semibold text-ink">{{ memberCount(followed[0].id) }}</dd></div>
              <div class="px-4"><dt class="micro-label text-ink-3">Paket aktif</dt><dd class="mt-1 text-2xl font-semibold text-ink">{{ activeBuys(followed[0].id).length }}</dd></div>
              <div class="pl-4"><dt class="micro-label text-ink-3">Pesanan selesai</dt><dd class="mt-1 text-2xl font-semibold text-ink">{{ completedBuys(followed[0].id).length }}</dd></div>
            </dl>
            <div v-if="activeBuy(followed[0].id)" class="mt-5 rounded-control bg-surface-soft p-4">
              <div class="flex items-center justify-between gap-3 text-sm">
                <span class="micro-label text-ink-3">Paket berjalan</span>
                <span class="text-ink-2">{{ quotaText(activeBuy(followed[0].id)!) }}</span>
              </div>
              <p class="mt-2 text-sm font-medium text-ink">{{ activeBuy(followed[0].id)!.title }}</p>
              <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-mint" :style="{ width: `${progressOf(activeBuy(followed[0].id)!)}%` }" /></div>
            </div>
            <UiButton class="mt-5" variant="secondary" @click="$emit('open', followed[0].id)">Buka Komunitas<UiIcon name="arrow-right" :size="14" /></UiButton>
          </article>
          <article class="flex flex-col rounded-card bg-brand p-6 text-white lg:col-span-5">
            <p class="micro-label text-white/70">Hemat bulan ini</p>
            <p class="mt-3 text-[40px] font-semibold leading-[48px]">{{ formatRupiah(savings.amount) }}</p>
            <p class="mt-1 text-sm text-white/80">dari {{ savings.count }} pesanan beli bareng yang selesai</p>
            <button type="button" class="mt-auto inline-flex items-center gap-1.5 pt-8 text-sm font-medium text-white hover:underline" @click="$emit('go-impact')">Lihat di Dampak<UiIcon name="arrow-right" :size="14" /></button>
          </article>
        </div>

        <!-- Baris B: kartu standar -->
        <div v-if="standardCards.length" class="grid gap-6 md:grid-cols-2">
          <article v-for="group in standardCards" :key="group.id" class="flex flex-col rounded-card border border-line bg-white p-6">
            <CommunityHead :group="group" :leader="leaderLabel(group)" :status="activeBuy(group.id) ? statusOf(activeBuy(group.id)!) : ''" />
            <p class="mt-3 flex flex-wrap gap-4 text-sm text-ink-2">
              <span class="inline-flex items-center gap-1.5"><UiIcon name="users" :size="14" />{{ memberCount(group.id) }} anggota</span>
              <span class="inline-flex items-center gap-1.5"><UiIcon name="package" :size="14" />{{ activeBuys(group.id).length }} paket aktif</span>
            </p>
            <div v-if="group.leader_id === user?.id && pendingCount(group.id)" class="mt-4 flex items-center justify-between gap-3 rounded-control bg-surface-soft px-4 py-3">
              <span class="inline-flex items-center gap-2 text-sm font-medium text-ink"><UiIcon name="user-plus" :size="16" class="text-brand" />{{ pendingCount(group.id) }} permintaan gabung menunggu</span>
              <UiButton size="sm" variant="secondary" @click="$emit('open', group.id, 'anggota')">Kelola Anggota</UiButton>
            </div>
            <div class="mt-auto pt-5"><UiButton variant="secondary" @click="$emit('open', group.id)">Buka Komunitas</UiButton></div>
          </article>
        </div>

        <!-- Baris C: ringkas -->
        <article v-for="group in compactCards" :key="group.id" class="flex flex-wrap items-center gap-4 rounded-card border border-line bg-white px-6 py-4">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-soft text-brand"><UiIcon name="users" :size="18" /></span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-lg font-semibold text-ink">{{ group.name }}</p>
            <p class="truncate text-sm text-ink-2">{{ leaderLabel(group) }} · {{ memberCount(group.id) }} anggota · Belum ada paket aktif</p>
          </div>
          <UiButton size="sm" variant="secondary" @click="$emit('open', group.id)">Buka Komunitas<UiIcon name="arrow-up-right" :size="14" /></UiButton>
        </article>
      </div>
      <div v-else class="mt-4 rounded-[16px] border border-[#D7E0DD] bg-white px-6 py-14 text-center">
        <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7FAF9] text-[#065F46]">
          <UiIcon name="users" :size="24" />
        </span>
        <h3 class="mt-5 text-[20px] font-semibold leading-[28px] text-[#0F2A24]">
          {{ query ? 'Komunitas tidak ditemukan' : 'Kamu belum bergabung ke komunitas' }}
        </h3>
        <p class="mx-auto mt-2 max-w-[380px] text-[14px] leading-[22px] text-[#4B5F59]">
          Gabung atau buat komunitas untuk mulai belanja bareng.
        </p>
        <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            class="inline-flex h-[44px] items-center rounded-[10px] border border-[#D7E0DD] bg-white px-5 text-[14px] font-medium text-[#065F46] transition hover:bg-[#F7FAF9]"
            @click="tab = 'temukan'"
          >
            Temukan Komunitas
          </button>
          <button
            type="button"
            class="inline-flex h-[44px] items-center rounded-[10px] px-4 text-[14px] font-medium text-[#0F2A24] transition hover:text-[#065F46]"
            @click="$emit('create')"
          >
            Buat Komunitas
          </button>
        </div>
      </div>

      <section v-if="nearby.length" class="mt-16" aria-labelledby="nearby-title">
        <h2 id="nearby-title" class="text-[28px] font-semibold leading-9 text-ink">Komunitas di sekitarmu</h2>
        <p class="mt-1 text-sm text-ink-2">Bergabung memerlukan persetujuan ketua komunitas.</p>
        <DiscoverList class="mt-4" :groups="nearby.slice(0, 5)" />
      </section>
    </template>

    <!-- Temukan -->
    <template v-else-if="tab === 'temukan'">
      <p class="mt-8 flex items-center gap-2"><span class="micro-label text-ink-3">Temukan komunitas</span><span class="text-sm text-ink-2">{{ nearby.length }} komunitas</span></p>
      <DiscoverList v-if="nearby.length" class="mt-4" :groups="nearby" />
      <p v-else class="mt-4 rounded-card border border-line bg-white p-8 text-center text-sm text-ink-3">Tidak ada komunitas lain yang cocok.</p>
    </template>

    <!-- Permintaan -->
    <template v-else>
      <div class="mt-8 grid gap-6 lg:grid-cols-2">
        <section class="rounded-card border border-line bg-white p-6">
          <p class="micro-label text-ink-3">Undangan untukmu</p>
          <ul v-if="invites.length" class="mt-4 divide-y divide-line">
            <li v-for="member in invites" :key="member.id" class="flex items-center gap-3 py-3">
              <div class="min-w-0 flex-1"><p class="truncate font-semibold text-ink">{{ groupName(member.community_id) }}</p><p class="text-sm text-ink-2">Kamu diundang bergabung</p></div>
              <UiButton size="sm" @click="$emit('accept-invite', member.community_id)">Terima</UiButton>
            </li>
          </ul>
          <p v-else class="mt-4 text-sm text-ink-3">Tidak ada undangan.</p>
        </section>
        <section class="rounded-card border border-line bg-white p-6">
          <p class="micro-label text-ink-3">Permintaan gabung</p>
          <ul v-if="requestRows.length" class="mt-4 divide-y divide-line">
            <li v-for="row in requestRows" :key="row.id" class="flex items-center gap-3 py-3">
              <div class="min-w-0 flex-1"><p class="truncate font-semibold text-ink">{{ row.title }}</p><p class="text-sm text-ink-2">{{ row.subtitle }}</p></div>
              <UiButton v-if="row.manage" size="sm" variant="secondary" @click="$emit('open', row.communityId, 'anggota')">Kelola</UiButton>
              <UiChip v-else status="menunggu">Menunggu</UiChip>
            </li>
          </ul>
          <p v-else class="mt-4 text-sm text-ink-3">Tidak ada permintaan yang menunggu.</p>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, ref, type PropType } from 'vue';
import type { CommunityGroup, CommunityGroupBuy, UserProfile } from '../../types';
import { useTemuFeatures } from '../../composables/useTemuFeatures';
import { formatRupiah } from '../../lib/format';
import { STATUS_LABEL, buyStatus, buySummary, formatQty, memberShares } from '../../lib/groupBuy';
import UiButton from '../ui/UiButton.vue';
import UiChip from '../ui/UiChip.vue';
import UiIcon from '../ui/UiIcon.vue';
import UiTabs from '../ui/UiTabs.vue';
import { inputClass } from '../ui/inputClass';

const props = defineProps<{ user: UserProfile | null; profiles: UserProfile[]; isLoading: boolean; error: string }>();
const emit = defineEmits<{
  (e: 'open', communityId: string, tab?: 'obrolan' | 'paket' | 'anggota'): void;
  (e: 'create'): void;
  (e: 'join', communityId: string): void;
  (e: 'accept-invite', communityId: string): void;
  (e: 'go-impact'): void;
}>();

const { groups, members, groupBuys, groupBuyItems } = useTemuFeatures();
const query = ref('');
const tab = ref<'diikuti' | 'temukan' | 'permintaan'>('diikuti');

const matches = (group: CommunityGroup) => {
  const q = query.value.trim().toLowerCase();
  return !q || `${group.name} ${group.description}`.toLowerCase().includes(q);
};
const myStatus = (id: string) => members.value.find((m) => m.community_id === id && m.user_id === props.user?.id)?.status;
const isFollowing = (group: CommunityGroup) => group.leader_id === props.user?.id || myStatus(group.id) === 'approved';
const followed = computed(() =>
  groups.value.filter((group) => isFollowing(group) && matches(group))
    .sort((a, b) => activeBuys(b.id).length - activeBuys(a.id).length)
);
const nearby = computed(() => groups.value.filter((group) => !isFollowing(group) && matches(group)));
const standardCards = computed(() => followed.value.slice(1).filter((group) => activeBuys(group.id).length || (group.leader_id === props.user?.id && pendingCount(group.id))));
const compactCards = computed(() => followed.value.slice(1).filter((group) => !standardCards.value.includes(group)));
const invites = computed(() => members.value.filter((m) => m.user_id === props.user?.id && m.status === 'invited'));
const requestRows = computed(() => {
  const mine = members.value
    .filter((m) => m.user_id === props.user?.id && m.status === 'pending')
    .map((m) => ({ id: m.id, communityId: m.community_id, title: groupName(m.community_id), subtitle: 'Menunggu persetujuan ketua', manage: false }));
  const toReview = groups.value
    .filter((group) => group.leader_id === props.user?.id && pendingCount(group.id))
    .map((group) => ({ id: `lead-${group.id}`, communityId: group.id, title: group.name, subtitle: `${pendingCount(group.id)} permintaan gabung menunggu`, manage: true }));
  return [...toReview, ...mine];
});
const tabs = computed(() => [
  { value: 'diikuti', label: 'Diikuti' },
  { value: 'temukan', label: 'Temukan' },
  { value: 'permintaan', label: 'Permintaan', count: invites.value.length + requestRows.value.filter((row) => row.manage).length }
]);

function groupName(id: string) {
  return groups.value.find((group) => group.id === id)?.name || 'Komunitas';
}
function profileName(id: string) {
  if (id === props.user?.id) return 'Kamu';
  const profile = props.profiles.find((item) => item.id === id);
  return profile?.nama_tampilan || profile?.nama_toko_profesi || 'Anggota';
}
function leaderLabel(group: CommunityGroup) {
  return `Ketua: ${profileName(group.leader_id)}`;
}
function memberCount(id: string) {
  const group = groups.value.find((item) => item.id === id);
  const approved = members.value.filter((m) => m.community_id === id && m.status === 'approved');
  return approved.some((m) => m.user_id === group?.leader_id) ? approved.length : approved.length + 1;
}
function pendingCount(id: string) {
  return members.value.filter((m) => m.community_id === id && m.status === 'pending').length;
}
function buysOf(id: string) {
  return groupBuys.value.filter((buy) => buy.community_id === id);
}
function activeBuys(id: string) {
  return buysOf(id).filter((buy) => ['open', 'locked'].includes(buyStatus(buy)));
}
function completedBuys(id: string) {
  return buysOf(id).filter((buy) => buyStatus(buy) === 'completed');
}
function activeBuy(id: string) {
  return activeBuys(id)[0] || null;
}
function statusOf(buy: CommunityGroupBuy) {
  return STATUS_LABEL[buyStatus(buy)];
}
function itemsOf(buy: CommunityGroupBuy) {
  return groupBuyItems.value.filter((item) => item.group_buy_id === buy.id);
}
function quotaText(buy: CommunityGroupBuy) {
  const total = buySummary(buy, itemsOf(buy)).totalQty;
  return buy.available_stock != null ? `Stok terpakai ${formatQty(total)} dari ${formatQty(Number(buy.available_stock))} ${buy.unit}` : `Terkumpul ${formatQty(total)} ${buy.unit}`;
}
function progressOf(buy: CommunityGroupBuy) {
  const total = buySummary(buy, itemsOf(buy)).totalQty;
  return buy.available_stock ? Math.min(100, Math.round((total / Number(buy.available_stock)) * 100)) : total > 0 ? 100 : 0;
}

/** Penghematan pribadi dari paket selesai dalam 30 hari terakhir (eceran − porsi + ongkir). */
const savings = computed(() => {
  const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
  let amount = 0;
  let count = 0;
  groupBuys.value
    .filter((buy) => buyStatus(buy) === 'completed' && new Date(buy.created_at).getTime() >= since)
    .forEach((buy) => {
      const mine = memberShares(buy, itemsOf(buy)).find((share) => share.item.user_id === props.user?.id);
      if (mine) {
        count += 1;
        amount += Math.max(0, mine.saving);
      }
    });
  return { amount, count };
});

const CommunityHead = defineComponent({
  props: { group: { type: Object as PropType<CommunityGroup>, required: true }, leader: { type: String, required: true }, status: { type: String, default: '' } },
  setup(p) {
    return () => h('div', { class: 'flex items-start gap-3' }, [
      h('span', { class: 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface-soft text-brand' }, [h(UiIcon, { name: 'users', size: 18 })]),
      h('div', { class: 'min-w-0 flex-1' }, [
        h('p', { class: 'truncate text-lg font-semibold text-ink' }, p.group.name),
        h('p', { class: 'truncate text-sm text-ink-2' }, p.leader)
      ]),
      p.status ? h(UiChip, { status: p.status === 'Terbuka' ? 'terbuka' : 'negosiasi' }, () => p.status) : null
    ]);
  }
});

const DiscoverList = defineComponent({
  props: { groups: { type: Array as PropType<CommunityGroup[]>, required: true } },
  setup(p) {
    return () => h('ul', { class: 'overflow-hidden rounded-card border border-line bg-white' }, p.groups.map((group, index) =>
      h('li', { key: group.id, class: ['flex flex-wrap items-center gap-4 px-6 py-4', index ? 'border-t border-line' : ''] }, [
        h('span', { class: 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-soft text-brand' }, [h(UiIcon, { name: 'users', size: 18 })]),
        h('div', { class: 'min-w-0 flex-1' }, [
          h('p', { class: 'truncate text-lg font-semibold text-ink' }, group.name),
          h('p', { class: 'truncate text-sm text-ink-2' }, `${leaderLabel(group)} · ${memberCount(group.id)} anggota${group.description ? ` · ${group.description}` : ''}`)
        ]),
        !props.user ? null
          : myStatus(group.id) === 'pending'
            ? h(UiChip, { status: 'menunggu' }, () => 'Menunggu persetujuan')
            : myStatus(group.id) === 'invited'
              ? h(UiButton, { size: 'sm', onClick: () => emit('accept-invite', group.id) }, () => 'Terima Undangan')
              : h(UiButton, { size: 'sm', variant: 'secondary', onClick: () => emit('join', group.id) }, { icon: () => h(UiIcon, { name: 'user-plus', size: 14 }), default: () => 'Gabung' })
      ])
    ));
  }
});
</script>
