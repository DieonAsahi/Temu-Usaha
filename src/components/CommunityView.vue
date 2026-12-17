<template>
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
      :joining="joining"
      :external-error="error"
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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import type { ShowcaseProduct, UserProfile } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { showToast } from '../composables/useToast';
import { mapSafeErrorMessage } from '../lib/safeError';
const joining = ref(false);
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
const isLoading = ref(false);
const error = ref('');
const isCreateOpen = ref(false);
const communityId = ref('');
const buyId = ref('');
const detailTab = ref<DetailTab>('obrolan');

const activeCommunity = computed(() => groups.value.find((group) => group.id === communityId.value) || null);
const activeBuy = computed(() => groupBuys.value.find((buy) => buy.id === buyId.value && buy.community_id === communityId.value) || null);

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
  if (!props.user || joining.value) return;
  joining.value = true;
  error.value = '';
  try {
    const status = await requestCommunityMembership(props.user, id);
    await refresh(true);
    showToast(
      status === 'approved' ? 'Selamat bergabung di komunitas!' : 'Permintaan bergabung dikirim. Tunggu persetujuan ketua.',
      'success'
    );
  } catch (cause) {
    error.value = mapSafeErrorMessage(cause, 'Permintaan belum terkirim.');
  } finally {
    joining.value = false;
  }
}
async function acceptInvite(id: string) {
  if (!props.user) return;
  try {
    await requestCommunityMembership(props.user, id, true);
    await refresh(true);
    showToast('Undangan diterima. Selamat bergabung!', 'success');
  } catch (cause) { error.value = cause instanceof Error ? cause.message : 'Undangan belum dapat diterima.'; }
}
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
</script>
