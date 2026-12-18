<template>
  <!-- Panel obrolan inline sesuai Figma Pesan (8:5920, 8:6207) dan Detail Komunitas tab Obrolan (21:5329).
       Hanya teks; pesan sendiri rata kanan berlatar mint, pesan orang lain kartu putih dengan nama pengirim. -->
  <section class="flex min-h-0 flex-col overflow-hidden bg-white max-md:min-w-0 max-md:w-full max-md:max-w-full" :aria-label="title || 'Ruang chat'">
    <header v-if="title" class="flex shrink-0 items-center gap-3 border-b border-line px-6 py-4 max-md:px-3">
      <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface-soft text-sm font-semibold text-brand">
        <UiIcon v-if="avatarIcon" :name="avatarIcon" :size="18" />
        <template v-else>{{ initialsOf(title) }}</template>
      </span>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <h2 class="truncate text-xl font-semibold text-ink max-md:text-base">{{ title }}</h2>
          <span v-if="badge" class="shrink-0 rounded-full bg-mint-tint px-2 py-0.5 text-xs font-medium text-brand">{{ badge }}</span>
        </div>
        <p v-if="subtitle" class="truncate text-sm text-ink-2">{{ subtitle }}</p>
      </div>
      <button v-if="reportable" type="button" aria-label="Laporkan percakapan" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="$emit('report')">
        <UiIcon name="flag" :size="18" />
      </button>
    </header>

    <div v-if="pinnedMessage" class="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-mint-tint px-6 text-sm text-brand max-md:px-3">
      <UiIcon name="pin" :size="16" class="shrink-0" />
      <p class="min-w-0 truncate">Tersemat: {{ pinnedMessage.message || 'Kartu kontak WhatsApp' }}</p>
      <button v-if="canPin" type="button" class="ml-auto shrink-0 text-xs font-medium underline" @click="togglePin(pinnedMessage)">Lepas</button>
    </div>

    <div ref="messageList" class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-surface-soft px-6 py-5 max-md:px-3">
      <p v-if="loadError" class="rounded-control bg-danger-bg p-3 text-sm text-danger">{{ loadError }}</p>
      <p v-else-if="isLoading" class="py-10 text-center text-sm text-ink-3">Memuat pesan…</p>
      <p v-else-if="!chatMessages.length" class="py-10 text-center text-sm text-ink-3">Belum ada pesan. Mulai percakapan dengan sopan dan jelas.</p>
      <template v-for="(item, index) in chatMessages" :key="item.id">
        <p v-if="showDay(index)" class="text-center text-sm text-ink-2">{{ dayLabel(item.created_at) }}</p>
        <div :class="['flex flex-col', isMine(item) ? 'items-end' : 'items-start']">
          <p v-if="!isMine(item) && showSender" class="mb-1 text-sm font-semibold text-ink">{{ senderName(item) }}</p>
          <div
            :class="[
              'group relative max-w-[78%] rounded-card px-4 py-3 text-sm max-md:max-w-[85%]',
              isMine(item) ? 'bg-mint-tint text-ink' : 'border border-line bg-white text-ink'
            ]"
          >
            <p v-if="item.message" class="whitespace-pre-wrap break-words">{{ item.message }}</p>
            <div v-if="item.shared_wa_number" :class="item.message ? 'mt-3 border-t border-line pt-3' : ''">
              <p class="flex items-center gap-2 font-semibold"><UiIcon name="phone" :size="16" />{{ senderName(item) }} membagikan nomor WhatsApp</p>
              <p class="mt-1 text-ink-2">{{ revealed[item.id] ? item.shared_wa_number : maskNumber(item.shared_wa_number) }}<span v-if="!revealed[item.id]"> (disamarkan sampai kamu membukanya)</span></p>
              <div class="mt-2 flex flex-wrap gap-3">
                <button v-if="!revealed[item.id]" type="button" class="text-sm font-medium text-brand underline" @click="revealed[item.id] = true">Tampilkan nomor</button>
                <a v-else :href="`https://wa.me/${normalizeWhatsAppNumber(item.shared_wa_number)}`" target="_blank" rel="noopener noreferrer" class="text-sm font-medium text-brand underline">Buka WhatsApp</a>
              </div>
            </div>
            <button
              v-if="canPin && !item.is_pinned && item.message"
              type="button"
              class="absolute -top-2 right-2 hidden rounded-full border border-line bg-white px-2 py-0.5 text-xs text-brand group-hover:block focus:block"
              @click="togglePin(item)"
            >
              Sematkan
            </button>
          </div>
          <time class="mt-1 text-xs text-ink-2">{{ formatTime(item.created_at) }}</time>
        </div>
      </template>
    </div>

    <form v-if="!readOnly" class="flex shrink-0 items-center gap-3 border-t border-line bg-white px-6 py-4 max-md:px-3" @submit.prevent="submitMessage">
      <button
        v-if="canShareNumber"
        type="button"
        class="inline-flex h-11 shrink-0 items-center gap-2 rounded-control px-2 text-sm font-medium text-ink-2 hover:bg-surface-soft disabled:opacity-50"
        :disabled="!user.no_wa || isSending"
        :title="user.no_wa ? '' : 'Tambahkan nomor WhatsApp di Profil terlebih dahulu.'"
        @click="shareContact"
      >
        <UiIcon name="phone" :size="16" /><span class="hidden sm:inline">Bagikan Nomor WhatsApp Saya</span>
      </button>
      <label class="sr-only" for="chat-draft">Tulis pesan</label>
      <input id="chat-draft" v-model="draft" maxlength="4000" :placeholder="placeholder" :class="[inputClass, 'min-w-0 flex-1']" autocomplete="off" />
      <button type="submit" aria-label="Kirim pesan" :disabled="!draft.trim() || isSending" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-brand text-white hover:bg-brand-hover disabled:opacity-50">
        <UiIcon name="send" :size="18" />
      </button>
    </form>
    <p v-else class="shrink-0 border-t border-line bg-white px-6 py-4 text-sm text-ink-2">{{ readOnlyNote }}</p>
    <p v-if="error" class="shrink-0 bg-white px-6 pb-3 text-sm text-danger">{{ error }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import type { ChatMessage, ChatRoom, UserProfile } from '../../types';
import { useTemuFeatures } from '../../composables/useTemuFeatures';
import { normalizeWhatsAppNumber } from '../../lib/whatsapp';
import { mapSafeErrorMessage } from '../../lib/safeError';
import { showToast } from '../../composables/useToast';
import UiIcon from '../ui/UiIcon.vue';
import { inputClass } from '../ui/inputClass';

const props = withDefaults(defineProps<{
  room: ChatRoom;
  user: UserProfile;
  profiles: UserProfile[];
  title?: string;
  subtitle?: string;
  badge?: string;
  avatarIcon?: string;
  /** Nama lawan bicara untuk pesan dari pengguna yang profilnya belum dimuat. */
  fallbackName?: string;
  canPin?: boolean;
  canShareNumber?: boolean;
  showSender?: boolean;
  reportable?: boolean;
  readOnly?: boolean;
  readOnlyNote?: string;
  placeholder?: string;
  initialMessage?: string;
}>(), {
  placeholder: 'Tulis pesan',
  readOnlyNote: 'Kamu hanya dapat membaca percakapan ini.',
  showSender: false
});
defineEmits<{ (e: 'report'): void }>();

const { chatMessages, loadRoomMessages, sendChatMessage, pinCommunityMessage, closeRoomSubscription } = useTemuFeatures();
const draft = ref(props.initialMessage || '');
const error = ref('');
const loadError = ref('');
const isLoading = ref(false);
const isSending = ref(false);
const messageList = ref<HTMLElement | null>(null);
const revealed = reactive<Record<string, boolean>>({});

const pinnedMessage = computed(() => [...chatMessages.value].reverse().find((message) => message.is_pinned));

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'TU';
}
function isMine(message: ChatMessage) {
  return message.sender_id === props.user.id;
}
function senderName(message: ChatMessage) {
  if (isMine(message)) return props.user.nama_toko_profesi || props.user.nama_tampilan || 'Kamu';
  const profile = props.profiles.find((item) => item.id === message.sender_id);
  if (profile?.nama_toko_profesi && profile.nama_tampilan) return `${profile.nama_toko_profesi} (${profile.nama_tampilan})`;
  return profile?.nama_toko_profesi || profile?.nama_tampilan || props.fallbackName || 'Pengguna TemuUsaha';
}
function maskNumber(value: string) {
  const digits = value.replace(/\D/g, '').replace(/^62/, '0');
  return digits.length > 8 ? `${digits.slice(0, 4)}-****-${digits.slice(-4)}` : '****';
}
function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}
function dayKey(value: string) {
  return new Date(value).toDateString();
}
function showDay(index: number) {
  return index === 0 || dayKey(chatMessages.value[index - 1].created_at) !== dayKey(chatMessages.value[index].created_at);
}
function dayLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Hari ini';
  if (date.toDateString() === yesterday.toDateString()) return 'Kemarin';
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

async function load() {
  isLoading.value = true;
  loadError.value = '';
  try {
    await loadRoomMessages(props.room.id);
  } catch (cause) {
    loadError.value = mapSafeErrorMessage(cause, 'Pesan gagal dimuat.');
  } finally {
    isLoading.value = false;
  }
}

async function submitMessage() {
  error.value = '';
  isSending.value = true;
  try {
    await sendChatMessage(props.user, props.room, draft.value);
    draft.value = '';
  } catch (cause) {
    error.value = mapSafeErrorMessage(cause, 'Pesan gagal dikirim.');
  } finally {
    isSending.value = false;
  }
}

async function shareContact() {
  error.value = '';
  isSending.value = true;
  try {
    await sendChatMessage(props.user, props.room, '', true);
    showToast('Nomor WhatsApp dibagikan ke ruang chat.', 'success');
  } catch (cause) {
    error.value = mapSafeErrorMessage(cause, 'Nomor gagal dibagikan.');
  } finally {
    isSending.value = false;
  }
}

async function togglePin(message: ChatMessage) {
  error.value = '';
  try {
    await pinCommunityMessage(props.room, message.id, !message.is_pinned);
  } catch (cause) {
    error.value = mapSafeErrorMessage(cause, 'Sematan pesan gagal diperbarui.');
  }
}

watch(chatMessages, async () => {
  await nextTick();
  if (messageList.value) messageList.value.scrollTop = messageList.value.scrollHeight;
}, { deep: true });
watch(() => props.room.id, () => { draft.value = ''; void load(); });
watch(() => props.initialMessage, (message) => { if (!draft.value.trim()) draft.value = message || ''; });

onMounted(load);
onUnmounted(closeRoomSubscription);
</script>
