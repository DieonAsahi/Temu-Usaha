<template>
  <div class="mx-auto min-w-0 max-w-4xl space-y-4">
    <!-- 1. KARTU PROFIL PENGGUNA & TANDA KEPERCAYAAN -->
    <div class="min-w-0 space-y-4 rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:p-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <div class="w-14 h-14 rounded-2xl bg-[#065F46] text-white flex items-center justify-center text-xl font-black shrink-0">
            {{ currentUser?.nama_tampilan?.charAt(0) || 'U' }}
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h2 class="text-base sm:text-lg font-black text-slate-900 leading-tight">
                {{ currentUser?.nama_tampilan }}
              </h2>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
                {{ currentUser?.peran_sistem }}
              </span>
            </div>
            <p v-if="currentUser?.nama_toko_profesi" class="text-xs font-bold text-slate-600 mt-0.5">
              {{ currentUser.nama_toko_profesi }}
            </p>
            <p class="text-xs text-slate-500 font-medium">
              WhatsApp: {{ currentUser?.no_wa || '-' }}
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            @click="$emit('open-settings')"
            class="min-h-[44px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
          >
            <span>Edit Profil & Alamat Usaha</span>
          </button>
          <button
            type="button"
            @click="handleLogout"
            class="min-h-[44px] px-3.5 py-2 bg-white hover:bg-rose-50 text-[#B91C1C] border border-rose-200 font-bold text-xs rounded-xl transition"
          >
            Keluar
          </button>
        </div>
      </div>

      <!-- Tanda Kepercayaan & Dampak Pribadi -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 text-xs">
        <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
          <span class="text-slate-600 block text-[10px] font-bold uppercase">Transaksi Selesai</span>
          <span class="text-base font-black text-emerald-700 mt-0.5 block">
            {{ currentUser?.jumlah_transaksi_selesai || 0 }} Transaksi
          </span>
        </div>

        <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
          <span class="text-slate-600 block text-[10px] font-bold uppercase">Kolaborasi Usaha</span>
          <span class="text-base font-black text-brand-700 mt-0.5 block">
            {{ myPersonalImpact.total_kg }} kg
          </span>
        </div>

        <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
          <span class="text-slate-600 block text-[10px] font-bold uppercase">Bergabung Sejak</span>
          <span class="text-xs font-bold text-slate-700 mt-0.5 block">
            {{ formatDate(currentUser?.dibuat_pada) }}
          </span>
        </div>
      </div>
    </div>

    <!-- 2. KELOLA 3 ALAMAT USAHA -->
    <div class="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            3 Alamat Usaha
          </h3>
          <p class="text-xs text-slate-600 font-medium">Titik acak tetap maksimal 1 km (koordinat asli tidak disimpan)</p>
        </div>
        <button
          @click="$emit('open-settings')"
          class="min-h-[44px] px-2 text-xs font-bold text-brand-700 hover:underline"
        >
          Kelola Alamat
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div
          v-for="slotNum in ([1, 2, 3] as const)"
          :key="slotNum"
          class="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1"
        >
          <div class="flex items-center justify-between text-xs font-bold">
            <span class="text-slate-700">Alamat {{ slotNum }}</span>
            <span v-if="getSlot(slotNum)" class="text-emerald-800 font-extrabold text-[10px]">Aktif</span>
            <span v-else class="text-slate-600 font-normal text-[10px]">Kosong</span>
          </div>
          <div class="font-extrabold text-slate-800 text-xs truncate">
            {{ getSlot(slotNum)?.label || 'Belum diatur' }}
          </div>
          <div class="text-[10px] text-slate-600">
            {{ getSlot(slotNum) ? 'Alamat tersimpan' : 'Kelola untuk menambahkan alamat' }}
          </div>
        </div>
      </div>
    </div>

    <!-- 3. POSTINGAN SAYA -->
    <div class="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            Postingan Bahan Saya
          </h3>
          <p class="text-xs text-slate-600 font-medium">
            {{ myActiveListingsCount }} postingan aktif
          </p>
        </div>
        <button
          @click="$emit('open-upload')"
          class="min-h-[44px] px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1"
        >
          <span>+ Unggah Pasokan</span>
        </button>
      </div>

      <div v-if="myListings.length > 0" class="space-y-2.5">
        <div
          v-for="item in myListings"
          :key="item.id"
          class="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div class="flex items-center gap-3">
            <img
              :src="item.foto_urls[0] || 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=200&q=80'"
              class="w-12 h-12 rounded-xl object-cover shrink-0"
            />
            <div>
              <div class="flex items-center gap-1.5">
                <span
                  :class="[
                    'text-[10px] font-black uppercase px-2 py-0.2 rounded-md',
                    item.status === 'aktif' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  ]"
                >
                  {{ item.status }}
                </span>
                <span class="text-xs text-slate-400 font-bold">•</span>
                <span class="text-xs font-bold text-slate-600">Stok: {{ item.stok }} {{ item.satuan }}</span>
              </div>
              <h4 class="text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5">
                {{ item.judul }}
              </h4>
            </div>
          </div>

          <div v-if="editingListingId === item.id" class="grid w-full gap-2 sm:grid-cols-2">
            <input v-model="editTitle" aria-label="Judul listing" class="min-h-10 rounded-lg border border-slate-300 px-2 text-xs">
            <input v-model="editDescription" aria-label="Deskripsi listing" class="min-h-10 rounded-lg border border-slate-300 px-2 text-xs">
            <button type="button" @click="saveListing(item.id)" class="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Simpan Edit</button>
            <button type="button" @click="editingListingId = null" class="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">Batal</button>
          </div>
          <div v-else class="flex flex-wrap items-center gap-2 shrink-0">
            <button v-if="item.status === 'aktif'" @click="startEdit(item)"
              class="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100">
              Edit
            </button>
            <button
              v-if="item.status === 'aktif'"
              @click="handleCloseListing(item.id)"
              class="min-h-[44px] min-w-[44px] px-3 py-1 text-xs font-bold text-[#B91C1C] hover:bg-red-50 rounded-lg border border-red-200 transition"
            >
              Tutup
            </button>
            <button v-if="item.status === 'aktif'" @click="extendListing(item)"
              class="min-h-[44px] rounded-lg border border-emerald-300 px-3 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-50">
              Perpanjang +14 hari
            </button>
            <button v-if="item.status === 'aktif'" @click="markListingDone(item.id)"
              class="min-h-[44px] rounded-lg border border-amber-300 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-50">
              Tandai Dipesan / Selesai
            </button>
          </div>
        </div>
      </div>

      <div v-else class="text-center py-6 text-slate-600 text-xs">
        Anda belum mengunggah postingan pasokan. Klik tombol di atas untuk mulai menawarkan pasokan usaha!
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';
import { showToast } from '../composables/useToast';

const emit = defineEmits(['open-settings', 'open-upload', 'logged-out']);

const {
  currentUser,
  myLocationSlots,
  myListings,
  myActiveListingsCount,
  myPersonalImpact,
  updateListing,
  logout
} = useWasteApp();

async function handleLogout() {
  const ok = await logout();
  if (ok) emit('logged-out');
}
const editingListingId = ref<string | null>(null);
const editTitle = ref('');
const editDescription = ref('');

function getSlot(slotNum: 1 | 2 | 3) {
  return myLocationSlots.value.find((s) => s.slot_nomor === slotNum);
}

function startEdit(item: { id: string; judul: string; deskripsi: string }) {
  editingListingId.value = item.id;
  editTitle.value = item.judul;
  editDescription.value = item.deskripsi;
}

async function saveListing(id: string) {
  if (!editTitle.value.trim() || !editDescription.value.trim()) {
    showToast('Judul dan deskripsi listing wajib diisi.', 'error');
    return;
  }
  if (await updateListing(id, { judul: editTitle.value.trim(), deskripsi: editDescription.value.trim() })) {
    editingListingId.value = null;
    showToast('Listing berhasil diperbarui.', 'success');
  }
}

async function handleCloseListing(id: string) {
  if (await updateListing(id, { status: 'disembunyikan' })) showToast('Listing ditutup dari pencarian.', 'success');
}

async function extendListing(item: { id: string; dibuat_pada: string; masa_tayang_jam?: number }) {
  const duration = (item.masa_tayang_jam || 168) * 3600000;
  const expiration = new Date(item.dibuat_pada).getTime() + duration;
  const renewedStart = Math.max(Date.now(), expiration) - duration + 14 * 24 * 3600000;
  if (await updateListing(item.id, { status: 'aktif', dibuat_pada: new Date(renewedStart).toISOString() })) {
    showToast('Masa tayang listing diperpanjang 14 hari.', 'success');
  }
}

async function markListingDone(id: string) {
  if (await updateListing(id, { status: 'habis' })) showToast('Listing ditandai dipesan / selesai.', 'success');
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
  } catch {
    return '-';
  }
}
</script>
