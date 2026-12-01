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

const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
const groups = ref<CommunityGroup[]>([]);
const members = ref<CommunityMember[]>([]);
const groupBuys = ref<CommunityGroupBuy[]>([]);
const groupBuyItems = ref<CommunityGroupBuyItem[]>([]);
const cashbookEntries = ref<CashbookEntry[]>([]);
const chatMessages = ref<ChatMessage[]>([]);
const directRooms = ref<ChatRoom[]>([]);
let activeRoomId = '';
let realtimeChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;

function storageRead<T>(key: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback;
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) as T : fallback;
}

function storageWrite<T>(key: string, value: T) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

function demoKey(name: string, userId?: string) {
  return `temuusaha:${name}:${userId || 'public'}`;
}

function createId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function finiteNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function useTemuFeatures() {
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
    if (demoMode) {
      cashbookEntries.value = storageRead(demoKey('cashbook', user.id), []);
      return cashbookEntries.value;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk buku kas.');
    const { data, error } = await supabase.from('cashbook_entries').select('*')
      .eq('user_id', user.id).order('entry_date', { ascending: false });
    if (error) throw new Error(error.message);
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
    const entry: CashbookEntry = {
      id: createId(),
      user_id: user.id,
      entry_type: payload.entry_type,
      title: payload.title.trim(),
      amount,
      units_produced: units,
      entry_date: payload.entry_date || new Date().toISOString().slice(0, 10)
    };
    if (demoMode) {
      cashbookEntries.value.unshift(entry);
      storageWrite(demoKey('cashbook', user.id), cashbookEntries.value);
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk buku kas.');
    const { data, error } = await supabase.from('cashbook_entries').insert({
      user_id: user.id,
      entry_type: entry.entry_type,
      title: entry.title,
      amount: entry.amount,
      units_produced: entry.units_produced,
      entry_date: entry.entry_date
    }).select('*').single();
    if (error) throw new Error(error.message);
    cashbookEntries.value.unshift(data);
  }

  async function deleteCashbookEntry(user: UserProfile, entryId: string) {
    if (demoMode) {
      cashbookEntries.value = cashbookEntries.value.filter((entry) => entry.id !== entryId);
      storageWrite(demoKey('cashbook', user.id), cashbookEntries.value);
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk buku kas.');
    const { error } = await supabase.from('cashbook_entries').delete().eq('user_id', user.id).eq('id', entryId);
    if (error) throw new Error(error.message);
    cashbookEntries.value = cashbookEntries.value.filter((entry) => entry.id !== entryId);
  }

  async function loadCommunities(user?: UserProfile) {
    if (demoMode) {
      groups.value = storageRead(demoKey('communities'), []);
      members.value = storageRead(demoKey('community-members'), []);
      groupBuys.value = storageRead(demoKey('group-buys'), []);
      groupBuyItems.value = storageRead(demoKey('group-buy-items'), []);
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const groupResult = await supabase.from('community_groups').select('*').order('created_at', { ascending: false });
    if (groupResult.error) throw new Error(groupResult.error.message);
    groups.value = groupResult.data || [];
    if (!user) {
      members.value = [];
      groupBuys.value = [];
      groupBuyItems.value = [];
      return;
    }
    const memberResult = await supabase.from('community_members').select('*');
    if (memberResult.error) throw new Error(memberResult.error.message);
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
    if (buyResult.error) throw new Error(buyResult.error.message);
    if (itemResult.error) throw new Error(itemResult.error.message);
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

  function persistDemoCommunities() {
    storageWrite(demoKey('communities'), groups.value);
    storageWrite(demoKey('community-members'), members.value);
    storageWrite(demoKey('group-buys'), groupBuys.value);
    storageWrite(demoKey('group-buy-items'), groupBuyItems.value);
  }

  async function createCommunity(user: UserProfile, name: string, description: string) {
    if (!name.trim()) throw new Error('Nama komunitas wajib diisi.');
    if (demoMode) {
      const group: CommunityGroup = {
        id: crypto.randomUUID(), name: name.trim(), description: description.trim(),
        leader_id: user.id, created_at: new Date().toISOString()
      };
      groups.value.unshift(group);
      members.value.push({
        id: crypto.randomUUID(), community_id: group.id, user_id: user.id,
        user_name: user.nama_tampilan, status: 'approved', created_at: group.created_at
      });
      persistDemoCommunities();
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const { error } = await supabase.from('community_groups').insert({
      name: name.trim(), description: description.trim(), leader_id: user.id
    });
    if (error) throw new Error(error.message);
    await loadCommunities(user);
  }

  async function requestCommunityMembership(user: UserProfile, communityId: string, invited = false) {
    if (demoMode) {
      const found = members.value.find((member) => member.community_id === communityId && member.user_id === user.id);
      if (found) {
        found.status = invited && found.status === 'invited' ? 'approved' : 'pending';
      } else {
        members.value.push({
          id: crypto.randomUUID(), community_id: communityId, user_id: user.id,
          user_name: user.nama_tampilan, status: invited ? 'approved' : 'pending',
          created_at: new Date().toISOString()
        });
      }
      persistDemoCommunities();
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const existing = members.value.find((member) => member.community_id === communityId && member.user_id === user.id);
    const result = existing?.status === 'invited'
      ? await supabase.from('community_members').update({ status: 'approved' }).eq('id', existing.id)
      : await supabase.from('community_members').upsert({
          community_id: communityId, user_id: user.id, status: 'pending'
        }, { onConflict: 'community_id,user_id' });
    if (result.error) throw new Error(result.error.message);
    await loadCommunities(user);
  }

  async function inviteCommunityMember(leader: UserProfile, communityId: string, userId: string) {
    if (!userId || userId === leader.id) throw new Error('Pilih UMKM lain untuk diundang.');
    if (demoMode) {
      const found = members.value.find((member) => member.community_id === communityId && member.user_id === userId);
      if (found) found.status = 'invited';
      else members.value.push({
        id: crypto.randomUUID(), community_id: communityId, user_id: userId,
        status: 'invited', created_at: new Date().toISOString()
      });
      persistDemoCommunities();
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const result = await supabase.from('community_members').upsert({
      community_id: communityId, user_id: userId, status: 'invited'
    }, { onConflict: 'community_id,user_id' });
    if (result.error) throw new Error(result.error.message);
    await loadCommunities(leader);
  }

  async function reviewCommunityMember(leader: UserProfile, memberId: string, status: Extract<CommunityMemberStatus, 'approved' | 'rejected'>) {
    if (demoMode) {
      const member = members.value.find((item) => item.id === memberId);
      if (!member) throw new Error('Permintaan anggota tidak ditemukan.');
      member.status = status;
      persistDemoCommunities();
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const { error } = await supabase.from('community_members').update({ status }).eq('id', memberId);
    if (error) throw new Error(error.message);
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
    if (demoMode) {
      groupBuys.value.unshift({
        id: crypto.randomUUID(), community_id: communityId, title: payload.title.trim(),
        product_name: payload.product_name.trim(), unit: payload.unit.trim() || 'kg',
        unit_price: payload.unit_price, listing_id: payload.listing_id || null,
        product_id: payload.product_id || null, seller_id: payload.seller_id || null,
        available_stock: payload.available_stock ?? null, is_finalized: false,
        created_by: user.id, created_at: new Date().toISOString()
      });
      persistDemoCommunities();
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk rencana pembelian.');
    const { error } = await supabase.from('community_group_buys').insert({
      community_id: communityId, title: payload.title.trim(), product_name: payload.product_name.trim(),
      unit: payload.unit.trim() || 'kg', unit_price: payload.unit_price, created_by: user.id,
      listing_id: payload.listing_id || null, product_id: payload.product_id || null,
      seller_id: payload.seller_id || null, available_stock: payload.available_stock ?? null
    });
    if (error) throw new Error(error.message);
    await loadCommunities(user);
  }

  async function setGroupBuyQuantity(user: UserProfile, groupBuy: CommunityGroupBuy, quantity: number) {
    if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Jumlah patungan harus lebih dari nol.');
    if (demoMode) {
      if (groupBuy.is_finalized) throw new Error('Pesanan sudah difiks dan tidak menerima perubahan alokasi.');
      const found = groupBuyItems.value.find((item) => item.group_buy_id === groupBuy.id && item.user_id === user.id);
      const reservedByOthers = groupBuyItems.value
        .filter((item) => item.group_buy_id === groupBuy.id && item.user_id !== user.id)
        .reduce((sum, item) => sum + finiteNumber(item.quantity), 0);
      if (groupBuy.available_stock !== null && groupBuy.available_stock !== undefined
        && reservedByOthers + quantity > finiteNumber(groupBuy.available_stock)) {
        throw new Error('Jumlah pengajuan melebihi sisa stok penjual.');
      }
      if (found) found.quantity = quantity;
      else groupBuyItems.value.push({
        id: crypto.randomUUID(), group_buy_id: groupBuy.id, user_id: user.id,
        user_name: user.nama_tampilan, quantity, created_at: new Date().toISOString()
      });
      persistDemoCommunities();
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk alokasi pembelian.');
    const { error } = await supabase.from('community_group_buy_items').upsert({
      group_buy_id: groupBuy.id, user_id: user.id, quantity
    }, { onConflict: 'group_buy_id,user_id' });
    if (error) throw new Error(error.message);
    await loadCommunities(user);
  }

  async function finalizeGroupBuy(user: UserProfile, groupBuy: CommunityGroupBuy) {
    const community = groups.value.find((item) => item.id === groupBuy.community_id);
    if (!community || community.leader_id !== user.id) {
      throw new Error('Hanya ketua komunitas yang dapat memfiks pesanan.');
    }
    const allocated = groupBuyItems.value
      .filter((item) => item.group_buy_id === groupBuy.id)
      .reduce((sum, item) => sum + finiteNumber(item.quantity), 0);
    if (allocated <= 0) throw new Error('Tambahkan minimal satu pengajuan sebelum memfiks pesanan.');
    if (groupBuy.available_stock !== null && groupBuy.available_stock !== undefined
      && allocated > finiteNumber(groupBuy.available_stock)) {
      throw new Error('Total pengajuan melebihi stok penjual.');
    }
    if (demoMode) {
      groupBuy.is_finalized = true;
      persistDemoCommunities();
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk fiksasi pesanan.');
    const { error } = await supabase.rpc('finalize_community_group_buy', { p_group_buy_id: groupBuy.id });
    if (error) throw new Error(error.message);
    await loadCommunities(user);
  }

  async function openDirectRoom(actor: UserProfile, otherUserId: string, context: {
    listingId?: string; productId?: string;
  }): Promise<ChatRoom> {
    if (otherUserId === actor.id) throw new Error('Anda tidak dapat membuka chat dengan akun sendiri.');
    const [one, two] = [actor.id, otherUserId].sort();
    if (demoMode) {
      const roomKey = demoKey('chat-rooms');
      const rooms = storageRead<ChatRoom[]>(roomKey, []);
      let room = rooms.find((item) => item.type === 'direct' && item.participant_one_id === one
        && item.participant_two_id === two && item.listing_id === (context.listingId || null)
        && item.product_id === (context.productId || null));
      if (!room) {
        room = {
          id: crypto.randomUUID(), type: 'direct', participant_one_id: one, participant_two_id: two,
          listing_id: context.listingId || null, product_id: context.productId || null,
          created_at: new Date().toISOString()
        };
        rooms.push(room);
        storageWrite(roomKey, rooms);
      }
      return room;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat.');
    let query = supabase.from('chat_rooms').select('*').eq('type', 'direct')
      .eq('participant_one_id', one).eq('participant_two_id', two);
    query = context.listingId ? query.eq('listing_id', context.listingId).is('product_id', null)
      : query.eq('product_id', context.productId).is('listing_id', null);
    const { data: existing, error: findError } = await query.maybeSingle();
    if (findError) throw new Error(findError.message);
    if (existing) return existing as ChatRoom;
    const { data, error } = await supabase.from('chat_rooms').insert({
      type: 'direct', participant_one_id: one, participant_two_id: two,
      listing_id: context.listingId || null, product_id: context.productId || null
    }).select('*').single();
    if (error) throw new Error(error.message);
    return data as ChatRoom;
  }

  async function loadMyDirectRooms(actor: UserProfile) {
    if (demoMode) {
      directRooms.value = storageRead<ChatRoom[]>(demoKey('chat-rooms'), [])
        .filter((room) => room.type === 'direct'
          && (room.participant_one_id === actor.id || room.participant_two_id === actor.id))
        .sort((left, right) => right.created_at.localeCompare(left.created_at));
      return directRooms.value;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat.');
    const { data, error } = await supabase.from('chat_rooms').select('*').eq('type', 'direct')
      .or(`participant_one_id.eq.${actor.id},participant_two_id.eq.${actor.id}`)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    directRooms.value = (data || []) as ChatRoom[];
    return directRooms.value;
  }

  async function loadRoomMessages(roomId: string) {
    activeRoomId = roomId;
    chatMessages.value = [];
    if (realtimeChannel && supabase) void supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
    if (demoMode) {
      chatMessages.value = storageRead(demoKey(`messages:${roomId}`), []);
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat.');
    const { data, error } = await supabase.from('chat_messages').select('*')
      .eq('room_id', roomId).order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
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
    if (demoMode) {
      const key = demoKey(`messages:${room.id}`);
      const current = storageRead<ChatMessage[]>(key, []);
      const outgoing: ChatMessage = { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() };
      current.push(outgoing);
      storageWrite(key, current);
      chatMessages.value.push(outgoing);
      if (room.type === 'direct' && !shareNumber && text) {
        const otherUserId = room.participant_one_id === user.id ? room.participant_two_id : room.participant_one_id;
        const reply: ChatMessage = {
          id: crypto.randomUUID(), room_id: room.id, sender_id: otherUserId || 'demo-seller',
          message: 'Terima kasih sudah menghubungi. Saya akan segera membantu menjawab pertanyaan Anda.',
          created_at: new Date(Date.now() + 350).toISOString()
        };
        window.setTimeout(() => {
          if (activeRoomId !== room.id) return;
          const updated = storageRead<ChatMessage[]>(key, []);
          updated.push(reply);
          storageWrite(key, updated);
          chatMessages.value.push(reply);
        }, 350);
      }
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat.');
    const { data, error } = await supabase.from('chat_messages').insert(payload).select('*').single();
    if (error) throw new Error(error.message);
    if (!chatMessages.value.some((item) => item.id === data.id)) chatMessages.value.push(data);
  }

  async function pinCommunityMessage(room: ChatRoom, messageId: string, pinned: boolean) {
    if (room.type !== 'community') throw new Error('Sematan hanya tersedia pada chat komunitas.');
    if (demoMode) {
      const key = demoKey(`messages:${room.id}`);
      const saved = storageRead<ChatMessage[]>(key, []).map((message) => ({
        ...message,
        is_pinned: message.id === messageId ? pinned : false
      }));
      storageWrite(key, saved);
      chatMessages.value = saved;
      return;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk sematan pesan.');
    const { error } = await supabase.rpc('pin_community_message', {
      p_message_id: messageId,
      p_is_pinned: pinned
    });
    if (error) throw new Error(error.message);
    chatMessages.value = chatMessages.value.map((message) => ({
      ...message,
      is_pinned: message.id === messageId ? pinned : false
    }));
  }

  function subscribeCommunityOrderUpdates(onChange: () => void) {
    if (demoMode || !isSupabaseConfigured || !supabase) return () => undefined;
    const channel = supabase.channel(`community-orders-${createId()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_group_buys' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_group_buy_items' }, onChange)
      .subscribe();
    return () => { void supabase?.removeChannel(channel); };
  }

  async function openCommunityRoom(communityId: string, user: UserProfile): Promise<ChatRoom> {
    if (demoMode) {
      const key = demoKey('chat-rooms');
      const rooms = storageRead<ChatRoom[]>(key, []);
      let room = rooms.find((item) => item.type === 'community' && item.community_id === communityId);
      if (!room) {
        room = {
          id: crypto.randomUUID(), type: 'community', community_id: communityId,
          created_at: new Date().toISOString()
        };
        rooms.push(room);
        storageWrite(key, rooms);
      }
      return room;
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat komunitas.');
    const { data, error } = await supabase.from('chat_rooms').select('*')
      .eq('type', 'community').eq('community_id', communityId).single();
    if (error) throw new Error(error.message);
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

  return {
    groups, members, groupBuys, groupBuyItems, cashbookEntries, chatMessages, directRooms,
    myGroups, myPendingGroups, cashbookSummary, loadCashbook, addCashbookEntry,
    deleteCashbookEntry, loadCommunities, createCommunity, requestCommunityMembership,
    inviteCommunityMember, reviewCommunityMember, createGroupBuy, setGroupBuyQuantity,
    finalizeGroupBuy, openDirectRoom, loadMyDirectRooms, openCommunityRoom, loadRoomMessages,
    sendChatMessage, pinCommunityMessage, subscribeCommunityOrderUpdates, closeRoomSubscription
  };
}
