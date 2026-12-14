<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-4" @click.self="$emit('close')">
    <section class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl" role="dialog" aria-modal="true" aria-labelledby="share-community-title">
      <header class="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <div class="min-w-0">
          <h2 id="share-community-title" class="text-lg font-bold text-slate-900">Bagikan ke Komunitas</h2>
          <p class="mt-1 text-sm text-slate-600">{{ source.ownerId === user.id ? 'Bagikan barang Anda ke komunitas.' : 'Ajukan pembelian kolektif. Pemasok harus menerima permintaan sebelum peserta menyetujui biaya dan mengunci pesanan.' }}</p>
        </div>
        <button type="button" aria-label="Tutup" @click="$emit('close')" class="min-h-[44px] min-w-[44px] shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <form class="flex min-h-0 flex-1 flex-col" @submit.prevent="share">
      <div class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
      <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <strong class="block truncate text-sm text-slate-900">{{ source.title }}</strong>
        <p class="mt-1 text-xs text-slate-600">
          Rp {{ money(source.price) }} / {{ source.unit }} · Stok {{ amount(source.stock) }} {{ source.unit }}
        </p>
      </div>

      <p v-if="error" role="alert" class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{{ error }}</p>
      <p v-if="isLoading" class="py-4 text-center text-sm text-slate-500">Memuat komunitas...</p>
      <div v-else class="space-y-3">
        <label class="block text-xs font-semibold text-slate-700">
          Pilih komunitas
          <select v-model="communityId" required class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
            <option value="" disabled>Pilih komunitas yang Anda ikuti</option>
            <option v-for="group in eligibleGroups" :key="group.id" :value="group.id">{{ group.name }}</option>
          </select>
        </label>
        <p v-if="!eligibleGroups.length" class="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          Anda perlu menjadi anggota yang disetujui atau ketua komunitas untuk membagikan barang ini.
        </p>
      </div>
      </div>
      <footer v-if="!isLoading && !error" class="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row sm:justify-end sm:px-5">
        <button type="button" @click="$emit('close')" class="min-h-11 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Batal</button>
        <button type="submit" :disabled="!eligibleGroups.length || source.stock <= 0 || isSaving" class="min-h-11 whitespace-nowrap rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white hover:bg-[#064E3B] disabled:cursor-not-allowed disabled:opacity-50">{{ isSaving ? 'Membagikan...' : 'Buat Rencana Pembelian' }}</button>
      </footer>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { effectiveProductPrice } from '../lib/storefront';
import { computed, onMounted, ref } from 'vue';
import { CommunityGroup, ShowcaseProduct, UserProfile, WasteListing } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { useModalDismiss } from '../composables/useModalDismiss';

const props = defineProps<{
  user: UserProfile;
  listing?: WasteListing | null;
  product?: ShowcaseProduct | null;
}>();
const emit = defineEmits<{ (event: 'close'): void; (event: 'shared'): void }>();
const isOpen = ref(true);
useModalDismiss(isOpen, () => emit('close'));
const { groups, members, loadCommunities, createGroupBuy } = useTemuFeatures();
const isLoading = ref(true);
const isSaving = ref(false);
const error = ref('');
const communityId = ref('');

const source = computed(() => {
  if (props.listing) {
    const listing = props.listing;
    return {
      kind: 'listing' as const,
      id: listing.id,
      ownerId: listing.user_id,
      title: listing.judul,
      unit: listing.satuan,
      price: listing.jenis_harga === 'uang' ? Number(listing.nominal_harga) || 0 : 0,
      stock: Number(listing.stok) || 0
    };
  }
  const product = props.product;
  return {
    kind: 'product' as const,
    id: product?.id || '',
    ownerId: product?.owner_id || '',
    title: product?.judul_produk || '',
    unit: product?.satuan_jual || 'unit',
    price: product ? effectiveProductPrice(product) : 0,
    stock: Number(product?.available_stock) || 0
  };
});

const eligibleGroups = computed(() => groups.value.filter((group: CommunityGroup) =>
  !group.is_hidden && (group.leader_id === props.user.id
  || members.value.some((member) => member.community_id === group.id
    && member.user_id === props.user.id && member.status === 'approved'))
));

onMounted(async () => {
  try {
    await loadCommunities(props.user);
    communityId.value = eligibleGroups.value[0]?.id || '';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Komunitas gagal dimuat.';
  } finally {
    isLoading.value = false;
  }
});

async function share() {
  error.value = '';
  if (!communityId.value || source.value.stock <= 0) {
    error.value = source.value.stock <= 0 ? 'Stok barang harus lebih dari nol.' : 'Pilih komunitas terlebih dahulu.';
    return;
  }
  isSaving.value = true;
  try {
    await createGroupBuy(props.user, communityId.value, {
      title: `Pembelian bersama: ${source.value.title}`.slice(0, 120),
      product_name: source.value.title,
      unit: source.value.unit,
      unit_price: source.value.price,
      listing_id: source.value.kind === 'listing' ? source.value.id : undefined,
      product_id: source.value.kind === 'product' ? source.value.id : undefined,
      seller_id: source.value.ownerId,
      available_stock: source.value.stock
    });
    emit('shared');
    emit('close');
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Barang gagal dibagikan.';
  } finally {
    isSaving.value = false;
  }
}

function money(value: number) {
  return Math.round(Number.isFinite(value) ? value : 0).toLocaleString('id-ID');
}
function amount(value: number) {
  return (Number.isFinite(value) ? value : 0).toLocaleString('id-ID');
}
</script>
