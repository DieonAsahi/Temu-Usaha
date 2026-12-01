<template>
  <section class="space-y-5 pb-12">
    <header class="rounded-2xl border border-slate-200 bg-white p-6">
      <p class="text-xs font-bold uppercase tracking-wide text-emerald-800">Direktori UMKM</p>
      <h1 class="mt-1 text-2xl font-black text-slate-900">Jejaring Usaha Lokal</h1>
      <p class="mt-2 max-w-2xl text-sm text-slate-600">
        Temukan mitra pemasok dan pengolah produk di sekitar Anda. Informasi kontak pribadi tidak ditampilkan di direktori.
      </p>
    </header>

    <div class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
      <label class="text-xs font-bold text-slate-600">
        Cari nama usaha
        <input v-model="search" type="search" placeholder="Nama usaha atau pemilik"
          class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-900">
      </label>
      <label class="text-xs font-bold text-slate-600">
        Jenis usaha
        <select v-model="roleFilter" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900">
          <option value="semua">Semua</option>
          <option value="Penghasil">Penghasil</option>
          <option value="Pengolah/Kreatif">Pengolah/Kreatif</option>
          <option value="Keduanya">Keduanya</option>
        </select>
      </label>
      <label class="text-xs font-bold text-slate-600">
        Area / kota
        <select v-model="areaFilter" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900">
          <option value="semua">Semua area</option>
          <option v-for="area in areas" :key="area" :value="area">{{ area }}</option>
        </select>
      </label>
    </div>

    <p class="text-xs font-semibold text-slate-500">Menampilkan {{ filteredProfiles.length }} UMKM</p>

    <div v-if="filteredProfiles.length" class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <article v-for="entry in filteredProfiles" :key="entry.profile.id"
        class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div class="flex items-start gap-3">
          <img v-if="entry.profile.foto" :src="entry.profile.foto" :alt="entry.storeName"
            class="h-14 w-14 rounded-xl object-cover">
          <div class="min-w-0 flex-1">
            <h2 class="truncate font-extrabold text-slate-900">{{ entry.storeName }}</h2>
            <p class="text-xs text-slate-500">{{ entry.profile.nama_tampilan }}</p>
            <p class="mt-1 text-xs font-bold text-slate-700">{{ entry.role }}</p>
          </div>
        </div>
        <p class="text-xs text-slate-600">Area: {{ entry.profile.area_kota || 'Belum dibagikan' }}</p>
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="rounded-lg bg-slate-50 p-2">Bahan baku: <strong>{{ entry.listingCount }}</strong></div>
          <div class="rounded-lg bg-slate-50 p-2">Produk karya: <strong>{{ entry.productCount }}</strong></div>
        </div>
        <div class="flex flex-wrap gap-1.5 text-[10px] font-bold">
          <span :class="badgeClass(Boolean(entry.profile.email_terverifikasi))">{{ entry.profile.email_terverifikasi ? 'Email terverifikasi' : 'Email belum terverifikasi' }}</span>
          <span :class="badgeClass(Boolean(entry.profile.lokasi_terverifikasi))">{{ entry.profile.lokasi_terverifikasi ? 'Lokasi terverifikasi' : 'Lokasi belum terverifikasi' }}</span>
          <span :class="badgeClass(entry.profile.jumlah_transaksi_selesai > 0)">{{ entry.profile.jumlah_transaksi_selesai > 0 ? `${entry.profile.jumlah_transaksi_selesai} transaksi selesai` : 'Belum ada transaksi' }}</span>
        </div>
        <button type="button" @click="$emit('view-store', entry.profile.slug_toko || entry.profile.id)"
          class="min-h-11 w-full rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white hover:bg-[#064E3B]">
          Lihat Toko
        </button>
      </article>
    </div>
    <div v-else class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
      Tidak ada UMKM yang sesuai dengan filter.
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { UserProfile, WasteListing, ShowcaseProduct } from '../types';

const props = defineProps<{
  profiles: UserProfile[];
  listings: WasteListing[];
  products: ShowcaseProduct[];
}>();

defineEmits<{ (event: 'view-store', slugOrId: string): void }>();

const search = ref('');
const roleFilter = ref('semua');
const areaFilter = ref('semua');
const areas = computed(() => [...new Set(props.profiles.map((profile) => profile.area_kota).filter((area): area is string => Boolean(area)))].sort());

const filteredProfiles = computed(() => props.profiles
  .filter((profile) => profile.peran_sistem !== 'admin' && profile.status_akun === 'aktif' && (profile.slug_toko || profile.nama_toko_profesi))
  .map((profile) => {
    const listingCount = props.listings.filter((listing) => listing.user_id === profile.id && listing.status === 'aktif').length;
    const productCount = props.products.filter((product) => product.owner_id === profile.id && product.status === 'aktif').length;
    const role = listingCount && productCount
      ? 'Keduanya'
      : listingCount
      ? 'Penghasil'
      : productCount
      ? 'Pengolah/Kreatif'
      : profile.jenis_usaha || 'Pengolah/Kreatif';
    return {
      profile,
      storeName: profile.nama_toko_profesi || profile.nama_tampilan,
      listingCount,
      productCount,
      role,
    };
  })
  .filter((entry) => roleFilter.value === 'semua' || entry.role === roleFilter.value)
  .filter((entry) => areaFilter.value === 'semua' || (entry.profile.area_kota || 'Belum dibagikan') === areaFilter.value)
  .filter((entry) => {
    const query = search.value.trim().toLocaleLowerCase();
    return !query || `${entry.storeName} ${entry.profile.nama_tampilan}`.toLocaleLowerCase().includes(query);
  }));

function badgeClass(active: boolean) {
  return active
    ? 'rounded-full bg-emerald-50 px-2 py-1 text-emerald-900 border border-emerald-200'
    : 'rounded-full bg-amber-50 px-2 py-1 text-amber-900 border border-amber-200';
}

</script>
