<template>
  <section class="min-w-0 space-y-3 rounded-xl border border-slate-200 p-3">
    <header class="flex flex-wrap items-start justify-between gap-2">
      <div><h4 class="font-bold text-slate-900">{{ buy.title }}</h4><p class="text-xs text-slate-600">{{ buy.product_name }} · {{ buy.seller_id ? profileName(buy.seller_id) : 'Rencana manual (pemasok eksternal)' }}</p></div>
      <span v-if="supplierOnly" class="rounded-full bg-[#ECFDF5] px-2 py-1 text-[11px] font-semibold text-[#065F46]">Sebagai pemasok</span>
      <span class="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900">{{ statusLabel }}</span>
    </header>
    <div class="space-y-1 rounded-lg bg-slate-50 p-3 text-xs">
      <p>Harga acuan katalog: <strong>Rp {{ money(normalPrice) }}/{{ buy.unit }}</strong></p>
      <p v-if="buy.group_price!=null">Grosir minimal {{ buy.min_group_qty }} {{ buy.unit }}: <strong>Rp {{ money(buy.group_price) }}</strong></p>
      <p v-if="buy.negotiated_price!=null">Harga negosiasi: <strong>Rp {{ money(buy.negotiated_price) }}</strong></p>
      <p class="font-bold text-emerald-800">Harga berlaku: Rp {{ money(buy.unit_price) }}/{{ buy.unit }}</p>
      <p v-if="isOpen && buy.group_price!=null && buy.negotiated_price==null && totalQty<Number(buy.min_group_qty)" class="text-amber-800">Butuh {{ amount(Number(buy.min_group_qty)-totalQty) }} {{ buy.unit }} lagi untuk harga grosir. Jika kurang, harga acuan berlaku.</p>
      <p v-if="isOpen && buy.available_stock!=null" class="text-slate-600">Estimasi stok katalog {{ amount(buy.available_stock) }} {{ buy.unit }}. Stok aktual divalidasi saat penguncian.</p>
      <p v-if="status==='locked' && buy.managed_lock && buy.seller_id" class="font-semibold text-emerald-800">Stok terreservasi: {{ amount(buy.reserved_qty) }} {{ buy.unit }}</p>
      <p v-if="!buy.seller_id" class="text-slate-600">Stok rencana manual dikonfirmasi dengan pemasok di luar katalog.</p>
    </div>
    <p v-if="status==='locked' && !buy.managed_lock" class="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">Pesanan versi lama belum memiliki reservasi baru; ketua harus membuka kembali dan meminta persetujuan ulang atau membatalkan.</p>
    <p v-if="error" role="alert" class="rounded-lg bg-rose-50 p-2 text-xs text-rose-800">{{ error }}</p>
    <p v-if="frozen" class="rounded-lg bg-amber-50 p-2 text-xs font-semibold text-amber-900">Rencana sedang dimoderasi. Tidak dapat menambah alokasi atau mengunci; pesanan terkunci masih dapat diselesaikan.</p>
    <div v-if="status==='open' && buy.seller_id && !accepted && !frozen" class="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
      <p class="font-bold">Menunggu jawaban pemasok</p><p>Anggota dapat mengisi kebutuhan, tetapi belum dapat menyetujui biaya dan mengunci pesanan.</p>
      <div v-if="user?.id===buy.seller_id" class="flex flex-wrap gap-2"><button :disabled="busy" type="button" @click="respond(true)" class="min-h-11 rounded-lg bg-[#065F46] px-3 font-bold text-white">Terima Permintaan</button><button :disabled="busy" type="button" @click="respond(false)" class="min-h-11 rounded-lg border border-rose-300 px-3 font-bold text-rose-800">Tolak Permintaan</button></div>
    </div><p v-if="status==='open' && buy.seller_id && accepted && !frozen" class="text-xs font-bold text-emerald-800">Pemasok menyetujui rencana ini.</p>
    <template v-if="isOpen">
      <details v-if="canOffer" class="rounded-lg border border-slate-200 p-2">
        <summary class="cursor-pointer text-xs font-bold">Atur penawaran grosir &amp; negosiasi</summary>
        <form class="mt-2 grid gap-2" @submit.prevent="saveOffer">
          <label class="text-xs">Harga grosir (Rp/unit, opsional)<input v-model.number="offer.group" type="number" min="0" :max="normalPrice" step=".01" class="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-2"></label>
          <label class="text-xs">Minimum jumlah kelompok<input v-model.number="offer.min" type="number" min="2" step=".01" class="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-2"></label>
          <label class="text-xs">Harga negosiasi final (Rp/unit, opsional)<input v-model.number="offer.negotiated" type="number" min="0" :max="normalPrice" step=".01" class="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-2"></label>
          <p class="text-xs text-slate-500">Kosongkan untuk menghapus. Harga negosiasi mengesampingkan grosir. Perubahan memerlukan persetujuan ulang.</p>
          <button :disabled="busy" class="min-h-11 rounded-lg bg-[#065F46] text-xs font-bold text-white disabled:opacity-50">Simpan Penawaran</button>
        </form>
      </details>
      <details v-if="isLeader" class="rounded-lg border border-slate-200 p-2">
        <summary class="cursor-pointer text-xs font-bold">Atur ongkir &amp; pembagian</summary>
        <form class="mt-2 space-y-2" @submit.prevent="saveShipping">
          <label class="block text-xs">Total ongkir (Rp)<input v-model.number="shipping.cost" required min="0" step="1" type="number" class="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-2"></label>
          <label class="block text-xs">Metode pembagian<select v-model="shipping.mode" class="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2"><option value="proportional_qty">Proporsional jumlah</option><option value="proportional_value">Proporsional nilai</option><option value="equal">Sama rata</option></select></label>
          <button :disabled="busy" class="min-h-11 w-full rounded-lg bg-[#065F46] text-xs font-bold text-white disabled:opacity-50">Simpan Ongkir</button>
        </form>
      </details>
    </template>
    <button v-if="buy.seller_id" :disabled="busy" type="button" @click="openNegotiation" class="min-h-11 rounded-lg border border-slate-300 px-3 text-xs font-bold disabled:opacity-50">{{ canNegotiate?'Ruang Negosiasi Pemasok':'Lihat Negosiasi' }}</button>
    <div class="space-y-2 border-t border-slate-200 pt-3">
      <div class="flex justify-between gap-2 text-xs"><h5 class="font-bold">Alokasi dan biaya</h5><span>{{ committedCount }}/{{ items.length }} setuju</span></div>
      <div v-for="item in items" :key="item.id" class="rounded-lg bg-slate-50 p-2 text-xs">
        <div class="flex justify-between gap-2 font-semibold"><span>{{ profileName(item.user_id) }} · {{ amount(item.quantity) }} {{ buy.unit }}</span><span>Rp {{ money(item.quoted_total) }}</span></div>
        <p class="mt-1 text-slate-600">Bahan Rp {{ money(item.quoted_subtotal) }} + ongkir Rp {{ money(item.quoted_shipping) }} · <span :class="item.is_committed?'text-emerald-700':'text-amber-800'">{{ item.received_at?'Diterima':item.is_committed?'Disetujui':'Menunggu persetujuan' }}</span></p>
      </div>
      <p v-if="!items.length" class="text-xs text-slate-500">Belum ada alokasi peserta.</p>
      <div class="grid grid-cols-2 gap-1 text-xs text-slate-600">
        <span>Total kebutuhan</span><strong class="text-right">{{ amount(totalQty) }} {{ buy.unit }}</strong>
        <span>Total bahan</span><strong class="text-right">Rp {{ money(subtotal) }}</strong>
        <span>Total ongkir ({{ splitLabel }})</span><strong class="text-right">Rp {{ money(buy.shipping_cost) }}</strong>
        <span class="font-bold">Total pesanan</span><strong class="text-right text-emerald-800">Rp {{ money(total) }}</strong>
      </div>
    </div>
    <template v-if="isOpen && user && !supplierOnly">
      <form class="flex flex-wrap gap-2" @submit.prevent="saveAllocation">
        <label class="min-w-0 flex-1 text-xs">Jumlah Anda ({{ buy.unit }})<input v-model.number="quantity" required type="number" min="0" step=".01" class="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"></label>
        <button :disabled="busy" type="submit" class="mt-auto min-h-11 rounded-lg border border-slate-300 px-3 text-xs font-bold disabled:opacity-50">Simpan Alokasi</button>
      </form>
      <p class="text-xs text-slate-500">Isi 0 untuk menarik alokasi sebelum pesanan terkunci.</p>
      <div v-if="ownItem" class="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs">
        <p class="font-bold text-emerald-900">Total Anda: Rp {{ money(ownItem.quoted_total) }}</p><p>Termasuk ongkir Rp {{ money(ownItem.quoted_shipping) }}. Persetujuan bukan pembayaran.</p>
        <form @submit.prevent="saveShippingReference" class="flex flex-wrap items-end gap-2"><label class="min-w-0 flex-1 text-xs">Referensi ongkir jika membeli sendiri (Rp, opsional)<input v-model.number="individualShipping" type="number" min="0" step="1" class="mt-1 min-h-10 w-full rounded-lg border border-emerald-200 bg-white px-2"></label><button type="submit" :disabled="busy" class="min-h-10 rounded-lg border border-emerald-300 px-2 text-xs font-bold">Simpan</button></form><p class="text-[11px] text-emerald-900">Isi hanya dari penawaran ongkir individual yang Anda ketahui. Tidak memengaruhi tagihan; digunakan sebagai pembanding dampak.</p>
        <button :disabled="busy || !accepted" type="button" @click="commit(!ownItem.is_committed)" class="min-h-11 w-full rounded-lg bg-[#065F46] px-3 font-bold text-white disabled:opacity-50">{{ ownItem.is_committed?'Tarik Persetujuan':'Setujui Total Pembelian' }}</button>
      </div>
      <button v-if="isLeader" :disabled="busy || !allCommitted || !accepted" @click="lock" type="button" class="min-h-11 w-full rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white disabled:opacity-50">Kunci Pesanan &amp; Reservasi Stok</button>
      <p v-if="isLeader && !allCommitted" class="text-xs text-amber-800">Semua peserta harus menyetujui biaya terbaru sebelum dikunci.</p>
    </template>
    <template v-if="status==='locked' && buy.managed_lock">
      <p class="rounded-lg bg-slate-50 p-2 text-xs">Pembayaran dan pengiriman di luar aplikasi. Konfirmasi hanya setelah pembayaran dan penerimaan sesuai kesepakatan.</p>
      <button v-if="ownItem && !ownItem.received_at" :disabled="busy" @click="receive" type="button" class="min-h-11 w-full rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white disabled:opacity-50">Konfirmasi Barang Diterima</button>
      <p class="text-xs text-slate-600">{{ receivedCount }}/{{ items.length }} peserta mengonfirmasi penerimaan.</p>
      <button v-if="isLeader" :disabled="busy || !allReceived" @click="complete" type="button" class="min-h-11 w-full rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white disabled:opacity-50">Selesaikan &amp; Catat Buku Kas</button>
    </template>
    <div v-if="isLeader && (status==='open' || status==='locked')" class="flex flex-wrap gap-2 border-t border-slate-100 pt-2">
      <button v-if="status==='locked' && !frozen" :disabled="busy || receivedCount>0" @click="changeStatus('open')" type="button" class="min-h-11 rounded-lg border border-slate-300 px-3 text-xs font-bold disabled:opacity-50">Buka Kembali</button>
      <button :disabled="busy || receivedCount>0" @click="changeStatus('cancelled')" type="button" class="min-h-11 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-800 disabled:opacity-50">Batalkan Pesanan</button>
    </div>
    <div v-if="status==='completed' && ownItem && buy.managed_lock" class="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900"><p class="font-bold">Pembelian Anda otomatis tercatat satu kali di Buku Kas.</p><button type="button" @click="$emit('record-cashbook')" class="mt-2 min-h-11 rounded-lg border border-emerald-300 px-3 font-bold">Lihat Buku Kas</button></div>
    <NetworkReportButton :user="user" kind="group_buy" :target-id="buy.id" />
  </section>
</template>
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { ChatRoom, CommunityGroupBuy, CommunityGroupBuyItem, ShippingSplitMode, UserProfile } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { showToast } from '../composables/useToast';
import NetworkReportButton from './NetworkReportButton.vue';
const props=defineProps<{buy:CommunityGroupBuy;items:CommunityGroupBuyItem[];user:UserProfile|null;leaderId:string;profiles:UserProfile[];groupHidden?:boolean;supplierOnly?:boolean}>();
const emit=defineEmits<{(e:'open-chat',room:ChatRoom,name:string,sellerId:string,canWrite:boolean):void;(e:'record-cashbook'):void;(e:'stock-changed'):void}>();
const {setGroupBuyQuantity,finalizeGroupBuy,updateGroupBuyOffer,updateGroupBuyShippingAndPricing,commitGroupBuyItem,confirmGroupBuyReceipt,completeGroupBuyOrder,reopenGroupBuyOrder,cancelGroupBuyOrder,openOrderNegotiationRoom,respondGroupBuy,setIndividualShippingQuote}=useTemuFeatures();
const busy=ref(false),error=ref('');
const status=computed(()=>props.buy.status||(props.buy.is_finalized?'locked':'open'));
const frozen=computed(()=>!!props.groupHidden||!!props.buy.is_hidden);
const accepted=computed(()=>props.buy.seller_accepted!==false);
const isOpen=computed(()=>status.value==='open'&&!frozen.value);
const isLeader=computed(()=>props.user?.id===props.leaderId);
const canOffer=computed(()=>props.user?.id===(props.buy.seller_id||props.leaderId));
const canNegotiate=computed(()=>Boolean(props.user&&[props.leaderId,props.buy.seller_id,props.buy.sharer_id,props.buy.created_by].includes(props.user.id)));
const statusLabel=computed(()=>({open:'Terbuka',locked:'Terkunci',completed:'Selesai',cancelled:'Dibatalkan'}[status.value]));
const ownItem=computed(()=>props.items.find(i=>i.user_id===props.user?.id));
const num=(v:unknown)=>Number.isFinite(Number(v))?Number(v):0;
const normalPrice=computed(()=>num(props.buy.retail_ref_price??props.buy.unit_price));
const totalQty=computed(()=>props.items.reduce((a,i)=>a+num(i.quantity),0));
const subtotal=computed(()=>props.items.reduce((a,i)=>a+num(i.quoted_subtotal),0));
const total=computed(()=>props.items.reduce((a,i)=>a+num(i.quoted_total),0));
const committedCount=computed(()=>props.items.filter(i=>i.is_committed&&Number(i.commitment_revision)===Number(props.buy.quote_revision)).length);
const allCommitted=computed(()=>props.items.length>0&&committedCount.value===props.items.length);
const receivedCount=computed(()=>props.items.filter(i=>i.received_at).length);
const allReceived=computed(()=>props.items.length>0&&receivedCount.value===props.items.length);
const splitLabel=computed(()=>({equal:'sama rata',proportional_qty:'jumlah',proportional_value:'nilai'}[props.buy.shipping_split_mode||'proportional_qty']));
const quantity=ref<number|string>(0);
const individualShipping=ref<number|string>('');
const offer=reactive<{group:number|string;min:number|string;negotiated:number|string}>({group:'',min:'',negotiated:''});
const shipping=reactive<{cost:number|string;mode:ShippingSplitMode}>({cost:0,mode:'proportional_qty'});
watch(()=>[props.buy.id,props.buy.quote_revision,props.buy.status,ownItem.value?.quantity,ownItem.value?.individual_shipping_quote],()=>{quantity.value=ownItem.value?.quantity??0;individualShipping.value=ownItem.value?.individual_shipping_quote??'';offer.group=props.buy.group_price??'';offer.min=props.buy.min_group_qty??'';offer.negotiated=props.buy.negotiated_price??'';shipping.cost=num(props.buy.shipping_cost);shipping.mode=props.buy.shipping_split_mode||'proportional_qty';},{immediate:true});
function profileName(id:string){const p=props.profiles.find(p=>p.id===id);return p?.nama_toko_profesi||p?.nama_tampilan||(id===props.user?.id?'Anda':'Anggota');}
function amount(v:unknown){return num(v).toLocaleString('id-ID',{maximumFractionDigits:2});}
function money(v:unknown){return Math.round(num(v)).toLocaleString('id-ID');}
function nullable(v:number|string){return v===''?null:Number(v);}
async function run(action:(u:UserProfile)=>Promise<unknown>,message:string){if(!props.user||busy.value)return;busy.value=true;error.value='';try{await action(props.user);if(message)showToast(message,'success');}catch(e){error.value=e instanceof Error?e.message:'Perubahan gagal. Muat ulang dan coba lagi.';}finally{busy.value=false;}}
function respond(accept:boolean){if(!accept&&!window.confirm('Tolak permintaan? Rencana akan dibatalkan.'))return;return run(u=>respondGroupBuy(u,props.buy.id,accept),accept?'Permintaan diterima.':'Permintaan ditolak.');}
function saveShippingReference(){return run(u=>setIndividualShippingQuote(u,props.buy.id,nullable(individualShipping.value)),'Referensi ongkir tersimpan.');}
function saveAllocation(){return run(u=>setGroupBuyQuantity(u,props.buy,Number(quantity.value)),'Alokasi disimpan. Biaya dihitung ulang.');}
function saveOffer(){return run(u=>updateGroupBuyOffer(u,props.buy.id,{group_price:nullable(offer.group),min_group_qty:nullable(offer.min),negotiated_price:nullable(offer.negotiated)}),'Penawaran disimpan. Peserta perlu menyetujui ulang.');}
function saveShipping(){return run(u=>updateGroupBuyShippingAndPricing(u,props.buy.id,{shipping_cost:Number(shipping.cost),shipping_split_mode:shipping.mode}),'Ongkir disimpan. Peserta perlu menyetujui ulang.');}
function commit(value:boolean){if(!ownItem.value)return;return run(u=>commitGroupBuyItem(u,props.buy,num(ownItem.value?.quoted_total),value),value?'Persetujuan tersimpan.':'Persetujuan ditarik.');}
function lock(){return run(async u=>{await finalizeGroupBuy(u,props.buy);emit('stock-changed');},'Pesanan dikunci. Stok katalog direservasi.');}
function receive(){if(!window.confirm('Pastikan pembayaran dan barang sudah sesuai. Konfirmasi penerimaan?'))return;return run(u=>confirmGroupBuyReceipt(u,props.buy.id),'Penerimaan dikonfirmasi.');}
function complete(){if(!window.confirm('Selesaikan pesanan? Buku Kas setiap peserta tercatat otomatis.'))return;return run(async u=>{await completeGroupBuyOrder(u,props.buy.id);emit('stock-changed');},'Pesanan selesai dan Buku Kas diperbarui.');}
function changeStatus(action:'open'|'cancelled'){if(!window.confirm(action==='open'?'Buka kembali? Reservasi dilepas dan persetujuan diulang.':'Batalkan pesanan? Reservasi stok akan dilepas.'))return;return run(async u=>{await(action==='open'?reopenGroupBuyOrder(u,props.buy.id):cancelGroupBuyOrder(u,props.buy.id));emit('stock-changed');},action==='open'?'Pesanan dibuka kembali.':'Pesanan dibatalkan.');}
function openNegotiation(){return run(async u=>{const room=await openOrderNegotiationRoom(u,props.buy);emit('open-chat',room,'Negosiasi: '+props.buy.product_name,props.buy.seller_id||'',canNegotiate.value && (!frozen.value || status.value==='locked'));},'');}
</script>
