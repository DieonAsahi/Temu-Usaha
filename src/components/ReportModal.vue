<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-4" @click.self="emit('close')">
    <div
      class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl"
    >
      <!-- Header Modal -->
      <div class="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <div>
          <h2 class="text-base sm:text-lg font-black text-slate-900">
            Laporkan Pelanggaran
          </h2>
          <p class="text-[11px] text-slate-500 font-medium">
            Laporan pengaduan wajib menyertakan foto bukti fisik
          </p>
        </div>
        <button
          type="button"
          aria-label="Tutup form laporan"
          @click="$emit('close')"
          class="min-h-[44px] min-w-[44px] rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 flex items-center justify-center text-sm font-bold transition"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <!-- Body Form -->
      <form @submit.prevent="handleSubmit" class="flex min-h-0 flex-1 flex-col">
        <div class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
        <!-- Rincian Target yang Dilaporkan -->
        <div class="p-3 bg-red-50/70 border border-red-200 rounded-2xl text-xs space-y-1">
          <div class="text-red-800 font-bold uppercase text-[10px]">Target Pengaduan</div>
          <div class="font-black text-slate-900">
            {{ targetTitle }}
          </div>
          <div v-if="terlaporNama" class="text-slate-600 font-medium text-[11px]">
            Pengguna terlapor: <strong class="text-slate-900">{{ terlaporNama }}</strong>
          </div>
        </div>

        <!-- 1. Alasan Pengaduan -->
        <div class="space-y-1">
          <label class="text-xs font-bold text-slate-700">
            Alasan Pengaduan <strong class="text-red-500">*</strong>
          </label>
          <select
            v-model="alasan"
            required
            class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-red-500"
          >
            <option value="" disabled>-- Pilih Alasan Pelanggaran --</option>
            <option value="Bahan Kimia Berbahaya / Medis">Bahan Kimia Berbahaya / Medis (Baterai, Aki, Obat, dan sejenisnya)</option>
            <option value="Barang Tidak Sesuai Deskripsi / Rusak">Barang Tidak Sesuai Deskripsi / Rusak / Bercampur Sampah</option>
            <option value="Alamat Fiktif / Tidak Bisa Ditemui">Alamat Fiktif / Rekan Tidak Bisa Ditemui</option>
            <option value="Perilaku Mengganggu / Penipuan">Perilaku Kasar / Meminta Uang Transfer di Muka</option>
            <option value="Lainnya">Pelanggaran Aturan Lainnya</option>
          </select>
        </div>

        <!-- 2. Catatan Rincian Kejadian -->
        <div class="space-y-1">
          <label class="text-xs font-bold text-slate-700">
            Rincian & Kronologi Kejadian <strong class="text-red-500">*</strong>
          </label>
          <textarea
            v-model="catatan"
            required
            rows="3"
            placeholder="Jelaskan secara jelas apa yang terjadi saat Anda memeriksa barang atau menghubungi rekan..."
            class="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-red-500"
          ></textarea>
        </div>

        <!-- 3. Foto bukti -->
        <div class="space-y-2 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
          <div class="flex items-center justify-between">
            <label class="text-xs font-bold text-slate-800">
              Foto Bukti Fisik <strong class="text-red-500">* (Wajib)</strong>
            </label>
            <span class="text-[10px] text-red-600 font-extrabold uppercase">Wajib Dilampirkan</span>
          </div>

          <!-- Preview Foto Bukti -->
          <div v-if="fotoBukti" class="relative w-32 h-32 rounded-2xl overflow-hidden border border-slate-300 shadow-sm">
            <img :src="fotoBukti" class="w-full h-full object-cover" />
            <button
              type="button"
              aria-label="Hapus foto bukti"
              @click="fotoBukti = ''"
              class="absolute top-1 right-1 min-h-[44px] min-w-[44px] bg-[#B91C1C] text-white rounded-full flex items-center justify-center text-xs font-bold shadow"
            >
              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
                <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div v-else class="space-y-2">
            <div class="flex gap-2">
              <button
                type="button"
                @click="setSamplePhoto('https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80')"
                class="min-h-[44px] px-3 py-1.5 bg-white border border-slate-300 hover:border-red-400 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                + Lampirkan Foto Bukti Sampah Kotor
              </button>
              <button
                type="button"
                @click="setSamplePhoto('https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=600&q=80')"
                class="min-h-[44px] px-3 py-1.5 bg-white border border-slate-300 hover:border-red-400 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                + Foto Bahan Terlarang
              </button>
            </div>
            <p class="text-[11px] text-slate-500 leading-relaxed">
              Laporan tanpa foto bukti fisik tidak akan diproses oleh tim pengawas platform.
            </p>
          </div>
        </div>

        </div>
        <!-- Tombol Kirim -->
        <div class="shrink-0 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5">
          <button
            type="submit"
            :disabled="!fotoBukti || isSubmitting"
            class="w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 active:scale-95 text-white font-black text-xs sm:text-sm rounded-2xl shadow-lg shadow-red-600/30 transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <span>Kirim Laporan Pengaduan</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { WasteListing, TargetLaporan } from '../types';
import { useWasteApp } from '../composables/useWasteApp';
import { showToast } from '../composables/useToast';
import { useModalDismiss } from '../composables/useModalDismiss';

const props = defineProps<{
  listing?: WasteListing | null;
  targetType?: TargetLaporan;
  targetId?: string;
  targetTitle?: string;
  terlaporNama?: string;
}>();

const emit = defineEmits(['close']);
const isOpen = ref(true);
useModalDismiss(isOpen, () => emit('close'));

const { submitReport } = useWasteApp();

const alasan = ref('');
const catatan = ref('');
const fotoBukti = ref('https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80');
const isSubmitting = ref(false);

const targetType = computed<TargetLaporan>(() => {
  return props.targetType || 'listing';
});

const targetId = computed<string>(() => {
  return props.targetId || props.listing?.id || 'target-id';
});

const targetTitle = computed<string>(() => {
  return props.targetTitle || props.listing?.judul || 'Postingan Katalog';
});

const terlaporNama = computed<string>(() => {
  return props.terlaporNama || props.listing?.nama_tampilan || '';
});

function setSamplePhoto(url: string) {
  fotoBukti.value = url;
}

async function handleSubmit() {
  if (!fotoBukti.value) {
    showToast('Foto bukti wajib dilampirkan!');
    return;
  }

  isSubmitting.value = true;
  try {
    const res = await submitReport({
      target_type: targetType.value,
      target_id: targetId.value,
      target_judul: targetTitle.value,
      terlapor_id: props.listing?.user_id,
      terlapor_nama: terlaporNama.value,
      alasan: alasan.value,
      catatan: catatan.value,
      foto_bukti: fotoBukti.value
    });

    if (res.success) {
      emit('close');
    }
  } finally {
    isSubmitting.value = false;
  }
}
</script>
