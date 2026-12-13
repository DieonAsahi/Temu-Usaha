<template>
 <div class="mx-auto min-w-0 max-w-5xl space-y-4 pb-12">
  <section class="rounded-2xl border border-[#D7E0DD] bg-white p-4 sm:p-5 shadow-sm">
   <div class="flex flex-wrap justify-between gap-2"><div><p class="text-xs font-semibold text-emerald-800">Dampak jejaring</p><h1 class="mt-1 text-xl font-bold">Ringkasan Kolaborasi UMKM</h1><p class="mt-1 text-sm text-slate-600">Data agregat dihitung dari database, bukan dari katalog yang kebetulan sedang terbuka.</p></div><button @click="refresh" class="min-h-10 rounded-lg border border-slate-300 px-3 text-xs font-bold">Muat Ulang</button></div>
   <p v-if="loading" class="mt-4 text-sm text-slate-500">Menghitung data...</p><p v-else-if="error" role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{{error}}</p>
   <template v-else-if="data">
    <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
     <article v-for="m in adoption" :key="m.label" class="rounded-xl border border-[#D7E0DD] bg-[#F7FAF9] p-3"><p class="text-xs font-semibold text-slate-600">{{m.label}}</p><p class="mt-1 text-xl font-bold text-slate-900">{{m.value}}</p><p class="text-[11px] text-slate-600">{{m.help}}</p></article>
    </div>
   </template>
  </section>
  <section v-if="data&&!error" class="space-y-3 rounded-2xl border border-[#D7E0DD] bg-white p-4 sm:p-5 shadow-sm">
   <h2 class="font-bold text-slate-900">Efisiensi pembelian bersama</h2><p class="text-xs text-slate-600">Hanya transaksi baru yang terkunci, diterima peserta, dan selesai dihitung sebagai dampak moneter. Data lama tanpa bukti biaya tidak dihitung ulang.</p>
   <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><article v-for="m in finance" :key="m.label" class="rounded-xl bg-emerald-50 p-3"><p class="text-xs font-semibold text-emerald-900">{{m.label}}</p><p class="mt-1 break-words text-lg font-bold text-emerald-950">{{m.value}}</p><p class="text-xs text-emerald-900">{{m.help}}</p></article></div>
   <p class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Selisih ongkir dihitung hanya untuk peserta yang mencatat pembanding penawaran individual. Angka tersebut merupakan perbandingan referensi yang diberikan peserta, bukan audit eksternal atau perkiraan untuk semua transaksi.</p>
  </section>
  <section v-if="isAuthenticated&&data&&!error" class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm">
   <h2 class="font-bold">Aktivitas Saya</h2><div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3"><article v-for="m in personal" :key="m.label" class="rounded-xl bg-slate-50 p-3"><p class="text-xs text-slate-600">{{m.label}}</p><strong class="text-base">{{m.value}}</strong></article></div>
  </section>
 </div>
</template>
<script setup lang="ts">
import {computed,onMounted,ref,watch} from 'vue';
import {useWasteApp} from '../composables/useWasteApp';
import {loadNetworkImpact,type ImpactMetric} from '../composables/useP1Features';
const {isAuthenticated,currentUser}=useWasteApp();
const data=ref<Record<ImpactMetric,number>|null>(null),loading=ref(false),error=ref('');let generation=0;
const fmt=(n:unknown)=>Number(n||0).toLocaleString('id-ID',{maximumFractionDigits:0});
const value=(k:ImpactMetric)=>Number(data.value?.[k]||0),money=(k:ImpactMetric)=>'Rp '+fmt(value(k));
const adoption=computed(()=>[
 {label:'UMKM dengan toko aktif',value:fmt(value('active_umkm')),help:'Akun usaha aktif, bukan seluruh akun pembeli'},
 {label:'Komunitas aktif',value:fmt(value('active_communities')),help:'Tidak disembunyikan'},
 {label:'Katalog aktif',value:fmt(value('active_catalog')),help:'Produk dan pasokan aktif'},
 {label:'Patungan selesai',value:fmt(value('completed_group_orders')),help:'Dikonfirmasi diterima dan selesai'},
 {label:'Deal individu selesai',value:fmt(value('completed_direct_deals')),help:'Transaksi serah terima yang selesai'},
 {label:'Kebutuhan terpenuhi',value:fmt(value('fulfilled_requests')),help:'Ditandai terpenuhi oleh pembeli'},
 {label:'Permintaan aktif',value:fmt(value('open_requests')),help:'Masih terbuka dan sesuai tenggat'},
 {label:'Pembeli berulang',value:fmt(value('repeat_buyers')),help:'Minimal dua pembelian selesai'}
]);
const finance=computed(()=>[
 {label:'Total belanja patungan',value:money('group_spending'),help:'Biaya bahan dan ongkir peserta'},
 {label:'Hemat harga barang',value:money('material_savings'),help:fmt(value('material_comparisons'))+' alokasi dengan pembanding harga normal katalog'},
 {label:'Rata-rata hemat per anggota terukur',value:value('material_comparison_members')?'Rp '+fmt(value('material_savings')/value('material_comparison_members')):'Belum ada data',help:'Anggota unik dengan pembanding harga katalog'},
 {label:'Ongkir dibayar bersama',value:money('shipping_paid'),help:'Jumlah ongkir yang tercatat dalam pesanan selesai'},
 {label:'Selisih ongkir referensi',value:value('shipping_comparisons')?money('shipping_reference_savings'):'Belum ada pembanding',help:fmt(value('shipping_comparisons'))+' alokasi memiliki referensi ongkir sendiri; negatif berarti lebih mahal'},
 {label:'Peserta pembelian selesai',value:fmt(value('purchase_participants')),help:'Jumlah akun peserta unik'}
]);
const personal=computed(()=>[{label:'Patungan saya selesai',value:fmt(value('my_group_orders'))},{label:'Belanja patungan saya',value:money('my_spending')},{label:'Deal individu saya',value:fmt(value('my_direct_deals'))}]);
async function refresh(){const id=++generation;loading.value=true;error.value='';data.value=null;try{const result=await loadNetworkImpact();if(id===generation)data.value=result;}catch(e){if(id===generation)error.value=e instanceof Error?e.message:'Data dampak gagal dimuat.';}finally{if(id===generation)loading.value=false;}}
onMounted(refresh);watch(()=>currentUser.value?.id,refresh);
</script>
