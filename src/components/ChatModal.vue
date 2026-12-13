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

      <div ref="messageList" class="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-white px-4 py-4 sm:px-5">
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
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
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
const { chatMessages, loadRoomMessages, sendChatMessage, pinCommunityMessage, closeRoomSubscription } = useTemuFeatures();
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
  } catch (cause) {
    loadError.value = cause instanceof Error ? cause.message : 'Pesan gagal dimuat.';
  }
});

onUnmounted(closeRoomSubscription);
</script>
