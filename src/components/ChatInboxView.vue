<template>
  <!-- Pesan sesuai Figma DESAIN FIKS 8:5920 (jual beli) dan 8:6207 (obrolan komunitas) -->
  <div class="mx-auto max-w-content pb-12 pt-4 lg:pt-6">
    <div v-if="!user" class="rounded-card border border-line bg-white px-6 py-12 text-center">
      <p class="text-base font-semibold text-ink">Masuk untuk melihat pesan</p>
      <p class="mt-1 text-sm text-ink-2">Tanya jawab dengan penjual dan komunitas tetap berada di TemuUsaha.</p>
    </div>
    <div v-else class="grid min-h-[640px] overflow-hidden rounded-card border border-line bg-white lg:h-[calc(100vh-150px)] lg:max-h-[780px] lg:grid-cols-[300px_minmax(0,1fr)_300px]">
      <!-- Daftar obrolan -->
      <aside :class="['flex min-h-0 flex-col border-line lg:border-r', selected ? 'hidden lg:flex' : 'flex']">
        <div class="space-y-4 px-6 pb-4 pt-6">
          <h1 class="text-xl font-semibold text-ink">Pesan</h1>
          <div class="relative">
            <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input v-model="query" type="search" placeholder="Cari obrolan" aria-label="Cari obrolan" :class="[inputClass, 'min-h-[40px] pl-9']" />
          </div>
          <UiTabs v-model="filter" :tabs="filterTabs" fill />
        </div>
        <p v-if="error" class="mx-6 mb-3 rounded-control bg-danger-bg px-3 py-2 text-xs text-danger" role="alert">{{ error }}</p>
        <ul class="min-h-0 flex-1 overflow-y-auto border-t border-line">
          <li v-for="entry in filteredEntries" :key="entry.key">
            <button type="button" :class="['flex w-full items-start gap-3 border-b border-line px-6 py-3 text-left transition', selectedKey === entry.key ? 'bg-mint-tint' : 'hover:bg-surface-soft']" @click="select(entry)">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-xs font-semibold text-brand">
                <UiIcon v-if="entry.kind === 'community'" name="users" :size="16" /><template v-else>{{ initials(entry.title) }}</template>
              </span>
              <span class="min-w-0 flex-1">
                <span class="flex items-start justify-between gap-2">
                  <span class="line-clamp-1 text-sm font-semibold text-ink">{{ entry.title }}</span>
                  <span class="shrink-0 text-xs text-ink-3">{{ entry.time }}</span>
                </span>
                <span class="line-clamp-2 text-sm text-ink-2">{{ entry.subtitle }}</span>
              </span>
            </button>
          </li>
          <li v-if="!filteredEntries.length" class="px-6 py-10 text-center text-sm text-ink-3">
            {{ isLoading ? 'Memuat obrolan…' : query ? 'Tidak ada obrolan yang cocok.' : 'Belum ada percakapan. Tekan Hubungi Penjual di halaman barang untuk mulai bertanya.' }}
          </li>
        </ul>
      </aside>

      <!-- Room aktif -->
      <section :class="['min-h-0 flex-col', selected ? 'flex' : 'hidden lg:flex']">
        <button v-if="selected" type="button" class="flex items-center gap-1.5 border-b border-line px-4 py-2 text-sm font-medium text-brand lg:hidden" @click="selectedKey = ''"><UiIcon name="arrow-left" :size="14" />Semua pesan</button>
        <ChatPanel
          v-if="selected && activeRoom"
          :key="activeRoom.id"
          class="min-h-0 flex-1"
          :room="activeRoom"
          :user="user"
          :profiles="profiles"
          :title="selected.title"
          :subtitle="selected.headerSubtitle"
          :avatar-icon="selected.kind === 'community' ? 'users' : undefined"
          :fallback-name="selected.title"
          :show-sender="selected.kind === 'community'"
          :can-pin="selected.kind === 'community' && selected.isLeader"
          :can-share-number="selected.kind === 'direct'"
          :reportable="selected.kind === 'direct'"
          :initial-message="selected.key === focusKey ? initialMessage : ''"
          @report="selected.partnerId && $emit('report-profile', { id: selected.partnerId, name: selected.title })"
        />
        <p v-else-if="selected" class="m-auto text-sm text-ink-3">{{ roomError || 'Membuka obrolan…' }}</p>
        <div v-else class="m-auto max-w-xs px-6 text-center">
          <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-tint text-brand"><UiIcon name="message-square" :size="22" /></span>
          <p class="mt-4 font-semibold text-ink">Pilih obrolan</p>
          <p class="mt-1 text-sm text-ink-2">Pesan jual beli dan obrolan komunitas tampil di sini.</p>
        </div>
      </section>

      <!-- Konteks -->
      <aside class="hidden min-h-0 overflow-y-auto border-l border-line p-6 lg:block">
        <template v-if="selected?.kind === 'direct'">
          <template v-if="contextProduct">
            <p class="micro-label text-ink-3">Barang yang dibahas</p>
            <article class="mt-3 overflow-hidden rounded-card border border-line">
              <div class="relative aspect-[4/3] bg-surface-soft">
                <img v-if="contextProduct.foto_produk" :src="contextProduct.foto_produk" :alt="contextProduct.judul_produk" class="h-full w-full object-cover" />
                <span v-if="productSaving > 0" class="absolute right-3 top-3 rounded-full bg-spark px-3 py-1 text-xs font-semibold text-ink">Hemat {{ formatRupiah(productSaving) }}/{{ contextProduct.satuan_jual }}</span>
              </div>
              <div class="space-y-3 p-4">
                <p class="text-lg font-semibold leading-6 text-ink">{{ contextProduct.judul_produk }}</p>
                <UiChip status="kategori">{{ contextProduct.kategori_kreatif }}</UiChip>
                <template v-if="contextProduct.group_price">
                  <p class="flex justify-between text-sm text-ink-2">Harga satuan <span class="line-through">{{ formatRupiah(contextProduct.harga) }}/{{ contextProduct.satuan_jual }}</span></p>
                  <div><p class="text-sm text-ink">Harga patungan</p><p class="text-xl font-semibold text-brand">{{ formatRupiah(contextProduct.group_price) }}/{{ contextProduct.satuan_jual }}</p></div>
                </template>
                <p v-else class="text-xl font-semibold text-brand">{{ formatRupiah(contextProduct.harga) }}/{{ contextProduct.satuan_jual }}</p>
                <p v-if="contextProduct.available_stock != null" class="border-t border-line pt-3 text-sm text-ink-2">Stok {{ contextProduct.available_stock }} {{ contextProduct.satuan_jual }}</p>
              </div>
            </article>
            <UiButton class="mt-4" block variant="secondary" @click="$emit('open-product', contextProduct)">Lihat Barang<UiIcon name="arrow-up-right" :size="14" /></UiButton>
          </template>
          <div :class="contextProduct ? 'mt-6 border-t border-line pt-6' : ''">
            <p class="micro-label text-ink-3">{{ partnerIsSeller ? 'Penjual' : 'Lawan bicara' }}</p>
            <div class="mt-3 flex items-center gap-3">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-xs font-semibold text-brand">{{ initials(selected.title) }}</span>
              <div class="min-w-0"><p class="truncate text-sm font-semibold text-ink">{{ selected.title }}</p><p class="truncate text-sm text-ink-2">{{ partnerProfile?.area_kota || 'UMKM TemuUsaha' }}</p></div>
            </div>
            <button v-if="partnerProfile?.slug_toko" type="button" class="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline" @click="$emit('view-store', partnerProfile.slug_toko)">Lihat Toko<UiIcon name="arrow-up-right" :size="14" /></button>
          </div>
        </template>
        <template v-else-if="selected?.kind === 'community' && selected.communityId">
          <p class="micro-label text-ink-3">Rekap pesanan</p>
          <template v-if="communityBuy">
            <div class="mt-3 rounded-card border border-line p-4">
              <p class="font-semibold text-ink">{{ communityBuy.product_name }}</p>
              <UiChip class="mt-2" :status="buyStatus(communityBuy) === 'locked' ? 'negosiasi' : buyStatus(communityBuy) === 'completed' ? 'selesai' : 'terbuka'">{{ STATUS_LABEL[buyStatus(communityBuy)] }}</UiChip>
              <dl class="mt-3 space-y-2 text-sm">
                <div class="flex justify-between"><dt class="text-ink-2">Terkumpul</dt><dd class="font-medium text-ink">{{ formatQty(communitySummary!.totalQty) }} {{ communityBuy.unit }}</dd></div>
                <div class="flex justify-between"><dt class="text-ink-2">Total grup</dt><dd class="font-medium text-ink">{{ formatRupiah(communitySummary!.total) }}</dd></div>
                <div class="flex justify-between"><dt class="text-ink-2">Setuju &amp; Siap Bayar</dt><dd class="font-medium text-ink">{{ communitySummary!.committedCount }}/{{ communitySummary!.memberCount }}</dd></div>
              </dl>
            </div>
            <UiButton class="mt-4" block variant="secondary" @click="$emit('open-community', selected.communityId)">Buka Komunitas<UiIcon name="arrow-up-right" :size="14" /></UiButton>
            <div v-if="buyStatus(communityBuy) === 'locked' && communityBuy.seller_id" class="mt-6 border-t border-line pt-6">
              <p class="flex items-center gap-2"><span class="micro-label text-ink-3">Room penjual</span><span class="rounded-full bg-mint-tint px-2 py-0.5 text-xs font-medium text-brand">Sementara</span></p>
              <p class="mt-2 text-sm text-ink-2">Hanya Penjual, Penghubung, dan Ketua yang bisa mengetik. Hilang otomatis setelah pesanan Selesai.</p>
            </div>
          </template>
          <template v-else>
            <p class="mt-3 text-sm text-ink-2">Belum ada paket aktif di komunitas ini.</p>
            <UiButton class="mt-4" block variant="secondary" @click="$emit('open-community', selected.communityId)">Buka Komunitas<UiIcon name="arrow-up-right" :size="14" /></UiButton>
          </template>
        </template>
        <p v-else class="text-sm text-ink-3">Detail barang atau komunitas tampil saat obrolan dipilih.</p>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { ChatRoom, ShowcaseProduct, UserProfile, WasteListing } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
<<<<<<< HEAD
import { formatRupiah } from '../lib/format';
import { STATUS_LABEL, buyStatus, buySummary, formatQty } from '../lib/groupBuy';
import ChatPanel from './chat/ChatPanel.vue';
import UiButton from './ui/UiButton.vue';
import UiChip from './ui/UiChip.vue';
import UiIcon from './ui/UiIcon.vue';
import UiTabs from './ui/UiTabs.vue';
import { inputClass } from './ui/inputClass';

interface InboxEntry {
  key: string;
  kind: 'direct' | 'community';
  title: string;
  subtitle: string;
  headerSubtitle: string;
  time: string;
  sortAt: string;
  room?: ChatRoom;
  communityId?: string;
  partnerId?: string;
  isLeader?: boolean;
}
=======
import { supabase } from '../lib/supabase';
import type { PurchaseRequest } from '../types';
>>>>>>> integrasi-p0-p2

const props = defineProps<{
  user: UserProfile | null;
  profiles: UserProfile[];
  products: ShowcaseProduct[];
  listings: WasteListing[];
  focusRoom?: ChatRoom | null;
  initialMessage?: string;
}>();
<<<<<<< HEAD
defineEmits<{
  (e: 'open-product', product: ShowcaseProduct): void;
  (e: 'open-community', communityId: string): void;
  (e: 'view-store', slug: string): void;
  (e: 'report-profile', payload: { id: string; name: string }): void;
}>();

const { directRooms, groups, members, groupBuys, groupBuyItems, loadMyDirectRooms, loadCommunities, openCommunityRoom } = useTemuFeatures();
=======
const emit = defineEmits<{
  (event: 'open-chat', room: ChatRoom, name: string, sellerId: string, canWrite?:boolean): void;
}>();
const { directRooms, loadMyDirectRooms, loadCommunities, groupBuys, groups } = useTemuFeatures();
const requests=ref<PurchaseRequest[]>([]);
>>>>>>> integrasi-p0-p2
const error = ref('');
const roomError = ref('');
const isLoading = ref(false);
const query = ref('');
const filter = ref('semua');
const selectedKey = ref('');
const focusKey = ref('');
const communityRooms = ref<Record<string, ChatRoom>>({});

const filterTabs = [
  { value: 'semua', label: 'Semua' },
  { value: 'jual-beli', label: 'Jual Beli' },
  { value: 'komunitas', label: 'Komunitas' }
];

function profileOf(id?: string | null) {
  return id ? props.profiles.find((item) => item.id === id) : undefined;
}
function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'TU';
}
function shortTime(value: string) {
  const date = new Date(value);
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days < 1 && new Date().getDate() === date.getDate()) return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  if (days < 2) return 'Kemarin';
  if (days < 7) return date.toLocaleDateString('id-ID', { weekday: 'short' });
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

const directEntries = computed<InboxEntry[]>(() => directRooms.value.map((room) => {
  const partnerId = room.participant_one_id === props.user?.id ? room.participant_two_id : room.participant_one_id;
  const partner = profileOf(partnerId);
  const product = props.products.find((item) => item.id === room.product_id);
  const listing = props.listings.find((item) => item.id === room.listing_id);
  const title = partner?.nama_toko_profesi || partner?.nama_tampilan || 'Pengguna TemuUsaha';
  const about = product?.judul_produk || listing?.judul || 'Percakapan langsung';
  const isSeller = Boolean(product && product.owner_id === partnerId) || Boolean(listing && listing.user_id === partnerId);
  return {
    key: `d-${room.id}`, kind: 'direct', room, partnerId: partnerId || undefined, title,
    subtitle: `Tentang ${about}`,
    headerSubtitle: [isSeller ? 'Penjual' : 'Pembeli', partner?.nama_tampilan !== title ? partner?.nama_tampilan : '', partner?.area_kota].filter(Boolean).join(' · '),
    time: shortTime(room.created_at), sortAt: room.created_at
  };
}));
const communityEntries = computed<InboxEntry[]>(() => groups.value
  .filter((group) => group.leader_id === props.user?.id || members.value.some((m) => m.community_id === group.id && m.user_id === props.user?.id && m.status === 'approved'))
  .map((group) => {
    const count = members.value.filter((m) => m.community_id === group.id && m.status === 'approved').length || 1;
    const buy = groupBuys.value.find((b) => b.community_id === group.id && buyStatus(b) !== 'completed' && buyStatus(b) !== 'cancelled');
    const stamp = buy?.created_at || group.created_at;
    return {
      key: `c-${group.id}`, kind: 'community', communityId: group.id, title: group.name,
      subtitle: buy ? `Paket ${buy.product_name}: ${STATUS_LABEL[buyStatus(buy)]}` : group.description || 'Obrolan komunitas',
      headerSubtitle: `Komunitas · ${count} anggota`, time: shortTime(stamp), sortAt: stamp,
      isLeader: group.leader_id === props.user?.id, room: communityRooms.value[group.id]
    };
  }));
const entries = computed(() => [...directEntries.value, ...communityEntries.value].sort((a, b) => b.sortAt.localeCompare(a.sortAt)));
const filteredEntries = computed(() => {
  const q = query.value.trim().toLowerCase();
  return entries.value.filter((entry) => (filter.value === 'semua' || (filter.value === 'jual-beli' ? entry.kind === 'direct' : entry.kind === 'community'))
    && (!q || `${entry.title} ${entry.subtitle}`.toLowerCase().includes(q)));
});
const selected = computed(() => entries.value.find((entry) => entry.key === selectedKey.value) || null);
const activeRoom = computed(() => selected.value?.room || null);

const contextProduct = computed(() => props.products.find((item) => item.id === selected.value?.room?.product_id) || null);
const productSaving = computed(() => contextProduct.value?.group_price ? contextProduct.value.harga - contextProduct.value.group_price : 0);
const partnerProfile = computed(() => profileOf(selected.value?.partnerId));
const partnerIsSeller = computed(() => Boolean(contextProduct.value && contextProduct.value.owner_id === selected.value?.partnerId));
const communityBuy = computed(() => {
  const id = selected.value?.communityId;
  if (!id) return null;
  const list = groupBuys.value.filter((b) => b.community_id === id);
  return list.find((b) => buyStatus(b) === 'locked') || list.find((b) => buyStatus(b) === 'open') || null;
});
const communitySummary = computed(() => communityBuy.value
  ? buySummary(communityBuy.value, groupBuyItems.value.filter((item) => item.group_buy_id === communityBuy.value!.id))
  : null);

async function select(entry: InboxEntry) {
  selectedKey.value = entry.key;
  roomError.value = '';
  if (entry.kind === 'community' && entry.communityId && !communityRooms.value[entry.communityId] && props.user) {
    try {
      const room = await openCommunityRoom(entry.communityId, props.user);
      communityRooms.value = { ...communityRooms.value, [entry.communityId]: room };
    } catch (cause) {
      roomError.value = cause instanceof Error ? cause.message : 'Obrolan komunitas belum dapat dibuka.';
    }
  }
}

function applyFocus(room?: ChatRoom | null) {
  if (!room) return;
  if (room.type === 'direct' && !directRooms.value.some((item) => item.id === room.id)) directRooms.value = [room, ...directRooms.value];
  if (room.type === 'community' && room.community_id) {
    communityRooms.value = { ...communityRooms.value, [room.community_id]: room };
    selectedKey.value = `c-${room.community_id}`;
  } else {
    selectedKey.value = `d-${room.id}`;
  }
  focusKey.value = selectedKey.value;
  filter.value = 'semua';
}

async function refresh() {
  if (!props.user) return;
  isLoading.value = true;
  error.value = '';
  const results = await Promise.allSettled([loadMyDirectRooms(props.user), loadCommunities(props.user)]);
  const failed = results.find((result) => result.status === 'rejected') as PromiseRejectedResult | undefined;
  if (failed) error.value = failed.reason instanceof Error ? failed.reason.message : 'Pesan gagal dimuat.';
  isLoading.value = false;
  applyFocus(props.focusRoom);
}

onMounted(() => { void refresh(); });
watch(() => props.user?.id, () => { void refresh(); });
<<<<<<< HEAD
watch(() => props.focusRoom, (room) => applyFocus(room));
=======

async function refresh() {
  if (!props.user) {
    directRooms.value = [];requests.value=[];
    return;
  }
  error.value = '';
  try { await loadMyDirectRooms(props.user); await loadCommunities(props.user);
    const ids=directRooms.value.map(r=>r.purchase_request_id).filter((id):id is string=>!!id);if(ids.length&&supabase){const {data}=await supabase.from('purchase_requests').select('*').in('id',ids);requests.value=(data||[]) as PurchaseRequest[];}else requests.value=[];
  }
  catch (cause) { error.value = cause instanceof Error ? cause.message : 'Pesan gagal dimuat.'; }
}
function open(room: ChatRoom) {
  if(room.type==='order_negotiation'){const b=groupBuys.value.find(b=>b.id===room.group_buy_id);const g=groups.value.find(g=>g.id===b?.community_id);const can=!!props.user&&!!b&&[b.seller_id,b.created_by,b.sharer_id,g?.leader_id].includes(props.user.id)&&(!(b.is_hidden||g?.is_hidden)||b.status==='locked');emit('open-chat',room,contextTitle(room),b?.seller_id||'',can);return;}
  const req=requests.value.find(r=>r.id===room.purchase_request_id);if(req){const seller=room.participant_one_id===req.buyer_id?room.participant_two_id:room.participant_one_id;emit('open-chat',{...room,is_archived:room.is_archived||req.is_hidden},contextTitle(room),seller||'');return;}
  const otherId = room.participant_one_id === props.user?.id ? room.participant_two_id || '' : room.participant_one_id || '';
  const product = props.products.find((item) => item.id === room.product_id);
  const listing = props.listings.find((item) => item.id === room.listing_id);
  emit('open-chat', room, partnerName(room), product?.owner_id || listing?.user_id || otherId);
}
function partnerName(room: ChatRoom) {
  if(room.type==='order_negotiation')return 'Ruang bersama penjual dan komunitas';
  const otherId = room.participant_one_id === props.user?.id ? room.participant_two_id : room.participant_one_id;
  const profile = props.profiles.find((item) => item.id === otherId);
  return profile?.nama_toko_profesi || profile?.nama_tampilan || 'Pengguna TemuUsaha';
}
function contextTitle(room: ChatRoom) {
  if(room.type==='order_negotiation')return 'Negosiasi: '+(groupBuys.value.find(b=>b.id===room.group_buy_id)?.product_name||'Pesanan komunitas');
  if(room.purchase_request_id)return 'Permintaan beli: '+(requests.value.find(r=>r.id===room.purchase_request_id)?.title||'Kebutuhan UMKM');
  const product = props.products.find((item) => item.id === room.product_id);
  const listing = props.listings.find((item) => item.id === room.listing_id);
  return product?.judul_produk || listing?.judul || 'Percakapan langsung';
}
>>>>>>> integrasi-p0-p2
</script>
