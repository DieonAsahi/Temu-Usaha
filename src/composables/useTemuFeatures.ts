import { computed, ref } from 'vue';
import {
  CashbookCostScope,
  CashbookEntry,
  CashbookEntryType,
  ChatMessage,
  ChatRoom,
  CommunityGroup,
  CommunityGroupBuy,
  CommunityGroupBuyItem,
  CommunityMember,
  CommunityMemberStatus,
  DailySalesLog,
  GroupBuyStatus,
  PricingProposal,
  PurchaseRequest,
  ShippingSplitMode,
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
const dailySalesLogs = ref<DailySalesLog[]>([]);
const pricingProposals = ref<PricingProposal[]>([]);
const chatMessages = ref<ChatMessage[]>([]);
const directRooms = ref<ChatRoom[]>([]);
const pendingCashbookDraft = ref<{
  entry_type: CashbookEntryType;
  cost_scope?: CashbookCostScope;
  qty_purchased?: number | null;
  unit_label?: string;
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
  const { refreshConfirmedPurchases, recordCatalogSignal } = useCatalogSignals();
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
    // Belanja persediaan bukan produk jadi.
    const productionEntries = cashbookEntries.value.filter(entry => entry.entry_type === 'pengeluaran' && entry.cost_scope !== 'belanja_bahan');
    const units = productionEntries.reduce((total, entry) => total + finiteNumber(entry.units_produced), 0);
    const productionExpenses = productionEntries.reduce((total, entry) => total + finiteNumber(entry.amount), 0);
    return {
      income,
      expenses,
      net: income - expenses,
      units,
      hppPerUnit: units > 0 ? productionExpenses / units : 0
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
    entry_type: CashbookEntryType;
    cost_scope?: CashbookCostScope;
    title: string;
    amount: number;
    units_produced: number;
    qty_purchased?: number | null;
    purchase_unit?: string | null;
    unit_effective_cost?: number | null;
    entry_date: string;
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
      cost_scope: payload.cost_scope || (payload.entry_type === 'pemasukan' ? 'penjualan' : 'operasional'),
      title: payload.title.trim(),
      amount,
      units_produced: units,
      qty_purchased: payload.qty_purchased ?? null,
      purchase_unit: payload.purchase_unit?.trim() || null,
      unit_effective_cost: payload.unit_effective_cost ?? null,
      entry_date: payload.entry_date || new Date().toISOString().slice(0, 10)
    }).select('*').single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Catatan buku kas belum dapat disimpan.'));
    const saved = { ...data, amount: finiteNumber(data.amount), units_produced: finiteNumber(data.units_produced) } as CashbookEntry;
    cashbookEntries.value.unshift(saved);
    if (payload.entry_type === 'pengeluaran' && payload.cost_scope === 'belanja_bahan') {
      void recordCatalogSignal({
        signal_type: 'intent',
        keyword: payload.title.trim(),
        category: 'Bahan Baku Usaha'
      });
    }
    return saved;
  }

  async function deleteCashbookEntry(user: UserProfile, entryId: string) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk buku kas.');
    const { error } = await supabase.from('cashbook_entries').delete().eq('user_id', user.id).eq('id', entryId);
    if (error) throw new Error(mapSafeErrorMessage(error, 'Catatan buku kas belum dapat dihapus.'));
    cashbookEntries.value = cashbookEntries.value.filter((entry) => entry.id !== entryId);
  }

  async function updateCashbookEntry(user: UserProfile, entryId: string, payload: {
    entry_type: CashbookEntryType; title: string; amount: number; units_produced: number; entry_date: string;
    cost_scope?: CashbookCostScope; qty_purchased?: number | null; unit_effective_cost?: number | null;
  }) {
    const amount = Number(payload.amount);
    const units = Number(payload.units_produced);
    if (!payload.title.trim() || !Number.isFinite(amount) || amount < 0 || !Number.isFinite(units) || units < 0) {
      throw new Error('Isi nama transaksi, nominal, dan jumlah unit dengan nilai yang valid.');
    }
    if (!isSupabaseConfigured || !supabase) throw new Error('Buku kas belum siap. Silakan coba lagi nanti.');
    const { data, error } = await supabase.from('cashbook_entries').update({
      entry_type: payload.entry_type, title: payload.title.trim(), amount,
      units_produced: units, entry_date: payload.entry_date,
      ...(payload.cost_scope ? { cost_scope: payload.cost_scope } : {}),
      ...(payload.qty_purchased !== undefined ? { qty_purchased: payload.qty_purchased } : {}),
      ...(payload.unit_effective_cost !== undefined ? { unit_effective_cost: payload.unit_effective_cost } : {})
    }).eq('id', entryId).eq('user_id', user.id).select('*').single();
    if (error) throw new Error('Perubahan catatan belum dapat disimpan. Silakan coba lagi.');
    const index = cashbookEntries.value.findIndex((entry) => entry.id === entryId);
    if (index !== -1) cashbookEntries.value[index] = { ...data, amount: finiteNumber(data.amount), units_produced: finiteNumber(data.units_produced) };
  }

  async function loadCommunities(user?: UserProfile) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const groupResult = await supabase
      .from('community_groups')
      .select('*')
      .eq('is_hidden', false)
      .order('created_at', { ascending: false });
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
    // RLS returns approved community plans plus supplier invitations, even outside membership.
    const [buyResult, itemResult] = await Promise.all([
      supabase.from('community_group_buys').select('*').order('created_at', { ascending: false }),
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

  async function createCommunity(user: UserProfile, name: string, description: string, requireApproval = true) {
    if (!name.trim()) throw new Error('Nama komunitas wajib diisi.');
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const { error } = await supabase.from('community_groups').insert({
      name: name.trim(),
      description: description.trim(),
      leader_id: user.id,
      require_approval: requireApproval
    });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Komunitas belum dapat dibuat.'));
    await loadCommunities(user);
  }

  async function requestCommunityMembership(user: UserProfile, communityId: string, invited = false): Promise<'approved' | 'pending'> {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const existing = members.value.find((member) => member.community_id === communityId && member.user_id === user.id);
    if (invited && existing?.status === 'invited') {
      const result = await supabase.from('community_members').update({ status: 'approved' }).eq('id', existing.id);
      if (result.error) throw new Error(mapSafeErrorMessage(result.error, 'Undangan belum dapat diterima.'));
      await loadCommunities(user);
      return 'approved';
    }
    const { data, error } = await supabase.rpc('join_community', { p_community_id: communityId });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Permintaan keanggotaan belum dapat disimpan.'));
    await loadCommunities(user);
    return data === 'approved' ? 'approved' : 'pending';
  }

  async function inviteCommunityMember(leader: UserProfile, communityId: string, userId: string) {
    if (!userId || userId === leader.id) throw new Error('Pilih UMKM lain untuk diundang.');
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const { error } = await supabase.rpc('invite_community_member', {
      p_community_id: communityId,
      p_target_user_id: userId
    });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Undangan anggota belum dapat dikirim.'));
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

  async function groupBuyRpc(user: UserProfile, name: string, params: Record<string, unknown>, fallback: string) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan komunitas belum tersedia.');
    const { error } = await supabase.rpc(name, params);
    if (error) throw new Error(mapSafeErrorMessage(error, fallback));
    await loadCommunities(user);
  }

  async function setGroupBuyQuantity(user: UserProfile, groupBuy: CommunityGroupBuy, quantity: number) {
    if (!Number.isFinite(quantity) || quantity < 0) throw new Error('Jumlah harus nol atau lebih.');
    await groupBuyRpc(user, 'set_group_buy_quantity', { p_group_buy_id: groupBuy.id, p_quantity: quantity }, 'Alokasi belum dapat disimpan.');
    if (quantity > 0 && (groupBuy.product_id || groupBuy.listing_id) && groupBuy.seller_id !== user.id) {
      void recordCatalogSignal({
        signal_type: 'intent',
        item_id: groupBuy.product_id || groupBuy.listing_id,
        keyword: groupBuy.product_name
      });
    }
  }

  async function removeGroupBuyItem(user: UserProfile, groupBuy: CommunityGroupBuy) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk alokasi pembelian.');
    const { error } = await supabase.from('community_group_buy_items').delete()
      .eq('group_buy_id', groupBuy.id).eq('user_id', user.id);
    if (error) throw new Error(mapSafeErrorMessage(error, 'Porsi belum dapat dibatalkan.'));
    await loadCommunities(user);
  }

  async function leaveCommunity(user: UserProfile, communityId: string) {
    const community = groups.value.find((item) => item.id === communityId);
    if (community?.leader_id === user.id) throw new Error('Ketua tidak dapat keluar dari komunitasnya sendiri.');
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk komunitas.');
    const { error } = await supabase.from('community_members').delete()
      .eq('community_id', communityId).eq('user_id', user.id);
    if (error) throw new Error(mapSafeErrorMessage(error, 'Belum dapat keluar dari komunitas.'));
    await loadCommunities(user);
  }

  async function finalizeGroupBuy(user: UserProfile, groupBuy: CommunityGroupBuy) {
    await groupBuyRpc(user, 'finalize_community_group_buy', { p_group_buy_id: groupBuy.id }, 'Pesanan belum dapat dikunci.');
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
    if (context.listingId || context.productId) {
      const { data: unlinked } = await supabase.from('chat_rooms').select('*').eq('type', 'direct')
        .eq('participant_one_id', one).eq('participant_two_id', two)
        .is('listing_id', null).is('product_id', null).is('purchase_request_id', null)
        .limit(1).maybeSingle();
      if (unlinked) {
        const { data: linked } = await supabase.from('chat_rooms')
          .update({ listing_id: context.listingId || null, product_id: context.productId || null })
          .eq('id', (unlinked as ChatRoom).id).select('*').single();
        if (linked) return linked as ChatRoom;
      }
    }
    const { data, error } = await supabase.from('chat_rooms').insert({
      type: 'direct', participant_one_id: one, participant_two_id: two,
      listing_id: context.listingId || null, product_id: context.productId || null
    }).select('*').single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Ruang chat belum dapat dibuat.'));
    return data as ChatRoom;
  }

  async function loadMyDirectRooms(actor: UserProfile) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase belum dikonfigurasi untuk chat.');
    const { data, error } = await supabase.from('chat_rooms').select('*').in('type', ['direct','order_negotiation'])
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
    cost_scope?: CashbookCostScope;
    qty_purchased?: number | null;
    unit_label?: string;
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

  async function respondGroupBuy(user: UserProfile, groupBuyId: string, accept: boolean) {
    await groupBuyRpc(user, 'respond_group_buy', {p_plan_id:groupBuyId,p_accept:accept}, 'Jawaban belum tersimpan.');
  }
  async function setIndividualShippingQuote(user: UserProfile, groupBuyId: string, quote: number|null) {
    await groupBuyRpc(user, 'set_individual_shipping_quote', {p_plan_id:groupBuyId,p_quote:quote}, 'Referensi ongkir belum tersimpan.');
  }
  async function updateGroupBuyShippingAndPricing(user: UserProfile, groupBuyId: string, payload: { shipping_cost: number; shipping_split_mode: ShippingSplitMode }) {
    await groupBuyRpc(user, 'set_group_buy_shipping', { p_group_buy_id: groupBuyId, p_shipping_cost: payload.shipping_cost, p_split_mode: payload.shipping_split_mode }, 'Ongkir belum dapat disimpan.');
  }
  async function updateGroupBuyOffer(user: UserProfile, groupBuyId: string, payload: { group_price: number | null; min_group_qty: number | null; negotiated_price: number | null }) {
    await groupBuyRpc(user, 'set_group_buy_offer', { p_group_buy_id: groupBuyId, p_group_price: payload.group_price, p_min_group_qty: payload.min_group_qty, p_negotiated_price: payload.negotiated_price }, 'Penawaran belum dapat disimpan.');
  }
  async function commitGroupBuyItem(user: UserProfile, groupBuy: CommunityGroupBuy, totalAmount: number, commit = true) {
    await groupBuyRpc(user, 'commit_group_buy_item', { p_group_buy_id: groupBuy.id, p_quote_revision: groupBuy.quote_revision ?? 0, p_expected_total: totalAmount, p_commit: commit }, 'Komitmen belum dapat disimpan.');
  }
  async function confirmGroupBuyReceipt(user: UserProfile, groupBuyId: string) {
    await groupBuyRpc(user, 'confirm_group_buy_receipt', { p_group_buy_id: groupBuyId }, 'Penerimaan belum dapat dikonfirmasi.');
  }
  async function updateGroupBuyStatus(user: UserProfile, groupBuyId: string, status: GroupBuyStatus) {
    if (status === 'locked') throw new Error('Gunakan Kunci Pesanan.');
    await groupBuyRpc(user, 'finish_group_buy', { p_group_buy_id: groupBuyId, p_action: status }, 'Status pesanan belum dapat diperbarui.');
  }
  async function completeGroupBuyOrder(user: UserProfile, groupBuyId: string) { await updateGroupBuyStatus(user, groupBuyId, 'completed'); void refreshConfirmedPurchases(); }
  async function reopenGroupBuyOrder(user: UserProfile, groupBuyId: string) { await updateGroupBuyStatus(user, groupBuyId, 'open'); }
  async function cancelGroupBuyOrder(user: UserProfile, groupBuyId: string) { await updateGroupBuyStatus(user, groupBuyId, 'cancelled'); }

  async function openOrderNegotiationRoom(actor: UserProfile, groupBuy: CommunityGroupBuy): Promise<ChatRoom> {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan chat belum tersedia.');
    const { data: existing, error: findError } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('type', 'order_negotiation')
      .eq('group_buy_id', groupBuy.id)
      .maybeSingle();
    if (findError) throw new Error(mapSafeErrorMessage(findError, 'Room negosiasi belum dapat diakses.'));
    if (existing) return existing as ChatRoom;
    const leader = groups.value.find(g => g.id === groupBuy.community_id)?.leader_id;
    if (![groupBuy.seller_id, groupBuy.sharer_id, groupBuy.created_by, leader].includes(actor.id)) throw new Error('Ruang negosiasi belum dibuka oleh ketua atau pemasok.');
    if (groupBuy.status === 'completed' || groupBuy.status === 'cancelled') throw new Error('Pesanan sudah berakhir.');

    const { data, error } = await supabase
      .from('chat_rooms')
      .insert({
        type: 'order_negotiation',
        community_id: groupBuy.community_id,
        group_buy_id: groupBuy.id,
        sharer_id: groupBuy.sharer_id || groupBuy.created_by,
        is_archived: false
      })
      .select('*')
      .single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Room negosiasi penjual belum dapat dibuat.'));
    return data as ChatRoom;
  }

  async function openPurchaseRequestChat(actor: UserProfile, request: PurchaseRequest): Promise<ChatRoom> {
    if (actor.id===request.buyer_id || !supabase) throw new Error('Permintaan sendiri tidak dapat dihubungi.');
    const {data,error}=await supabase.rpc('open_purchase_request_chat',{p_request_id:request.id});
    if(error) throw new Error(error.code==='P0001'?error.message:mapSafeErrorMessage(error,'Percakapan gagal dibuka.'));
    return data as ChatRoom;
  }

  async function loadDailySalesLogs(user: UserProfile): Promise<DailySalesLog[]> {
    if (!isSupabaseConfigured || !supabase) return dailySalesLogs.value;
    const { data, error } = await supabase
      .from('daily_sales_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('sale_date', { ascending: false });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Catatan penjualan harian belum dapat dimuat.'));
    dailySalesLogs.value = (data || []).map((row: any) => ({
      ...row,
      qty_sold: finiteNumber(row.qty_sold),
      selling_price: finiteNumber(row.selling_price),
      unit_hpp: finiteNumber(row.unit_hpp)
    })) as DailySalesLog[];
    return dailySalesLogs.value;
  }

  async function addDailySalesLog(user: UserProfile, payload: {
    product_id?: string | null;
    product_name: string;
    qty_sold: number;
    selling_price: number;
    unit_hpp: number;
    sale_date?: string;
    notes?: string;
  }) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan catatan penjualan belum tersedia.');
    const qtySold = Number(payload.qty_sold);
    const sellingPrice = Number(payload.selling_price);
    const unitHpp = Number(payload.unit_hpp);
    if (!payload.product_name.trim() || !Number.isFinite(qtySold) || qtySold <= 0 || !Number.isFinite(sellingPrice) || sellingPrice < 0) {
      throw new Error('Isi nama produk, jumlah terjual, dan harga jual dengan valid.');
    }
    const { data, error } = await supabase
      .from('daily_sales_logs')
      .insert({
        user_id: user.id,
        product_id: payload.product_id || null,
        product_name: payload.product_name.trim(),
        qty_sold: qtySold,
        selling_price: sellingPrice,
        unit_hpp: Number.isFinite(unitHpp) && unitHpp >= 0 ? unitHpp : 0,
        sale_date: payload.sale_date || new Date().toISOString().slice(0, 10),
        notes: payload.notes?.trim() || ''
      })
      .select('*')
      .single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Catatan penjualan harian belum dapat disimpan.'));
    dailySalesLogs.value.unshift(data as DailySalesLog);
    return data as DailySalesLog;
  }

  async function loadPricingProposals(user: UserProfile): Promise<PricingProposal[]> {
    if (!isSupabaseConfigured || !supabase) return pricingProposals.value;
    const { data, error } = await supabase
      .from('pricing_proposals')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Usulan harga jual belum dapat dimuat.'));
    pricingProposals.value = (data || []).map((row: any) => ({
      ...row,
      current_price: finiteNumber(row.current_price),
      unit_hpp: finiteNumber(row.unit_hpp),
      margin_pct: finiteNumber(row.margin_pct),
      suggested_price: finiteNumber(row.suggested_price)
    })) as PricingProposal[];
    return pricingProposals.value;
  }

  async function createPricingProposal(user: UserProfile, payload: {
    product_id?: string | null;
    product_name: string;
    current_price: number;
    unit_hpp: number;
    margin_pct: number;
    status_category?: string;
    suggested_price: number;
    recommendation_text?: string;
  }) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan usulan harga belum tersedia.');
    const { data, error } = await supabase
      .from('pricing_proposals')
      .insert({
        user_id: user.id,
        product_id: payload.product_id || null,
        product_name: payload.product_name.trim(),
        current_price: finiteNumber(payload.current_price),
        unit_hpp: finiteNumber(payload.unit_hpp),
        margin_pct: finiteNumber(payload.margin_pct),
        status_category: payload.status_category || 'normal',
        suggested_price: finiteNumber(payload.suggested_price),
        recommendation_text: payload.recommendation_text?.trim() || '',
        // Zona Untung Sehat mengusulkan harga promo; zona lain mengubah harga jual (Migrasi 15).
        ...(payload.product_id ? { proposal_kind: payload.status_category === 'sehat' ? 'promo' : 'price_adjust' } : {}),
        status: 'pending'
      })
      .select('*')
      .single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Usulan harga jual belum dapat disimpan.'));
    pricingProposals.value.unshift(data as PricingProposal);
    return data as PricingProposal;
  }

  async function approvePricingProposal(user: UserProfile, proposalId: string) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan usulan harga belum tersedia.');
    const proposal = pricingProposals.value.find((p) => p.id === proposalId);
    let updated: PricingProposal | null = null;

    if (proposal?.product_id) {
      // Terapkan harga/promo ke katalog dan tandai usulan 'applied' dalam satu transaksi (RPC atomik Migrasi 15).
      const { data, error } = await supabase.rpc('apply_pricing_proposal', { p_proposal_id: proposalId });
      if (error) throw new Error(mapSafeErrorMessage(error, 'Usulan harga belum dapat diterapkan.'));
      updated = (Array.isArray(data) ? data[0] : data) as PricingProposal;
    } else {
      // Produk di luar katalog: cukup tandai disetujui sebagai catatan.
      const { data, error } = await supabase
        .from('pricing_proposals')
        .update({ status: 'approved', decided_at: new Date().toISOString() })
        .eq('id', proposalId)
        .eq('user_id', user.id)
        .select('*')
        .single();
      if (error) throw new Error(mapSafeErrorMessage(error, 'Usulan harga belum dapat disetujui.'));
      updated = data as PricingProposal;
    }
    const idx = pricingProposals.value.findIndex((p) => p.id === proposalId);
    if (idx !== -1 && updated) pricingProposals.value[idx] = updated;
    return updated;
  }

  async function dismissPricingProposal(user: UserProfile, proposalId: string) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan usulan harga belum tersedia.');
    const { data: updated, error } = await supabase
      .from('pricing_proposals')
      .update({ status: 'dismissed', decided_at: new Date().toISOString() })
      .eq('id', proposalId)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Usulan harga belum dapat diabaikan.'));
    const idx = pricingProposals.value.findIndex((p) => p.id === proposalId);
    if (idx !== -1) pricingProposals.value[idx] = updated as PricingProposal;
    return updated as PricingProposal;
  }

  async function loadDirectDealForRoom(roomId: string) {
    if (!isSupabaseConfigured || !supabase || !roomId) return null;
    const { data, error } = await supabase
      .from('deals')
      .select('id, room_id, product_id, listing_id, purchase_request_id, pencari_id, pemasok_id, qty, unit_price, shipping_cost, delivery_method, cod_point, negotiation_status, last_proposed_by, total_amount, status')
      .eq('room_id', roomId)
      .order('dibuat_pada', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal memuat status kesepakatan pesanan.'));
    return data as {
      id: string;
      room_id: string | null;
      product_id: string | null;
      listing_id: string | null;
      purchase_request_id: string | null;
      pencari_id: string;
      pemasok_id: string;
      qty: number;
      unit_price: number;
      shipping_cost: number;
      delivery_method: 'cod' | 'kurir';
      cod_point: string | null;
      negotiation_status: 'proposed' | 'countered' | 'agreed' | 'completed' | 'cancelled';
      last_proposed_by: string | null;
      total_amount: number;
      status: string;
    } | null;
  }

  async function proposeOrCounterDirectDeal(payload: {
    roomId: string;
    qty: number;
    unitPrice: number;
    shippingCost: number;
    deliveryMethod: 'cod' | 'kurir';
    codPoint?: string;
  }) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan kesepakatan belum tersedia.');
    const { data, error } = await supabase.rpc('propose_or_counter_direct_deal', {
      p_room_id: payload.roomId,
      p_qty: payload.qty,
      p_unit_price: payload.unitPrice,
      p_shipping_cost: payload.shippingCost,
      p_delivery_method: payload.deliveryMethod,
      p_cod_point: payload.deliveryMethod === 'cod' ? (payload.codPoint?.trim() || null) : null
    });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal mengajukan kesepakatan pesanan.'));
    return data;
  }

  async function agreeDirectDeal(dealId: string) {
    if (!isSupabaseConfigured || !supabase) throw new Error('Layanan kesepakatan belum tersedia.');
    const { data, error } = await supabase.rpc('agree_direct_deal', { p_deal_id: dealId });
    if (error) throw new Error(mapSafeErrorMessage(error, 'Gagal menyetujui kesepakatan pesanan.'));
    return data;
  }

  return {
    removeGroupBuyItem, leaveCommunity,
    groups, members, groupBuys, groupBuyItems, cashbookEntries, dailySalesLogs, pricingProposals,
    chatMessages, directRooms,
    pendingCashbookDraft, setPendingCashbookDraft, consumePendingCashbookDraft,
    myGroups, myPendingGroups, cashbookSummary, loadCashbook, addCashbookEntry,
    deleteCashbookEntry, updateCashbookEntry, loadCommunities, createCommunity, requestCommunityMembership,
    inviteCommunityMember, reviewCommunityMember, createGroupBuy, setGroupBuyQuantity,
    finalizeGroupBuy, updateGroupBuyShippingAndPricing, updateGroupBuyOffer, commitGroupBuyItem,
    completeGroupBuyOrder, reopenGroupBuyOrder, cancelGroupBuyOrder, confirmGroupBuyReceipt, respondGroupBuy, setIndividualShippingQuote,
    openDirectRoom, loadMyDirectRooms, openCommunityRoom, openOrderNegotiationRoom, openPurchaseRequestChat,
    loadRoomMessages, sendChatMessage, pinCommunityMessage, subscribeCommunityOrderUpdates, closeRoomSubscription,
    loadDailySalesLogs, addDailySalesLog, loadPricingProposals, createPricingProposal,
    approvePricingProposal, dismissPricingProposal,
    loadDirectDealForRoom, proposeOrCounterDirectDeal, agreeDirectDeal
  };
}
