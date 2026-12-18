<template>
  <!-- Pajang / Edit Barang sesuai Figma DESAIN FIKS (8:1922, 8:2198): modal 1040px, form 7 kolom + pratinjau 5 kolom. -->
  <Teleport to="body">
    <div class="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-3 sm:p-6" @click.self="emit('close')">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="qp-title"
        novalidate
        class="flex max-h-[92dvh] w-full max-w-[1040px] flex-col overflow-hidden rounded-modal border border-line bg-white shadow-overlay"
        @submit.prevent="submit"
      >
        <header class="flex shrink-0 items-start justify-between gap-3 border-b border-line px-6 py-4 sm:px-8">
          <div class="min-w-0">
            <h2 id="qp-title" class="text-xl font-semibold text-ink">
              {{ editProduct ? 'Edit Barang' : activeMode === 'request' ? 'Pasang Permintaan Beli' : 'Pajang Barang' }}
            </h2>
            <p class="mt-0.5 text-sm text-ink-2">
              {{
                activeMode === 'request'
                  ? 'Beritahu penjual apa yang kamu cari. Penjual yang tertarik akan menghubungimu lewat chat teks.'
                  : 'Isi detail barang agar UMKM lain bisa menemukan atau patungan bersama.'
              }}
            </p>
          </div>
          <button type="button" aria-label="Tutup modal" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="emit('close')">
            <UiIcon name="x" :size="18" />
          </button>
        </header>

        <div v-if="activeMode === 'product'" class="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          <!-- Form -->
          <div class="space-y-6 px-6 py-6 sm:px-8 lg:col-span-7 lg:overflow-y-auto">
            <div v-if="!editProduct" class="grid grid-cols-2 rounded-full border border-[#D7E0DD] bg-[#F7FAF9] p-1">
              <button
                type="button"
                class="rounded-full bg-[#E3F1EC] py-2 text-sm font-semibold text-[#065F46] transition"
                @click="activeMode = 'product'"
              >
                Pajang Barang
              </button>
              <button
                type="button"
                class="rounded-full py-2 text-sm font-medium text-[#4B5F59] transition hover:text-[#0F2A24]"
                @click="activeMode = 'request'"
              >
                Pasang Permintaan Beli
              </button>
            </div>
            <!-- 1. Foto -->
            <div>
              <p class="text-sm font-medium text-ink">Foto Barang<span class="ml-0.5 text-danger" aria-hidden="true">*</span></p>
              <div class="mt-2 flex items-center gap-4">
                <img v-if="form.foto_produk" :src="form.foto_produk" alt="Pratinjau foto barang" class="h-20 w-20 shrink-0 rounded-control border border-line object-cover" />
                <button v-else type="button" class="flex h-20 w-20 shrink-0 items-center justify-center rounded-control border border-dashed border-line bg-surface-soft text-ink-3 hover:border-teal" aria-label="Pilih foto barang" @click="fileInput?.click()">
                  <UiIcon name="image" :size="22" />
                </button>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-ink">{{ fileLabel || (form.foto_produk ? 'Foto barang' : 'Belum ada foto') }}</p>
                  <p class="text-xs text-ink-3">JPG atau PNG, maks. 5 MB</p>
                  <p v-if="errors.foto" class="mt-1 text-xs text-danger">{{ errors.foto }}</p>
                </div>
                <input ref="fileInput" type="file" accept="image/jpeg,image/png" class="hidden" @change="choosePhoto" />
                <div class="flex shrink-0 gap-1">
                  <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-control px-2.5 text-sm text-ink-2 hover:bg-surface-soft" :disabled="isProcessing" @click="fileInput?.click()">
                    <UiIcon name="image" :size="16" />{{ isProcessing ? 'Memproses…' : form.foto_produk ? 'Ganti' : 'Pilih' }}
                  </button>
                  <button v-if="form.foto_produk" type="button" class="inline-flex h-9 items-center gap-1.5 rounded-control px-2.5 text-sm text-ink-2 hover:bg-surface-soft" @click="removePhoto">
                    <UiIcon name="trash" :size="16" />Hapus
                  </button>
                </div>
              </div>
            </div>

            <!-- 2. Nama -->
            <UiField label="Nama Barang" required :error="errors.judul" for-id="qp-name">
              <input id="qp-name" v-model.trim="form.judul_produk" :class="[inputClass, errors.judul ? inputErrorClass : '']" placeholder="Contoh: Tepung Terigu Protein Sedang" />
            </UiField>

            <!-- 3. Kategori + Bahan -->
            <div class="grid gap-4 sm:grid-cols-2">
              <UiField label="Kategori" required for-id="qp-cat">
                <select id="qp-cat" v-model="form.kategori_kreatif" :class="inputClass">
                  <option v-for="category in categories" :key="category" :value="category">{{ category }}</option>
                </select>
              </UiField>
              <UiField label="Bahan Dasar" helper="Contoh: gandum, kapas, rotan." for-id="qp-bahan">
                <input id="qp-bahan" v-model.trim="form.bahan_dasar" :class="inputClass" />
              </UiField>
            </div>

            <!-- 4. Harga + Satuan -->
            <div class="grid gap-4 sm:grid-cols-2">
              <UiField label="Harga Satuan" required :error="errors.harga" for-id="qp-price">
                <div class="relative">
                  <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-2">Rp</span>
                  <input id="qp-price" v-model.number="form.harga" type="number" min="0" step="100" inputmode="numeric" :class="[inputClass, 'pl-9', errors.harga ? inputErrorClass : '']" />
                </div>
              </UiField>
              <UiField label="Satuan" required for-id="qp-unit">
                <select id="qp-unit" v-model="form.satuan_jual" :class="inputClass">
                  <option v-for="unit in unitOptions" :key="unit" :value="unit">{{ unit }}</option>
                </select>
              </UiField>
            </div>

            <!-- 5. Stok + Minimum -->
            <div class="grid gap-4 sm:grid-cols-2">
              <UiField label="Stok" required :error="errors.stok" helper="Minimal 1." for-id="qp-stock">
                <input id="qp-stock" v-model.number="form.available_stock" type="number" min="0" step="any" inputmode="decimal" :class="[inputClass, errors.stok ? inputErrorClass : '']" />
              </UiField>
              <UiField label="Minimum Pesanan" required :error="errors.min" helper="Minimal 1." for-id="qp-min">
                <input id="qp-min" v-model.number="form.min_order" type="number" min="1" step="1" inputmode="numeric" :class="[inputClass, errors.min ? inputErrorClass : '']" />
              </UiField>
            </div>

            <!-- 6. Harga grosir -->
            <div class="mt-5 rounded-[14px] border border-[#D7E0DD] bg-[#F7FAF9]/70 p-4 sm:p-5">
              <p class="text-xs font-semibold uppercase tracking-[0.04em] text-[#0F2A24]">HARGA GROSIR</p>
              <p class="mt-1 text-[13px] text-[#4B5F59]">Isi bila barang ini bisa dibeli bareng komunitas dengan harga lebih murah.</p>
              <div class="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <UiField label="Harga Patungan" :error="errors.group" :helper="errors.group ? '' : 'Harus sama atau lebih rendah dari harga satuan.'" for-id="qp-group">
                  <div class="relative">
                    <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-2">Rp</span>
                    <input id="qp-group" v-model.number="form.group_price" type="number" min="0" step="100" inputmode="numeric" placeholder="0" :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD] bg-white pl-9', errors.group ? inputErrorClass : '']" />
                  </div>
                </UiField>
                <UiField label="Min. Qty Grup" :error="errors.groupQty" :helper="errors.groupQty ? '' : 'Minimal 2 untuk patungan.'" for-id="qp-group-qty">
                  <input id="qp-group-qty" v-model.number="form.min_group_qty" type="number" min="2" step="1" inputmode="numeric" placeholder="2" :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD] bg-white', errors.groupQty ? inputErrorClass : '']" />
                </UiField>
              </div>
            </div>

            <!-- 7. Deskripsi -->
            <UiField label="Deskripsi" for-id="qp-desc" :helper="`${form.deskripsi.length}/500`">
              <textarea id="qp-desc" v-model="form.deskripsi" rows="4" maxlength="500" :class="[inputClass, 'py-3']" placeholder="Ceritakan kualitas, kemasan, dan lokasi stok barang." />
            </UiField>
          </div>

          <!-- Pratinjau -->
          <aside class="border-t border-line bg-surface-soft px-6 py-6 sm:px-8 lg:col-span-5 lg:overflow-y-auto lg:border-l lg:border-t-0">
            <p class="micro-label text-ink-3">Pratinjau di katalog</p>
            <article class="mt-4 overflow-hidden rounded-card border border-line bg-white">
              <div class="relative aspect-[4/3] bg-mint-tint">
                <img v-if="form.foto_produk" :src="form.foto_produk" alt="" class="h-full w-full object-cover" />
                <span v-else class="flex h-full items-center justify-center text-ink-3"><UiIcon name="image" :size="32" /></span>
                <span v-if="previewSavings > 0" class="absolute right-4 top-4 rounded-full bg-spark px-3 py-1 text-xs font-semibold text-ink">Hemat {{ formatRupiah(previewSavings) }}/{{ form.satuan_jual }}</span>
              </div>
              <div class="p-5">
                <h3 class="line-clamp-2 text-xl font-semibold text-ink">{{ form.judul_produk || 'Nama barang' }}</h3>
                <span class="mt-2 inline-flex rounded-full bg-mint-tint px-2.5 py-0.5 text-xs font-medium text-brand">{{ form.kategori_kreatif }}</span>
                <div class="mt-4 space-y-1 text-sm">
                  <div class="flex items-center justify-between">
                    <span class="text-ink-2">Harga satuan</span>
                    <span :class="hasGroupPrice ? 'text-ink-3 line-through' : 'font-semibold text-ink'">{{ formatRupiah(Number(form.harga) || 0) }}/{{ form.satuan_jual }}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="font-medium text-ink">Harga grosir</span>
                    <span v-if="hasGroupPrice" class="text-xl font-semibold text-brand">{{ formatRupiah(Number(form.group_price)) }}/{{ form.satuan_jual }}</span>
                    <span v-else class="text-ink-3">Belum tersedia</span>
                  </div>
                </div>
                <p class="mt-4 border-t border-line pt-3 text-sm text-ink-2">{{ storeName }} · Stok {{ Number(form.available_stock) || 0 }} {{ form.satuan_jual }}</p>
              </div>
            </article>
            <p class="mt-4 flex items-center gap-2 text-sm text-ink-2"><UiIcon name="eye" :size="16" />Barangmu di Katalog akan tampil seperti ini.</p>
          </aside>
        </div>

        <!-- Tab Pasang Permintaan Beli -->
        <div v-else class="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          <div class="space-y-5 px-6 py-6 sm:px-8 lg:col-span-7 lg:overflow-y-auto">
            <div v-if="!editProduct" class="grid grid-cols-2 rounded-full border border-[#D7E0DD] bg-[#F7FAF9] p-1">
              <button
                type="button"
                class="rounded-full py-2 text-sm font-medium text-[#4B5F59] transition hover:text-[#0F2A24]"
                @click="activeMode = 'product'"
              >
                Pajang Barang
              </button>
              <button
                type="button"
                class="rounded-full bg-[#E3F1EC] py-2 text-sm font-semibold text-[#065F46] transition"
                @click="activeMode = 'request'"
              >
                Pasang Permintaan Beli
              </button>
            </div>
            <UiField label="Kebutuhan" required :error="reqErrors.kebutuhan" for-id="req-need">
              <input id="req-need" v-model.trim="reqForm.kebutuhan" :class="[inputClass, reqErrors.kebutuhan ? inputErrorClass : '']" placeholder="Tepung Terigu Protein Sedang" />
            </UiField>

            <div class="grid gap-4 sm:grid-cols-2">
              <UiField label="Kategori" required for-id="req-cat">
                <select id="req-cat" v-model="reqForm.kategori" :class="inputClass">
                  <option v-for="category in categories" :key="category" :value="category">{{ category }}</option>
                </select>
              </UiField>
              <UiField label="Atas Nama" required helper="Pilih dirimu sendiri atau komunitas yang kamu ikuti." for-id="req-owner">
                <select id="req-owner" v-model="reqForm.atas_nama" :class="inputClass">
                  <option value="Diri sendiri">Diri sendiri</option>
                </select>
              </UiField>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <UiField label="Jumlah" required :error="reqErrors.jumlah" :helper="reqErrors.jumlah ? '' : 'Minimal 1.'" for-id="req-qty">
                <input id="req-qty" v-model.number="reqForm.jumlah" type="number" min="1" step="1" inputmode="numeric" :class="[inputClass, reqErrors.jumlah ? inputErrorClass : '']" />
              </UiField>
              <UiField label="Satuan" required for-id="req-unit">
                <select id="req-unit" v-model="reqForm.satuan" :class="inputClass">
                  <option v-for="unit in baseUnits" :key="unit" :value="unit">{{ unit }}</option>
                </select>
              </UiField>
            </div>

            <div class="mt-5 rounded-[14px] border border-[#D7E0DD] bg-[#F7FAF9]/70 p-4 sm:p-5">
              <p class="text-xs font-semibold uppercase tracking-[0.04em] text-[#0F2A24]">KISARAN BUDGET</p>
              <p class="mt-1 text-[13px] text-[#4B5F59]">Per satuan. Membantu penjual menawarkan harga yang pas.</p>
              <div class="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <UiField label="Budget Min." :error="reqErrors.budgetMin" for-id="req-bmin">
                  <div class="relative">
                    <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-2">Rp</span>
                    <input id="req-bmin" v-model.number="reqForm.budget_min" type="number" min="0" step="100" inputmode="numeric" placeholder="0" :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD] bg-white pl-9', reqErrors.budgetMin ? inputErrorClass : '']" />
                  </div>
                </UiField>
                <UiField label="Budget Maks." :error="reqErrors.budgetMax" :helper="reqErrors.budgetMax ? '' : 'Harus sama atau lebih besar dari budget min.'" for-id="req-bmax">
                  <div class="relative">
                    <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-2">Rp</span>
                    <input id="req-bmax" v-model.number="reqForm.budget_max" type="number" min="0" step="100" inputmode="numeric" placeholder="0" :class="[inputClass, 'h-[44px] rounded-[10px] border-[#D7E0DD] bg-white pl-9', reqErrors.budgetMax ? inputErrorClass : '']" />
                  </div>
                </UiField>
              </div>
            </div>
          </div>

          <aside class="border-t border-line bg-surface-soft px-6 py-6 sm:px-8 lg:col-span-5 lg:overflow-y-auto lg:border-l lg:border-t-0">
            <p class="micro-label text-ink-3">PRATINJAU DI KATALOG</p>
            <article class="mt-4 rounded-card border border-line bg-white p-5">
              <div class="flex items-start gap-3">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3F1EC] text-[#065F46]">
                  <UiIcon name="shopping-bag" :size="20" />
                </span>
                <div class="min-w-0 flex-1">
                  <span class="inline-block rounded-full bg-[#E3F1EC] px-2.5 py-0.5 text-xs font-medium text-[#065F46]">
                    {{ reqForm.kategori }}
                  </span>
                  <h3 class="mt-2 text-base font-semibold text-[#0F2A24]">
                    {{ reqForm.kebutuhan || 'Tepung Terigu Protein Sedang' }} {{ reqForm.jumlah || 1 }} {{ reqForm.satuan }}
                  </h3>
                  <p class="mt-1 text-xs text-[#4B5F59]">
                    Dicari oleh {{ currentUser?.nama_tampilan || reqForm.atas_nama }}
                  </p>
                  <p class="mt-2 text-xs font-medium text-[#065F46]">
                    Kisaran budget:
                    <template v-if="reqForm.budget_min || reqForm.budget_max">
                      {{ formatRupiah(reqForm.budget_min || 0) }} – {{ formatRupiah(reqForm.budget_max || reqForm.budget_min || 0) }}/{{ reqForm.satuan }}
                    </template>
                    <template v-else>Fleksibel</template>
                  </p>
                </div>
              </div>
            </article>
            <p class="mt-3 text-xs text-ink-3">Permintaanmu akan tampil seperti ini di Katalog.</p>
          </aside>
        </div>

        <footer class="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4 sm:px-8">
          <p v-if="submitError" class="w-full text-xs font-medium text-[#B42318]">{{ submitError }}</p>
          <UiButton variant="ghost" @click="emit('close')">Batal</UiButton>
          <UiButton type="submit" :loading="isSaving" :disabled="isProcessing">{{ editProduct ? 'Simpan Perubahan' : 'Tampilkan di Katalog' }}</UiButton>
        </footer>
      </form>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import type { KategoriKreatif, ShowcaseProduct } from '../types';
import { useWasteApp } from '../composables/useWasteApp';
import { mapSafeErrorMessage } from '../lib/safeError';
import { useModalDismiss } from '../composables/useModalDismiss';
import { showToast } from '../composables/useToast';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatRupiah } from '../lib/format';
import UiButton from './ui/UiButton.vue';
import UiField from './ui/UiField.vue';
import UiIcon from './ui/UiIcon.vue';
import { inputClass, inputErrorClass } from './ui/inputClass';

const props = defineProps<{ editProduct?: ShowcaseProduct | null }>();
const emit = defineEmits<{ (event: 'close'): void; (event: 'created'): void }>();
const isOpen = ref(true);
useModalDismiss(isOpen, () => emit('close'));

const activeMode = ref<'product' | 'request'>('product');
const reqForm = reactive({
  kebutuhan: '',
  kategori: 'Bahan Baku Usaha' as KategoriKreatif,
  atas_nama: 'Diri sendiri',
  jumlah: 1,
  satuan: 'kg',
  budget_min: null as number | null,
  budget_max: null as number | null
});
const reqErrors = reactive<Record<string, string>>({});
const submitError = ref('');

const { currentUser, showcaseProducts, createShowcaseProduct, updateShowcaseProduct } = useWasteApp();
const categories: KategoriKreatif[] = ['Bahan Baku Usaha', 'Kemasan & Perlengkapan', 'Kuliner', 'Fesyen & Batik', 'Kerajinan'];
const baseUnits = ['kg', 'gram', 'liter', 'ml', 'pcs', 'pak', 'botol', 'jerigen', 'karung', 'lusin', 'lembar', 'meter', 'set'];

const source = props.editProduct;
const form = ref({
  judul_produk: source?.judul_produk || '',
  kategori_kreatif: (source?.kategori_kreatif || 'Bahan Baku Usaha') as KategoriKreatif,
  bahan_dasar: source?.bahan_dasar || '',
  harga: source?.harga ?? (null as unknown as number),
  available_stock: source?.available_stock ?? (null as unknown as number),
  satuan_jual: source?.satuan_jual || 'kg',
  min_order: source?.min_order ?? 1,
  foto_produk: source?.foto_produk || '',
  deskripsi: source?.deskripsi || '',
  group_price: source?.group_price ?? (null as unknown as number),
  min_group_qty: source?.min_group_qty ?? (null as unknown as number)
});
const unitOptions = computed(() => (baseUnits.includes(form.value.satuan_jual) ? baseUnits : [form.value.satuan_jual, ...baseUnits]));
const errors = reactive<Record<string, string>>({});
const isSaving = ref(false);
const isProcessing = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);
const fileLabel = ref('');

const hasGroupPrice = computed(() => Number(form.value.group_price) > 0);
const previewSavings = computed(() => (hasGroupPrice.value ? Math.max(0, Number(form.value.harga) - Number(form.value.group_price)) : 0));
const storeName = computed(() => currentUser.value?.nama_toko_profesi || currentUser.value?.nama_tampilan || 'Tokomu');

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.round(bytes / 1024)} KB`;
}

async function choosePhoto(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    errors.foto = 'Ukuran foto maksimal 5 MB.';
    target.value = '';
    return;
  }
  isProcessing.value = true;
  try {
    form.value.foto_produk = await processImage(file);
    fileLabel.value = `${file.name} · ${formatSize(file.size)}`;
    errors.foto = '';
  } catch {
    errors.foto = 'Foto belum dapat diproses. Silakan coba berkas lain.';
  } finally {
    isProcessing.value = false;
    target.value = '';
  }
}

function removePhoto() {
  form.value.foto_produk = '';
  fileLabel.value = '';
}

function processImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext('2d');
        if (!context) return reject();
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

function validate() {
  Object.keys(errors).forEach((key) => delete errors[key]);
  const f = form.value;
  if (!f.foto_produk) errors.foto = 'Tambahkan satu foto barang.';
  if (!f.judul_produk.trim()) errors.judul = 'Nama barang wajib diisi.';
  if (!(Number(f.harga) > 0)) errors.harga = 'Harga satuan wajib diisi.';
  if (!(Number(f.available_stock) >= 1)) errors.stok = 'Stok minimal 1.';
  if (!(Number(f.min_order) >= 1)) errors.min = 'Minimum pesanan minimal 1.';
  const group = Number(f.group_price) || 0;
  const groupQty = Number(f.min_group_qty) || 0;
  if (group > 0 && group > Number(f.harga)) errors.group = 'Harga patungan harus sama atau lebih rendah dari harga satuan.';
  if (group > 0 && groupQty < 2) errors.groupQty = 'Min. Qty Grup minimal 2 untuk patungan.';
  if (groupQty > 0 && group <= 0) errors.group = 'Isi harga patungan bila mengisi Min. Qty Grup.';
  return Object.keys(errors).length === 0;
}

/** Simpan harga grosir (kolom group_price & min_group_qty dari Migrasi v2.3) setelah barang tersimpan. */
async function saveGroupPricing(productId: string) {
  const group = Number(form.value.group_price) > 0 ? Number(form.value.group_price) : null;
  const qty = group ? Number(form.value.min_group_qty) : null;
  const local = showcaseProducts.value.find((p) => p.id === productId);
  if (local) {
    local.group_price = group;
    local.min_group_qty = qty;
  }
  if (!isSupabaseConfigured || !supabase || !currentUser.value) return;
  const { error } = await supabase
    .from('showcase_products')
    .update({ group_price: group, min_group_qty: qty })
    .eq('id', productId)
    .eq('owner_id', currentUser.value.id);
  if (error) showToast('Barang tersimpan, tetapi harga grosir belum tersimpan.', 'error');
}

function validateRequest() {
  Object.keys(reqErrors).forEach((key) => delete reqErrors[key]);
  submitError.value = '';
  if (!reqForm.kebutuhan.trim()) reqErrors.kebutuhan = 'Nama kebutuhan wajib diisi.';
  if (!(Number(reqForm.jumlah) >= 1)) reqErrors.jumlah = 'Jumlah minimal 1.';
  const bMin = reqForm.budget_min !== null && reqForm.budget_min !== undefined && String(reqForm.budget_min) !== '' ? Number(reqForm.budget_min) : null;
  const bMax = reqForm.budget_max !== null && reqForm.budget_max !== undefined && String(reqForm.budget_max) !== '' ? Number(reqForm.budget_max) : null;
  if (bMin !== null && (Number.isNaN(bMin) || bMin < 0)) reqErrors.budgetMin = 'Budget min. tidak valid.';
  if (bMax !== null && (Number.isNaN(bMax) || bMax < 0)) reqErrors.budgetMax = 'Budget maks. tidak valid.';
  if (bMin !== null && bMax !== null && bMax < bMin) {
    reqErrors.budgetMax = 'Budget maks. harus sama atau lebih besar dari budget min.';
  }
  const firstKey = Object.keys(reqErrors)[0];
  if (firstKey) {
    submitError.value = reqErrors[firstKey];
    const idMap: Record<string, string> = { kebutuhan: 'req-need', jumlah: 'req-qty', budgetMin: 'req-bmin', budgetMax: 'req-bmax' };
    const el = document.getElementById(idMap[firstKey] || '');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus();
    return false;
  }
  return true;
}

async function submit() {
  submitError.value = '';
  if (activeMode.value === 'request') {
    if (!validateRequest()) return;
    if (!currentUser.value) {
      submitError.value = 'Silakan masuk terlebih dahulu.';
      return;
    }
    isSaving.value = true;
    try {
      const bMin = reqForm.budget_min !== null && String(reqForm.budget_min) !== '' ? Number(reqForm.budget_min) : null;
      const bMax = reqForm.budget_max !== null && String(reqForm.budget_max) !== '' ? Number(reqForm.budget_max) : null;
      if (isSupabaseConfigured && supabase) {
        const areaText = (currentUser.value.area_kota || '').trim();
        const { error } = await supabase.from('purchase_requests').insert({
          buyer_id: currentUser.value.id,
          title: reqForm.kebutuhan.trim(),
          category: reqForm.kategori,
          qty: Number(reqForm.jumlah),
          unit: reqForm.satuan,
          area: areaText.length >= 2 ? areaText : 'Sekitar Saya',
          budget_min: bMin,
          budget_max: bMax,
          status: 'open'
        });
        if (error) {
          console.error('[QuickPostModal] purchase_requests insert error:', error);
          submitError.value = mapSafeErrorMessage(error, 'Gagal menyimpan permintaan beli. Silakan coba lagi.');
          showToast(submitError.value, 'error');
          return;
        }
      }
      showToast('Permintaan beli tampil di Katalog.', 'success');
      emit('created');
      emit('close');
    } finally {
      isSaving.value = false;
    }
    return;
  }

  if (!validate()) {
    submitError.value = Object.values(errors)[0] || 'Periksa kembali isian formulir.';
    return;
  }
  isSaving.value = true;
  try {
    const { group_price: _g, min_group_qty: _q, ...payload } = form.value;
    const data = { ...payload, harga: Number(payload.harga), available_stock: Number(payload.available_stock), min_order: Number(payload.min_order) };
    let productId = props.editProduct?.id || '';
    if (props.editProduct) {
      const result = await updateShowcaseProduct(props.editProduct.id, data);
      if (!result.success) return showToast(result.message, 'error');
    } else {
      const result = await createShowcaseProduct(data);
      if (!result.success) return showToast(result.message, 'error');
      productId = result.product?.id || '';
    }
    if (productId) await saveGroupPricing(productId);
    showToast(props.editProduct ? 'Perubahan barang disimpan.' : 'Barang tampil di Katalog.', 'success');
    emit('created');
    emit('close');
  } finally {
    isSaving.value = false;
  }
}
</script>
