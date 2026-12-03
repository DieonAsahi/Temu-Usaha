import { computed, ref } from 'vue';
import {
  CashbookEntry,
  CashbookEntryType,
  ChatMessage,
  ChatRoom,
  CommunityGroup,
  CommunityGroupBuy,
  CommunityGroupBuyItem,
  CommunityMember,
  CommunityMemberStatus,
  UserProfile
} from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { mapSafeErrorMessage } from '../lib/safeError';
import { useCatalogSignals } from './useCatalogSignals';

const groups = ref<CommunityGroup[]>([]);
const members = ref<CommunityMember[]>([]);
const groupBuys = ref<CommunityGroupBuy[]>([]);
const groupBuyItems = ref<CommunityGroupBuyItem[]>([]);
const cashbookEntries = ref<CashbookEntry[]>([]);
const chatMessages = ref<ChatMessage[]>([]);
const directRooms = ref<ChatRoom[]>([]);
const pendingCashbookDraft = ref<{
  entry_type: CashbookEntryType;
  title: string;
  amount: number;
  units_produced: number;
  entry_date: string;
} | null>(null);
let activeRoomId = '';
let realtimeChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;

function finiteNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function useTemuFeatures() {
  const { recordCatalogSignal } = useCatalogSignals();
  const myGroups = (userId?: string) => groups.value.filter((group) =>
    group.leader_id === userId || members.value.some((member) =>
      member.community_id === group.id && member.user_id === userId && member.status === 'approved'
    )
  );
  const myPendingGroups = (userId?: string) => groups.value.filter((group) =>
    members.value.some((member) => member.community_id === group.id && member.user_id === userId && member.status === 'pending')
  );
  const cashbookSummary = computed(() => {
    const income = cashbookEntries.value.filter((entry) => entry.entry_type === 'pemasukan')
      .reduce((total, entry) => total + finiteNumber(entry.amount), 0);
    const expenses = cashbookEntries.value.filter((entry) => entry.entry_type === 'pengeluaran')
      .reduce((total, entry) => total + finiteNumber(entry.amount), 0);
    const units = cashbookEntries.value.filter((entry) => entry.entry_type === 'pengeluaran')
      .reduce((total, entry) => total + finiteNumber(entry.units_produced), 0);
    return {
      income,
      expenses,
      net: income - expenses,
      units,
      hppPerUnit: units > 0 ? expenses / units : 0
    };
  });

  async function loadCashbook(user: UserProfile) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk buku kas.');
    const { data, error } = await supabase.from('cashbook_entries').select('*')
      .eq('user_id', user.id).order('entry_date', { ascending: false });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Buku kas belum dapat dimuat.'));
    cashbookEntries.value = (data || []).map((entry) => ({
      ...entry,
      amount: finiteNumber(entry.amount),
      units_produced: finiteNumber(entry.units_produced)
    }));
    return cashbookEntries.value;
  }

  async function addCashbookEntry(user: UserProfile, payload: {
    entry_type: CashbookEntryType; title: string; amount: number; units_produced: number; entry_date: string;
  }) {
    const amount = Number(payload.amount);
    const units = Number(payload.units_produced);
    if (!payload.title.trim() || !Number.isFinite(amount) || amount < 0 || !Number.isFinite(units) || units < 0) {
      throw new Error('Isi nama transaksi, nominal, dan jumlah unit dengan nilai yang valid.');
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk buku kas.');
    const { data, error } = await supabase.from('cashbook_entries').insert({
      user_id: user.id,
      entry_type: payload.entry_type,
      title: payload.title.trim(),
      amount,
      units_produced: units,
      entry_date: payload.entry_date || new Date().toISOString().slice(0, 10)
    }).select('*').single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Catatan buku kas belum dapat disimpan.'));
    cashbookEntries.value.unshift(data);
    if (payload.entry_type === 'pengeluaran') {
      void recordCatalogSignal({
        signal_type: 'purchase',
        keyword: payload.title.trim(),
        category: 'Bahan Baku Usaha'
      });
    }
  }

  async function deleteCashbookEntry(user: UserProfile, entryId: string) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk buku kas.');
    const { error } = await supabase.from('cashbook_entries').delete().eq('user_id', user.id).eq('id', entryId);
    if (error) throw new Error(mapSafeErrorMessage(error, 'Catatan buku kas belum dapat dihapus.'));
    cashbookEntries.value = cashbookEntries.value.filter((entry) => entry.id !== entryId);
  }

  async function updateCashbookEntry(user: UserProfile, entryId: string, payload: {
    entry_type: CashbookEntryType; title: string; amount: number; units_produced: number; entry_date: string;
  }) {
    const amount = Number(payload.amount);
    const units = Number(payload.units_produced);
    if (!payload.title.trim() || !Number.isFinite(amount) || amount < 0 || !Number.isFinite(units) || units < 0) {
      throw new Error('Isi nama transaksi, nominal, dan jumlah unit dengan nilai yang valid.');
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Buku kas belum siap. Silakan coba lagi nanti.');
    const { data, error } = await supabase.from('cashbook_entries').update({
      entry_type: payload.entry_type, title: payload.title.trim(), amount,
      units_produced: units, entry_date: payload.entry_date
    }).eq('id', entryId).eq('user_id', user.id).select('*').single();
    if (error) throw new Error('Perubahan catatan belum dapat disimpan. Silakan coba lagi.');
    const index = cashbookEntries.value.findIndex((entry) => entry.id === entryId);
    if (index !== -1) cashbookEntries.value[index] = { ...data, amount: finiteNumber(data.amount), units_produced: finiteNumber(data.units_produced) };
  }

  async function loadCommunities(user?: UserProfile) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const groupResult = await supabase.from('community_groups').select('*').order('created_at', { ascending: false });
    if (groupResult.error) throw new Error(mapSafeErrorMessage(groupResult.error, 'Komunitas belum dapat dimuat.'));
    groups.value = groupResult.data || [];
    if (!user) {
      members.value = [];
      groupBuys.value = [];
      groupBuyItems.value = [];
      return;
    }
    const memberResult = await supabase.from('community_members').select('*');
    if (memberResult.error) throw new Error(mapSafeErrorMessage(memberResult.error, 'Anggota komunitas belum dapat dimuat.'));
    members.value = (memberResult.data || []).map((member) => ({
      ...member,
      user_name: member.user_id === user?.id ? user.nama_tampilan : undefined
    }));
    const visibleCommunityIds = groups.value.filter((group) =>
      group.leader_id === user?.id || members.value.some((member) =>
        member.community_id === group.id && member.user_id === user?.id && member.status === 'approved'
      )
    ).map((group) => group.id);
    if (!visibleCommunityIds.length) {
      groupBuys.value = [];
      groupBuyItems.value = [];
      return;
    }
    const [buyResult, itemResult] = await Promise.all([
      supabase.from('community_group_buys').select('*').in('community_id', visibleCommunityIds),
      supabase.from('community_group_buy_items').select('*')
    ]);
    if (buyResult.error) throw new Error(mapSafeErrorMessage(buyResult.error, 'Rencana pembelian belum dapat dimuat.'));
    if (itemResult.error) throw new Error(mapSafeErrorMessage(itemResult.error, 'Alokasi pembelian belum dapat dimuat.'));
    groupBuys.value = (buyResult.data || []).map((buy) => ({
      ...buy,
      unit_price: finiteNumber(buy.unit_price),
      available_stock: buy.available_stock === null ? null : finiteNumber(buy.available_stock)
    }));
    groupBuyItems.value = (itemResult.data || []).map((item) => ({
      ...item,
      quantity: finiteNumber(item.quantity),
      user_name: item.user_id === user?.id ? user.nama_tampilan : undefined
    }));
  }

  async function createCommunity(user: UserProfile, name: string, description: string) {
    if (!name.trim()) throw new Error('Nama komunitas wajib diisi.');
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const { error } = await supabase.from('community_groups').insert({
      name: name.trim(), description: description.trim(), leader_id: user.id
    });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Komunitas belum dapat dibuat.'));
    await loadCommunities(user);
  }

  async function requestCommunityMembership(user: UserProfile, communityId: string, invited = false) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const existing = members.value.find((member) => member.community_id === communityId && member.user_id === user.id);
    const result = existing?.status === 'invited'
      ? await supabase.from('community_members').update({ status: 'approved' }).eq('id', existing.id)
      : await supabase.from('community_members').upsert({
          community_id: communityId, user_id: user.id, status: 'pending'
        }, { onConflict: 'community_id,user_id' });
    if (result.error) throw new Error(mapSafeErrorMessage(result.error, 'Permintaan keanggotaan belum dapat disimpan.'));
    await loadCommunities(user);
  }

  async function inviteCommunityMember(leader: UserProfile, communityId: string, userId: string) {
    if (!userId || userId === leader.id) throw new Error('Pilih UMKM lain untuk diundang.');
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const result = await supabase.from('community_members').upsert({
      community_id: communityId, user_id: userId, status: 'invited'
    }, { onConflict: 'community_id,user_id' });
    if (result.error) throw new Error(mapSafeErrorMessage(result.error, 'Undangan anggota belum dapat dikirim.'));
    await loadCommunities(leader);
  }

  async function reviewCommunityMember(leader: UserProfile, memberId: string, status: Extract<CommunityMemberStatus, 'approved' | 'rejected'>) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const { error } = await supabase.from('community_members').update({ status }).eq('id', memberId);
    if (error) throw new Error(mapSafeErrorMessage(error, 'Status anggota belum dapat diperbarui.'));
    await loadCommunities(leader);
  }

  async function createGroupBuy(user: UserProfile, communityId: string, payload: {
    title: string; product_name: string; unit: string; unit_price: number;
    listing_id?: string; product_id?: string; seller_id?: string; available_stock?: number;
  }) {
    if (!payload.title.trim() || !payload.product_name.trim() || !Number.isFinite(payload.unit_price) || payload.unit_price < 0) {
      throw new Error('Periksa nama rencana, bahan, dan harga satuan.');
    }
    const sourceCount = Number(Boolean(payload.listing_id)) + Number(Boolean(payload.product_id));
    if (sourceCount > 1 || (sourceCount === 1 && (
      !payload.seller_id || !Number.isFinite(payload.available_stock) || Number(payload.available_stock) < 0
    ))) {
      throw new Error('Sumber barang dan stok yang dibagikan tidak valid.');
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk rencana pembelian.');
    const { error } = await supabase.from('community_group_buys').insert({
      community_id: communityId, title: payload.title.trim(), product_name: payload.product_name.trim(),
      unit: payload.unit.trim() || 'kg', unit_price: payload.unit_price, created_by: user.id,
      listing_id: payload.listing_id || null, product_id: payload.product_id || null,
      seller_id: payload.seller_id || null, available_stock: payload.available_stock ?? null
    });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Rencana pembelian belum dapat dibuat.'));
    await loadCommunities(user);
  }

  async function setGroupBuyQuantity(user: UserProfile, groupBuy: CommunityGroupBuy, quantity: number) {
    if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Jumlah patungan harus lebih dari nol.');
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk alokasi pembelian.');
    const { error } = await supabase.from('community_group_buy_items').upsert({
      group_buy_id: groupBuy.id, user_id: user.id, quantity
    }, { onConflict: 'group_buy_id,user_id' });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Alokasi belum dapat disimpan.'));
    void recordCatalogSignal({
      signal_type: 'purchase',
      item_id: groupBuy.product_id || groupBuy.listing_id || null,
      keyword: groupBuy.product_name || groupBuy.title,
      category: 'Bahan Baku Usaha'
    });
    await loadCommunities(user);
  }

  async function finalizeGroupBuy(user: UserProfile, groupBuy: CommunityGroupBuy) {
    const community = groups.value.find((item) => item.id === groupBuy.community_id);
    if (!community || community.leader_id !== user.id) {
      throw new Error('Hanya ketua komunitas yang dapat mengunci pesanan.');
    }
    const allocated = groupBuyItems.value
      .filter((item) => item.group_buy_id === groupBuy.id)
      .reduce((sum, item) => sum + finiteNumber(item.quantity), 0);
    if (allocated <= 0) throw new Error('Tambahkan minimal satu pengajuan sebelum mengunci pesanan.');
    if (groupBuy.available_stock !== null && groupBuy.available_stock !== undefined
      && allocated > finiteNumber(groupBuy.available_stock)) {
      throw new Error('Total pengajuan melebihi stok penjual.');
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan pesanan komunitas belum siap. Silakan coba lagi.');
    const { error } = await supabase.rpc('finalize_community_group_buy', { p_group_buy_id: groupBuy.id });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Pesanan belum dapat dikunci.'));
    void recordCatalogSignal({
      signal_type: 'purchase',
      item_id: groupBuy.product_id || groupBuy.listing_id || null,
      keyword: groupBuy.product_name || groupBuy.title,
      category: 'Bahan Baku Usaha'
    });
    await loadCommunities(user);
  }

  async function openDirectRoom(actor: UserProfile, otherUserId: string, context: {
    listingId?: string; productId?: string;
  }): Promise<ChatRoom> {
    if (otherUserId === actor.id) throw new Error('Anda tidak dapat membuka chat dengan akun sendiri.');
    const [one, two] = [actor.id, otherUserId].sort();
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat.');
    let query = supabase.from('chat_rooms').select('*').eq('type', 'direct')
      .eq('participant_one_id', one).eq('participant_two_id', two);
    query = context.listingId ? query.eq('listing_id', context.listingId).is('product_id', null)
      : query.eq('product_id', context.productId).is('listing_id', null);
    const { data: existing, error: findError } = await query.maybeSingle();
    if (findError) throw new Error(mapSafeErrorMessage(findError, 'Ruang chat belum dapat diakses.'));
    if (existing) return existing as ChatRoom;
    const { data, error } = await supabase.from('chat_rooms').insert({
      type: 'direct', participant_one_id: one, participant_two_id: two,
      listing_id: context.listingId || null, product_id: context.productId || null
    }).select('*').single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Ruang chat belum dapat dibuat.'));
    return data as ChatRoom;
  }

  async function loadMyDirectRooms(actor: UserProfile) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat.');
    const { data, error } = await supabase.from('chat_rooms').select('*').eq('type', 'direct')
      .or(`participant_one_id.eq.${actor.id},participant_two_id.eq.${actor.id}`)
      .order('created_at', { ascending: false });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Daftar chat belum dapat dimuat.'));
    directRooms.value = (data || []) as ChatRoom[];
    return directRooms.value;
  }

  async function loadRoomMessages(roomId: string) {
    activeRoomId = roomId;
    chatMessages.value = [];
    if (realtimeChannel && supabase) void supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat.');
    const { data, error } = await supabase.from('chat_messages').select('*')
      .eq('room_id', roomId).order('created_at', { ascending: true });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Pesan belum dapat dimuat.'));
    chatMessages.value = data || [];
    realtimeChannel = supabase.channel(`chat-room-${roomId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room_id=eq.${roomId}`
      }, (payload) => {
        const message = payload.new as ChatMessage;
        if (activeRoomId === roomId && !chatMessages.value.some((item) => item.id === message.id)) {
          chatMessages.value.push(message);
        }
      }).on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'chat_messages', filter: `room_id=eq.${roomId}`
      }, (payload) => {
        const message = payload.new as ChatMessage;
        const index = chatMessages.value.findIndex((item) => item.id === message.id);
        if (activeRoomId === roomId && index !== -1) chatMessages.value[index] = message;
      }).subscribe();
  }

  async function sendChatMessage(user: UserProfile, room: ChatRoom, message: string, shareNumber = false) {
    const text = message.trim();
    if (!text && !shareNumber) throw new Error('Tulis pesan sebelum mengirim.');
    const payload = {
      room_id: room.id, sender_id: user.id, message: text,
      shared_wa_number: shareNumber ? user.no_wa : null
    };
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat.');
    const { data, error } = await supabase.from('chat_messages').insert(payload).select('*').single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Pesan belum dapat dikirim.'));
    if (!chatMessages.value.some((item) => item.id === data.id)) chatMessages.value.push(data);
  }

  async function pinCommunityMessage(room: ChatRoom, messageId: string, pinned: boolean) {
    if (room.type !== 'community') throw new Error('Sematan hanya tersedia pada chat komunitas.');
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk sematan pesan.');
    const { error } = await supabase.rpc('pin_community_message', {
      p_message_id: messageId,
      p_is_pinned: pinned
    });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Sematan pesan belum dapat diperbarui.'));
    chatMessages.value = chatMessages.value.map((message) => ({
      ...message,
      is_pinned: message.id === messageId ? pinned : false
    }));
  }

  function subscribeCommunityOrderUpdates(onChange: () => void) {
    if (!isSupabaseConfigured || !supabase) return () => undefined;
    const channel = supabase.channel(`community-orders-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_group_buys' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_group_buy_items' }, onChange)
      .subscribe();
    return () => { void supabase?.removeChannel(channel); };
  }

  async function openCommunityRoom(communityId: string, user: UserProfile): Promise<ChatRoom> {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat komunitas.');
    const { data, error } = await supabase.from('chat_rooms').select('*')
      .eq('type', 'community').eq('community_id', communityId).single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Ruang komunitas belum dapat dibuka.'));
    if (!members.value.some((member) => member.community_id === communityId && member.user_id === user.id && member.status === 'approved')) {
      throw new Error('Chat hanya tersedia bagi anggota komunitas yang disetujui.');
    }
    return data as ChatRoom;
  }

  function closeRoomSubscription() {
    if (realtimeChannel && supabase) void supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
    activeRoomId = '';
  }

  function setPendingCashbookDraft(draft: {
    entry_type: CashbookEntryType;
    title: string;
    amount: number;
    units_produced: number;
    entry_date: string;
  }) {
    pendingCashbookDraft.value = draft;
  }

  function consumePendingCashbookDraft() {
    const draft = pendingCashbookDraft.value;
    pendingCashbookDraft.value = null;
    return draft;
  }

  return {
    groups, members, groupBuys, groupBuyItems, cashbookEntries, chatMessages, directRooms,
    pendingCashbookDraft, setPendingCashbookDraft, consumePendingCashbookDraft,
    myGroups, myPendingGroups, cashbookSummary, loadCashbook, addCashbookEntry,
    deleteCashbookEntry, updateCashbookEntry, loadCommunities, createCommunity, requestCommunityMembership,
    inviteCommunityMember, reviewCommunityMember, createGroupBuy, setGroupBuyQuantity,
    finalizeGroupBuy, openDirectRoom, loadMyDirectRooms, openCommunityRoom, loadRoomMessages,
    sendChatMessage, pinCommunityMessage, subscribeCommunityOrderUpdates, closeRoomSubscription
  };
}
