<template>
  <div class="min-w-0 space-y-5 pb-16">
    <section class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:p-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="min-w-0">
          <p class="text-xs font-semibold text-[#065F46]">Kolaborasi antar-UMKM</p>
          <h1 class="mt-0.5 text-xl font-semibold text-slate-900">Komunitas UMKM</h1>
          <p class="mt-1 max-w-2xl text-sm text-slate-600">Bentuk kelompok pembelian, sepakati kebutuhan bersama, dan bagi biaya secara terbuka.</p>
        </div>
        <button v-if="user" type="button" @click="isCreateOpen = !isCreateOpen" class="shrink-0 min-h-[44px] rounded-xl bg-[#065F46] px-4 text-sm font-semibold text-white hover:bg-[#044E3B] transition">
          Buat Komunitas
        </button>
      </div>
      <p v-if="!user" class="mt-3 rounded-xl bg-[#F7FAF9] border border-[#D7E0DD] p-3 text-xs text-slate-600">Masuk untuk membuat komunitas, meminta bergabung, atau mengikuti rencana pembelian.</p>
    </section>

    <form v-if="isCreateOpen && user" class="grid gap-3 rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm sm:grid-cols-2" @submit.prevent="createGroup">
      <label class="text-xs font-semibold text-slate-700">Nama komunitas
        <input v-model="newName" required maxlength="100" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">
      </label>
      <label class="text-xs font-semibold text-slate-700">Tujuan dan wilayah
        <input v-model="newDescription" maxlength="500" class="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm">
      </label>
      <button class="min-h-11 rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white sm:col-span-2">Buat Komunitas</button>
    </form>

    <p v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{{ error }}</p>
    <p v-if="isLoading" class="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">Memuat komunitas...</p>
    <div v-else-if="groups.length" class="space-y-4">
      <article v-for="group in groups" :key="group.id" class="space-y-4 rounded-2xl border border-[#D7E0DD] bg-white p-4 sm:p-5 shadow-sm">
        <header class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-lg font-bold text-slate-900">{{ group.name }}</h2>
            <p class="mt-1 text-sm text-slate-600">{{ group.description || 'Komunitas pembelian bersama UMKM.' }}</p>
            <p class="mt-1 text-xs text-slate-500">Ketua: {{ profileName(group.leader_id) }}</p>
          </div>
          <span class="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">{{ approvedCount(group.id) }} anggota</span>
        </header>

        <div v-if="user && !isApproved(group.id) && group.leader_id !== user.id" class="flex flex-wrap items-center gap-2">
          <span v-if="myStatus(group.id) === 'pending'" class="text-xs font-semibold text-amber-900">Permintaan bergabung menunggu persetujuan.</span>
          <button v-else-if="myStatus(group.id) === 'invited'" type="button" @click="acceptInvite(group.id)" class="min-h-[44px] rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white">Terima Undangan</button>
          <button v-else-if="myStatus(group.id) !== 'rejected'" type="button" @click="requestJoin(group.id)" class="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-800 hover:bg-slate-50">Minta Bergabung</button>
          <button v-else type="button" @click="requestJoin(group.id)" class="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-800">Ajukan Kembali</button>
        </div>

        <div v-if="user && group.leader_id === user.id" class="space-y-3 rounded-xl bg-slate-50 p-3">
          <h3 class="text-sm font-bold text-slate-800">Permintaan dan undangan anggota</h3>
          <div v-for="member in membersFor(group.id)" :key="member.id" class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 last:border-0">
            <span class="text-xs text-slate-700">{{ profileName(member.user_id) }} · {{ statusText(member.status) }}</span>
            <div v-if="member.status === 'pending'" class="flex gap-2">
              <button type="button" @click="review(member.id, 'approved')" class="min-h-[44px] min-w-[44px] rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white">Terima</button>
              <button type="button" @click="review(member.id, 'rejected')" class="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 text-xs font-bold text-slate-700">Tolak</button>
            </div>
          </div>
          <div class="flex flex-col gap-2 sm:flex-row">
            <select v-model="inviteeId" class="min-h-[44px] min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs">
              <option value="">Pilih UMKM untuk diundang</option>
              <option v-for="profile in inviteableProfiles(group.id)" :key="profile.id" :value="profile.id">{{ profile.nama_toko_profesi || profile.nama_tampilan }}</option>
            </select>
            <button type="button" @click="invite(group.id)" class="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800">Undang UMKM</button>
          </div>
        </div>

        <div v-if="isApproved(group.id)" class="space-y-4 border-t border-slate-200 pt-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-bold text-slate-900">Rencana Pembelian Patungan</h3>
            <button type="button" @click="openGroupChat(group)" class="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50">Chat Grup</button>
          </div>

          <form v-if="user" class="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-4" @submit.prevent="createBuy(group.id)">
            <input v-model="buyForm.title" required maxlength="120" placeholder="Nama rencana" class="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs">
            <input v-model="buyForm.product_name" required maxlength="120" placeholder="Bahan/produk (mis. ampas tahu)" class="min-h-[44px] rounded-lg border border-slate-300 px-3 text-xs">
            <div class="flex gap-2">
              <input v-model="buyForm.unit" required maxlength="20" placeholder="Satuan" class="min-h-[44px] min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-xs">
              <input v-model.number="buyForm.unit_price" type="number" min="0" required placeholder="Harga/unit" class="min-h-[44px] min-w-0 w-28 rounded-lg border border-slate-300 px-3 text-xs">
            </div>
            <button class="min-h-[44px] rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white">Buat Rencana</button>
          </form>

          <div v-if="buysFor(group.id).length" class="grid gap-3 lg:grid-cols-2">
            <section v-for="buy in buysFor(group.id)" :key="buy.id" class="rounded-xl border border-slate-200 p-3">
              <h4 class="font-bold text-slate-900">{{ buy.title }}</h4>
              <p class="text-xs text-slate-600">{{ buy.product_name }} · Rp{{ money(buy.unit_price) }}/{{ buy.unit }}</p>
              <div v-if="buy.available_stock !== null && buy.available_stock !== undefined" class="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <p class="font-semibold text-slate-700">Sisa stok penjual: <strong class="text-slate-900">{{ amountText(remainingStock(buy)) }} {{ buy.unit }}</strong></p>
                <p class="mt-0.5 text-slate-600">Stok awal {{ amountText(buy.available_stock) }} {{ buy.unit }} · diperbarui saat pengajuan berubah</p>
              </div>
              <p v-if="buy.is_finalized" class="mt-2 inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900">Pesanan Dikunci</p>
              <div class="mt-3 space-y-1">
                <div v-for="item in itemsFor(buy.id)" :key="item.id" class="flex justify-between gap-2 text-xs text-slate-700">
                  <span class="min-w-0 break-words">{{ profileName(item.user_id) }} · {{ amountText(item.quantity) }} {{ buy.unit }}</span>
                  <strong>Rp{{ money(item.quantity * buy.unit_price) }}</strong>
                </div>
                <p v-if="!itemsFor(buy.id).length" class="text-xs text-slate-600">Belum ada anggota yang mengisi alokasi.</p>
              </div>
              <div class="mt-3 flex justify-between border-t border-slate-200 pt-2 text-xs font-bold text-slate-800">
                <span>Total {{ amountText(totalQuantity(buy.id)) }} {{ buy.unit }}</span>
                <span>Rp{{ money(totalCost(buy)) }}</span>
              </div>
              <form v-if="user" class="mt-3 flex gap-2" @submit.prevent="saveAllocation(buy)">
                <input v-model.number="quantities[buy.id]" type="number" min="0.01" step="any" :max="maxQuantity(buy)" :disabled="buy.is_finalized || maxQuantity(buy) <= 0" :placeholder="`Maks. ${amountText(maxQuantity(buy))} ${buy.unit}`" class="min-h-[44px] min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-xs disabled:bg-slate-100">
                <button :disabled="buy.is_finalized || maxQuantity(buy) <= 0" class="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 disabled:opacity-50">Simpan Alokasi</button>
              </form>
              <p v-if="user" class="mt-2 text-xs text-slate-600">Biaya alokasi Anda: Rp{{ money((Number(quantities[buy.id]) || ownQuantity(buy.id)) * buy.unit_price) }}</p>
              <div v-if="buy.seller_id || buy.is_finalized" class="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <button
                  v-if="user && group.leader_id === user.id && !buy.is_finalized"
                  type="button"
                  @click="finalizeBuy(buy)"
                  class="min-h-[44px] rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white hover:bg-[#044E3B]"
                >
                  Kunci Pesanan
                </button>
                <button
                  v-if="buy.is_finalized && buy.seller_id"
                  type="button"
                  @click="contactSeller(buy)"
                  class="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  Chat Penjual (Kirim Rekap Pesanan)
                </button>
                <button
                  v-if="user && buy.is_finalized"
                  type="button"
                  @click="recordToCashbook(buy)"
                  class="min-h-[44px] rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                >
                  Catat ke Buku Kas
                </button>
              </div>
            </section>
          </div>
          <p v-else class="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">Belum ada rencana pembelian untuk komunitas ini.</p>
        </div>
      </article>
    </div>
    <div v-else class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Belum ada komunitas. Buat komunitas pertama atau masuk untuk bergabung.</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { CommunityGroup, CommunityGroupBuy, CommunityMemberStatus, UserProfile } from '../types';
import { useTemuFeatures } from '../composables/useTemuFeatures';
import { showToast } from '../composables/useToast';

const props = defineProps<{ user: UserProfile | null; profiles: UserProfile[] }>();
const emit = defineEmits<{
  (event: 'open-chat', room: import('../types').ChatRoom, name: string, sellerId: string, canPin: boolean): void;
  (event: 'contact-seller', payload: { buy: CommunityGroupBuy; sellerName: string; initialMessage: string }): void;
  (event: 'record-cashbook'): void;
}>();
const { groups, members, groupBuys, groupBuyItems, loadCommunities, createCommunity, requestCommunityMembership, inviteCommunityMember, reviewCommunityMember, createGroupBuy, setGroupBuyQuantity, finalizeGroupBuy, openCommunityRoom, subscribeCommunityOrderUpdates, setPendingCashbookDraft } = useTemuFeatures();
const isCreateOpen = ref(false);
const isLoading = ref(false);
const newName = ref('');
const newDescription = ref('');
const error = ref('');
const inviteeId = ref('');
const quantities = reactive<Record<string, number>>({});
const buyForm = reactive({ title: '', product_name: '', unit: 'kg', unit_price: 0 });
const userId = computed(() => props.user?.id);

let stopOrderUpdates: (() => void) | null = null;
onMounted(() => {
  void refresh();
  stopOrderUpdates = subscribeCommunityOrderUpdates(() => { void refresh(); });
});
onUnmounted(() => stopOrderUpdates?.());
watch(userId, () => { void refresh(); });

async function refresh() {
  isLoading.value = true;
  error.value = '';
  try { await loadCommunities(props.user || undefined); }
  catch (cause) { error.value = cause instanceof Error ? cause.message : 'Komunitas gagal dimuat.'; }
  finally { isLoading.value = false; }
}

function handleError(cause: unknown) {
  error.value = cause instanceof Error ? cause.message : 'Perubahan tidak dapat disimpan.';
}

async function createGroup() {
  if (!props.user) return;
  try {
    await createCommunity(props.user, newName.value, newDescription.value);
    newName.value = ''; newDescription.value = ''; isCreateOpen.value = false;
    await refresh(); showToast('Komunitas berhasil dibuat.', 'success');
  } catch (cause) { handleError(cause); }
}
async function requestJoin(id: string) {
  if (!props.user) return;
  try { await requestCommunityMembership(props.user, id); await refresh(); showToast('Permintaan bergabung dikirim.', 'success'); }
  catch (cause) { handleError(cause); }
}
async function acceptInvite(id: string) {
  if (!props.user) return;
  try { await requestCommunityMembership(props.user, id, true); await refresh(); }
  catch (cause) { handleError(cause); }
}
async function invite(id: string) {
  if (!props.user) return;
  try { await inviteCommunityMember(props.user, id, inviteeId.value); inviteeId.value = ''; await refresh(); }
  catch (cause) { handleError(cause); }
}
async function review(id: string, status: Extract<CommunityMemberStatus, 'approved' | 'rejected'>) {
  if (!props.user) return;
  try { await reviewCommunityMember(props.user, id, status); await refresh(); }
  catch (cause) { handleError(cause); }
}
async function createBuy(communityId: string) {
  if (!props.user) return;
  try {
    await createGroupBuy(props.user, communityId, buyForm);
    buyForm.title = ''; buyForm.product_name = ''; buyForm.unit_price = 0;
    await refresh(); showToast('Rencana pembelian dibuat.', 'success');
  } catch (cause) { handleError(cause); }
}
async function saveAllocation(buy: CommunityGroupBuy) {
  if (!props.user) return;
  try { await setGroupBuyQuantity(props.user, buy, Number(quantities[buy.id])); await refresh(); }
  catch (cause) { handleError(cause); }
}
async function finalizeBuy(buy: CommunityGroupBuy) {
  if (!props.user) return;
  try {
    await finalizeGroupBuy(props.user, buy);
    await refresh();
    showToast('Pesanan komunitas berhasil dikunci.', 'success');
  } catch (cause) { handleError(cause); }
}
function recordToCashbook(buy: CommunityGroupBuy) {
  const myQty = ownQuantity(buy.id);
  const qty = myQty > 0 ? myQty : totalQuantity(buy.id);
  const unitPrice = Number(buy.unit_price) || 0;
  setPendingCashbookDraft({
    entry_type: 'pengeluaran',
    cost_scope: 'belanja_bahan',
    qty_purchased: qty > 0 ? qty : 1,
    unit_label: buy.unit,
    title: `Belanja ${buy.product_name || buy.title}`.slice(0, 160),
    amount: Math.round(qty * unitPrice),
    units_produced: qty > 0 ? qty : 1,
    entry_date: new Date().toISOString().slice(0, 10)
  });
  emit('record-cashbook');
}
async function openGroupChat(group: CommunityGroup) {
  if (!props.user) return;
  try {
    const room = await openCommunityRoom(group.id, props.user);
    emit('open-chat', room, `Komunitas ${group.name}`, '', group.leader_id === props.user.id);
  } catch (cause) { handleError(cause); }
}
function contactSeller(buy: CommunityGroupBuy) {
  if (!buy.seller_id || !buy.is_finalized) return;
  const entries = itemsFor(buy.id).map((item) =>
    `- ${profileName(item.user_id)}: ${amountText(item.quantity)} ${buy.unit} (Rp${money(item.quantity * buy.unit_price)})`
  );
  const total = totalQuantity(buy.id);
  emit('contact-seller', {
    buy,
    sellerName: profileName(buy.seller_id),
    initialMessage: [
      `Halo ${profileName(buy.seller_id)}, berikut ringkasan pesanan komunitas yang sudah dikunci untuk ${buy.product_name}.`,
      ...entries,
      `Total: ${amountText(total)} ${buy.unit}`,
      `Total harga: Rp${money(total * buy.unit_price)}`
    ].join('\n')
  });
}
function isApproved(id: string) {
  return props.user?.id === groups.value.find((group) => group.id === id)?.leader_id
    || members.value.some((member) => member.community_id === id && member.user_id === props.user?.id && member.status === 'approved');
}
function myStatus(id: string) { return members.value.find((member) => member.community_id === id && member.user_id === props.user?.id)?.status; }
function membersFor(id: string) { return members.value.filter((member) => member.community_id === id); }
function approvedCount(id: string) { return membersFor(id).filter((member) => member.status === 'approved').length; }
function buysFor(id: string) { return groupBuys.value.filter((buy) => buy.community_id === id); }
function itemsFor(id: string) { return groupBuyItems.value.filter((item) => item.group_buy_id === id); }
function profileName(id: string) {
  const profile = props.profiles.find((item) => item.id === id);
  return profile?.nama_toko_profesi || profile?.nama_tampilan
    || (id === props.user?.id ? props.user.nama_toko_profesi || props.user.nama_tampilan : 'Nama belum tersedia');
}
function inviteableProfiles(id: string) {
  return props.profiles.filter((profile) => profile.id !== props.user?.id
    && !members.value.some((member) => member.community_id === id && member.user_id === profile.id && member.status !== 'rejected'));
}
function statusText(status: CommunityMemberStatus) {
  return ({ pending: 'menunggu', approved: 'anggota', rejected: 'ditolak', invited: 'diundang' })[status];
}
function totalQuantity(id: string) { return itemsFor(id).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0); }
function totalCost(buy: CommunityGroupBuy) { return totalQuantity(buy.id) * (Number(buy.unit_price) || 0); }
function ownQuantity(id: string) { return itemsFor(id).find((item) => item.user_id === props.user?.id)?.quantity || 0; }
function remainingStock(buy: CommunityGroupBuy) {
  if (buy.available_stock === null || buy.available_stock === undefined) return 0;
  return Math.max(0, Number(buy.available_stock) - totalQuantity(buy.id));
}
function maxQuantity(buy: CommunityGroupBuy) {
  return buy.available_stock === null || buy.available_stock === undefined
    ? Number.MAX_SAFE_INTEGER
    : Math.max(0, remainingStock(buy) + ownQuantity(buy.id));
}
function money(value: number) { return Math.round(Number.isFinite(value) ? value : 0).toLocaleString('id-ID'); }
function amountText(value: number) { return (Number.isFinite(value) ? value : 0).toLocaleString('id-ID'); }
</script>
