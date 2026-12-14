<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A24]/40 p-3 sm:p-4" @click.self="close">
    <section class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl" role="dialog" aria-modal="true" aria-labelledby="chat-title">
      <header class="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <div class="min-w-0">
          <h2 id="chat-title" class="truncate text-base font-bold text-slate-900">Ruang Chat</h2>
          <p class="truncate text-xs text-slate-500">{{ otherName }}</p>
        </div>
        <button type="button" aria-label="Tutup chat" @click="close" class="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <div v-if="room.type === 'community' && pinnedMessage" class="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-mint-tint px-4 sm:px-5">
        <span class="micro-label shrink-0 text-brand">Disematkan</span>
        <p class="min-w-0 truncate text-sm text-ink">{{ senderName(pinnedMessage) }}: {{ pinnedMessage.message || 'Kartu kontak WhatsApp' }}</p>
      </div>

      <!-- Bar Ringkas Kesepakatan Pesanan (Direct Chat) -->
      <div
        v-if="showDirectDealBar"
        class="shrink-0 border-b border-[#D7E0DD] bg-[#EEF2F1] px-4 py-2.5 sm:px-5"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 text-xs font-semibold text-[#065F46]">
            <span>Kesepakatan Pesanan</span>
            <span v-if="activeDeal" class="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 border border-[#D7E0DD]">
              {{ activeDeal.negotiation_status === 'agreed' ? 'Disepakati' : activeDeal.negotiation_status === 'countered' ? 'Tawar Balik' : 'Diajukan' }}
            </span>
          </div>
          <button
            type="button"
            @click="dealExpanded = !dealExpanded"
            class="min-h-[32px] rounded-lg border border-[#D7E0DD] bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            {{ dealExpanded ? 'Tutup' : 'Atur Kesepakatan' }}
          </button>
        </div>

        <div v-if="dealExpanded" class="mt-2.5 max-h-[38vh] space-y-2.5 overflow-y-auto rounded-xl border border-[#D7E0DD] bg-white p-3 text-xs">
          <div class="grid grid-cols-2 items-end gap-2.5 sm:grid-cols-4">
            <label class="block font-semibold text-slate-700">
              <span class="whitespace-nowrap">Qty</span>
              <input v-model.number="dealForm.qty" type="number" min="1" step="1" class="mt-1 min-h-[40px] w-full rounded-lg border border-[#D7E0DD] bg-[#F7FAF9] px-2.5 text-xs text-slate-900" />
            </label>
            <label class="block font-semibold text-slate-700">
              <span class="whitespace-nowrap">Harga (Rp)</span>
              <input v-model.number="dealForm.unitPrice" type="number" min="0" step="100" class="mt-1 min-h-[40px] w-full rounded-lg border border-[#D7E0DD] bg-[#F7FAF9] px-2.5 text-xs text-slate-900" />
            </label>
            <label class="block font-semibold text-slate-700">
              <span class="whitespace-nowrap">Metode</span>
              <select v-model="dealForm.deliveryMethod" class="mt-1 min-h-[40px] w-full rounded-lg border border-[#D7E0DD] bg-[#F7FAF9] px-2 text-xs text-slate-900">
                <option value="cod">COD</option>
                <option value="kurir">Kurir / Antar</option>
              </select>
            </label>
            <label class="block font-semibold text-slate-700">
              <span class="whitespace-nowrap">Ongkir (Rp)</span>
              <input v-model.number="dealForm.shippingCost" type="number" min="0" step="500" class="mt-1 min-h-[40px] w-full rounded-lg border border-[#D7E0DD] bg-[#F7FAF9] px-2.5 text-xs text-slate-900" />
            </label>
          </div>

          <label v-if="dealForm.deliveryMethod === 'cod'" class="block font-semibold text-slate-700">
            Titik COD
            <input v-model.trim="dealForm.codPoint" type="text" placeholder="Contoh: Depan Pasar Baru" class="mt-1 min-h-[38px] w-full rounded-lg border border-[#D7E0DD] bg-[#F7FAF9] px-2.5 text-xs text-slate-900" />
          </label>

          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F1] pt-2">
            <div>
              <span class="text-slate-500">Total Otomatis: </span>
              <strong class="text-sm text-[#065F46]">Rp {{ dealTotal.toLocaleString('id-ID') }}</strong>
              <span class="block text-[10px] text-slate-500">Pembayaran &amp; serah terima disepakati di luar aplikasi.</span>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                v-if="activeDeal?.negotiation_status !== 'agreed'"
                type="button"
                :disabled="dealBusy"
                @click="submitDealProposal"
                class="min-h-[38px] rounded-lg border border-[#065F46] bg-white px-3 text-xs font-semibold text-[#065F46] hover:bg-[#ECFDF5] disabled:opacity-60"
              >
                Ajukan / Tawar Ongkir
              </button>
              <button
                v-if="activeDeal && activeDeal.negotiation_status !== 'agreed' && activeDeal.last_proposed_by !== user.id"
                type="button"
                :disabled="dealBusy"
                @click="submitAgreeDeal"
                class="min-h-[38px] rounded-lg bg-[#065F46] px-3 text-xs font-semibold text-white hover:bg-[#044735] disabled:opacity-60"
              >
                Setujui &amp; Sepakati Pesanan
              </button>
            </div>
          </div>
          <p v-if="dealError" class="text-[11px] font-medium text-rose-700">{{ dealError }}</p>
        </div>
      </div>

      <div ref="messageList" class="min-h-[140px] flex-1 space-y-3 overflow-y-auto overscroll-contain bg-white px-4 py-4 sm:px-5">
        <p v-if="loadError" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{{ loadError }}</p>
        <p v-else-if="!chatMessages.length" class="py-8 text-center text-sm text-slate-500">Belum ada pesan. Mulai percakapan dengan sopan dan jelas.</p>
        <article
          v-for="item in chatMessages"
          :key="item.id"
          :class="['max-w-[72%] rounded-2xl p-3 text-sm', item.sender_id === user.id ? 'ml-auto bg-mint-tint' : 'border border-line bg-white']"
        >
          <div class="mb-1 flex items-center justify-between gap-2">
            <span class="min-w-0 truncate text-xs font-semibold text-slate-500">{{ senderName(item) }}</span>
            <button
              v-if="room.type === 'community' && canPin"
              type="button"
              @click="togglePin(item)"
              class="shrink-0 text-xs font-bold text-emerald-800 underline underline-offset-2"
            >
              {{ item.is_pinned ? 'Lepas Sematan' : 'Sematkan' }}
            </button>
          </div>
          <p v-if="item.message" class="whitespace-pre-wrap break-words text-slate-800">{{ item.message }}</p>
          <div v-if="item.shared_wa_number" class="mt-2 border-t border-slate-200 pt-2">
            <p class="text-xs font-semibold text-slate-600">Nomor WhatsApp dibagikan oleh pemilik akun</p>
            <a :href="`https://wa.me/${normalizeWhatsAppNumber(item.shared_wa_number)}`" target="_blank" rel="noopener noreferrer" class="mt-1 inline-flex font-bold text-emerald-800 underline">
              Lanjutkan koordinasi di WhatsApp
            </a>
          </div>
          <time class="mt-1 block text-right text-xs text-slate-600">{{ formatTime(item.created_at) }}</time>
        </article>
      </div>

      <p v-if="room.is_archived || (room.type === 'order_negotiation' && !canPin)" class="border-t border-slate-200 p-3 text-xs text-slate-600">Ruang ini hanya dapat dibaca. Negosiasi dilakukan oleh ketua dan pemasok.</p>
      <form v-else class="shrink-0 space-y-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5" @submit.prevent="submitMessage">
        <textarea v-model="draft" rows="2" maxlength="4000" placeholder="Tulis pesan..." class="w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-700" />
        <p v-if="error" class="text-xs text-rose-700">{{ error }}</p>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            v-if="isSeller"
            type="button"
            :disabled="!user.no_wa || isSending"
            @click="shareContact"
            class="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Bagikan Nomor WhatsApp Saya
          </button>
          <button type="submit" :disabled="!draft.trim() || isSending" class="min-h-[44px] rounded-xl bg-[#065F46] px-5 text-sm font-bold text-white hover:bg-[#044E3B] disabled:opacity-50 sm:ml-auto">
            {{ isSending ? 'Mengirim...' : 'Kirim Pesan' }}
          </button>
        </div>
        <p v-if="isSeller && !user.no_wa" class="text-xs text-slate-500">Tambahkan nomor WhatsApp di pengaturan akun sebelum membagikannya.</p>
        <p class="text-xs text-ink-3">Chat hanya teks. Tanpa foto, voice note, atau lampiran.</p>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { mapSafeErrorMessage } from '../lib/safeError';
import { ChatMessage, ChatRoom, UserProfile } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { normalizeWhatsAppNumber } from '../lib/whatsapp';
import { showToast } from '../composables/useToast';
import { useModalDismiss } from '../composables/useModalDismiss';

const props = defineProps<{
  room: ChatRoom;
  user: UserProfile;
  profiles: UserProfile[];
  otherName: string;
  sellerId: string;
  canPin?: boolean;
  initialMessage?: string;
}>();
const emit = defineEmits<{ (event: 'close'): void }>();
const {
  chatMessages,
  loadRoomMessages,
  sendChatMessage,
  pinCommunityMessage,
  closeRoomSubscription,
  loadDirectDealForRoom,
  proposeOrCounterDirectDeal,
  agreeDirectDeal
} = useTemuFeatures();

const showDirectDealBar = computed(
  () =>
    props.room.type === 'direct' &&
    Boolean(props.room.product_id || props.room.listing_id || props.room.purchase_request_id)
);
const dealExpanded = ref(false);
const dealBusy = ref(false);
const dealError = ref('');
const activeDeal = ref<Awaited<ReturnType<typeof loadDirectDealForRoom>>>(null);
const dealForm = reactive({
  qty: 1,
  unitPrice: 0,
  shippingCost: 0,
  deliveryMethod: 'cod' as 'cod' | 'kurir',
  codPoint: ''
});
const dealTotal = computed(() => Math.max(0, (Number(dealForm.qty) || 0) * (Number(dealForm.unitPrice) || 0) + (Number(dealForm.shippingCost) || 0)));

async function refreshDirectDeal() {
  if (!showDirectDealBar.value) return;
  try {
    const deal = await loadDirectDealForRoom(props.room.id);
    activeDeal.value = deal;
    if (deal) {
      dealForm.qty = Number(deal.qty) || 1;
      dealForm.unitPrice = Number(deal.unit_price) || 0;
      dealForm.shippingCost = Number(deal.shipping_cost) || 0;
      dealForm.deliveryMethod = deal.delivery_method || 'cod';
      dealForm.codPoint = deal.cod_point || '';
    }
  } catch (err) {
    dealError.value = mapSafeErrorMessage(err, 'Gagal memuat kesepakatan.');
  }
}

async function submitDealProposal() {
  dealError.value = '';
  const qty = Number(dealForm.qty);
  const unitPrice = Number(dealForm.unitPrice);
  const shippingCost = Number(dealForm.shippingCost) || 0;

  if (!Number.isFinite(qty) || qty < 1) {
    dealError.value = 'Jumlah (Qty) minimal 1.';
    return;
  }
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    dealError.value = 'Isi harga satuan lebih dari Rp 0.';
    return;
  }
  if (shippingCost < 0) {
    dealError.value = 'Ongkir tidak boleh negatif.';
    return;
  }
  if (dealForm.deliveryMethod === 'cod' && !dealForm.codPoint.trim()) {
    dealError.value = 'Isi titik pengajuan COD terlebih dahulu.';
    return;
  }

  dealBusy.value = true;
  try {
    await proposeOrCounterDirectDeal({
      roomId: props.room.id,
      qty,
      unitPrice,
      shippingCost,
      deliveryMethod: dealForm.deliveryMethod,
      codPoint: dealForm.codPoint
    });
    await refreshDirectDeal();
  } catch (err) {
    dealError.value = mapSafeErrorMessage(err, 'Gagal mengajukan kesepakatan.');
  } finally {
    dealBusy.value = false;
  }
}

async function submitAgreeDeal() {
  if (!activeDeal.value) return;
  dealError.value = '';
  dealBusy.value = true;
  try {
    await agreeDirectDeal(activeDeal.value.id);
    await refreshDirectDeal();
  } catch (err) {
    dealError.value = mapSafeErrorMessage(err, 'Gagal menyetujui kesepakatan.');
  } finally {
    dealBusy.value = false;
  }
}
const draft = ref('');
const error = ref('');
const loadError = ref('');
const isSending = ref(false);
const messageList = ref<HTMLElement | null>(null);
const isOpen = ref(true);
useModalDismiss(isOpen, () => emit('close'));
const isSeller = props.user.id === props.sellerId;
const pinnedMessage = computed(() => chatMessages.value.find((message) => message.is_pinned));
draft.value = props.initialMessage || '';

function close() {
  closeRoomSubscription();
  emit('close');
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

async function submitMessage() {
  error.value = '';
  isSending.value = true;
  try {
    await sendChatMessage(props.user, props.room, draft.value);
    draft.value = '';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Pesan gagal dikirim.';
  } finally {
    isSending.value = false;
  }
}

async function shareContact() {
  error.value = '';
  isSending.value = true;
  try {
    await sendChatMessage(props.user, props.room, '', true);
    showToast('Kartu kontak WhatsApp dibagikan ke ruang chat.', 'success');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Kontak gagal dibagikan.';
  } finally {
    isSending.value = false;
  }
}

function senderName(message: ChatMessage) {
  if (message.sender_id === props.user.id) {
    return props.user.nama_toko_profesi || props.user.nama_tampilan || 'Anda';
  }
  const profile = props.profiles.find((item) => item.id === message.sender_id);
  return profile?.nama_toko_profesi || profile?.nama_tampilan || props.otherName || 'Pengguna TemuUsaha';
}

async function togglePin(message: ChatMessage) {
  error.value = '';
  try {
    await pinCommunityMessage(props.room, message.id, !message.is_pinned);
    showToast(message.is_pinned ? 'Sematan pesan dilepas.' : 'Pesan disematkan.', 'success');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Sematan pesan gagal diperbarui.';
  }
}

watch(chatMessages, async () => {
  await nextTick();
  if (messageList.value) messageList.value.scrollTop = messageList.value.scrollHeight;
}, { deep: true });

watch(() => props.initialMessage, (message) => {
  if (!draft.value.trim()) draft.value = message || '';
});

onMounted(async () => {
  try {
    await loadRoomMessages(props.room.id);
    await refreshDirectDeal();
  } catch (cause) {
    loadError.value = cause instanceof Error ? cause.message : 'Pesan gagal dimuat.';
  }
});

onUnmounted(closeRoomSubscription);
</script>
