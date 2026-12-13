<template>
 <div v-if="user" class="space-y-2">
  <button type="button" @click="open=!open" class="min-h-10 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:text-rose-700">{{open?'Tutup laporan':'Laporkan'}}</button>
  <form v-if="open" @submit.prevent="submit" class="space-y-2 rounded-lg border border-rose-100 bg-rose-50 p-3 text-xs">
   <label class="block font-semibold text-slate-800">Jelaskan masalah yang ditemukan (5–1000 karakter)
    <textarea v-model.trim="reason" minlength="5" maxlength="1000" required rows="3" class="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2"></textarea>
   </label>
   <p class="text-slate-600">Laporan ini hanya dapat dibaca oleh Anda dan admin.</p>
   <p v-if="error" role="alert" class="text-rose-800">{{error}}</p>
   <button :disabled="busy" class="min-h-10 rounded-lg bg-rose-700 px-3 font-bold text-white disabled:opacity-50">Kirim laporan</button>
  </form>
 </div>
</template>
<script setup lang="ts">
import {ref} from 'vue';
import type {UserProfile} from '../types';
import {submitNetworkReport,type NetworkKind} from '../composables/useP1Features';
import {showToast} from '../composables/useToast';
const props=defineProps<{user:UserProfile|null;kind:NetworkKind;targetId:string}>();
const open=ref(false),reason=ref(''),error=ref(''),busy=ref(false);
async function submit(){if(busy.value)return;busy.value=true;error.value='';try{await submitNetworkReport(props.kind,props.targetId,reason.value);showToast('Laporan dikirim ke admin.','success');open.value=false;reason.value='';}catch(e){error.value=e instanceof Error?e.message:'Laporan gagal dikirim.';}finally{busy.value=false;}}
</script>
