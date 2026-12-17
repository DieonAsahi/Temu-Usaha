<template>
  <!-- Modal Laporkan Konten sesuai Figma DESAIN FIKS 21:1798 -->
  <div class="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F2A24]/40 p-4" @click.self="emit('close')">
    <form role="dialog" aria-modal="true" aria-labelledby="report-title" class="flex max-h-[88dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-[20px] border border-[#D7E0DD] bg-white shadow-xl" @submit.prevent="handleSubmit">
      <header class="flex shrink-0 items-start justify-between gap-3 border-b border-[#D7E0DD] px-6 py-5">
        <div>
          <h2 id="report-title" class="text-[20px] font-semibold leading-[28px] text-[#0F2A24]">Laporkan Konten</h2>
          <p class="mt-0.5 text-[13px] text-[#4B5F59]">Laporanmu bersifat privat dan hanya dilihat admin.</p>
        </div>
        <button type="button" aria-label="Tutup modal Laporkan Konten" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#4B5F59] hover:bg-[#F7FAF9]" @click="emit('close')"><UiIcon name="x" :size="18" /></button>
      </header>

      <div class="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div class="flex items-center gap-3.5 rounded-[12px] border border-[#D7E0DD] bg-white p-3.5">
          <img v-if="targetImage" :src="targetImage" alt="" class="h-12 w-12 shrink-0 rounded-[8px] bg-[#F2F6F5] object-cover" />
          <span v-else class="flex h-12 w-12 shrink-0 items-center justify-center rounded-[8px] bg-[#F2F6F5] text-[#4B5F59]"><UiIcon :name="targetType === 'profile' ? 'user' : 'package'" :size="20" /></span>
          <div class="min-w-0">
            <p class="truncate text-[14px] font-semibold text-[#0F2A24]">{{ targetTitle }}</p>
            <p class="truncate text-[12.5px] text-[#4B5F59]">{{ targetSubtitleText }}</p>
          </div>
        </div>

        <fieldset>
          <legend class="text-[13px] font-medium text-[#0F2A24]">Alasan Laporan <span class="text-[#B91C1C]">*</span></legend>
          <div class="mt-2.5 space-y-2.5" role="radiogroup">
            <label
              v-for="reason in REASONS"
              :key="reason"
              :class="[
                'flex w-full cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-3 transition-colors',
                alasan === reason ? 'border-[#065F46] bg-[#EEF6F3]' : 'border-[#D7E0DD] bg-white hover:border-[#B9C9C3]'
              ]"
            >
              <input v-model="alasan" type="radio" name="alasan" :value="reason" class="sr-only" />
              <span
                :class="[
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                  alasan === reason ? 'border-[#065F46] bg-[#065F46]' : 'border-[#D7E0DD] bg-white'
                ]"
              >
                <span v-if="alasan === reason" class="h-2 w-2 rounded-full bg-white" />
              </span>
              <span :class="['text-[14px]', alasan === reason ? 'font-semibold text-[#0F2A24]' : 'font-medium text-[#0F2A24]']">{{ reason }}</span>
            </label>
          </div>
          <p v-if="errors.alasan" class="mt-1.5 text-[12px] text-[#B91C1C]">{{ errors.alasan }}</p>
        </fieldset>

        <div>
          <label for="report-note" class="text-[13px] font-medium text-[#0F2A24]">Keterangan</label>
          <textarea
            id="report-note"
            v-model="catatan"
            rows="3"
            maxlength="500"
            class="mt-1.5 min-h-[88px] w-full rounded-[10px] border border-[#D7E0DD] px-3.5 py-2.5 text-[14px] text-[#0F2A24] placeholder:text-[#7A8C86] focus:border-[#065F46] focus:outline-none"
            placeholder="Jelaskan singkat apa yang tidak sesuai."
          />
          <p class="mt-1 text-right text-[11px] text-[#7A8C86]">{{ catatan.length }}/500</p>
        </div>

        <div>
          <p class="text-[13px] font-medium text-[#0F2A24]">Bukti Foto <span class="text-[#B91C1C]">*</span> <span class="font-normal text-[#4B5F59]">({{ photos.length }}/{{ MAX_PHOTOS }})</span></p>
          <button
            v-if="photos.length < MAX_PHOTOS"
            type="button"
            :class="[
              'mt-2 flex w-full items-center gap-3.5 rounded-[12px] border border-dashed bg-[#F7FAF9] px-4 py-3.5 text-left transition-colors hover:bg-[#EEF6F3]',
              errors.foto ? 'border-[#B91C1C]' : 'border-[#D7E0DD]'
            ]"
            @click="fileInput?.click()"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E3F1EC] text-[#065F46]"><UiIcon name="image" :size="18" /></span>
            <span>
              <span class="block text-[13px] font-semibold text-[#0F2A24]">{{ isProcessing ? 'Memproses foto…' : photos.length ? 'Tambah foto bukti' : 'Unggah foto bukti' }}</span>
              <span class="block text-[12px] text-[#4B5F59]">Maks. {{ MAX_PHOTOS }} foto JPG/PNG/WebP, masing-masing 5 MB · metadata lokasi EXIF dihapus otomatis.</span>
            </span>
          </button>
          <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" multiple class="hidden" @change="pickFile" />
          <div v-for="(photo, index) in photos" :key="photo.id" class="mt-2 flex items-center gap-3 rounded-[10px] border border-[#D7E0DD] bg-white px-3.5 py-2.5">
            <img :src="photo.data" :alt="`Pratinjau bukti ${index + 1}`" class="h-10 w-10 shrink-0 rounded-[8px] object-cover" />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-[13px] font-medium text-[#0F2A24]">{{ photo.name }}</span>
              <span class="block text-[11px] text-[#4B5F59]">{{ photo.size }}</span>
            </span>
            <button type="button" :aria-label="`Hapus ${photo.name}`" class="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#4B5F59] hover:bg-[#FEF2F2] hover:text-[#B91C1C]" @click="removePhoto(photo.id)"><UiIcon name="trash" :size="16" /></button>
          </div>
          <p v-if="errors.foto" class="mt-1.5 text-[12px] text-[#B91C1C]">{{ errors.foto }}</p>
        </div>
      </div>

      <footer class="flex shrink-0 items-center justify-between gap-3 border-t border-[#D7E0DD] bg-white px-6 py-4">
        <button type="button" class="px-2 py-2 text-[13px] font-medium text-[#0F2A24] hover:text-[#065F46]" @click="emit('close')">Batal</button>
        <button
          type="submit"
          :disabled="isSubmitting"
          class="inline-flex h-[40px] items-center gap-2 rounded-[10px] bg-[#065F46] px-5 text-[13px] font-medium text-white hover:bg-[#054E3A] disabled:opacity-50"
        >
          <UiIcon name="flag" :size="16" />
          <span>{{ isSubmitting ? 'Mengirim...' : 'Kirim Laporan' }}</span>
        </button>
      </footer>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import type { TargetLaporan, WasteListing } from '../types';
import { useWasteApp } from '../composables/useWasteApp';
import { useModalDismiss } from '../composables/useModalDismiss';
import UiButton from './ui/UiButton.vue';
import UiIcon from './ui/UiIcon.vue';
import { inputClass } from './ui/inputClass';

const REASONS = ['Informasi menyesatkan', 'Konten tidak pantas', 'Dugaan akun palsu', 'Barang palsu', 'Spam atau iklan berulang'];

const props = defineProps<{
  listing?: WasteListing | null;
  targetType?: TargetLaporan;
  targetId?: string;
  targetTitle?: string;
  targetSubtitle?: string;
  targetImage?: string;
  terlaporId?: string;
  terlaporNama?: string;
}>();
const emit = defineEmits(['close']);
const isOpen = ref(true);
useModalDismiss(isOpen, () => emit('close'));

const { submitReport } = useWasteApp();
const alasan = ref('');
const catatan = ref('');
const MAX_PHOTOS = 3;
const photos = ref<Array<{ id: number; data: string; name: string; size: string }>>([]);
let photoSeq = 0;
const isSubmitting = ref(false);
const isProcessing = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);
const errors = reactive({ alasan: '', foto: '' });

const targetType = computed<TargetLaporan>(() => props.targetType || 'listing');
const targetId = computed(() => props.targetId || props.listing?.id || '');
const targetTitle = computed(() => props.targetTitle || props.listing?.judul || 'Konten katalog');
const TYPE_LABEL: Record<string, string> = { listing: 'Postingan', product: 'Barang', profile: 'Profil', deal: 'Transaksi' };
const targetSubtitleText = computed(() => [TYPE_LABEL[targetType.value] || 'Konten', props.targetSubtitle || props.terlaporNama || props.listing?.nama_tampilan].filter(Boolean).join(' · '));

async function pickFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files || []);
  input.value = '';
  if (!files.length) return;
  const room = MAX_PHOTOS - photos.value.length;
  if (files.length > room) errors.foto = `Maksimal ${MAX_PHOTOS} foto. Foto lebihnya tidak ditambahkan.`;
  isProcessing.value = true;
  try {
    for (const file of files.slice(0, Math.max(0, room))) {
      if (file.size > 5 * 1024 * 1024) { errors.foto = `${file.name} lebih dari 5 MB.`; continue; }
      try {
        const data = await stripAndResize(file);
        const size = file.size > 1024 * 1024 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
        photos.value.push({ id: ++photoSeq, data, name: file.name, size });
        if (files.length <= room) errors.foto = '';
      } catch {
        errors.foto = 'Foto belum dapat diproses. Coba berkas lain.';
      }
    }
  } finally {
    isProcessing.value = false;
  }
}

function removePhoto(id: number) {
  photos.value = photos.value.filter((p) => p.id !== id);
}

/** Gambar ulang lewat canvas: metadata EXIF (termasuk lokasi) ikut terbuang. */
function stripAndResize(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext('2d');
        if (!context) return reject(new Error('canvas'));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      image.onerror = reject;
      image.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleSubmit() {
  errors.alasan = alasan.value ? '' : 'Pilih satu alasan laporan.';
  errors.foto = photos.value.length ? '' : 'Lampirkan minimal satu foto bukti.';
  if (errors.alasan || errors.foto) return;
  isSubmitting.value = true;
  try {
    const res = await submitReport({
      target_type: targetType.value,
      target_id: targetId.value,
      target_judul: targetTitle.value,
      terlapor_id: props.terlaporId || props.listing?.user_id,
      terlapor_nama: props.terlaporNama || props.listing?.nama_tampilan || '',
      alasan: alasan.value,
      catatan: catatan.value,
      foto_bukti: photos.value[0].data,
      foto_bukti_tambahan: photos.value.slice(1).map((p) => p.data)
    });
    if (res.success) emit('close');
  } finally {
    isSubmitting.value = false;
  }
}
</script>
