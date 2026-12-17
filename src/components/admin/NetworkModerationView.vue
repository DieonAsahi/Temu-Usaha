<template>
 <section class="space-y-3">
  <div class="rounded-card border border-line bg-white p-4">
   <div class="flex flex-wrap items-center justify-between gap-2"><div><h3 class="text-base font-semibold text-ink">Moderasi Jejaring &amp; Komunitas</h3><p class="text-xs text-ink-2">Sembunyikan pelanggaran, pulihkan, atau batalkan pesanan bermasalah sebelum ada penerimaan. Semua tindakan dicatat.</p></div><button @click="refresh" class="action">Muat Ulang</button></div>
   <div class="mt-3 flex flex-wrap gap-2"><button v-for="t in tabs" :key="t.id" @click="tab=t.id" :class="['min-h-10 rounded-xl px-3 text-xs font-bold',tab===t.id?'bg-mint-tint text-brand':'border border-line text-ink-2']">{{t.label}}</button></div>
   <input v-model.trim="search" placeholder="Cari nama, judul atau ID" aria-label="Cari laporan atau target jejaring" type="search" class="mt-3 w-full rounded-control border border-line p-3 text-sm">
  </div>
  <p v-if="error" role="alert" class="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">{{error}}</p><p v-if="loading" class="text-sm text-ink-3">Memuat antrean...</p>
  <template v-else-if="tab==='reports'">
   <article v-for="r in reports" :key="r.id" class="space-y-2 rounded-card border border-line bg-white p-4 text-xs">
    <div class="flex justify-between gap-2"><strong class="text-sm text-ink">{{r.target_title}} ({{KIND_LABEL[r.target_kind]||r.target_kind}})</strong><span class="rounded-full border border-line px-2 py-1 font-medium text-ink-2">{{STATUS_LABEL[r.status]||r.status}}</span></div>
    <p class="whitespace-pre-wrap break-words">{{r.reason}}</p><p class="text-ink-3">{{r.target_id}}</p><p v-if="r.action_note" class="text-ink-2">Keputusan: {{r.action_note}}</p>
    <div v-if="r.status==='open'" class="flex flex-wrap gap-2"><input v-model.trim="reasons[r.id]" placeholder="Alasan tindakan (wajib)" maxlength="500" class="field"><button :disabled="busy" @click="act('report',r.id,'resolved')" class="action text-emerald-800">Selesaikan Laporan</button><button :disabled="busy" @click="act('report',r.id,'dismissed')" class="action">Tolak Laporan</button><button @click="goTarget(r)" class="action">Tinjau Target</button></div>
   </article><p v-if="!reports.length" class="rounded-xl bg-white p-4 text-xs text-ink-3">Tidak ada laporan.</p>
  </template>
  <template v-else>
   <article v-for="x in targets" :key="x.id" class="space-y-2 rounded-card border border-line bg-white p-4 text-xs">
    <div class="flex flex-wrap justify-between gap-2"><strong class="text-sm">{{x.name||x.title}}</strong><span :class="['rounded-full px-2 py-1 font-semibold',x.is_hidden?'bg-rose-50 text-rose-800':'bg-emerald-50 text-emerald-800']">{{x.is_hidden?'Disembunyikan':'Terlihat'}} {{x.status?'· '+x.status:''}}</span></div>
    <p v-if="x.description" class="break-words text-ink-2">{{x.description}}</p><p class="break-all text-ink-3">{{x.id}}</p>
    <p v-if="tab==='orders'&&x.any_received" class="text-amber-800">Ada penerimaan tercatat; pembatalan otomatis tidak diizinkan.</p>
    <div class="flex flex-wrap gap-2"><input v-model.trim="reasons[x.id]" placeholder="Alasan tindakan (wajib)" maxlength="500" class="field"><button :disabled="busy" @click="act(kind,x.id,x.is_hidden?'restore':'hide')" class="action" :class="x.is_hidden?'text-emerald-800':'text-rose-800'">{{x.is_hidden?'Pulihkan':'Sembunyikan'}}</button><button v-if="tab==='orders'&&!x.any_received&&(x.status==='open'||x.status==='locked')" :disabled="busy" @click="act('group_buy',x.id,'cancel')" class="action text-rose-800">Batalkan Pesanan</button></div>
   </article><p v-if="!targets.length" class="rounded-xl bg-white p-4 text-xs text-ink-3">Tidak ada target sesuai pencarian.</p>
  </template>
 </section>
</template>
<script setup lang="ts">
import {computed,onMounted,reactive,ref,watch} from 'vue';
import {loadNetworkAdmin,moderateNetwork,type NetworkOverview,type NetworkKind,type NetworkReport} from '../../composables/useP1Features';
import {showToast} from '../../composables/useToast';
const props=defineProps<{focusTargetId?:string}>();
const emit=defineEmits<{(e:'changed'):void}>();
const tabs=[{id:'reports',label:'Laporan'},{id:'communities',label:'Komunitas'},{id:'requests',label:'Permintaan Beli'},{id:'orders',label:'Pesanan Bersama'}] as const;
const tab=ref<typeof tabs[number]['id']>('reports'),data=ref<NetworkOverview>({communities:[],requests:[],orders:[],reports:[]}),search=ref(''),reasons=reactive<Record<string,string>>({}),error=ref(''),loading=ref(false),busy=ref(false);
const kind=computed<NetworkKind>(()=>tab.value==='communities'?'community':tab.value==='requests'?'purchase_request':'group_buy');
const matches=(...v:(string|undefined)[])=>v.join(' ').toLowerCase().includes(search.value.toLowerCase());
const STATUS_LABEL:Record<string,string>={open:'Menunggu',resolved:'Selesai',dismissed:'Ditolak'};
const KIND_LABEL:Record<string,string>={community:'Komunitas',purchase_request:'Permintaan Beli',group_buy:'Pesanan Bersama'};
const reports=computed(()=>data.value.reports.filter(r=>matches(r.target_title,r.target_id,r.reason,r.status)).sort((a,b)=>(a.status==='open'?0:1)-(b.status==='open'?0:1)));
const targets=computed(()=>tab.value==='reports'?[]:data.value[tab.value].filter(x=>matches(x.name,x.title,x.id,x.status)));
async function refresh(){loading.value=true;error.value='';try{data.value=await loadNetworkAdmin();}catch(e){error.value=e instanceof Error?e.message:'Data gagal dimuat.';}finally{loading.value=false;}}
onMounted(refresh);
// Dibuka dari Dasbor lewat tombol Tinjau: tampilkan laporan untuk target itu.
watch(()=>props.focusTargetId,(id)=>{if(id){tab.value='reports';search.value=id;}},{immediate:true});
function goTarget(r:NetworkReport){tab.value=r.target_kind==='community'?'communities':r.target_kind==='purchase_request'?'requests':'orders';search.value=r.target_id;}
async function act(k:NetworkKind|'report',id:string,action:string){if(busy.value)return;const reason=(reasons[id]||'').trim();if(reason.length<5){error.value='Isi alasan minimal 5 karakter.';return;}if(action==='cancel'&&!window.confirm('Batalkan pesanan dan kembalikan stok yang terreservasi?'))return;busy.value=true;error.value='';try{await moderateNetwork(k,id,action,reason);delete reasons[id];await refresh();emit('changed');showToast('Tindakan moderasi tercatat.','success');}catch(e){error.value=e instanceof Error?e.message:'Moderasi gagal.';}finally{busy.value=false;}}
</script>
<style scoped>.action{min-height:42px;padding:6px 10px;border:1px solid #D7E0DD;border-radius:10px;font-size:12px;font-weight:700}.action:disabled{opacity:.5}.field{min-height:42px;flex:1;min-width:150px;padding:6px 10px;border:1px solid #D7E0DD;border-radius:10px;font-size:12px}</style>
