<template>
  <div class="space-y-5 pb-16">
    <!-- Header Banner Patungan Angkut -->
    <div class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div class="max-w-2xl space-y-2">
        <div class="text-xs font-bold text-emerald-800">
          Pengambilan Bersama
        </div>
        <h1 class="text-xl sm:text-2xl font-extrabold font-heading tracking-tight text-slate-900">
          Pengambilan Bersama Pasokan Lokal
        </h1>
        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Bagi biaya angkutan dengan UMKM lain saat mengambil pasokan pada rute yang sama.
        </p>

        <div class="pt-2">
          <button
            type="button"
            @click="openNewKloterModal"
            class="bg-[#065F46] hover:bg-[#064E3B] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl min-h-[44px] transition"
          >
            <span>Buka Kloter Patungan Baru</span>
          </button>
        </div>
      </div>

    </div>

    <!-- Filter & Status Bar -->
    <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
      <div class="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
        <button
          v-for="st in ['semua', 'terbuka', 'penuh']"
          :key="st"
          type="button"
          @click="statusFilter = st"
          :class="[
            'min-h-[44px] text-xs font-bold px-3.5 py-1.5 rounded-xl capitalize transition',
            statusFilter === st
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          ]"
        >
          {{ st === 'semua' ? 'Semua Kloter' : st }}
        </button>
      </div>

      <span class="text-xs text-slate-500 self-end sm:self-center">
        Tersedia <strong>{{ filteredPickups.length }}</strong> kloter aktif
      </span>
    </div>

    <!-- List Kloter Cards -->
    <div v-if="filteredPickups.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <GroupPickupCard
        v-for="item in filteredPickups"
        :key="item.id"
        :pickup="item"
        @join-kloter="openJoinModal"
        @leave-kloter="$emit('leave-pickup', $event)"
      />
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 shadow-sm"
    >
      <h3 class="font-heading font-bold text-slate-800 text-base">Belum ada kloter patungan</h3>
      <p class="text-xs text-slate-500 max-w-md mx-auto">
        Belum ada kloter patungan angkut dengan status ini. Jadilah ketua grup pertama untuk membagi ongkos logistik bersama rekan UMKM!
      </p>
      <button
        type="button"
        @click="openNewKloterModal"
        class="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 px-4 py-2 rounded-xl"
      >
        <span>Buat Kloter Baru Sekarang</span>
      </button>
    </div>

    <!-- MODAL GABUNG KLOTER -->
    <div
      v-if="activeJoinPickup"
      class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      @click.self="activeJoinPickup = null"
    >
      <div class="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <h3 class="font-heading font-bold text-base text-slate-900">Gabung Kloter Patungan</h3>
          </div>
          <button
            type="button"
            aria-label="Tutup gabung kloter"
            @click="activeJoinPickup = null"
            class="min-h-[44px] min-w-[44px] text-slate-600 hover:text-slate-800 hover:bg-slate-100 text-lg flex items-center justify-center rounded-xl"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
              <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div class="bg-slate-50 rounded-2xl p-3 border border-slate-100 text-xs space-y-1">
          <p class="font-bold text-slate-800">{{ activeJoinPickup.judul_kloter }}</p>
          <p class="text-slate-500">Bahan: {{ activeJoinPickup.listing_judul }}</p>
          <p class="text-emerald-700 font-bold">
            Sisa Kuota Tersedia: {{ Math.max(0, activeJoinPickup.target_volume - activeJoinPickup.volume_terkumpul) }} {{ activeJoinPickup.satuan }}
          </p>
          <p class="text-amber-800 font-bold">
            Estimasi Biaya Patungan: Rp {{ (activeJoinPickup.estimasi_patungan_per_orang || 0).toLocaleString('id-ID') }}
          </p>
        </div>

        <form @submit.prevent="submitJoinKloter" class="space-y-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">
              Berapa volume bahan yang ingin Anda ambil? ({{ activeJoinPickup.satuan }}) *
            </label>
            <input
              v-model.number="joinVolume"
              type="number"
              min="1"
              :max="Math.max(1, activeJoinPickup.target_volume - activeJoinPickup.volume_terkumpul)"
              required
              class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white min-h-[44px]"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">
              Catatan untuk Ketua Grup (Opsional)
            </label>
            <input
              v-model="joinCatatan"
              type="text"
              placeholder="Misal: Saya bawa karung sendiri / jemput di area kumpul"
              class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white min-h-[44px]"
            />
          </div>

          <p v-if="joinError" class="text-xs text-rose-600 font-bold">
            {{ joinError }}
          </p>

          <div class="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              @click="activeJoinPickup = null"
              class="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 min-h-[44px]"
            >
              Batal
            </button>
            <button
              type="submit"
              class="px-5 py-2.5 rounded-xl bg-[#065F46] hover:bg-[#064E3B] text-white text-xs font-bold min-h-[44px]"
            >
              Konfirmasi Bergabung
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL BUKA KLOTER BARU -->
    <div
      v-if="isNewKloterModalOpen"
      class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      @click.self="isNewKloterModalOpen = false"
    >
      <div class="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4 my-8">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <h3 class="font-heading font-bold text-base text-slate-900">Buka Kloter Patungan Baru</h3>
          </div>
          <button
            type="button"
            aria-label="Tutup form kloter"
            @click="isNewKloterModalOpen = false"
            class="min-h-[44px] min-w-[44px] text-slate-600 hover:text-slate-800 hover:bg-slate-100 text-lg flex items-center justify-center rounded-xl"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
              <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <form @submit.prevent="submitNewKloter" class="space-y-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">
              Pilih Pasokan Usaha *
            </label>
            <select
              v-model="newKloterListingId"
              required
              class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
            >
              <option value="" disabled>-- Pilih pasokan aktif untuk diangkut --</option>
              <option
                v-for="l in activeListings"
                :key="l.id"
                :value="l.id"
              >
                {{ l.judul }} (Tersedia: {{ l.stok }} {{ l.satuan }}) - {{ l.nama_toko_profesi || l.nama_tampilan }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">
              Judul Kloter Patungan *
            </label>
            <input
              v-model="newKloterJudul"
              type="text"
              required
              placeholder="Misal: Patungan Angkut Serbuk Kayu Jati 20 Karung"
              class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                Target Total Kuota *
              </label>
              <input
                v-model.number="newKloterTargetVolume"
                type="number"
                min="1"
                required
                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                Alokasi Pribadi Anda *
              </label>
              <input
                v-model.number="newKloterVolumePribadi"
                type="number"
                min="1"
                :max="newKloterTargetVolume || 9999"
                required
                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
              />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                Tanggal Rencana Angkut *
              </label>
              <input
                v-model="newKloterTanggal"
                type="date"
                required
                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                Estimasi Patungan / Orang (Rp) *
              </label>
              <input
                v-model.number="newKloterBiaya"
                type="number"
                min="0"
                step="5000"
                required
                placeholder="Misal: 35000"
                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">
              Area Kumpul / Titik Temu Pengambilan *
            </label>
            <input
              v-model="newKloterArea"
              type="text"
              required
              placeholder="Misal: Depan Kantor Kecamatan Gayungan, Surabaya"
              class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
            />
          </div>

          <p v-if="newKloterError" class="text-xs text-rose-600 font-bold">
            {{ newKloterError }}
          </p>

          <div class="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              @click="isNewKloterModalOpen = false"
              class="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 min-h-[44px]"
            >
              Batal
            </button>
            <button
              type="submit"
              class="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm min-h-[44px]"
            >
              Buka Kloter Patungan
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { GroupPickup, WasteListing } from '../types';
import GroupPickupCard from './GroupPickupCard.vue';
import { useModalDismiss } from '../composables/useModalDismiss';

const props = defineProps<{
  pickups: GroupPickup[];
  activeListings: WasteListing[];
}>();

const emit = defineEmits<{
  (e: 'join-pickup', payload: { pickupId: string; volume: number; catatan?: string }): void;
  (e: 'leave-pickup', pickupId: string): void;
  (e: 'create-kloter', payload: {
    listing_id: string;
    judul_kloter: string;
    target_volume: number;
    satuan: string;
    tanggal_rencana: string;
    area_kumpul: string;
    estimasi_patungan_per_orang: number;
    volume_pribadi: number;
    catatan_pribadi?: string;
  }): void;
}>();

const statusFilter = ref<string>('semua');
const activeJoinPickup = ref<GroupPickup | null>(null);
const isJoinModalOpen = computed(() => activeJoinPickup.value !== null);
useModalDismiss(isJoinModalOpen, () => { activeJoinPickup.value = null; });
const joinVolume = ref<number>(1);
const joinCatatan = ref<string>('');
const joinError = ref<string>('');

const isNewKloterModalOpen = ref(false);
useModalDismiss(isNewKloterModalOpen, () => { isNewKloterModalOpen.value = false; });
const newKloterListingId = ref('');
const newKloterJudul = ref('');
const newKloterTargetVolume = ref<number>(10);
const newKloterVolumePribadi = ref<number>(5);
const newKloterTanggal = ref(new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10));
const newKloterBiaya = ref<number>(30000);
const newKloterArea = ref('');
const newKloterError = ref('');

const filteredPickups = computed(() => {
  if (statusFilter.value === 'semua') return props.pickups;
  return props.pickups.filter(p => p.status === statusFilter.value);
});

function openJoinModal(pickup: GroupPickup) {
  activeJoinPickup.value = pickup;
  const sisa = Math.max(1, pickup.target_volume - pickup.volume_terkumpul);
  joinVolume.value = Math.min(5, sisa);
  joinCatatan.value = '';
  joinError.value = '';
}

function submitJoinKloter() {
  if (!activeJoinPickup.value) return;
  const sisa = activeJoinPickup.value.target_volume - activeJoinPickup.value.volume_terkumpul;
  if (joinVolume.value <= 0 || joinVolume.value > sisa) {
    joinError.value = `Volume harus antara 1 dan ${sisa} ${activeJoinPickup.value.satuan}.`;
    return;
  }

  emit('join-pickup', {
    pickupId: activeJoinPickup.value.id,
    volume: joinVolume.value,
    catatan: joinCatatan.value
  });
  activeJoinPickup.value = null;
}

function openNewKloterModal() {
  newKloterListingId.value = props.activeListings[0]?.id || '';
  newKloterJudul.value = '';
  newKloterTargetVolume.value = 15;
  newKloterVolumePribadi.value = 5;
  newKloterBiaya.value = 35000;
  newKloterArea.value = '';
  newKloterError.value = '';
  isNewKloterModalOpen.value = true;
}

function submitNewKloter() {
  const selectedListing = props.activeListings.find(l => l.id === newKloterListingId.value);
  if (!selectedListing) {
    newKloterError.value = 'Silakan pilih pasokan yang valid.';
    return;
  }

  if (newKloterVolumePribadi.value > newKloterTargetVolume.value) {
    newKloterError.value = 'Volume pribadi tidak boleh melebihi target volume total kloter.';
    return;
  }

  emit('create-kloter', {
    listing_id: selectedListing.id,
    judul_kloter: newKloterJudul.value,
    target_volume: newKloterTargetVolume.value,
    satuan: selectedListing.satuan,
    tanggal_rencana: newKloterTanggal.value,
    area_kumpul: newKloterArea.value,
    estimasi_patungan_per_orang: newKloterBiaya.value,
    volume_pribadi: newKloterVolumePribadi.value
  });

  isNewKloterModalOpen.value = false;
}
</script>
