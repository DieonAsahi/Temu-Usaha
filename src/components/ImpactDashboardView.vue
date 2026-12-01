<template>
  <div class="space-y-4 max-w-4xl mx-auto">
    <!-- Header Dashboard Dampak -->
    <div class="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div class="mb-2 text-xs font-bold text-emerald-800">
        Aktivitas Jejaring UMKM
      </div>
      <h2 class="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
        Dampak Kolaborasi dan Efisiensi Usaha UMKM
      </h2>
      <p class="text-xs sm:text-sm text-slate-600 font-medium mt-1 leading-relaxed max-w-2xl">
        Perluas pasar karya dan tekan biaya operasional melalui kolaborasi antarusaha. Pemanfaatan Bahan Sisa Layak Pakai menjadi dampak pendukung yang tercatat dalam kilogram.
      </p>

      <!-- Metrik Utama Publik -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5">
        <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <span class="text-[11px] font-bold text-slate-600 block uppercase">Estimasi Penghematan Biaya UMKM</span>
          <span class="text-2xl sm:text-3xl font-black text-slate-900 mt-1 block">
            Rp {{ estimatedMonthlySavings.toLocaleString('id-ID') }}
          </span>
          <span class="text-[10px] text-slate-500">Perkiraan bulanan berdasarkan simulasi HPP</span>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <span class="text-[11px] font-bold text-slate-600 block uppercase">Produk di Etalase</span>
          <span class="text-2xl sm:text-3xl font-black text-slate-900 mt-1 block">
            {{ activeProductCount }} Produk
          </span>
          <span class="text-[10px] text-slate-500">Produk aktif yang ditawarkan UMKM</span>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <span class="text-[11px] font-bold text-slate-600 block uppercase">Bahan yang Dimanfaatkan</span>
          <span class="text-2xl sm:text-3xl font-black text-emerald-900 mt-1 block">
            {{ safeMetrics.total_kg_dialihkan.toLocaleString('id-ID') }} kg
          </span>
          <span class="text-[10px] text-slate-500">Dari transaksi yang selesai</span>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 pt-3">
        <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <span class="text-[11px] font-bold text-slate-600 block uppercase">Transaksi Selesai</span>
          <span class="text-2xl sm:text-3xl font-black text-slate-900 mt-1 block">
            {{ safeMetrics.total_transaksi_selesai }} Transaksi
          </span>
          <span class="text-[10px] text-slate-500">Kolaborasi antar-UMKM</span>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <span class="text-[11px] font-bold text-slate-600 block uppercase">Bahan Tersedia</span>
          <span class="text-2xl sm:text-3xl font-black text-slate-900 mt-1 block">
            {{ safeMetrics.total_postingan_aktif }} Postingan
          </span>
          <span class="text-[10px] text-slate-500">Tersedia untuk diambil</span>
        </div>
      </div>
    </div>

    <!-- Dampak Pribadi Saya (Jika Login) -->
    <div v-if="isAuthenticated" class="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
          Bahan yang Saya Manfaatkan
        </h3>
        <span class="text-xs font-bold text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
          Akun Terdaftar
        </span>
      </div>

      <div class="grid grid-cols-2 gap-3 text-xs">
        <div class="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl">
          <span class="text-emerald-900 font-bold block text-[11px] uppercase">Bahan yang Dimanfaatkan</span>
          <span class="text-2xl font-black text-emerald-950 mt-1 block">
            {{ safePersonalImpact.total_kg }} kg
          </span>
          <span class="text-[10px] text-emerald-800">Tercatat dari transaksi yang selesai</span>
        </div>

        <div class="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
          <span class="text-slate-500 font-bold block text-[11px] uppercase">Transaksi Berhasil</span>
          <span class="text-2xl font-black text-slate-900 mt-1 block">
            {{ safePersonalImpact.total_transaksi }} Kali
          </span>
          <span class="text-[10px] text-slate-400">Sebagai pemasok maupun pencari</span>
        </div>
      </div>
    </div>

    <!-- Informasi Pendukung Pemanfaatan Bahan -->
    <div class="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-3 text-xs text-slate-600 leading-relaxed font-medium">
      <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-2">
        Peluang Pemanfaatan Bahan Lokal
      </h3>
      <p>
        Bahan yang masih layak pakai dapat membantu UMKM menghemat biaya operasional sekaligus membuka peluang produk baru.
        TemuUsaha mendukung pelaku usaha menemukan mitra yang membutuhkan pasokan lokal tersebut.
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-slate-800">
        <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
          <strong class="text-slate-900 block font-bold mb-0.5">Sisa Dapur & Sayuran</strong>
          Dapat langsung dimanfaatkan pembudidaya maggot BSF untuk menghasilkan larva pakan protein tinggi.
        </div>
        <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
          <strong class="text-slate-900 block font-bold mb-0.5">Serbuk Gergaji Mebel</strong>
          Menjadi media tanam utama (baglog) jamur tiram dan bahan baku briket biomassa padat.
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useWasteApp } from '../composables/useWasteApp';

const { impactMetrics, myPersonalImpact, isAuthenticated, hppComparisons, showcaseProducts } = useWasteApp();
const finiteNonNegative = (value: number | undefined) => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;
const safeMetrics = computed(() => ({
  total_kg_dialihkan: finiteNonNegative(impactMetrics.value.total_kg_dialihkan),
  total_transaksi_selesai: finiteNonNegative(impactMetrics.value.total_transaksi_selesai),
  total_postingan_aktif: finiteNonNegative(impactMetrics.value.total_postingan_aktif)
}));
const safePersonalImpact = computed(() => ({
  total_kg: finiteNonNegative(myPersonalImpact.value.total_kg),
  total_transaksi: finiteNonNegative(myPersonalImpact.value.total_transaksi)
}));
const estimatedMonthlySavings = computed(() => hppComparisons.value.reduce(
  (total, comparison) => total + finiteNonNegative(comparison.hemat_nominal),
  0
));
const activeProductCount = computed(() => showcaseProducts.value.filter((product) => product.status === 'aktif').length);
</script>
