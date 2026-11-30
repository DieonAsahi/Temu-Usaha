<template>
  <div class="space-y-6 pb-16">
    <!-- Header Banner Kalkulator & Kamus -->
    <div class="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 rounded-3xl p-5 sm:p-6 text-white shadow-sm relative overflow-hidden">
      <div class="relative z-10 max-w-2xl space-y-2">
        <div class="inline-flex items-center gap-1.5 bg-emerald-700/80 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-emerald-100 border border-emerald-500/40">
          <span>🧮</span>
          <span>Kalkulator HPP Non-AI & Ensiklopedia Sisa</span>
        </div>
        <h1 class="text-xl sm:text-2xl font-extrabold font-heading tracking-tight text-white">
          Simulasi Efisiensi HPP & Kamus Sisa Usaha
        </h1>
        <p class="text-xs sm:text-sm text-emerald-100 leading-relaxed">
          Kalkulasi murni deterministik untuk mengukur efisiensi penghematan biaya produksi UMKM jika beralih ke bahan baku sirkular lokal. Dilengkapi ensiklopedia pemanfaatan sisa bernilai ekonomi.
        </p>
      </div>

      <div class="absolute -right-8 -bottom-8 w-40 h-40 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none"></div>
    </div>

    <!-- Sub-tab Switcher: Kalkulator HPP vs Kamus Sisa Usaha -->
    <div class="flex items-center gap-2 border-b border-slate-200 pb-2">
      <button
        type="button"
        @click="activeSubSection = 'kalkulator'"
        :class="[
          'text-xs font-bold px-4 py-2.5 rounded-xl transition min-h-[44px] flex items-center gap-2',
          activeSubSection === 'kalkulator'
            ? 'bg-emerald-700 text-white shadow-sm'
            : 'text-slate-600 hover:bg-slate-100'
        ]"
      >
        <span>🧮</span>
        <span>Kalkulator Efisiensi HPP</span>
      </button>

      <button
        type="button"
        @click="activeSubSection = 'kamus'"
        :class="[
          'text-xs font-bold px-4 py-2.5 rounded-xl transition min-h-[44px] flex items-center gap-2',
          activeSubSection === 'kamus'
            ? 'bg-emerald-700 text-white shadow-sm'
            : 'text-slate-600 hover:bg-slate-100'
        ]"
      >
        <span>📖</span>
        <span>Kamus Sisa Usaha ({{ dictionary.length }})</span>
      </button>
    </div>

    <!-- SEKSI 1: KALKULATOR HPP NON-AI -->
    <div v-if="activeSubSection === 'kalkulator'" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Form Input Formulasi -->
      <div class="lg:col-span-6 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div>
          <h2 class="font-heading font-bold text-base text-slate-900">Formulasi Biaya Bahan Baku</h2>
          <p class="text-xs text-slate-500">Pilih skenario siap pakai atau isi formula mandiri di bawah ini:</p>
        </div>

        <!-- Tombol Preset Skenario -->
        <div class="space-y-1.5">
          <label class="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Skenario Cepat UMKM:
          </label>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="(preset, idx) in presets"
              :key="idx"
              type="button"
              @click="applyPreset(preset)"
              class="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition min-h-[36px]"
            >
              {{ preset.label }}
            </button>
          </div>
        </div>

        <div class="space-y-3 pt-2 border-t border-slate-100">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">
              Nama Bahan Baku *
            </label>
            <input
              v-model="calcNamaBahan"
              type="text"
              class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                Kebutuhan Bulanan *
              </label>
              <input
                v-model.number="calcKebutuhan"
                type="number"
                min="1"
                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                Satuan Ukuran *
              </label>
              <select
                v-model="calcSatuan"
                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
              >
                <option value="karung">karung</option>
                <option value="kg">kg</option>
                <option value="ikat">ikat</option>
                <option value="liter">liter</option>
                <option value="pcs">pcs</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                Harga Bahan Baru / Konvensional (Rp) *
              </label>
              <input
                v-model.number="calcHargaKonvensional"
                type="number"
                min="0"
                step="500"
                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-rose-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
              />
              <span class="text-[10px] text-slate-400">Harga beli bahan mentah dari pabrik/toko umum</span>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                Harga Bahan TemuUsaha (Rp) *
              </label>
              <input
                v-model.number="calcHargaSirkular"
                type="number"
                min="0"
                step="500"
                class="w-full px-3.5 py-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
              />
              <span class="text-[10px] text-emerald-700 font-semibold">Bahan sisa dari mitra UMKM (bisa Rp 0 jika gratis)</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Hasil Perhitungan & Metrik Efisiensi -->
      <div class="lg:col-span-6 space-y-4">
        <!-- Kartu Utama Highlight Penghematan -->
        <div class="bg-gradient-to-br from-emerald-900 to-teal-950 text-white p-5 sm:p-6 rounded-3xl shadow-sm space-y-4 border border-emerald-700/50">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-emerald-200 bg-emerald-800/80 px-2.5 py-1 rounded-full">
              ⚡ Hasil Perhitungan HPP
            </span>
            <span class="text-xs font-extrabold text-amber-300">
                Hemat {{ hematPersen }}%
            </span>
          </div>

          <div>
            <p class="text-xs text-emerald-200">Penghematan Biaya per Bulan:</p>
            <p class="text-2xl sm:text-3xl font-extrabold font-heading text-white mt-0.5">
              Rp {{ hematNominal.toLocaleString('id-ID') }}
            </p>
            <p class="text-xs text-emerald-300 mt-1">
              Setara penghematan <strong>Rp {{ (hematNominal * 12).toLocaleString('id-ID') }}</strong> per tahun.
            </p>
          </div>

          <!-- Perbandingan Bar Visual -->
          <div class="space-y-2 pt-2 border-t border-emerald-800/60 text-xs">
            <div>
              <div class="flex justify-between text-[11px] mb-1">
                <span class="text-slate-300">Biaya Konvensional:</span>
                <span class="font-bold text-rose-300">Rp {{ biayaKonvensional.toLocaleString('id-ID') }}</span>
              </div>
              <div class="w-full bg-slate-800/80 rounded-full h-2">
                <div class="bg-rose-500 h-2 rounded-full w-full"></div>
              </div>
            </div>

            <div>
              <div class="flex justify-between text-[11px] mb-1">
                <span class="text-slate-300">Biaya dengan TemuUsaha:</span>
                <span class="font-bold text-emerald-300">Rp {{ biayaSirkular.toLocaleString('id-ID') }}</span>
              </div>
              <div class="w-full bg-slate-800/80 rounded-full h-2 overflow-hidden">
                <div
                  class="bg-emerald-400 h-2 rounded-full transition-all duration-500"
                  :style="{ width: `${biayaKonvensional > 0 ? Math.min(100, Math.round((biayaSirkular / biayaKonvensional) * 100)) : 0}%` }"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Tips Efisiensi UMKM -->
        <div class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2 text-xs">
          <h3 class="font-heading font-bold text-slate-800 text-sm flex items-center gap-1.5">
            <span>💡</span>
            <span>Strategi Meningkatkan Margin Produk</span>
          </h3>
          <ul class="space-y-1.5 text-slate-600 list-disc list-inside leading-relaxed">
            <li>Gunakan fitur <strong>Patungan Angkut</strong> agar biaya transportasi pengumpulan tidak menggerus marjin keuntungan.</li>
            <li>Rutin ikuti akun pemasok bahan baku favorit untuk menerima notifikasi saat mereka mengunggah sisa baru.</li>
            <li>Pajang produk jadi Anda di <strong>Etalase Karya</strong> agar pembeli retail atau korporat dapat memesan langsung via WhatsApp.</li>
          </ul>
        </div>
      </div>
    </div>

    <!-- SEKSI 2: KAMUS SISA USAHA -->
    <div v-if="activeSubSection === 'kamus'" class="space-y-4">
      <div class="grid gap-3 md:grid-cols-2">
        <section class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <h2 class="text-sm font-extrabold text-emerald-950">Kategori non-B3 yang diizinkan</h2>
          <ul class="mt-2 list-inside list-disc text-xs text-emerald-900">
            <li v-for="category in allowedCategories" :key="category.id">{{ category.nama }}</li>
          </ul>
        </section>
        <section class="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <h2 class="text-sm font-extrabold text-rose-950">Kategori B3 / terlarang</h2>
          <ul class="mt-2 list-inside list-disc text-xs text-rose-900">
            <li v-for="category in prohibitedCategories" :key="category.id">{{ category.nama }}</li>
            <li v-if="!prohibitedCategories.length">Tidak ada kategori terlarang yang dimuat.</li>
          </ul>
        </section>
      </div>
      <!-- Search Input Kamus -->
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div class="relative w-full sm:max-w-md">
          <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
            🔍
          </span>
          <input
            v-model="searchKamus"
            type="text"
            placeholder="Cari istilah sisa usaha (mis: baglog, kasgot, perca, briket)..."
            class="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
          />
        </div>

        <span class="text-xs text-slate-500 self-end sm:self-center">
          Ditemukan <strong>{{ filteredDictionary.length }}</strong> istilah
        </span>
      </div>

      <!-- Grid Cards Kamus -->
      <div v-if="filteredDictionary.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          v-for="item in filteredDictionary"
          :key="item.id"
          class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 hover:border-emerald-300 transition"
        >
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-heading font-extrabold text-base text-slate-900">
              {{ item.istilah }}
            </h3>
            <span class="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0">
              {{ item.kategori }}
            </span>
          </div>

          <p class="text-xs text-slate-600 leading-relaxed">
            {{ item.definisi }}
          </p>

          <div class="bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs space-y-1.5">
            <p class="text-slate-700">
              <strong class="text-emerald-800">Aplikasi Nyata:</strong> {{ item.contoh_aplikasi }}
            </p>
            <p class="text-slate-700">
              <strong class="text-amber-800">Potensi Hemat:</strong> {{ item.potensi_hemat }}
            </p>
          </div>

          <button
            type="button"
            @click="$emit('search-material', item.istilah)"
            class="w-full text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 py-2 px-3 rounded-xl min-h-[40px] flex items-center justify-center gap-1.5 transition"
          >
            <span>🔍</span>
            <span>Cari Bahan Ini di Beranda</span>
          </button>
        </div>
      </div>

      <div
        v-else
        class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500"
      >
        Tidak ada istilah kamus yang cocok dengan pencarian "{{ searchKamus }}".
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { DictionaryItem, WasteCategory } from '../types';

const props = defineProps<{
  dictionary: DictionaryItem[];
  allowedCategories: WasteCategory[];
  prohibitedCategories: WasteCategory[];
}>();

defineEmits<{
  (e: 'search-material', keyword: string): void;
}>();

const activeSubSection = ref<'kalkulator' | 'kamus'>('kalkulator');

// State Kalkulator HPP
const calcNamaBahan = ref('Serbuk Kayu Jati untuk Media Jamur');
const calcKebutuhan = ref(100);
const calcSatuan = ref('karung');
const calcHargaKonvensional = ref(22000);
const calcHargaSirkular = ref(6000);

// Presets
const presets = [
  {
    label: '🍄 Baglog Jamur (Serbuk Kayu)',
    nama: 'Serbuk Kayu Jati / Sengon Bersih',
    kebutuhan: 100,
    satuan: 'karung',
    konvensional: 22000,
    sirkular: 6000
  },
  {
    label: '🐟 Pakan Maggot (Sisa Sayur)',
    nama: 'Pakan Maggot BSF Alternatif Pur',
    kebutuhan: 80,
    satuan: 'kg',
    konvensional: 14500,
    sirkular: 4000
  },
  {
    label: '🧵 Kriya Anyam (Kain Perca)',
    nama: 'Kain Perca Katun Rayon Garmen',
    kebutuhan: 40,
    satuan: 'kg',
    konvensional: 45000,
    sirkular: 12000
  },
  {
    label: '☕ Lilin / Briket (Ampas Kopi)',
    nama: 'Ampas Kopi Seduhan untuk Briket',
    kebutuhan: 50,
    satuan: 'kg',
    konvensional: 18000,
    sirkular: 2500
  }
];

function applyPreset(p: typeof presets[0]) {
  calcNamaBahan.value = p.nama;
  calcKebutuhan.value = p.kebutuhan;
  calcSatuan.value = p.satuan;
  calcHargaKonvensional.value = p.konvensional;
  calcHargaSirkular.value = p.sirkular;
}

const biayaKonvensional = computed(() => {
  const quantity = Number(calcKebutuhan.value);
  const price = Number(calcHargaKonvensional.value);
  return Math.max(0, (Number.isFinite(quantity) ? quantity : 0) * (Number.isFinite(price) ? price : 0));
});

const biayaSirkular = computed(() => {
  const quantity = Number(calcKebutuhan.value);
  const price = Number(calcHargaSirkular.value);
  return Math.max(0, (Number.isFinite(quantity) ? quantity : 0) * (Number.isFinite(price) ? price : 0));
});

const hematNominal = computed(() => {
  return Math.max(0, biayaKonvensional.value - biayaSirkular.value);
});

const hematPersen = computed(() => {
  if (biayaKonvensional.value <= 0) return 0;
  return Math.min(100, Math.round((hematNominal.value / biayaKonvensional.value) * 100));
});

// State Kamus
const searchKamus = ref('');

const filteredDictionary = computed(() => {
  if (!searchKamus.value.trim()) return props.dictionary;
  const q = searchKamus.value.toLowerCase().trim();
  return props.dictionary.filter(item =>
    item.istilah.toLowerCase().includes(q) ||
    item.kategori.toLowerCase().includes(q) ||
    item.definisi.toLowerCase().includes(q) ||
    item.contoh_aplikasi.toLowerCase().includes(q)
  );
});
</script>
