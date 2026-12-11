<template>
  <!-- Modal Laporkan Konten sesuai Figma DESAIN FIKS 21:1798 -->
  <div class="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4" @click.self="emit('close')">
    <form role="dialog" aria-modal="true" aria-labelledby="report-title" class="flex max-h-[92dvh] w-full max-w-[640px] flex-col overflow-hidden rounded-modal border border-line bg-white shadow-overlay" @submit.prevent="handleSubmit">
      <header class="flex items-start justify-between gap-3 border-b border-line px-8 py-5">
        <div>
          <h2 id="report-title" class="text-xl font-semibold text-ink">Laporkan Konten</h2>
          <p class="text-sm text-ink-2">Laporanmu bersifat privat dan hanya dilihat admin.</p>
        </div>
        <button type="button" aria-label="Tutup modal Laporkan Konten" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="emit('close')"><UiIcon name="x" :size="18" /></button>
      </header>

      <div class="flex-1 space-y-6 overflow-y-auto px-8 py-8">
        <div class="flex items-center gap-4 rounded-card border border-line bg-surface-soft p-4">
          <img v-if="targetImage" :src="targetImage" alt="" class="h-12 w-12 shrink-0 rounded-control object-cover" />
          <span v-else class="flex h-12 w-12 shrink-0 items-center justify-center rounded-control border border-line bg-white text-ink-2"><UiIcon :name="targetType === 'profile' ? 'user' : 'package'" :size="20" /></span>
          <div class="min-w-0"><p class="truncate text-sm font-semibold text-ink">{{ targetTitle }}</p><p class="truncate text-sm text-ink-2">{{ targetSubtitleText }}</p></div>
        </div>

        <fieldset>
          <legend class="flex items-center gap-2 text-sm font-medium text-ink">Alasan Laporan <span class="micro-label text-ink-3">Wajib</span></legend>
          <div class="mt-2 space-y-2" role="radiogroup">
            <label v-for="reason in REASONS" :key="reason" :class="['flex min-h-[52px] cursor-pointer items-center gap-3 rounded-card border px-4', alasan === reason ? 'border-brand bg-mint-tint' : 'border-line hover:bg-surface-soft']">
              <input v-model="alasan" type="radio" name="alasan" :value="reason" class="h-4 w-4 accent-brand" />
              <span class="text-sm font-medium text-ink">{{ reason }}</span>
            </label>
          </div>
          <p v-if="errors.alasan" class="mt-1.5 text-sm text-danger">{{ errors.alasan }}</p>
        </fieldset>

        <div>
          <label for="report-note" class="flex items-center gap-2 text-sm font-medium text-ink">Keterangan <span class="micro-label text-ink-3">Opsional</span></label>
          <textarea id="report-note" v-model="catatan" rows="4" maxlength="500" :class="[inputClass, 'mt-1.5 min-h-[96px] py-3']" placeholder="Jelaskan singkat apa yang tidak sesuai." />
        </div>

        <div>
          <p class="flex items-center gap-2 text-sm font-medium text-ink">Bukti Foto <span class="micro-label text-ink-3">Wajib</span></p>
          <button type="button" :class="['mt-2 flex w-full items-center gap-4 rounded-card border border-dashed px-4 py-4 text-left hover:bg-surface-soft', errors.foto ? 'border-danger' : 'border-line']" @click="fileInput?.click()">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-mint-tint text-brand"><UiIcon name="image" :size="18" /></span>
            <span><span class="block text-sm font-semibold text-ink">{{ isProcessing ? 'Memproses foto…' : 'Unggah foto bukti' }}</span><span class="block text-sm text-ink-2">JPG atau PNG, maks. 5 MB. Data lokasi di foto dihapus otomatis.</span></span>
          </button>
          <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="pickFile" />
          <div v-if="fotoBukti" class="mt-2 flex items-center gap-3 rounded-card border border-line px-4 py-3">
            <img :src="fotoBukti" alt="Pratinjau bukti" class="h-10 w-10 shrink-0 rounded-control object-cover" />
            <span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium text-ink">{{ fileName }}</span><span class="block text-xs text-ink-2">{{ fileSize }}</span></span>
            <button type="button" :aria-label="`Hapus ${fileName}`" class="flex h-8 w-8 items-center justify-center rounded-control text-ink-2 hover:bg-danger-bg hover:text-danger" @click="fotoBukti = ''"><UiIcon name="trash" :size="16" /></button>
          </div>
          <p v-if="errors.foto" class="mt-1.5 text-sm text-danger">{{ errors.foto }}</p>
        </div>
      </div>

      <footer class="flex items-center justify-between border-t border-line px-8 py-4">
        <UiButton variant="ghost" @click="emit('close')">Batal</UiButton>
        <UiButton type="submit" :loading="isSubmitting"><template #icon><UiIcon name="flag" :size="16" /></template>Kirim Laporan</UiButton>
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
const fotoBukti = ref('');
const fileName = ref('');
const fileSize = ref('');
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
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { errors.foto = 'Ukuran foto maksimal 5 MB.'; return; }
  isProcessing.value = true;
  try {
    fotoBukti.value = await stripAndResize(file);
    fileName.value = file.name;
    fileSize.value = file.size > 1024 * 1024 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    errors.foto = '';
  } catch {
    errors.foto = 'Foto belum dapat diproses. Coba berkas lain.';
  } finally {
    isProcessing.value = false;
  }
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
  errors.foto = fotoBukti.value ? '' : 'Lampirkan satu foto bukti.';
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
      foto_bukti: fotoBukti.value
    });
    if (res.success) emit('close');
  } finally {
    isSubmitting.value = false;
  }
}
</script>
