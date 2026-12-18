<template>
 <section class="space-y-4 rounded-2xl border border-[#D7E0DD] bg-white p-4 sm:p-5 shadow-sm">
  <header class="flex flex-wrap items-start justify-between gap-2">
   <div><p class="text-xs font-semibold text-emerald-800">Biaya produksi per batch</p><h2 class="font-bold text-slate-900">HPP per Produk</h2><p class="text-xs text-slate-600">Catat bahan yang benar-benar dipakai, bukan seluruh uang yang dibelanjakan. Biaya per produk bersifat privat.</p></div>
   <button @click="reload" type="button" class="min-h-10 rounded-lg border border-slate-300 px-3 text-xs font-semibold">Muat Ulang</button>
  </header>
  <p v-if="error" role="alert" class="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">{{error}}</p>
  <p v-if="loading" class="text-sm text-slate-600">Memuat produk dan persediaan...</p>
  <template v-else>
   <details class="rounded-xl border border-slate-200 p-3">
    <summary class="cursor-pointer text-sm font-bold text-slate-800">Catat pembelian persediaan (di luar patungan)</summary>
    <form @submit.prevent="saveInventory" class="mt-3 grid gap-2 sm:grid-cols-2">
     <label class="text-xs font-semibold">Nama bahan<input v-model.trim="purchase.name" required maxlength="160" class="field" placeholder="Tepung, minyak, kemasan"></label>
     <label class="text-xs font-semibold">Jumlah dibeli<input v-model.number="purchase.qty" required type="number" min=".01" step=".01" class="field"></label>
     <label class="text-xs font-semibold">Satuan<input v-model.trim="purchase.unit" required maxlength="30" class="field" placeholder="kg, liter, pcs"></label>
     <label class="text-xs font-semibold">Total biaya termasuk ongkir (Rp)<input v-model.number="purchase.amount" required type="number" min="0" step="1" class="field"></label>
     <label class="text-xs font-semibold">Tanggal pembelian<input v-model="purchase.date" required type="date" :max="todayJakarta()" class="field"></label>
     <button :disabled="busy" class="min-h-11 self-end rounded-xl bg-[#065F46] px-3 text-xs font-bold text-white disabled:opacity-50">Catat Persediaan &amp; Buku Kas</button>
     <p class="text-xs text-slate-500 sm:col-span-2">Gunakan untuk pembelian yang belum tercatat. Pembelian patungan selesai otomatis tersedia dari Buku Kas, jangan dicatat ulang.</p>
    </form>
   </details>
   <div v-if="purchases.length" class="rounded-xl bg-slate-50 p-3">
    <h3 class="text-xs font-bold text-slate-800">Saldo persediaan dari pembelian tercatat</h3>
    <div class="mt-2 grid gap-2 sm:grid-cols-2">
     <article v-for="p in purchases" :key="p.id" class="rounded-lg border border-slate-200 bg-white p-2 text-xs"><strong>{{p.title}}</strong><p class="text-slate-600">Sisa {{fmt(balance(p.id))}} / {{fmt(p.qty_purchased)}} {{p.purchase_unit||'unit'}} · Rp {{fmt(effective(p))}}/unit</p></article>
    </div>
   </div>
   <div v-if="!products.length" class="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Buat produk di katalog toko Anda terlebih dahulu agar HPP dapat dihubungkan ke produk.</div>
   <form v-else @submit.prevent="submitBatch" class="space-y-3 rounded-xl border border-slate-200 p-3">
    <h3 class="font-bold text-slate-900">Batch Produksi Baru</h3>
    <div class="grid gap-2 sm:grid-cols-3">
     <label class="text-xs font-semibold">Produk<select v-model="form.product" required class="field"><option value="" disabled>Pilih produk</option><option v-for="p in products" :key="p.id" :value="p.id">{{p.judul_produk}}</option></select></label>
     <label class="text-xs font-semibold">Unit jadi (jumlah output)<input v-model.number="form.units" required type="number" min=".01" step=".01" class="field"></label>
     <label class="text-xs font-semibold">Tanggal produksi<input v-model="form.date" required type="date" :max="todayJakarta()" class="field"></label>
    </div>
    <div class="flex items-center justify-between"><h4 class="text-xs font-bold text-slate-800">Bahan yang digunakan</h4><button type="button" @click="addLine" :disabled="lines.length>=50" class="min-h-10 rounded-lg border border-emerald-300 px-3 text-xs font-bold text-emerald-800">+ Bahan</button></div>
    <article v-for="(line,index) in lines" :key="line.key" class="space-y-2 rounded-xl bg-slate-50 p-3">
     <div class="flex justify-between text-xs"><strong>Bahan {{index+1}}</strong><button type="button" :disabled="lines.length===1" @click="lines.splice(index,1)" class="text-rose-700 disabled:text-slate-400">Hapus</button></div>
     <label class="block text-xs font-semibold">Sumber biaya<select v-model="line.cashbook_entry_id" @change="pickSource(line)" class="field"><option :value="null">Input biaya manual / stok awal</option><option v-for="p in purchases" :key="p.id" :value="p.id" :disabled="balance(p.id)<=0">{{p.title}} — sisa {{fmt(balance(p.id))}} {{p.purchase_unit||'unit'}}</option></select></label>
     <div class="grid gap-2 sm:grid-cols-4">
      <label class="text-xs font-semibold">Nama bahan<input v-model.trim="line.material_name" required maxlength="160" class="field"></label>
      <label class="text-xs font-semibold">Satuan<input v-model.trim="line.used_unit" required :readonly="!!source(line)?.purchase_unit" maxlength="30" class="field"></label>
      <label class="text-xs font-semibold">Jumlah dipakai<input v-model.number="line.used_qty" required type="number" min=".01" step=".01" class="field"></label>
      <label class="text-xs font-semibold">Biaya per satuan (Rp)<input v-model.number="line.unit_cost" required type="number" min="0" step="any" :readonly="!!line.cashbook_entry_id" class="field"></label>
     </div>
     <p class="text-right text-xs font-bold text-slate-800">Subtotal Rp {{fmt(n(line.used_qty)*n(line.unit_cost))}}</p>
     <p v-if="line.cashbook_entry_id && usage(line.cashbook_entry_id)>balance(line.cashbook_entry_id)" class="text-xs font-semibold text-rose-800">Penggunaan melampaui saldo bahan ini.</p>
    </article>
    <div class="grid gap-2 sm:grid-cols-3">
     <label class="text-xs font-semibold">Biaya kemasan (Rp)<input v-model.number="form.packaging" required type="number" min="0" step="any" class="field"></label>
     <label class="text-xs font-semibold">Tenaga kerja (Rp)<input v-model.number="form.labor" required type="number" min="0" step="any" class="field"></label>
     <label class="text-xs font-semibold">Overhead produksi (Rp)<input v-model.number="form.overhead" required type="number" min="0" step="any" class="field"></label>
    </div>
    <div class="grid gap-2 rounded-xl bg-emerald-50 p-3 text-xs sm:grid-cols-3">
     <div><p>Biaya bahan</p><strong>Rp {{fmt(materialTotal)}}</strong></div><div><p>Total produksi</p><strong>Rp {{fmt(total)}}</strong></div><div><p>HPP / unit jadi</p><strong class="text-base text-emerald-800">Rp {{fmt(previewHpp)}}</strong></div>
    </div>
    <p class="text-xs text-slate-500">Batch mengalokasikan biaya persediaan; tidak membuat pengeluaran kas kedua. Biaya manual merupakan komponen perhitungan, bukan transaksi pembayaran.</p>
    <button :disabled="busy || invalidUsage" class="min-h-11 w-full rounded-xl bg-[#065F46] font-bold text-white disabled:opacity-50">Simpan Batch &amp; HPP</button>
   </form>
   <section class="space-y-2">
    <div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-bold text-slate-900">Riwayat HPP per Produk</h3><select v-model="filterProduct" class="min-h-10 rounded-lg border border-slate-300 px-2 text-xs"><option value="">Semua produk</option><option v-for="p in products" :key="p.id" :value="p.id">{{p.judul_produk}}</option></select></div>
    <p v-if="!visibleBatches.length" class="rounded-xl bg-slate-50 p-4 text-xs text-slate-600">Belum ada batch produksi.</p>
    <article v-for="b in visibleBatches" :key="b.id" class="space-y-2 rounded-xl border border-slate-200 p-3">
     <div class="flex flex-wrap items-start justify-between gap-2"><div><strong>{{b.product_name}}</strong><p class="text-xs text-slate-600">{{b.produced_on}} · {{fmt(b.units_produced)}} unit jadi</p></div><span class="rounded-lg bg-emerald-50 p-2 text-xs font-bold text-emerald-800">Rp {{fmt(b.unit_hpp)}} / unit</span></div>
     <p class="text-xs text-slate-600">Bahan Rp {{fmt(b.material_cost)}} + kemasan Rp {{fmt(b.packaging_cost)}} + tenaga Rp {{fmt(b.labor_cost)}} + overhead Rp {{fmt(b.overhead_cost)}} = Rp {{fmt(b.total_cost)}}</p>
     <details class="text-xs"><summary class="cursor-pointer font-semibold">Rincian bahan</summary><p v-for="m in materialRows(b.id)" :key="m.id" class="mt-1">{{m.material_name}}: {{fmt(m.used_qty)}} {{m.used_unit}} × Rp {{fmt(m.unit_cost)}}{{m.cashbook_entry_id?' (persediaan)':''}}</p></details>
     <div v-if="latest(b) && currentProduct(b)" class="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
      <label class="text-xs font-semibold">Target margin sejati (%)<input v-model.number="margins[b.id]" type="number" min="0" max="99.9" step="0.1" placeholder="30" class="field"></label>
      <div class="text-xs"><p>Harga rekomendasi (dibulatkan ke atas)</p><strong class="text-lg text-emerald-800">Rp {{fmt(suggested(b))}}</strong><p>Margin sejati {{fmt(actualMargin(b))}}% · harga katalog Rp {{fmt(currentProduct(b)?.harga)}}</p></div>
      <p v-if="!marginIsValid(b)" class="text-xs text-rose-800 sm:col-span-2">Target margin harus 0 sampai kurang dari 100%.</p>
      <p v-else-if="rpcMarkup(b) > 1000" class="text-xs text-amber-800 sm:col-span-2">Margin di atas 90,9% belum dapat diterapkan oleh batas layanan harga saat ini.</p>
      <button type="button" :disabled="busy || !marginIsValid(b) || rpcMarkup(b) > 1000" @click="apply(b)" class="min-h-11 rounded-xl bg-[#065F46] px-3 text-xs font-bold text-white sm:col-span-2 disabled:opacity-50">Terapkan Harga Rekomendasi ke Katalog</button>
      <button v-if="suggested(b) < Number(currentProduct(b)?.harga)" type="button" :disabled="busy || !marginIsValid(b) || rpcMarkup(b) > 1000" @click="applyPromo(b)" class="min-h-11 rounded-xl border border-rose-300 bg-rose-50 px-3 text-xs font-bold text-rose-800 sm:col-span-2 disabled:opacity-50">Terapkan sebagai Promo (harga normal tetap)</button>
     </div><p v-else class="text-xs text-slate-500">Riwayat batch — gunakan batch terbaru untuk rekomendasi harga.</p>
    </article>
   </section>
  </template>
 </section>
</template>
<script setup lang="ts">
import {computed,onMounted,reactive,ref,watch} from 'vue';
import type {UserProfile} from '../types';
import {loadCosting,saveBatch,applyBatchPrice,applyBatchPromoPrice,todayJakarta,type OwnedProduct,type ProductionBatch,type SavedMaterial,type InventoryPurchase,type MaterialLine} from '../composables/useP1Features';
import {useTemuFeatures} from '../composables/useTemuFeatures';
import {showToast} from '../composables/useToast';
import {isValidMargin,sellingPriceForMargin} from '../lib/cashbook';
const props=defineProps<{user:UserProfile}>();
const emit=defineEmits<{(e:'cashbook-changed'):void;(e:'price-changed'):void}>();
const {addCashbookEntry}=useTemuFeatures();
const products=ref<OwnedProduct[]>([]),batches=ref<ProductionBatch[]>([]),materials=ref<SavedMaterial[]>([]),purchases=ref<InventoryPurchase[]>([]),loading=ref(false),busy=ref(false),error=ref(''),filterProduct=ref('');
const purchase=reactive({name:'',qty:1,unit:'kg',amount:0,date:todayJakarta()});
const form=reactive({product:'',units:1,packaging:0,labor:0,overhead:0,date:todayJakarta()});
let rowKey=0;const newLine=()=>({key:++rowKey,material_name:'',used_unit:'kg',used_qty:1,unit_cost:0,cashbook_entry_id:null as string|null});
const lines=ref<Array<MaterialLine&{key:number}>>([newLine()]);const margins=reactive<Record<string,number|string>>({});
let requestKey=crypto.randomUUID();
const n=(v:unknown)=>Number.isFinite(Number(v))?Number(v):0;
const fmt=(v:unknown)=>n(v).toLocaleString('id-ID',{maximumFractionDigits:2});
const visibleBatches=computed(()=>batches.value.filter(b=>!filterProduct.value||b.product_id===filterProduct.value));
function effective(p:InventoryPurchase){return n(p.qty_purchased)>0?n(p.amount)/n(p.qty_purchased):0;}
function balance(id:string){const p=purchases.value.find(x=>x.id===id);return Math.max(0,n(p?.qty_purchased)-materials.value.filter(m=>m.cashbook_entry_id===id).reduce((a,m)=>a+n(m.used_qty),0));}
function source(line:MaterialLine){return purchases.value.find(p=>p.id===line.cashbook_entry_id);}
function usage(id:string){return lines.value.filter(l=>l.cashbook_entry_id===id).reduce((a,l)=>a+n(l.used_qty),0);}
const invalidUsage=computed(()=>lines.value.some(l=>l.cashbook_entry_id&&usage(l.cashbook_entry_id)>balance(l.cashbook_entry_id)+1e-8));
function pickSource(line:MaterialLine){const p=source(line);if(p){line.material_name=p.title;line.used_unit=p.purchase_unit||line.used_unit;line.unit_cost=effective(p);}else line.unit_cost=0;}
const materialTotal=computed(()=>lines.value.reduce((a,l)=>a+n(l.used_qty)*n(l.unit_cost),0));
const total=computed(()=>materialTotal.value+n(form.packaging)+n(form.labor)+n(form.overhead));
const previewHpp=computed(()=>n(form.units)>0?total.value/n(form.units):0);
function materialRows(id:string){return materials.value.filter(m=>m.batch_id===id);}
function currentProduct(b:ProductionBatch){return products.value.find(p=>p.id===b.product_id);}
function latest(b:ProductionBatch){return batches.value.find(x=>x.product_id===b.product_id)?.id===b.id;}
function marginIsValid(b:ProductionBatch){const value=margins[b.id]??30;return value!==''&&isValidMargin(Number(value));}
function targetMargin(b:ProductionBatch){return marginIsValid(b)?Number(margins[b.id]??30):0;}
function suggested(b:ProductionBatch){const price=sellingPriceForMargin(n(b.total_cost)/n(b.units_produced),targetMargin(b));return price===null?0:Math.ceil(price);}
function actualMargin(b:ProductionBatch){const price=suggested(b);const hpp=n(b.total_cost)/n(b.units_produced);return price>0?(price-hpp)/price*100:0;}
function rpcMarkup(b:ProductionBatch){const margin=targetMargin(b);return margin>=100?Infinity:margin/(100-margin)*100;}
function addLine(){if(lines.value.length<50)lines.value.push(newLine());}
async function reload(){loading.value=true;error.value='';try{const r=await loadCosting(props.user.id);products.value=r.products;batches.value=r.batches;materials.value=r.materials;purchases.value=r.purchases;if(!products.value.some(p=>p.id===form.product))form.product=products.value[0]?.id||'';}catch(e){error.value=e instanceof Error?e.message:'Data gagal dimuat.';}finally{loading.value=false;}}
onMounted(reload);watch(()=>props.user.id,()=>{products.value=[];batches.value=[];materials.value=[];purchases.value=[];lines.value=[newLine()];requestKey=crypto.randomUUID();void reload();});
async function run(fn:()=>Promise<void>){if(busy.value)return;busy.value=true;error.value='';try{await fn();}catch(e){error.value=e instanceof Error?e.message:'Perubahan gagal.';}finally{busy.value=false;}}
function saveInventory(){return run(async()=>{await addCashbookEntry(props.user,{entry_type:'pengeluaran',cost_scope:'belanja_bahan',title:purchase.name,amount:n(purchase.amount),units_produced:0,qty_purchased:n(purchase.qty),unit_effective_cost:n(purchase.amount)/n(purchase.qty),purchase_unit:purchase.unit,entry_date:purchase.date});Object.assign(purchase,{name:'',qty:1,unit:'kg',amount:0,date:todayJakarta()});await reload();emit('cashbook-changed');showToast('Persediaan dan pengeluaran tercatat.','success');});}
function submitBatch(){return run(async()=>{if(invalidUsage.value)throw Error('Pemakaian bahan melebihi saldo.');const payload={product_id:form.product,units:n(form.units),packaging:n(form.packaging),labor:n(form.labor),overhead:n(form.overhead),date:form.date,materials:lines.value.map(({key,...l})=>({...l,used_qty:n(l.used_qty),unit_cost:n(l.unit_cost)})),request_key:requestKey};const b=await saveBatch(payload);requestKey=crypto.randomUUID();lines.value=[newLine()];Object.assign(form,{units:1,packaging:0,labor:0,overhead:0,date:todayJakarta()});await reload();filterProduct.value=b.product_id||'';showToast('Batch tersimpan. HPP Rp '+fmt(b.unit_hpp)+'/unit.','success');});}
function applyPromo(b:ProductionBatch){const p=currentProduct(b);if(!p||!window.confirm('Terapkan promo Rp '+fmt(suggested(b))+'? Harga normal tetap.'))return;return run(async()=>{await applyBatchPromoPrice(b.id,rpcMarkup(b),n(p.harga));await reload();emit('price-changed');showToast('Harga promo diperbarui.','success');});}
function apply(b:ProductionBatch){const p=currentProduct(b);if(!p||!window.confirm('Terapkan harga Rp '+fmt(suggested(b))+' untuk '+b.product_name+'?'))return;return run(async()=>{await applyBatchPrice(b.id,rpcMarkup(b),n(p.harga));await reload();emit('price-changed');showToast('Harga katalog diperbarui.','success');});}
</script>
<style scoped>
.field{width:100%;min-height:42px;margin-top:4px;border:1px solid #cbd5e1;border-radius:10px;background:white;padding:7px 9px;font-size:13px}.field:read-only{background:#f1f5f9}
</style>
