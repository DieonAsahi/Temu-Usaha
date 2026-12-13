<template>
<<<<<<< HEAD
  <!-- Pajang / Edit Barang sesuai Figma DESAIN FIKS (8:1922, 8:2198): modal 1040px, form 7 kolom + pratinjau 5 kolom. -->
  <Teleport to="body">
    <div class="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-3 sm:p-6" @click.self="emit('close')">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="qp-title"
        novalidate
        class="flex max-h-[88dvh] w-full max-w-[1040px] flex-col overflow-hidden rounded-modal border border-line bg-white shadow-overlay"
        @submit.prevent="submit"
      >
        <header class="flex shrink-0 items-start justify-between gap-3 border-b border-line px-6 py-4 sm:px-8">
          <div class="min-w-0">
            <h2 id="qp-title" class="text-xl font-semibold text-ink">{{ editProduct ? 'Edit Barang' : 'Pajang Barang' }}</h2>
            <p class="mt-0.5 text-sm text-ink-2">Isi detail barang agar UMKM lain bisa menemukan atau patungan bersama.</p>
          </div>
          <button type="button" aria-label="Tutup modal" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="emit('close')">
            <UiIcon name="x" :size="18" />
          </button>
        </header>

        <div class="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          <!-- Form -->
          <div class="space-y-6 px-6 py-6 sm:px-8 lg:col-span-7 lg:overflow-y-auto">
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
            <div class="rounded-card border border-line bg-surface-soft p-5">
              <p class="micro-label text-ink-3">Harga grosir</p>
              <p class="mt-1 text-sm text-ink-2">Isi bila barang ini bisa dibeli bareng komunitas dengan harga lebih murah.</p>
              <div class="mt-4 grid gap-4 sm:grid-cols-2">
                <UiField label="Harga Patungan" :error="errors.group" :helper="errors.group ? '' : 'Harus sama atau lebih rendah dari harga satuan.'" for-id="qp-group">
                  <div class="relative">
                    <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-2">Rp</span>
                    <input id="qp-group" v-model.number="form.group_price" type="number" min="0" step="100" inputmode="numeric" placeholder="Opsional" :class="[inputClass, 'pl-9', errors.group ? inputErrorClass : '']" />
                  </div>
                </UiField>
                <UiField label="Min. Qty Grup" :error="errors.groupQty" :helper="errors.groupQty ? '' : 'Minimal 2 untuk patungan.'" for-id="qp-group-qty">
                  <input id="qp-group-qty" v-model.number="form.min_group_qty" type="number" min="2" step="1" inputmode="numeric" placeholder="Opsional" :class="[inputClass, errors.groupQty ? inputErrorClass : '']" />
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

        <footer class="flex shrink-0 items-center justify-between gap-3 border-t border-line px-6 py-4 sm:px-8">
          <UiButton variant="ghost" @click="emit('close')">Batal</UiButton>
          <UiButton type="submit" :loading="isSaving" :disabled="isProcessing">{{ editProduct ? 'Simpan Perubahan' : 'Tampilkan di Katalog' }}</UiButton>
        </footer>
      </form>
    </div>
  </Teleport>
=======
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-4" @click.self="emit('close')">
    <form class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl" @submit.prevent="submit">
      <header class="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5"><div class="min-w-0"><h2 class="text-lg font-black text-slate-900">{{ editProduct ? 'Edit Item Katalog' : 'Tambah Item Katalog' }}</h2><p class="mt-1 text-xs text-slate-500">Satu formulir untuk bahan baku, kemasan, dan produk UMKM.</p></div><button type="button" aria-label="Tutup form" class="min-h-[44px] min-w-[44px] shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100" @click="emit('close')"><svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" /></svg></button></header>
      <div class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
      <label class="block text-xs font-bold text-slate-700">Nama item<input v-model.trim="form.judul_produk" required class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm" /></label>
      <label class="block text-xs font-bold text-slate-700">Kategori<select v-model="form.kategori_kreatif" required class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm"><option v-for="category in categories" :key="category" :value="category">{{ category }}</option></select></label>
      <label class="block text-xs font-bold text-slate-700">Bahan dasar <span class="font-normal text-slate-500">(opsional)</span><input v-model.trim="form.bahan_dasar" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm" /></label>
      <div class="grid gap-3 sm:grid-cols-2"><label class="text-xs font-bold text-slate-700">Harga jual<input v-model.number="form.harga" required min="0" step="any" type="number" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm" /></label><label class="text-xs font-bold text-slate-700">Stok tersedia<input v-model.number="form.available_stock" required min="0" step="any" type="number" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm" /></label><label class="text-xs font-bold text-slate-700">Satuan<input v-model.trim="form.satuan_jual" required class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm" placeholder="pcs, paket, kg" /></label><label class="text-xs font-bold text-slate-700">Minimum pesanan<input v-model.number="form.min_order" required min="1" type="number" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm" /></label></div>
      <label class="block text-xs font-bold text-slate-700">Harga promo (opsional)<input v-model.number="form.promo_price" min="0" step="any" type="number" placeholder="Kosong = tidak ada promo" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm" /><span class="mt-1 block font-normal text-slate-500">Promo harus lebih rendah dari harga jual normal. Kosongkan untuk menghapus promo.</span></label>
      <div><p class="text-xs font-bold text-slate-700">Foto item</p><div class="mt-1 flex items-center gap-3"><img v-if="form.foto_produk" :src="form.foto_produk" alt="Pratinjau item" class="h-20 w-20 shrink-0 rounded-xl border border-slate-200 object-cover" /><div v-else class="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50"><svg class="h-6 w-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5V7.75A2.75 2.75 0 0 1 5.75 5h3.1l1.1-1.65h4.1L15.15 5h3.1A2.75 2.75 0 0 1 21 7.75v8.75a2.75 2.75 0 0 1-2.75 2.75H5.75A2.75 2.75 0 0 1 3 16.5Z"/><circle cx="12" cy="12" r="3" /></svg></div><div class="min-w-0 space-y-1"><input ref="fileInput" type="file" accept="image/jpeg,image/png" class="hidden" @change="choosePhoto" /><button type="button" class="min-h-11 whitespace-nowrap rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-900" :disabled="isProcessing" @click="fileInput?.click()">{{ isProcessing ? 'Memproses...' : 'Pilih Foto' }}</button><p class="truncate text-[11px] text-slate-500">Format JPG/PNG, maks 5 MB</p></div></div></div>
      <label class="block text-xs font-bold text-slate-700">Deskripsi<textarea v-model.trim="form.deskripsi" rows="3" class="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm"></textarea></label>
      </div>
      <footer class="flex shrink-0 justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5"><button type="button" class="min-h-11 whitespace-nowrap rounded-xl border border-slate-300 px-4 text-sm font-semibold" @click="emit('close')">Batal</button><button :disabled="isSaving || !form.foto_produk" class="min-h-11 whitespace-nowrap rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white disabled:opacity-50">{{ isSaving ? 'Menyimpan...' : 'Simpan Item' }}</button></footer>
    </form>
  </div>
>>>>>>> integrasi-p0-p2
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import type { KategoriKreatif, ShowcaseProduct } from '../types';
import { useWasteApp } from '../composables/useWasteApp';
import { useModalDismiss } from '../composables/useModalDismiss';
import { showToast } from '../composables/useToast';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { mapSafeErrorMessage } from '../lib/safeError';
import { formatRupiah } from '../lib/format';
import UiButton from './ui/UiButton.vue';
import UiField from './ui/UiField.vue';
import UiIcon from './ui/UiIcon.vue';
import { inputClass, inputErrorClass } from './ui/inputClass';

const props = defineProps<{ editProduct?: ShowcaseProduct | null }>();
const emit = defineEmits<{ (event: 'close'): void; (event: 'created'): void }>();
const isOpen = ref(true);
useModalDismiss(isOpen, () => emit('close'));

const { currentUser, showcaseProducts, createShowcaseProduct, updateShowcaseProduct } = useWasteApp();
const categories: KategoriKreatif[] = ['Bahan Baku Usaha', 'Kemasan & Perlengkapan', 'Kuliner', 'Fesyen & Batik', 'Kerajinan'];
<<<<<<< HEAD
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
async function saveGroupPricing(productId: string): Promise<boolean> {
  const group = Number(form.value.group_price) > 0 ? Number(form.value.group_price) : null;
  const qty = group ? Number(form.value.min_group_qty) : null;
  const local = showcaseProducts.value.find((p) => p.id === productId);
  if (!isSupabaseConfigured || !supabase) {
    if (local) {
      local.group_price = group;
      local.min_group_qty = qty;
    }
    return true;
  }
  if (!currentUser.value) {
    showToast('Masuk untuk menyimpan harga grosir.', 'error');
    return false;
  }
  const { error } = await supabase
    .from('showcase_products')
    .update({ group_price: group, min_group_qty: qty })
    .eq('id', productId)
    .eq('owner_id', currentUser.value.id);
  if (error) {
    showToast(mapSafeErrorMessage(error, 'Barang tersimpan, tetapi harga grosir belum tersimpan.'), 'error');
    return false;
  }
  if (local) {
    local.group_price = group;
    local.min_group_qty = qty;
  }
  return true;
}

async function submit() {
  if (!validate()) return;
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
    if (productId && !(await saveGroupPricing(productId))) return;
    showToast(props.editProduct ? 'Perubahan barang disimpan.' : 'Barang tampil di Katalog.', 'success');
    emit('created');
    emit('close');
  } finally {
    isSaving.value = false;
  }
}
=======
const form = ref({ judul_produk: props.editProduct?.judul_produk || '', kategori_kreatif: props.editProduct?.kategori_kreatif || 'Bahan Baku Usaha' as KategoriKreatif, bahan_dasar: props.editProduct?.bahan_dasar || '', harga: props.editProduct?.harga ?? 0, promo_price: (props.editProduct?.promo_price ?? '') as number | string, available_stock: props.editProduct?.available_stock ?? 0, satuan_jual: props.editProduct?.satuan_jual || 'pcs', min_order: props.editProduct?.min_order ?? 1, foto_produk: props.editProduct?.foto_produk || '', deskripsi: props.editProduct?.deskripsi || '' });
const isSaving = ref(false); const isProcessing = ref(false); const fileInput = ref<HTMLInputElement | null>(null);
async function choosePhoto(event: Event) { const target = event.target as HTMLInputElement; const file = target.files?.[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) { showToast('Ukuran foto maksimal 5 MB.', 'error'); target.value = ''; return; } isProcessing.value = true; try { form.value.foto_produk = await processImage(file); } catch { showToast('Foto belum dapat diproses. Silakan coba berkas lain.', 'error'); } finally { isProcessing.value = false; target.value = ''; } }
function processImage(file: File): Promise<string> { return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => { const image = new Image(); image.onload = () => { const canvas = document.createElement('canvas'); const scale = Math.min(1, 1200 / Math.max(image.width, image.height)); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale); const context = canvas.getContext('2d'); if (!context) return reject(); context.drawImage(image, 0, 0, canvas.width, canvas.height); resolve(canvas.toDataURL('image/jpeg', .85)); }; image.onerror = reject; image.src = String(reader.result); }; reader.onerror = reject; reader.readAsDataURL(file); }); }
async function submit() { if (!form.value.foto_produk) return; isSaving.value = true; try { const payload = {...form.value, promo_price: form.value.promo_price === '' ? null : Number(form.value.promo_price)}; const result = props.editProduct ? await updateShowcaseProduct(props.editProduct.id, payload) : await createShowcaseProduct(payload); if (!result.success) return showToast(result.message, 'error'); showToast(result.message || 'Item katalog berhasil disimpan.', 'success'); emit('created'); emit('close'); } finally { isSaving.value = false; } }
>>>>>>> integrasi-p0-p2
</script>
