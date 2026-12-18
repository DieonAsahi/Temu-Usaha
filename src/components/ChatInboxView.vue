<template>
  <!-- Pesan sesuai Figma DESAIN FIKS 8:5920 (jual beli) dan 8:6207 (obrolan komunitas) -->
  <div class="mx-auto max-w-content pb-12 pt-4 max-md:min-w-0 max-md:w-full max-md:max-w-full lg:pt-6">
    <div v-if="!user" class="rounded-card border border-line bg-white px-6 py-12 text-center">
      <p class="text-base font-semibold text-ink">Masuk untuk melihat pesan</p>
      <p class="mt-1 text-sm text-ink-2">Tanya jawab dengan penjual dan komunitas tetap berada di TemuUsaha.</p>
    </div>
    <div v-else class="grid min-h-[640px] overflow-hidden rounded-card border border-line bg-white max-md:h-[calc(100dvh-11rem)] max-md:min-h-[340px] max-md:w-full max-md:max-w-full max-md:min-w-0 lg:h-[calc(100vh-150px)] lg:max-h-[780px] lg:grid-cols-[300px_minmax(0,1fr)_300px]">
      <!-- Daftar obrolan -->
      <aside :class="['flex min-h-0 flex-col border-line max-md:min-w-0 max-md:w-full max-md:max-w-full lg:border-r', selected ? 'hidden lg:flex' : 'flex']">
        <div class="space-y-4 px-6 pb-4 pt-6 max-md:px-4">
          <h1 class="text-xl font-semibold text-ink">Pesan</h1>
          <div class="relative">
            <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input v-model="query" type="search" placeholder="Cari obrolan" aria-label="Cari obrolan" :class="[inputClass, 'min-h-[40px] pl-9']" />
          </div>
          <UiTabs v-model="filter" :tabs="filterTabs" fill />
        </div>
        <p v-if="error" class="mx-6 mb-3 rounded-control bg-danger-bg px-3 py-2 text-xs text-danger" role="alert">{{ error }}</p>
        <ul class="min-h-0 flex-1 overflow-y-auto border-t border-line max-md:overscroll-contain">
          <li v-for="entry in filteredEntries" :key="entry.key">
            <button type="button" :class="['flex w-full items-start gap-3 border-b border-line px-6 py-3 text-left transition max-md:px-4', selectedKey === entry.key ? 'bg-mint-tint' : 'hover:bg-surface-soft']" @click="select(entry)">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-xs font-semibold text-brand">
                <UiIcon v-if="entry.kind === 'community'" name="users" :size="16" /><template v-else>{{ initials(entry.title) }}</template>
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-semibold text-ink">{{ entry.title }}</span>
                <span class="mt-0.5 line-clamp-2 overflow-hidden break-words text-[13px] leading-[18px] text-[#4B5F59]">{{ entry.subtitle }}</span>
              </span>
              <span class="flex shrink-0 flex-col items-end justify-between gap-1.5">
                <span :class="['text-[11px]', entry.unreadCount > 0 ? 'font-semibold text-[#065F46]' : 'font-normal text-[#7A8C86]']">{{ entry.time }}</span>
                <span
                  v-if="entry.unreadCount > 0"
                  class="inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[#065F46] px-1.5 text-[11px] font-semibold leading-none text-white"
                >
                  {{ entry.unreadCount }}
                </span>
              </span>
            </button>
          </li>
          <li v-if="!filteredEntries.length" class="p-4">
            <div v-if="isLoading || query" class="py-10 text-center text-sm text-ink-3">
              {{ isLoading ? 'Memuat obrolan…' : 'Tidak ada obrolan yang cocok.' }}
            </div>
            <div v-else class="rounded-[16px] border border-[#D7E0DD] bg-white px-6 py-14 text-center">
              <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7FAF9] text-[#065F46]">
                <UiIcon name="message-square" :size="24" />
              </span>
              <h3 class="mt-5 text-[20px] font-semibold leading-[28px] text-[#0F2A24]">Belum ada obrolan</h3>
              <p class="mx-auto mt-2 max-w-[380px] text-[14px] leading-[22px] text-[#4B5F59]">
                Mulai chat dari halaman barang atau toko, atau gabung ke komunitas untuk ngobrol bareng.
              </p>
              <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  class="inline-flex h-[44px] items-center gap-2 rounded-[10px] border border-[#D7E0DD] bg-white px-5 text-[14px] font-medium text-[#065F46] transition hover:bg-[#F7FAF9]"
                  @click="$emit('open-catalog')"
                >
                  Buka Katalog →
                </button>
              </div>
            </div>
          </li>
        </ul>
      </aside>

      <!-- Room aktif -->
      <section :class="['min-h-0 flex-col max-md:min-w-0 max-md:w-full max-md:max-w-full', selected ? 'flex' : 'hidden lg:flex']">
        <button v-if="selected" type="button" class="flex items-center gap-1.5 border-b border-line px-4 py-2 text-sm font-medium text-brand lg:hidden" @click="selectedKey = ''"><UiIcon name="arrow-left" :size="14" />Semua pesan</button>
        <div v-if="selected?.kind === 'direct' && (contextProduct || contextListing)" class="flex md:hidden shrink-0 flex-col gap-2 border-b border-line bg-white px-3 py-2">
          <div class="flex min-w-0 items-center gap-2">
            <img
              v-if="contextProduct?.foto_produk || contextListing?.foto_urls?.[0]"
              :src="contextProduct?.foto_produk || contextListing?.foto_urls?.[0]"
              :alt="contextProduct?.judul_produk || contextListing?.judul || 'Barang yang dibahas'"
              class="h-10 w-10 shrink-0 rounded-control object-cover"
            />
            <span v-else class="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-surface-soft text-brand"><UiIcon name="package" :size="18" /></span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-ink">{{ contextProduct?.judul_produk || contextListing?.judul }}</p>
              <p class="truncate text-xs text-ink-2">
                <template v-if="contextProduct">
                  {{ formatRupiah(contextProduct.group_price || contextProduct.effective_price || contextProduct.harga) }}/{{ contextProduct.satuan_jual }}
                  <span v-if="contextProduct.group_price" class="text-brand">· harga patungan</span>
                </template>
                <template v-else-if="contextListing">
                  {{ contextListing.jenis_harga === 'uang' ? `${formatRupiah(contextListing.nominal_harga)}/${contextListing.satuan}` : contextListing.jenis_harga === 'gratis' ? 'Gratis' : 'Barter' }}
                </template>
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-1.5">
              <button
                v-if="canBuyDirect"
                type="button"
                class="shrink-0 rounded-control bg-brand px-3 py-2 text-xs font-semibold text-white"
                @click="directOrderOpen = true"
              >Beli</button>
              <button
                v-if="contextProduct"
                type="button"
                class="shrink-0 rounded-control border border-line px-2.5 py-2 text-xs font-semibold text-brand"
                @click="$emit('open-product', contextProduct)"
              >Lihat Barang</button>
              <button
                v-else-if="contextListing"
                type="button"
                class="shrink-0 rounded-control border border-line px-2.5 py-2 text-xs font-semibold text-brand"
                @click="$emit('open-listing', contextListing)"
              >Lihat Barang</button>
            </div>
          </div>
          <div v-if="pendingSellerBuy || negotiationRoomEntry" class="flex flex-wrap gap-2">
            <button
              v-if="pendingSellerBuy"
              type="button"
              class="self-start rounded-control bg-brand px-2.5 py-2 text-xs font-semibold text-white"
              @click="$emit('open-buy', pendingSellerBuy.community_id, pendingSellerBuy.id)"
            >Tinjau persetujuan Beli Bareng</button>
            <button
              v-if="negotiationRoomEntry?.room && selected?.room?.id !== negotiationRoomEntry.room.id"
              type="button"
              class="self-start rounded-control border border-brand bg-white px-2.5 py-2 text-xs font-semibold text-brand"
              @click="select(negotiationRoomEntry)"
            >Buka Negosiasi</button>
          </div>
        </div>
        <!-- Kartu Perjanjian / Persetujuan Jual-Beli 1-on-1 -->
        <div v-if="activeDirectDeal && selected?.room?.type !== 'order_negotiation'" class="shrink-0 border-b border-line bg-mint-tint/40 px-4 py-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="min-w-0">
              <p class="text-xs font-semibold text-brand">
                {{ activeDirectDeal.negotiation_status === 'agreed' ? 'Sepakat & Siap Bayar' : activeDirectDeal.last_proposed_by === user.id ? `Menunggu Persetujuan ${partnerIsSeller ? 'Penjual' : 'Pembeli'}` : 'Menunggu Persetujuanmu' }}
              </p>
              <p class="text-xs text-ink-2">
                {{ activeDirectDeal.qty }} × {{ formatRupiah(activeDirectDeal.unit_price) }} + ongkir {{ formatRupiah(activeDirectDeal.shipping_cost) }} = <strong class="text-ink">{{ formatRupiah(activeDirectDeal.total_amount) }}</strong>
              </p>
            </div>
            <div v-if="activeDirectDeal.negotiation_status !== 'agreed'" class="flex flex-wrap gap-1.5">
              <button
                v-if="activeDirectDeal.last_proposed_by !== user.id"
                type="button"
                :disabled="dealBusy"
                class="rounded-control bg-brand px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                @click="acceptDirectOffer"
              >
                Setujui Tawaran
              </button>
              <button
                type="button"
                :disabled="dealBusy"
                class="rounded-control border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                @click="directOrderOpen = true"
              >
                Ubah / Tawar Balik
              </button>
            </div>
          </div>
        </div>
        <!-- Fallback khusus Penjual bila activeDirectDeal masih null -->
        <div v-else-if="!partnerIsSeller && latestOfferFallback && selected?.room?.type !== 'order_negotiation'" class="shrink-0 border-b border-line bg-mint-tint/40 px-4 py-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="min-w-0">
              <p class="text-xs font-semibold text-brand">Menunggu Persetujuanmu</p>
              <p class="text-xs text-ink-2">
                {{ latestOfferFallback.qty }} × {{ formatRupiah(latestOfferFallback.unitPrice) }} + ongkir {{ formatRupiah(latestOfferFallback.shippingCost) }} = <strong class="text-ink">{{ formatRupiah(latestOfferFallback.totalAmount) }}</strong>
              </p>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button
                type="button"
                :disabled="dealBusy"
                class="rounded-control bg-brand px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                @click="acceptDirectOfferFromFallback"
              >
                Setujui Tawaran
              </button>
              <button
                type="button"
                :disabled="dealBusy"
                class="rounded-control border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                @click="directOrderOpen = true"
              >
                Ubah / Tawar Balik
              </button>
            </div>
          </div>
        </div>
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
        <div v-else class="m-auto max-w-xs px-6 text-center max-md:w-full max-md:max-w-full max-md:px-4">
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
            <UiButton v-if="canBuyDirect" class="mt-4" block @click="directOrderOpen = true">Beli</UiButton>
            <UiButton class="mt-2" block variant="secondary" @click="$emit('open-product', contextProduct)">Lihat Barang<UiIcon name="arrow-up-right" :size="14" /></UiButton>
          </template>
          <UiButton
            v-if="pendingSellerBuy"
            class="mt-4"
            block
            @click="$emit('open-buy', pendingSellerBuy.community_id, pendingSellerBuy.id)"
          >
            Tinjau persetujuan Beli Bareng
          </UiButton>
          <UiButton
            v-if="negotiationRoomEntry?.room && selected?.room?.id !== negotiationRoomEntry.room.id"
            class="mt-2"
            block
            variant="secondary"
            @click="select(negotiationRoomEntry)"
          >
            Buka Negosiasi
          </UiButton>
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
    <DirectOrderModal
      v-if="directOrderOpen && (contextProduct || contextListing)"
      :product-name="contextProduct?.judul_produk || contextListing?.judul || 'Produk'"
      :unit="contextProduct?.satuan_jual || contextListing?.satuan || 'pcs'"
      :default-price="activeDirectDeal?.unit_price || contextProduct?.effective_price || contextProduct?.harga || contextListing?.nominal_harga || 0"
      :default-qty="activeDirectDeal?.qty || 1"
      :default-shipping="activeDirectDeal?.shipping_cost || 0"
      :is-counter="Boolean(activeDirectDeal)"
      :busy="dealBusy"
      :error="dealError"
      @close="directOrderOpen = false"
      @submit="submitDirectOffer"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ChatRoom, ShowcaseProduct, UserProfile, WasteListing } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { formatRupiah } from '../lib/format';
import { mapSafeErrorMessage } from '../lib/safeError';
import { STATUS_LABEL, buyStatus, buySummary, formatQty } from '../lib/groupBuy';
import ChatPanel from './chat/ChatPanel.vue';
import DirectOrderModal from './chat/DirectOrderModal.vue';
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
  unreadCount: number;
  room?: ChatRoom;
  communityId?: string;
  partnerId?: string;
  isLeader?: boolean;
}

const props = defineProps<{
  user: UserProfile | null;
  profiles: UserProfile[];
  products: ShowcaseProduct[];
  listings: WasteListing[];
  focusRoom?: ChatRoom | null;
  initialMessage?: string;
}>();
const emit = defineEmits<{
  (e: 'open-catalog'): void;
  (e: 'open-product', product: ShowcaseProduct): void;
  (e: 'open-listing', listing: WasteListing): void;
  (e: 'open-community', communityId: string): void;
  (e: 'open-buy', communityId: string, buyId: string): void;
  (e: 'view-store', slug: string): void;
  (e: 'report-profile', payload: { id: string; name: string }): void;
  (e: 'unread-change', count: number): void;
  (e: 'read-sync'): void;
}>();

const { directRooms, groups, members, groupBuys, groupBuyItems, chatMessages, loadMyDirectRooms, loadCommunities, openCommunityRoom, loadDirectDealForRoom, proposeOrCounterDirectDeal, agreeDirectDeal, sendChatMessage } = useTemuFeatures();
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
function isSameCalendarDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function shortTime(value: string) {
  const date = new Date(value);
  const now = new Date();
  if (isSameCalendarDay(date, now)) {
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameCalendarDay(date, yesterday)) return 'Kemarin';
  const days = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (days < 7) return date.toLocaleDateString('id-ID', { weekday: 'short' });
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

const latestByRoom = ref<Record<string, { message: string; created_at: string; sender_id?: string }>>({});
const unreadByRoom = ref<Record<string, number>>({});
watch(unreadByRoom, (val) => {
  const total = Object.values(val).reduce((acc, n) => acc + (n || 0), 0);
  emit('unread-change', total);
}, { deep: true });
const effectiveLatestByRoom = computed(() => ({ ...latestByRoom.value }));

function stripMarkdownPreview(text: string): string {
  return text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/#/g, '').replace(/\s+/g, ' ').trim();
}

const directEntries = computed<InboxEntry[]>(() => directRooms.value.map((room) => {
  const partnerId = room.participant_one_id === props.user?.id ? room.participant_two_id : room.participant_one_id;
  const partner = profileOf(partnerId);
  const product = props.products.find((item) => item.id === room.product_id);
  const listing = props.listings.find((item) => item.id === room.listing_id);
  const title = partner?.nama_toko_profesi || partner?.nama_tampilan || 'Pengguna TemuUsaha';
  const baseAbout = product?.judul_produk || listing?.judul || 'Percakapan langsung';
  const about = room.type === 'order_negotiation' ? `Negosiasi Beli Bareng · ${baseAbout}` : baseAbout;
  const isSeller = Boolean(product && product.owner_id === partnerId) || Boolean(listing && listing.user_id === partnerId);
  const latest = effectiveLatestByRoom.value[room.id];
  const lastAt = latest?.created_at || (room as { updated_at?: string }).updated_at || room.created_at;
  const subtitle = latest?.message ? stripMarkdownPreview(latest.message) : `Tentang ${about}`;
  return {
    key: `d-${room.id}`, kind: 'direct', room, partnerId: partnerId || undefined, title,
    subtitle,
    headerSubtitle: [isSeller ? 'Penjual' : 'Pembeli', partner?.nama_tampilan !== title ? partner?.nama_tampilan : '', partner?.area_kota].filter(Boolean).join(' · '),
    time: shortTime(lastAt), sortAt: lastAt, unreadCount: unreadByRoom.value[room.id] || 0
  };
}));
const communityEntries = computed<InboxEntry[]>(() => groups.value
  .filter((group) => group.leader_id === props.user?.id || members.value.some((m) => m.community_id === group.id && m.user_id === props.user?.id && m.status === 'approved'))
  .map((group) => {
    const count = members.value.filter((m) => m.community_id === group.id && m.status === 'approved').length || 1;
    const buy = groupBuys.value.find((b) => b.community_id === group.id && buyStatus(b) !== 'completed' && buyStatus(b) !== 'cancelled');
    const room = communityRooms.value[group.id] as ({ id?: string; updated_at?: string; created_at?: string } | undefined);
    const latest = room?.id ? effectiveLatestByRoom.value[room.id] : undefined;
    const stamp = latest?.created_at || room?.updated_at || room?.created_at || buy?.created_at || group.created_at;
    const subtitle = latest?.message
      ? stripMarkdownPreview(latest.message)
      : buy
        ? `Paket ${buy.product_name}: ${STATUS_LABEL[buyStatus(buy)]}`
        : group.description || 'Obrolan komunitas';
    return {
      key: `c-${group.id}`, kind: 'community', communityId: group.id, title: group.name,
      subtitle,
      headerSubtitle: `Komunitas · ${count} anggota`, time: shortTime(stamp), sortAt: stamp,
      isLeader: group.leader_id === props.user?.id, room: communityRooms.value[group.id],
      unreadCount: room?.id ? (unreadByRoom.value[room.id] || 0) : 0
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
const contextListing = computed(() => props.listings.find((item) => item.id === selected.value?.room?.listing_id) || null);
const productSaving = computed(() => contextProduct.value?.group_price ? contextProduct.value.harga - contextProduct.value.group_price : 0);
const partnerProfile = computed(() => profileOf(selected.value?.partnerId));
const partnerIsSeller = computed(() =>
  Boolean(contextProduct.value && contextProduct.value.owner_id === selected.value?.partnerId)
  || Boolean(contextListing.value && contextListing.value.user_id === selected.value?.partnerId)
);
const canBuyDirect = computed(() => {
  if (!props.user || selected.value?.kind !== 'direct' || selected.value.room?.type === 'order_negotiation') return false;
  const ownerId = contextProduct.value?.owner_id || contextListing.value?.user_id;
  return Boolean(ownerId && ownerId !== props.user.id);
});
const directOrderOpen = ref(false);
const dealBusy = ref(false);
const dealError = ref('');
const activeDirectDeal = ref<Awaited<ReturnType<typeof loadDirectDealForRoom>>>(null);

watch(
  [() => activeRoom.value?.id, () => chatMessages.value.length],
  async ([roomId]) => {
    if (!roomId || selected.value?.kind !== 'direct' || selected.value.room?.type === 'order_negotiation') {
      activeDirectDeal.value = null;
      return;
    }
    try {
      const deal = await loadDirectDealForRoom(roomId);
      if (!deal) {
        console.error('[ChatInboxView] loadDirectDealForRoom returned null for room:', roomId);
      }
      activeDirectDeal.value = deal;
    } catch (err) {
      console.error('[ChatInboxView] loadDirectDealForRoom error for room:', roomId, err);
      activeDirectDeal.value = null;
    }
  },
  { immediate: true }
);

const latestOfferFallback = computed(() => {
  const msg = [...chatMessages.value].reverse().find((m) => String(m.message || '').trim().startsWith('📦 Penawaran Beli'));
  if (!msg) return null;
  const text = String(msg.message || '');
  const qtyMatch = text.match(/(\d+)\s+[^\d×]+×/);
  const numMatches = [...text.matchAll(/Rp\s*([\d.]+)/gi)].map((m) => Number(m[1].replace(/\./g, '')) || 0);
  const qty = qtyMatch ? Number(qtyMatch[1]) || 1 : 1;
  const unitPrice = numMatches[0] ?? 0;
  const shippingCost = numMatches[1] ?? 0;
  const totalAmount = numMatches[2] ?? qty * unitPrice + shippingCost;
  return { qty, unitPrice, shippingCost, totalAmount };
});

async function acceptDirectOfferFromFallback() {
  if (!props.user || !activeRoom.value || !latestOfferFallback.value) return;
  dealBusy.value = true;
  dealError.value = '';
  try {
    let deal = await loadDirectDealForRoom(activeRoom.value.id);
    if (!deal) {
      deal = await proposeOrCounterDirectDeal({
        roomId: activeRoom.value.id,
        qty: latestOfferFallback.value.qty,
        unitPrice: latestOfferFallback.value.unitPrice,
        shippingCost: latestOfferFallback.value.shippingCost,
        deliveryMethod: 'cod',
      });
    }
    if (deal?.id) {
      const agreed = await agreeDirectDeal(deal.id);
      activeDirectDeal.value = agreed;
      await sendChatMessage(
        props.user,
        activeRoom.value,
        `✅ Tawaran disetujui. Total ${formatRupiah(agreed.total_amount)} siap dibayar oleh pembeli.`
      );
    }
  } catch (err) {
    dealError.value = err instanceof Error ? err.message : 'Gagal menyetujui tawaran.';
  } finally {
    dealBusy.value = false;
  }
}

async function submitDirectOffer(payload: { qty: number; unitPrice: number; shippingCost: number; note: string }) {
  if (!props.user || !activeRoom.value) return;
  dealBusy.value = true;
  dealError.value = '';
  try {
    const deal = await proposeOrCounterDirectDeal({
      roomId: activeRoom.value.id,
      qty: payload.qty,
      unitPrice: payload.unitPrice,
      shippingCost: payload.shippingCost,
      deliveryMethod: 'kurir',
      codPoint: ''
    });
    activeDirectDeal.value = deal;
    directOrderOpen.value = false;
    const total = payload.qty * payload.unitPrice + payload.shippingCost;
    const unit = contextProduct.value?.satuan_jual || contextListing.value?.satuan || 'pcs';
    const noteText = payload.note ? `\nCatatan: ${payload.note}` : '';
    await sendChatMessage(
      props.user,
      activeRoom.value,
      `📦 Penawaran Beli: ${payload.qty} ${unit} × ${formatRupiah(payload.unitPrice)} + ongkir ${formatRupiah(payload.shippingCost)} = ${formatRupiah(total)}${noteText}`
    );
  } catch (err) {
    dealError.value = err instanceof Error ? err.message : 'Penawaran belum dapat dikirim.';
  } finally {
    dealBusy.value = false;
  }
}

async function acceptDirectOffer() {
  if (!props.user || !activeRoom.value || !activeDirectDeal.value) return;
  dealBusy.value = true;
  dealError.value = '';
  try {
    const deal = await agreeDirectDeal(activeDirectDeal.value.id);
    activeDirectDeal.value = deal;
    await sendChatMessage(
      props.user,
      activeRoom.value,
      `✅ Kesepakatan disetujui (${formatRupiah(deal.total_amount)}). Siap lanjut pembayaran.`
    );
  } catch (err) {
    dealError.value = err instanceof Error ? err.message : 'Kesepakatan belum dapat disetujui.';
  } finally {
    dealBusy.value = false;
  }
}
const negotiationRoomEntry = computed(() => {
  const productId = selected.value?.room?.product_id;
  const listingId = selected.value?.room?.listing_id;
  if (!props.user || (!productId && !listingId)) return null;
  return directEntries.value.find((entry) =>
    entry.room?.type === 'order_negotiation'
    && (productId ? entry.room.product_id === productId : entry.room.listing_id === listingId)
  ) || null;
});
const pendingSellerBuy = computed(() => {
  const productId = selected.value?.room?.product_id;
  const listingId = selected.value?.room?.listing_id;
  if (!props.user || (!productId && !listingId)) return null;
  return groupBuys.value.find((buy) =>
    buy.status === 'open'
    && buy.seller_id === props.user?.id
    && buy.seller_accepted !== true
    && (productId ? buy.product_id === productId : buy.listing_id === listingId)
  ) || null;
});
const communityBuy = computed(() => {
  const id = selected.value?.communityId;
  if (!id) return null;
  const list = groupBuys.value.filter((b) => b.community_id === id);
  return list.find((b) => buyStatus(b) === 'locked') || list.find((b) => buyStatus(b) === 'open') || null;
});
const communitySummary = computed(() => communityBuy.value
  ? buySummary(communityBuy.value, groupBuyItems.value.filter((item) => item.group_buy_id === communityBuy.value!.id))
  : null);

function markRoomAsRead(roomId: string) {
  if (!props.user || !roomId) return;
  unreadByRoom.value = { ...unreadByRoom.value, [roomId]: 0 };
  try {
    const key = `temuusaha_chat_read_${props.user.id}`;
    const raw = localStorage.getItem(key);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    const latestMsgTime = latestByRoom.value[roomId]?.created_at ? Date.parse(latestByRoom.value[roomId].created_at) : 0;
    const readAtMs = Math.max(Date.now(), Number.isNaN(latestMsgTime) ? 0 : latestMsgTime);
    map[roomId] = new Date(readAtMs).toISOString();
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // Abaikan error penyimpanan lokal
  }
  emit('read-sync');
}

async function select(entry: InboxEntry) {
  selectedKey.value = entry.key;
  roomError.value = '';
  if (entry.room?.id) {
    markRoomAsRead(entry.room.id);
  }
  if (entry.kind === 'community' && entry.communityId && !communityRooms.value[entry.communityId] && props.user) {
    try {
      const room = await openCommunityRoom(entry.communityId, props.user);
      communityRooms.value = { ...communityRooms.value, [entry.communityId]: room };
      if (room?.id) markRoomAsRead(room.id);
    } catch (cause) {
      roomError.value = mapSafeErrorMessage(cause, 'Obrolan komunitas belum dapat dibuka.');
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
  markRoomAsRead(room.id);
  focusKey.value = selectedKey.value;
  filter.value = 'semua';
}

async function loadCommunityRooms() {
  if (!isSupabaseConfigured || !supabase || !props.user) return;
  const groupIds = groups.value
    .filter((group) => group.leader_id === props.user?.id || members.value.some((m) => m.community_id === group.id && m.user_id === props.user?.id && m.status === 'approved'))
    .map((group) => group.id);
  if (!groupIds.length) return;
  const { data } = await supabase
    .from('chat_rooms')
    .select('*')
    .eq('type', 'community')
    .in('community_id', groupIds);
  if (!data) return;
  const next = { ...communityRooms.value };
  for (const room of data as ChatRoom[]) {
    if (room.community_id) next[room.community_id] = room;
  }
  communityRooms.value = next;
}

async function loadLatestMessages() {
  if (!isSupabaseConfigured || !supabase || !props.user) return;
  const roomIds = [
    ...directRooms.value.map((r) => r.id),
    ...Object.values(communityRooms.value).map((r) => r.id)
  ].filter(Boolean);
  if (!roomIds.length) return;
  const { data, error: loadError } = await supabase
    .from('chat_messages')
    .select('room_id, message, created_at, sender_id')
    .in('room_id', roomIds)
    .order('created_at', { ascending: false })
    .limit(500);
  if (loadError) throw new Error(mapSafeErrorMessage(loadError, 'Daftar pesan belum dapat dimuat.'));
  if (!data) return;
  const map: Record<string, { message: string; created_at: string; sender_id?: string }> = {};
  const unread: Record<string, number> = {};
  let readMap: Record<string, string> = {};
  try {
    const raw = localStorage.getItem(`temuusaha_chat_read_${props.user.id}`);
    if (raw) readMap = JSON.parse(raw);
  } catch {
    readMap = {};
  }
  for (const row of data as Array<{ room_id: string; message: string; created_at: string; sender_id?: string }>) {
    const existing = map[row.room_id];
    if (!existing || Date.parse(row.created_at) > Date.parse(existing.created_at)) {
      map[row.room_id] = { message: row.message, created_at: row.created_at, sender_id: row.sender_id };
    }
    const readTime = readMap[row.room_id] ? Date.parse(readMap[row.room_id]) : 0;
    if (row.sender_id !== props.user.id && (!readMap[row.room_id] || Number.isNaN(readTime) || Date.parse(row.created_at) > readTime)) {
      unread[row.room_id] = (unread[row.room_id] || 0) + 1;
    }
  }
  latestByRoom.value = map;
  unreadByRoom.value = unread;
}

async function refresh() {
  if (!props.user) return;
  isLoading.value = true;
  error.value = '';
  const results = await Promise.allSettled([loadMyDirectRooms(props.user), loadCommunities(props.user)]);
  const failed = results.find((result) => result.status === 'rejected') as PromiseRejectedResult | undefined;
  if (failed) error.value = mapSafeErrorMessage(failed.reason, 'Pesan gagal dimuat.');
  try {
    await loadCommunityRooms();
    await loadLatestMessages();
  } catch (cause) {
    error.value = mapSafeErrorMessage(cause, 'Pesan gagal dimuat.');
  } finally {
    isLoading.value = false;
  }
  applyFocus(props.focusRoom);
}

let realtimeChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;

onMounted(() => {
  void refresh();
  if (isSupabaseConfigured && supabase) {
    realtimeChannel = supabase
      .channel('inbox-latest-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        const row = payload.new as { room_id?: string; message?: string; created_at?: string; sender_id?: string };
        if (!row?.room_id || !row?.created_at) return;
        latestByRoom.value = {
          ...latestByRoom.value,
          [row.room_id]: { message: row.message || '', created_at: row.created_at, sender_id: row.sender_id }
        };
        if (row.sender_id && row.sender_id !== props.user?.id) {
          if (activeRoom.value?.id === row.room_id) {
            markRoomAsRead(row.room_id);
          } else {
            unreadByRoom.value = {
              ...unreadByRoom.value,
              [row.room_id]: (unreadByRoom.value[row.room_id] || 0) + 1
            };
          }
        }
      })
      .subscribe();
  }
});

onBeforeUnmount(() => {
  if (realtimeChannel && supabase) {
    void supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
});
watch(() => props.user?.id, () => { void refresh(); });
watch(() => props.focusRoom, (room) => applyFocus(room));
</script>
