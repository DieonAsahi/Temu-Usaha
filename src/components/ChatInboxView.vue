<template>
  <section class="mb-5 min-w-0 rounded-2xl border border-[#D7E0DD] bg-white p-4 sm:p-5 shadow-sm">
    <header class="flex items-center justify-between gap-3">
      <div class="min-w-0">
        <h2 class="text-lg sm:text-xl font-semibold text-slate-900">Pesan</h2>
        <p class="mt-1 text-xs text-slate-600">Tanya jawab dengan pembeli dan pemasok tetap berada di TemuUsaha.</p>
      </div>
      <button v-if="user" type="button" @click="refresh" class="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border border-[#D7E0DD] px-3.5 text-xs font-semibold text-slate-700 hover:bg-[#F7FAF9]">Muat Ulang</button>
    </header>
    <p v-if="error" class="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{{ error }}</p>
    <p v-else-if="!user" class="mt-3 text-xs text-slate-500">Masuk untuk melihat dan membalas pesan.</p>
    <div v-else-if="rooms.length" class="mt-3 divide-y divide-slate-100">
      <button
        v-for="room in rooms"
        :key="room.id"
        type="button"
        @click="open(room)"
        class="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left hover:bg-slate-50"
      >
        <span class="min-w-0">
          <strong class="block truncate text-sm text-slate-900">{{ contextTitle(room) }}</strong>
          <span class="block truncate text-xs text-slate-500">{{ partnerName(room) }}</span>
        </span>
        <span class="shrink-0 text-xs font-bold text-emerald-800">Buka Chat</span>
      </button>
    </div>
    <p v-else class="mt-3 text-xs text-slate-500">Belum ada percakapan. Gunakan tombol Hubungi Penjual pada item katalog.</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ChatRoom, ShowcaseProduct, UserProfile, WasteListing } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { supabase } from '../lib/supabase';
import type { PurchaseRequest } from '../types';

const props = defineProps<{
  user: UserProfile | null;
  profiles: UserProfile[];
  products: ShowcaseProduct[];
  listings: WasteListing[];
}>();
const emit = defineEmits<{
  (event: 'open-chat', room: ChatRoom, name: string, sellerId: string, canWrite?:boolean): void;
}>();
const { directRooms, loadMyDirectRooms, loadCommunities, groupBuys, groups } = useTemuFeatures();
const requests=ref<PurchaseRequest[]>([]);
const error = ref('');
const rooms = computed(() => directRooms.value);

onMounted(() => { void refresh(); });
watch(() => props.user?.id, () => { void refresh(); });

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
</script>
