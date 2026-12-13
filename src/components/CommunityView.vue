<template>
<<<<<<< HEAD
  <!-- Hub Komunitas: daftar (8:6502) → detail (21:5329/21:5600/21:5867) → paket beli bareng (21:3973/21:4422/21:4910) -->
  <div class="mx-auto max-w-content pb-16">
    <div v-if="!user" class="mt-8 rounded-card border border-line bg-white px-6 py-12 text-center">
      <p class="text-base font-semibold text-ink">Masuk untuk belanja bareng komunitas</p>
      <p class="mt-1 text-sm text-ink-2">Buat komunitas, minta bergabung, dan ikut paket beli bareng setelah masuk.</p>
    </div>

    <GroupBuyView
      v-else-if="activeBuy && activeCommunity"
      :buy="activeBuy"
      :community="activeCommunity"
      :user="user"
      :profiles="profiles"
      :products="products"
      @back="buyId = ''"
      @to-list="goList"
      @open-product="(p) => $emit('open-product', p)"
      @record-cashbook="$emit('record-cashbook')"
    />

    <CommunityDetailView
      v-else-if="activeCommunity"
      :key="activeCommunity.id"
      :community="activeCommunity"
      :user="user"
      :profiles="profiles"
      :products="products"
      :initial-tab="detailTab"
      @back="goList"
      @open-buy="(id) => (buyId = id)"
      @join="join(activeCommunity.id)"
      @accept-invite="acceptInvite(activeCommunity.id)"
      @go-catalog="$emit('go-catalog')"
      @left="onLeft"
    />

    <CommunityListView
      v-else
      :user="user"
      :profiles="profiles"
      :is-loading="isLoading"
      :error="error"
      @open="openCommunity"
      @create="isCreateOpen = true"
      @join="join"
      @accept-invite="acceptInvite"
      @go-impact="$emit('go-impact')"
    />

    <CreateCommunityModal v-if="isCreateOpen && user" :user="user" @close="isCreateOpen = false" @created="onCreated" />
=======
  <div class="min-w-0 space-y-5 pb-16">
    <section class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:p-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="min-w-0">
          <p class="text-xs font-semibold text-[#065F46]">Kolaborasi antar-UMKM</p>
          <h1 class="mt-0.5 text-xl font-semibold text-slate-900">Komunitas UMKM</h1>
          <p class="mt-1 max-w-2xl text-sm text-slate-600">Bentuk kelompok pembelian, sepakati kebutuhan bersama, dan bagi biaya secara terbuka.</p>
        </div>
        <button v-if="user" type="button" @click="isCreateOpen = !isCreateOpen" class="shrink-0 min-h-[44px] rounded-xl bg-[#065F46] px-4 text-sm font-semibold text-white hover:bg-[#064E3B] transition">
          Buat Komunitas
        </button>
      </div>
      <p v-if="!user" class="mt-3 rounded-xl bg-[#F7FAF9] border border-[#D7E0DD] p-3 text-xs text-slate-600">Masuk untuk membuat komunitas, meminta bergabung, atau mengikuti rencana pembelian.</p>
    </section>

    <form v-if="isCreateOpen && user" class="grid gap-3 rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:grid-cols-2" @submit.prevent="createGroup">
      <label class="text-xs font-semibold text-slate-700">Nama komunitas
        <input v-model="newName" required maxlength="100" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">
      </label>
      <label class="text-xs font-semibold text-slate-700">Tujuan dan wilayah
        <input v-model="newDescription" maxlength="500" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">
      </label>
      <button class="min-h-11 rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white sm:col-span-2">Buat Komunitas</button>
    </form>

    <p v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{{ error }}</p>
    <p v-if="isLoading" class="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">Memuat komunitas...</p>
    <section v-if="user && externalPlans.length" class="space-y-3 rounded-2xl border border-emerald-200 bg-white p-4">
      <h2 class="font-bold text-emerald-900">Undangan Pembelian dari Komunitas</h2><p class="text-xs text-slate-600">Anda dapat menerima, menolak atau menegosiasikan permintaan sebagai pemasok tanpa bergabung ke komunitas.</p>
      <div class="grid gap-3 lg:grid-cols-2"><GroupBuyPlanCard v-for="buy in externalPlans" :key="buy.id" :buy="buy" :items="itemsFor(buy.id)" :user="user" :profiles="profiles" :leader-id="groups.find(g=>g.id===buy.community_id)?.leader_id || ''" :group-hidden="!!groups.find(g=>g.id===buy.community_id)?.is_hidden" supplier-only @open-chat="(room,name,seller,canWrite)=>emit('open-chat',room,name,seller,canWrite)" @stock-changed="emit('stock-changed')" @record-cashbook="emit('record-cashbook')" /></div>
    </section>
    <div v-if="!isLoading && visibleGroups.length" class="space-y-4">
      <article v-for="group in visibleGroups" :key="group.id" class="space-y-4 rounded-2xl border border-[#D7E0DD] bg-white p-4 sm:p-5 shadow-sm">
        <header class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-lg font-bold text-slate-900">{{ group.name }}</h2><p v-if="group.is_hidden" class="text-xs font-bold text-amber-800">Sedang dimoderasi — hanya penyelesaian pesanan aktif.</p>
            <p class="mt-1 text-sm text-slate-600">{{ group.description || 'Komunitas pembelian bersama UMKM.' }}</p>
            <p class="mt-1 text-xs text-slate-500">Ketua: {{ profileName(group.leader_id) }}</p>
          </div>
          <span class="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">{{ approvedCount(group.id) }} anggota</span>
        </header>
        <NetworkReportButton :user="user" kind="community" :target-id="group.id" />

        <div v-if="!group.is_hidden && user && !isApproved(group.id) && group.leader_id !== user.id" class="flex flex-wrap items-center gap-2">
          <span v-if="myStatus(group.id) === 'pending'" class="text-xs font-semibold text-amber-900">Permintaan bergabung menunggu persetujuan.</span>
          <button v-else-if="myStatus(group.id) === 'invited'" type="button" @click="acceptInvite(group.id)" class="min-h-[44px] rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white">Terima Undangan</button>
          <button v-else-if="myStatus(group.id) !== 'rejected'" type="button" @click="requestJoin(group.id)" class="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-800 hover:bg-slate-50">Minta Bergabung</button>
          <button v-else type="button" @click="requestJoin(group.id)" class="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-800">Ajukan Kembali</button>
        </div>

        <div v-if="!group.is_hidden && user && group.leader_id === user.id" class="space-y-3 rounded-xl bg-slate-50 p-3">
          <h3 class="text-sm font-bold text-slate-800">Permintaan dan undangan anggota</h3>
          <div v-for="member in membersFor(group.id)" :key="member.id" class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 last:border-0">
            <span class="text-xs text-slate-700">{{ profileName(member.user_id) }} · {{ statusText(member.status) }}</span>
            <div v-if="member.status === 'pending'" class="flex gap-2">
              <button type="button" @click="review(member.id, 'approved')" class="min-h-[44px] min-w-[44px] rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white">Terima</button>
              <button type="button" @click="review(member.id, 'rejected')" class="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700">Tolak</button>
            </div>
          </div>
          <div class="flex flex-col gap-2 sm:flex-row">
            <select v-model="inviteeId" class="min-h-[44px] min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs">
              <option value="">Pilih UMKM untuk diundang</option>
              <option v-for="profile in inviteableProfiles(group.id)" :key="profile.id" :value="profile.id">{{ profile.nama_toko_profesi || profile.nama_tampilan }}</option>
            </select>
            <button type="button" @click="invite(group.id)" class="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800">Undang UMKM</button>
          </div>
        </div>

        <div v-if="isApproved(group.id)" class="space-y-4 border-t border-slate-200 pt-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-bold text-slate-900">Rencana Pembelian Patungan</h3>
            <button v-if="!group.is_hidden" type="button" @click="openGroupChat(group)" class="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50">Chat Grup</button>
          </div>

          <form v-if="user && !group.is_hidden" class="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-4" @submit.prevent="createBuy(group.id)">
            <input v-model="buyForm.title" required maxlength="120" placeholder="Nama rencana" class="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs">
            <input v-model="buyForm.product_name" required maxlength="120" placeholder="Bahan/produk (mis. ampas tahu)" class="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs">
            <div class="flex gap-2">
              <input v-model="buyForm.unit" required maxlength="20" placeholder="Satuan" class="min-h-[44px] min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-xs">
              <input v-model.number="buyForm.unit_price" type="number" min="0" required placeholder="Harga/unit" class="min-h-[44px] min-w-0 w-28 rounded-lg border border-slate-300 px-3 text-xs">
            </div>
            <button class="min-h-[44px] rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white">Buat Rencana</button>
          </form>

          <div v-if="buysFor(group.id).length" class="grid gap-3 lg:grid-cols-2">
            <GroupBuyPlanCard v-for="buy in buysFor(group.id)" :key="buy.id"
              :buy="buy" :items="itemsFor(buy.id)" :user="user" :profiles="profiles" :leader-id="group.leader_id" :group-hidden="!!group.is_hidden"
              @open-chat="(room, name, seller, canWrite) => emit('open-chat', room, name, seller, canWrite)"
              @record-cashbook="emit('record-cashbook')" @stock-changed="emit('stock-changed')" />
          </div>
          <p v-else class="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">Belum ada rencana pembelian untuk komunitas ini.</p>
        </div>
      </article>
    </div>
    <div v-else-if="!isLoading && !externalPlans.length" class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Belum ada komunitas. Buat komunitas pertama atau masuk untuk bergabung.</div>
>>>>>>> integrasi-p0-p2
  </div>
</template>

<script setup lang="ts">
<<<<<<< HEAD
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import type { ShowcaseProduct, UserProfile } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { showToast } from '../composables/useToast';
import CommunityListView from './community/CommunityListView.vue';
import CommunityDetailView from './community/CommunityDetailView.vue';
import GroupBuyView from './community/GroupBuyView.vue';
import CreateCommunityModal from './community/CreateCommunityModal.vue';

type DetailTab = 'obrolan' | 'paket' | 'anggota';
const props = defineProps<{ user: UserProfile | null; profiles: UserProfile[]; products: ShowcaseProduct[]; focus?: { communityId: string; buyId?: string; tab?: DetailTab; nonce: number } | null }>();
defineEmits<{
  (e: 'open-product', product: ShowcaseProduct): void;
  (e: 'record-cashbook'): void;
  (e: 'go-impact'): void;
  (e: 'go-catalog'): void;
}>();

const { groups, groupBuys, loadCommunities, requestCommunityMembership, subscribeCommunityOrderUpdates } = useTemuFeatures();
=======
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { CommunityGroup, CommunityMemberStatus, UserProfile } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { showToast } from '../composables/useToast';
import GroupBuyPlanCard from './GroupBuyPlanCard.vue';
import NetworkReportButton from './NetworkReportButton.vue';

const props = defineProps<{ user: UserProfile | null; profiles: UserProfile[] }>();
const emit = defineEmits<{
  (event: 'open-chat', room: import('../types').ChatRoom, name: string, sellerId: string, canPin: boolean): void;
  (event: 'record-cashbook'): void;
  (event: 'stock-changed'): void;
}>();
const { groups, members, groupBuys, groupBuyItems, loadCommunities, createCommunity, requestCommunityMembership, inviteCommunityMember, reviewCommunityMember, createGroupBuy, openCommunityRoom, subscribeCommunityOrderUpdates } = useTemuFeatures();
const isCreateOpen = ref(false);
>>>>>>> integrasi-p0-p2
const isLoading = ref(false);
const error = ref('');
<<<<<<< HEAD
const isCreateOpen = ref(false);
const communityId = ref('');
const buyId = ref('');
const detailTab = ref<DetailTab>('obrolan');

const activeCommunity = computed(() => groups.value.find((group) => group.id === communityId.value) || null);
const activeBuy = computed(() => groupBuys.value.find((buy) => buy.id === buyId.value && buy.community_id === communityId.value) || null);
=======
const inviteeId = ref('');
const buyForm = reactive({ title: '', product_name: '', unit: 'kg', unit_price: 0 });
const userId = computed(() => props.user?.id);
const visibleGroups=computed(()=>groups.value.filter(g=>!g.is_hidden||isApproved(g.id)));
const externalPlans=computed(()=>groupBuys.value.filter(b=>b.seller_id===props.user?.id&&!isApproved(b.community_id)));
>>>>>>> integrasi-p0-p2

let stopOrderUpdates: (() => void) | null = null;
onMounted(() => {
  void refresh();
  stopOrderUpdates = subscribeCommunityOrderUpdates(() => { void refresh(true); });
});
onUnmounted(() => stopOrderUpdates?.());
watch(() => props.user?.id, () => { void refresh(); });
watch(() => props.focus?.nonce, () => {
  const f = props.focus;
  if (!f) return;
  openCommunity(f.communityId, f.tab);
  if (f.buyId) buyId.value = f.buyId;
}, { immediate: true });
watch([communityId, buyId], () => window.scrollTo({ top: 0, behavior: 'smooth' }));

async function refresh(silent = false) {
  if (!props.user) return;
  if (!silent) isLoading.value = true;
  error.value = '';
  try { await loadCommunities(props.user); }
  catch (cause) { error.value = cause instanceof Error ? cause.message : 'Komunitas gagal dimuat.'; }
  finally { isLoading.value = false; }
}
function openCommunity(id: string, tab?: DetailTab) {
  communityId.value = id;
  buyId.value = '';
  detailTab.value = tab || 'obrolan';
}
function goList() {
  communityId.value = '';
  buyId.value = '';
}
async function join(id: string) {
  if (!props.user) return;
  try {
    await requestCommunityMembership(props.user, id);
    await refresh(true);
    showToast('Permintaan bergabung dikirim. Tunggu persetujuan ketua.', 'success');
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'Permintaan belum terkirim.'; }
}
async function acceptInvite(id: string) {
  if (!props.user) return;
  try {
    await requestCommunityMembership(props.user, id, true);
    await refresh(true);
    showToast('Undangan diterima. Selamat bergabung!', 'success');
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'Undangan belum dapat diterima.'; }
}
<<<<<<< HEAD
async function onCreated(name: string) {
  isCreateOpen.value = false;
  await refresh(true);
  const created = groups.value.find((group) => group.name === name && group.leader_id === props.user?.id);
  if (created) openCommunity(created.id, 'anggota');
}
async function onLeft() {
  goList();
  await refresh(true);
}

defineExpose({ openCommunity, openBuy: (community: string, buy: string) => { communityId.value = community; buyId.value = buy; } });
=======
async function openGroupChat(group: CommunityGroup) {
  if (!props.user) return;
  try {
    const room = await openCommunityRoom(group.id, props.user);
    emit('open-chat', room, `Komunitas ${group.name}`, '', group.leader_id === props.user.id);
  } catch (cause) { handleError(cause); }
}
function isApproved(id: string) {
  return props.user?.id === groups.value.find((group) => group.id === id)?.leader_id
    || members.value.some((member) => member.community_id === id && member.user_id === props.user?.id && member.status === 'approved');
}
function myStatus(id: string) { return members.value.find((member) => member.community_id === id && member.user_id === props.user?.id)?.status; }
function membersFor(id: string) { return members.value.filter((member) => member.community_id === id); }
function approvedCount(id: string) { return membersFor(id).filter((member) => member.status === 'approved').length; }
function buysFor(id: string) { return groupBuys.value.filter((buy) => buy.community_id === id); }
function itemsFor(id: string) { return groupBuyItems.value.filter((item) => item.group_buy_id === id); }
function profileName(id: string) {
  const profile = props.profiles.find((item) => item.id === id);
  return profile?.nama_toko_profesi || profile?.nama_tampilan
    || (id === props.user?.id ? props.user.nama_toko_profesi || props.user.nama_tampilan : 'Nama belum tersedia');
}
function inviteableProfiles(id: string) {
  return props.profiles.filter((profile) => profile.id !== props.user?.id
    && !members.value.some((member) => member.community_id === id && member.user_id === profile.id && member.status !== 'rejected'));
}
function statusText(status: CommunityMemberStatus) {
  return ({ pending: 'menunggu', approved: 'anggota', rejected: 'ditolak', invited: 'diundang' })[status];
}
>>>>>>> integrasi-p0-p2
</script>
