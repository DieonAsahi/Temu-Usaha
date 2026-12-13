<template>
 <div class="mx-auto max-w-5xl space-y-4 pb-12">
  <section class="rounded-2xl border border-[#D7E0DD] bg-white p-4 sm:p-6 shadow-sm">
   <button type="button" @click="$emit('back')" class="mb-3 min-h-10 rounded-lg border border-slate-200 px-3 text-xs font-semibold">← Kembali ke katalog</button>
   <p class="text-xs font-semibold text-[#065F46]">Pengadaan dua arah</p>
   <h1 class="mt-1 text-xl font-bold text-slate-900">Permintaan Beli UMKM</h1>
   <p class="mt-1 text-sm text-slate-600">Publikasikan kebutuhan bahan atau temukan calon pembeli yang mencari produk Anda. Sepakati penawaran melalui chat.</p>
   <div class="mt-4 flex flex-wrap gap-2">
    <button @click="startNew" class="min-h-11 rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white">{{user?'Buat Permintaan':'Masuk untuk Membuat Permintaan'}}</button>
    <button @click="refresh" class="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold">Muat Ulang</button>
   </div>
  </section>
  <p v-if="error" role="alert" class="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{{error}}</p>
  <form v-if="formOpen && user" @submit.prevent="submit" class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
   <h2 class="font-bold text-slate-900">{{editingId?'Edit permintaan':'Kebutuhan baru'}}</h2>
   <div class="grid gap-3 sm:grid-cols-2">
    <label class="text-xs font-semibold sm:col-span-2">Nama kebutuhan<input v-model.trim="draft.title" required minlength="2" maxlength="140" placeholder="Contoh: Butuh tepung terigu 50 kg" class="field"></label>
    <label class="text-xs font-semibold">Kategori<select v-model="draft.category" class="field"><option v-for="c in categories" :key="c" :value="c">{{c}}</option></select></label>
    <label class="text-xs font-semibold">Wilayah<input v-model.trim="draft.area" required minlength="2" maxlength="120" placeholder="Contoh: Jakarta Timur" class="field"></label>
    <label class="text-xs font-semibold">Jumlah<input v-model.number="draft.qty" required type="number" min=".01" max="100000000" step=".01" class="field"></label>
    <label class="text-xs font-semibold">Satuan<input v-model.trim="draft.unit" required maxlength="30" placeholder="kg, pcs, liter" class="field"></label>
    <label class="text-xs font-semibold">Anggaran total minimum (Rp, opsional)<input v-model.number="draft.min" min="0" step="1" type="number" class="field"></label>
    <label class="text-xs font-semibold">Anggaran total maksimum (Rp, opsional)<input v-model.number="draft.max" min="0" step="1" type="number" class="field"></label>
    <label class="text-xs font-semibold">Tenggat (opsional)<input v-model="draft.deadline" type="date" :min="todayJakarta()" class="field"></label>
    <label class="text-xs font-semibold sm:col-span-2">Catatan / spesifikasi<textarea v-model.trim="draft.notes" maxlength="2000" rows="3" placeholder="Kualitas, kemasan, jadwal pengambilan" class="field"></textarea></label>
   </div>
   <div class="flex flex-wrap gap-2"><button :disabled="busy" class="min-h-11 rounded-xl bg-[#065F46] px-4 text-xs font-bold text-white disabled:opacity-50">Simpan</button><button type="button" @click="formOpen=false" class="min-h-11 rounded-xl border border-slate-300 px-4 text-xs font-bold">Batal</button></div>
  </form>
  <section class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
   <div class="flex flex-wrap gap-2">
    <button @click="mine=false" :class="['min-h-11 rounded-xl px-4 text-xs font-bold',!mine?'bg-[#065F46] text-white':'border border-slate-300']">Semua kebutuhan</button>
    <button v-if="user" @click="mine=true" :class="['min-h-11 rounded-xl px-4 text-xs font-bold',mine?'bg-[#065F46] text-white':'border border-slate-300']">Permintaan Saya ({{ own.length }})</button>
   </div>
   <div class="grid gap-2 sm:grid-cols-3"><input v-model.trim="search" type="search" placeholder="Cari kebutuhan atau wilayah" class="field sm:col-span-2"><select v-model="categoryFilter" class="field"><option value="">Semua kategori</option><option v-for="c in categories" :key="c">{{c}}</option></select></div>
   <p v-if="loading" class="p-4 text-sm text-slate-600">Memuat permintaan...</p>
   <p v-else-if="!filtered.length" class="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-600">Belum ada permintaan yang sesuai.</p>
   <div v-else class="grid gap-3 sm:grid-cols-2">
    <article v-for="r in filtered" :key="r.id" class="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3">
     <div class="flex flex-wrap items-start justify-between gap-1"><h3 class="font-bold text-slate-900">{{r.title}}</h3><span class="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800">{{statusText(r)}}</span></div>
     <p class="text-xs text-slate-600">{{r.category}} · {{r.area}} · {{profileName(r.buyer_id)}}</p><p class="text-sm font-bold">Butuh {{num(r.qty)}} {{r.unit}}</p>
     <p class="text-xs text-slate-700">{{budgetLabel(r)}}<span v-if="r.deadline"> · Tenggat {{r.deadline}}</span></p><p v-if="r.notes" class="whitespace-pre-wrap break-words text-xs text-slate-700">{{r.notes}}</p>
     <div v-if="user?.id===r.buyer_id" class="flex flex-wrap gap-2 border-t border-slate-100 pt-2">
      <template v-if="!r.is_hidden && r.status==='open'">
       <button @click="edit(r)" class="action">Edit</button><button :disabled="busy" @click="changeStatus(r,'fulfilled')" class="action text-emerald-800">Tandai Terpenuhi</button><button :disabled="busy" @click="changeStatus(r,'closed')" class="action text-rose-800">Tutup</button>
      </template>
      <button v-if="!r.is_hidden && r.status==='closed' && (!r.deadline || r.deadline>=todayJakarta())" @click="changeStatus(r,'open')" class="action">Buka Ulang</button>
      <span v-if="r.is_hidden" class="text-xs text-amber-800">Disembunyikan oleh admin.</span>
     </div>
     <template v-else><button :disabled="busy" @click="contact(r)" class="min-h-11 w-full rounded-xl bg-[#065F46] px-3 text-xs font-bold text-white">Tawarkan Pasokan / Chat Pembeli</button><NetworkReportButton :user="user" kind="purchase_request" :target-id="r.id"/></template>
    </article>
   </div>
  </section>
 </div>
</template>
<script setup lang="ts">
import {computed,onMounted,reactive,ref,watch} from 'vue';
import type {ChatRoom,PurchaseRequest,PurchaseRequestStatus,UnifiedCatalogCategory,UserProfile} from '../types';
import {loadRequests,saveRequest,setRequestStatus,openRequestChat,todayJakarta} from '../composables/useP1Features';
import {showToast} from '../composables/useToast';
import NetworkReportButton from './NetworkReportButton.vue';
const props=defineProps<{user:UserProfile|null;profiles:UserProfile[]}>();
const emit=defineEmits<{(e:'back'):void;(e:'login'):void;(e:'open-chat',room:ChatRoom,name:string,sellerId:string):void}>();
const categories:UnifiedCatalogCategory[]=['Bahan Baku Usaha','Kemasan & Perlengkapan','Kuliner','Fesyen & Batik','Kerajinan'];
const publicRequests=ref<PurchaseRequest[]>([]),own=ref<PurchaseRequest[]>([]),loading=ref(false),busy=ref(false),error=ref(''),mine=ref(false),formOpen=ref(false),editingId=ref('');
const search=ref(''),categoryFilter=ref('');
const empty=()=>({title:'',category:categories[0],qty:1,unit:'kg',area:'',min:'' as number|string,max:'' as number|string,deadline:'',notes:''});
const draft=reactive(empty());
const filtered=computed(()=>(mine.value?own.value:publicRequests.value).filter(r=>(!categoryFilter.value||r.category===categoryFilter.value)&&(!search.value||[r.title,r.area,r.notes,profileName(r.buyer_id)].join(' ').toLowerCase().includes(search.value.toLowerCase()))));
const num=(v:unknown)=>Number(v||0).toLocaleString('id-ID',{maximumFractionDigits:2});
function profileName(id:string){const p=props.profiles.find(p=>p.id===id);return id===props.user?.id?'Anda':p?.nama_toko_profesi||p?.nama_tampilan||'Pembeli UMKM';}
function budgetLabel(r:PurchaseRequest){if(r.budget_min!=null && r.budget_max!=null)return 'Anggaran Rp '+num(r.budget_min)+'–'+num(r.budget_max);if(r.budget_min!=null)return 'Anggaran mulai Rp '+num(r.budget_min);if(r.budget_max!=null)return 'Anggaran hingga Rp '+num(r.budget_max);return 'Anggaran dinegosiasikan';}
function statusText(r:PurchaseRequest){return r.is_hidden?'Disembunyikan':r.status==='fulfilled'?'Terpenuhi':r.status==='closed'?'Ditutup':r.deadline&&r.deadline<todayJakarta()?'Tenggat lewat':'Terbuka';}
async function refresh(){loading.value=true;error.value='';try{const data=await loadRequests(props.user?.id);publicRequests.value=data.publicRequests;own.value=data.own;}catch(e){error.value=e instanceof Error?e.message:'Permintaan gagal dimuat.';}finally{loading.value=false;}}
onMounted(refresh);watch(()=>props.user?.id,()=>{mine.value=false;own.value=[];void refresh();});
function startNew(){if(!props.user){emit('login');return;}Object.assign(draft,empty(),{area:props.user.area_kota||''});editingId.value='';formOpen.value=true;}
function edit(r:PurchaseRequest){Object.assign(draft,{title:r.title,category:r.category,qty:r.qty,unit:r.unit,area:r.area,min:r.budget_min??'',max:r.budget_max??'',deadline:r.deadline??'',notes:r.notes||''});editingId.value=r.id;formOpen.value=true;}
const opt=(v:string|number)=>v===''?null:Number(v);
async function submit(){if(!props.user||busy.value)return;busy.value=true;error.value='';try{const min=opt(draft.min),max=opt(draft.max);if(min!==null&&max!==null&&min>max)throw Error('Anggaran minimum tidak boleh melampaui maksimum.');await saveRequest(props.user.id,{title:draft.title,category:draft.category,qty:Number(draft.qty),unit:draft.unit,area:draft.area,budget_min:min,budget_max:max,deadline:draft.deadline||null,notes:draft.notes},editingId.value||undefined);formOpen.value=false;mine.value=true;await refresh();showToast('Permintaan tersimpan.','success');}catch(e){error.value=e instanceof Error?e.message:'Permintaan gagal disimpan.';}finally{busy.value=false;}}
async function changeStatus(r:PurchaseRequest,status:PurchaseRequestStatus){if(!props.user||busy.value)return;if(status==='fulfilled'&&!window.confirm('Tandai terpenuhi hanya jika kebutuhan sudah dipenuhi. Lanjutkan?'))return;busy.value=true;error.value='';try{await setRequestStatus(props.user.id,r.id,status);await refresh();showToast('Status diperbarui.','success');}catch(e){error.value=e instanceof Error?e.message:'Status gagal diperbarui.';}finally{busy.value=false;}}
async function contact(r:PurchaseRequest){if(!props.user){emit('login');return;}if(busy.value)return;busy.value=true;error.value='';try{const room=await openRequestChat(r.id);emit('open-chat',room,'Penawaran: '+r.title,props.user.id);}catch(e){error.value=e instanceof Error?e.message:'Chat gagal dibuka.';}finally{busy.value=false;}}
</script>
<style scoped>
.field{width:100%;min-height:44px;margin-top:4px;border:1px solid #cbd5e1;border-radius:12px;background:white;padding:8px 10px;font-size:13px}.action{min-height:40px;border:1px solid #cbd5e1;border-radius:10px;padding:6px 10px;font-size:12px;font-weight:600}
</style>
