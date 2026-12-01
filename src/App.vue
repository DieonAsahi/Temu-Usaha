<template>
  <div class="min-h-screen bg-[#F8FAFC] flex flex-col font-sans text-slate-900 pb-24 md:pb-10">
    <!-- Header Aplikasi & Pengalih Rute -->
    <AppHeader
      :is-current-admin-route="currentPath === '/admin'"
      :is-auth-route="currentPath === '/login' || currentPath === '/register'"
      :current-tab="currentTab"
      :current-path="currentPath"
      @update:tab="handleTabClick"
      @navigate-admin="handleGoAdmin"
      @navigate-directory="navigateTo('/umkm')"
      @navigate-home="handleGoHome"
      @open-upload="handleOpenQuickPost"
      @open-settings="isSettingsOpen = true"
      @open-help="isHelpOpen = true"
      @navigate-login="navigateTo('/login')"
    />

    <div
      v-if="showBackendConfigWarning"
      role="alert"
      class="mx-auto mt-3 w-full max-w-7xl px-4 sm:px-6 lg:px-8"
    >
      <p class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
        Layanan Supabase belum dikonfigurasi. Data produksi dan autentikasi belum tersedia.
      </p>
    </div>

    <!-- Banner Peringatan Sanksi Akun -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-3">
      <SanctionBanner />
    </div>

    <!-- MAIN BODY -->
    <!-- RUTE AUTH -->
    <AuthPage
      v-if="currentPath === '/login' || currentPath === '/register'"
      :mode="currentPath === '/register' ? 'register' : 'login'"
      @navigate="navigateTo"
    />

    <!-- RUTE 1: /admin (Panel Moderasi & Pengawas) -->
    <main v-else-if="currentPath === '/admin'" class="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-4">
      <AdminDashboard @navigate-home="handleGoHome" />
    </main>

    <!-- RUTE 2: /toko/:slug (Mini-Katalog Profil Toko UMKM) -->
    <main v-else-if="isStoreProfile" class="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-4">
      <StoreProfileView
        :slug="currentStoreSlug || ''"
        :store="currentStoreProfile"
        :store-products="currentStoreProducts"
        :store-listings="currentStoreListings"
        :current-user-id="currentUser?.id || null"
        @back-home="handleGoHome"
        @click-listing="openListingDetail"
        @contact-product="handleProductChat"
        @report-target="handleReportTarget"
      />
    </main>

    <main v-else-if="currentPath === '/umkm'" class="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-4">
      <UmkmDirectoryView
        :profiles="publicProfiles"
        :listings="allListings"
        :products="showcaseProducts"
        @view-store="handleViewStore"
      />
    </main>

    <!-- RUTE 3: / (Beranda TemuUsaha & Tab Navigasi) -->
    <main v-else class="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-4 space-y-4">
      <!-- Hero for visitors -->
      <div
        v-if="!isAuthenticated && currentTab === 'cari'"
        class="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div class="max-w-2xl space-y-3">
          <div class="text-xs font-semibold tracking-wide text-emerald-800">
            TemuUsaha
          </div>

          <h2 class="text-2xl sm:text-3xl font-black leading-tight text-slate-900 font-heading">
            Jejaring Bahan Sisa & Pasar UMKM Lokal
          </h2>

          <p class="text-sm text-slate-600 font-medium leading-relaxed">
            Temukan mitra usaha, dapatkan pasokan dari sekitar, dan kenalkan produk Anda kepada lebih banyak pelanggan.
          </p>

          <div class="pt-2 flex flex-wrap items-center gap-2.5">
            <button
              @click="isAuthModalOpen = true"
              class="min-h-[44px] rounded-xl bg-[#065F46] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#064E3B]"
            >
              Masuk atau Daftar
            </button>
            <button
              @click="currentTab = 'etalase'"
              class="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Lihat Produk
            </button>
            <button
              @click="currentTab = 'kalkulator-kamus'"
              class="min-h-[44px] px-1 py-2 text-sm font-semibold text-emerald-800 underline-offset-4 hover:underline"
            >
              Buku Kas & HPP
            </button>
          </div>
        </div>
      </div>

      <!-- 1. TAB: BAHAN SISA & PENCARIAN RADIUS -->
      <section v-if="currentTab === 'cari'">
        <div class="lg:grid lg:grid-cols-12 lg:gap-6 items-start space-y-4 lg:space-y-0">
          <!-- Kolom Kiri Desktop: Pengatur Radius Slider (0-100 km) & Panduan Privasi -->
          <div class="lg:col-span-4 lg:sticky lg:top-20 space-y-3">
            <RadiusSelector />
            <div v-if="radiusKm > 50" class="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
              Radius pencarian lebih dari 50 km dapat meningkatkan biaya transportasi. Pastikan biaya angkut disepakati sebelum transaksi.
            </div>

            <!-- Banner Privasi Geospasial Aman -->
            <div class="bg-white rounded-2xl p-4 border border-slate-200 text-xs text-slate-500 space-y-1.5 shadow-sm">
              <div class="font-extrabold text-slate-800 flex items-center justify-between">
                <span>Privasi Lokasi</span>
                <button @click="isHelpOpen = true" class="text-emerald-700 hover:underline font-bold">Rincian</button>
              </div>
              <p class="text-[11px] leading-relaxed">
                Lokasi tepat dan alamat usaha tidak ditampilkan. Informasi jarak hanya perkiraan untuk menjaga privasi Anda.
              </p>
            </div>
          </div>

          <!-- Kolom Kanan Desktop: Filter & Daftar Bahan Sisa -->
          <div class="lg:col-span-8 space-y-3">
            <!-- Filter Bar: Kata Kunci, Kategori, Harga, Urutkan -->
            <div class="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm space-y-2.5">
              <!-- Baris 1: Pencarian Kata Kunci & Urutan -->
              <div class="flex flex-col sm:flex-row items-center gap-2">
                <div class="relative flex-1 w-full">
                  <input
                    type="text"
                    v-model="searchQuery"
                    placeholder="Cari bahan sisa: ampas kopi, serbuk kayu, kain perca..."
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-600 min-h-[44px]"
                  />
                  <svg class="absolute left-3 top-3 h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                  </svg>
                </div>

                <div class="flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
                  <span class="text-xs text-slate-400 font-medium">Urutkan:</span>
                  <select
                    v-model="sortBy"
                    class="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 outline-none min-h-[44px]"
                  >
                    <option value="jarak">Terdekat</option>
                    <option value="terbaru">Terbaru Diposting</option>
                  </select>
                </div>
              </div>

              <!-- Baris 2: Dropdown Kategori & Jenis Harga -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <!-- Dropdown Kategori Non-B3 -->
                <select
                  v-model="selectedCategoryId"
                  class="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none min-h-[40px]"
                >
                  <option value="semua">Semua Kategori Bahan Sisa</option>
                  <option
                    v-for="cat in allowedCategories"
                    :key="cat.id"
                    :value="cat.id"
                  >
                    {{ cat.nama }} ({{ cat.masa_tayang_jam }} jam)
                  </option>
                </select>

                <!-- Filter Jenis Harga -->
                <select
                  v-model="selectedPriceType"
                  class="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none min-h-[40px]"
                >
                  <option value="semua">Semua Skema (Gratis, Uang, Barter)</option>
                  <option value="gratis">Hanya Gratis (Hibah Bahan)</option>
                  <option value="uang">Hanya Dijual Uang</option>
                  <option value="barter">Hanya Skema Barter</option>
                </select>
              </div>
            </div>

            <!-- Total Temuan -->
            <div class="flex items-center justify-between text-xs font-bold text-slate-500 px-1">
              <span>Menampilkan {{ filteredListings.length }} pasokan bahan sisa</span>
              <span class="text-slate-600">Radius: {{ radiusKm }} km</span>
            </div>

            <!-- Daftar Kartu Listing -->
            <div v-if="filteredListings.length > 0" class="space-y-3">
              <ListingCard
                v-for="listing in displayedListings"
                :key="listing.id"
                :listing="listing"
                @click-detail="openListingDetail"
              />

              <!-- Paginasi Muat Lebih Banyak -->
              <div v-if="hasMoreListings" class="flex justify-center pt-2 pb-4">
                <button
                  @click="loadMoreListings"
                  class="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white text-xs font-bold rounded-xl shadow-sm transition min-h-[44px]"
                >
                  Muat Lebih Banyak ({{ filteredListings.length - displayLimit }} tersisa)
                </button>
              </div>
            </div>

            <!-- State Kosong jika Tidak Ada Hasil -->
            <div
              v-else
              class="bg-white rounded-3xl p-8 text-center border border-slate-200 text-slate-500 space-y-2 shadow-sm"
            >
              <div class="text-sm font-extrabold text-slate-800 font-heading">
                Tidak ada bahan sisa dalam radius {{ radiusKm }} km
              </div>
              <p class="text-xs text-slate-400 max-w-sm mx-auto">
                Coba perlebar radius pencarian menjadi 25 km atau 50 km, atau ubah filter kategori di atas.
              </p>
              <button
                @click="resetFilters"
                class="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl mt-2 transition min-h-[44px]"
              >
                Reset Filter & Perlebar ke 25 km
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. TAB: PRODUK UMKM -->
      <section v-else-if="currentTab === 'etalase'">
        <ShowcaseView
          :products="showcaseProducts"
          :current-user-id="currentUser?.id || null"
          @view-store="handleViewStore"
          @open-add-product="handleOpenQuickPostWithTab('etalase')"
          @contact-product="handleProductChat"
          @share-product="openProductShare"
          @edit-product="handleEditShowcaseProduct"
          @report-product="handleReportProduct"
          @update-status="handleShowcaseStatusChange"
          @delete-product="handleDeleteShowcaseProduct"
        />
      </section>

      <!-- 3. TAB: PESAN -->
      <section v-else-if="currentTab === 'pesan'">
        <ChatInboxView
          :user="currentUser"
          :profiles="publicProfiles"
          :products="showcaseProducts"
          :listings="allListings"
          @open-chat="openCommunityChat"
        />
      </section>

      <!-- 4. TAB: KOMUNITAS PATUNGAN -->
      <section v-else-if="currentTab === 'patungan'">
        <CommunityView
          :user="currentUser"
          :profiles="publicProfiles"
          @open-chat="openCommunityChat"
          @contact-seller="handleFinalizedSellerOrder"
        />
        <details class="rounded-2xl border border-slate-200 bg-white p-4">
          <summary class="cursor-pointer text-sm font-bold text-slate-800">Pengambilan dan angkutan bersama</summary>
          <GroupPickupsView
            class="mt-4"
            :pickups="groupPickups"
            :active-listings="filteredListings"
            @join-pickup="handleJoinPickup"
            @leave-pickup="handleLeavePickup"
            @create-kloter="handleCreateKloter"
          />
        </details>
      </section>

      <!-- 5. TAB: BUKU KAS & HPP -->
      <section v-else-if="currentTab === 'kalkulator-kamus'">
        <CashbookView
          :user="currentUser"
          :allowed-categories="allowedCategories"
          :prohibited-categories="prohibitedCategories"
        />
      </section>

      <!-- 6. TAB: AKTIVITAS (DEALS BERJALAN & NOTIFIKASI REALTIME) -->
      <section v-else-if="currentTab === 'aktivitas'">
        <ActivityView @open-confirm="openConfirmDealModal" />
      </section>

      <!-- 7. TAB: DAMPAK -->
      <section v-else-if="currentTab === 'dampak'">
        <ImpactDashboardView />
      </section>

      <!-- 8. TAB: AKUN SAYA (PROFIL, 3 SLOT LOKASI, POSTINGAN SAYA) -->
      <section v-else-if="currentTab === 'akun'">
        <AccountView
          @open-settings="isSettingsOpen = true"
          @open-upload="handleOpenQuickPost"
        />
      </section>
    </main>

    <!-- Bottom Navigation Bar Mobile-First -->
    <AppBottomNav
      v-if="!isStoreProfile && currentPath !== '/login' && currentPath !== '/register'"
      :current-tab="currentTab"
      :current-path="currentPath"
      @update:tab="handleTabClick"
      @navigate-home="handleGoHome"
      @open-upload="handleOpenQuickPost"
    />

    <div
      v-if="canInstall && !isPwaBannerDismissed"
      class="md:hidden fixed bottom-20 left-3 right-3 z-40 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
    >
      <p class="min-w-0 flex-1 text-xs font-semibold text-slate-800">Pasang TemuUsaha di layar utama</p>
      <button
        type="button"
        @click="promptInstall"
        class="min-h-9 rounded-lg bg-[#065F46] px-3 text-xs font-bold text-white hover:bg-[#064E3B]"
      >
        Pasang
      </button>
      <button
        type="button"
        @click="dismissPwaBanner"
        aria-label="Tutup banner pemasangan"
        class="min-h-9 min-w-9 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100"
      >
        <svg class="mx-auto h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
    </div>

    <!-- MODAL LENGKAP -->
    <!-- Modal Detail Postingan Sisa -->
    <ListingDetailModal
      v-if="selectedListing"
      :listing="selectedListing"
      :current-user-id="currentUser?.id || null"
      @close="selectedListing = null"
      @contact-chat="handleListingChat"
      @share-listing="openListingShare"
      @open-report="openReportModal"
    />

    <!-- Modal form posting bahan sisa atau produk -->
    <QuickPostModal
      v-if="isQuickPostOpen"
      :initial-mode="quickPostInitialMode"
      :edit-product="selectedShowcaseProduct"
      @close="isQuickPostOpen = false; selectedShowcaseProduct = null"
      @created="onListingCreated"
    />

    <!-- Modal Konfirmasi Serah Terima Transaksi & Aduan -->
    <TransactionConfirmModal
      v-if="isConfirmTxOpen && selectedDeal"
      :deal="selectedDeal"
      @close="isConfirmTxOpen = false; selectedDeal = null"
    />

    <!-- Modal Laporan Pelanggaran (Wajib Lampirkan Foto Bukti) -->
    <ReportModal
      v-if="isReportOpen"
      :listing="reportTargetListing"
      :target-type="reportTargetType"
      :target-id="reportTargetId"
      :target-title="reportTargetTitle"
      @close="isReportOpen = false"
    />

    <!-- Modal Login OTP Email -->
    <AuthOtpModal />

    <!-- Modal Syarat Penggunaan, Barang Terlarang & Panduan Keamanan -->
    <HelpLegalModal
      :is-open="isHelpOpen"
      @close="isHelpOpen = false"
    />

    <!-- Modal Pengaturan Akun & 3 Slot Lokasi (UU PDP) -->
    <UserSettingsModal
      v-if="isSettingsOpen || isProfileModalOpen"
      :onboarding="isProfileModalOpen"
      @close="isSettingsOpen = false; isProfileModalOpen = false"
      @profile-updated="handleProfileUpdated"
    />
    <ChatModal
      v-if="activeChatRoom && currentUser"
      :room="activeChatRoom"
      :user="currentUser"
      :profiles="publicProfiles"
      :other-name="activeChatName"
      :seller-id="activeChatSellerId"
      :can-pin="activeChatCanPin"
      :initial-message="activeChatInitialMessage"
      @close="closeChat"
    />
    <ShareToCommunityModal
      v-if="isShareCommunityOpen && currentUser"
      :user="currentUser"
      :listing="shareListing"
      :product="shareProduct"
      @close="closeShareCommunity"
      @shared="showToast('Barang berhasil dibagikan ke komunitas.', 'success')"
    />
    <AppToast />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { WasteListing, Deal, ShowcaseProduct, TargetLaporan, StatusShowcase, ChatRoom } from './types';
import { useWasteApp } from './composables/useWasteApp';
import { useAppRouter } from './composables/useAppRouter';

import AppHeader from './components/AppHeader.vue';
import AppBottomNav from './components/AppBottomNav.vue';
import SanctionBanner from './components/SanctionBanner.vue';
import RadiusSelector from './components/RadiusSelector.vue';
import ListingCard from './components/ListingCard.vue';
import ListingDetailModal from './components/ListingDetailModal.vue';
import QuickPostModal from './components/QuickPostModal.vue';
import TransactionConfirmModal from './components/TransactionConfirmModal.vue';
import ReportModal from './components/ReportModal.vue';
import AuthOtpModal from './components/AuthOtpModal.vue';
import HelpLegalModal from './components/HelpLegalModal.vue';
import UserSettingsModal from './components/UserSettingsModal.vue';
import ActivityView from './components/ActivityView.vue';
import ImpactDashboardView from './components/ImpactDashboardView.vue';
import AccountView from './components/AccountView.vue';
import AdminDashboard from './components/admin/AdminDashboard.vue';
import ShowcaseView from './components/ShowcaseView.vue';
import GroupPickupsView from './components/GroupPickupsView.vue';
import CashbookView from './components/CashbookView.vue';
import CommunityView from './components/CommunityView.vue';
import ChatModal from './components/ChatModal.vue';
import ChatInboxView from './components/ChatInboxView.vue';
import ShareToCommunityModal from './components/ShareToCommunityModal.vue';
import StoreProfileView from './components/StoreProfileView.vue';
import UmkmDirectoryView from './components/UmkmDirectoryView.vue';
import AppToast from './components/AppToast.vue';
import AuthPage from './components/AuthPage.vue';
import { showToast } from './composables/useToast';
import { usePwaInstall } from './composables/usePwaInstall';
import { useTemuFeatures } from './composables/useTemuFeatures';

const {
  currentUser,
  profiles: publicProfiles,
  listings: allListings,
  isAuthenticated,
  filteredListings,
  allowedCategories,
  prohibitedCategories,
  radiusKm,
  searchQuery,
  selectedCategoryId,
  selectedPriceType,
  sortBy,
  isAuthModalOpen,
  isProfileModalOpen,
  requireAuth,
  completedContextualAction,
  loginAs,
  showcaseProducts,
  groupPickups,
  joinGroupPickup,
  leaveGroupPickup,
  createGroupPickup,
  updateShowcaseProductStatus,
  deleteShowcaseProduct,
  getStoreBySlug,
  fetchStoreProfile,
  getStoreProducts,
  getStoreListings
} = useWasteApp();
const { openDirectRoom, loadRoomMessages, sendChatMessage } = useTemuFeatures();

const {
  currentPath,
  currentStoreSlug,
  isStoreProfile,
  navigateTo,
  navigateToStore
} = useAppRouter(() => currentUser.value);

const currentTab = ref<string>('cari');
const isPwaBannerDismissed = ref(false);
const { canInstall, promptInstall } = usePwaInstall();
const showBackendConfigWarning = import.meta.env.VITE_DEMO_MODE !== 'true'
  && (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY);
const quickPostInitialMode = ref<'bahan' | 'etalase'>('bahan');
const selectedShowcaseProduct = ref<ShowcaseProduct | null>(null);
const activeChatRoom = ref<ChatRoom | null>(null);
const activeChatName = ref('');
const activeChatSellerId = ref('');
const activeChatInitialMessage = ref('');
const activeChatCanPin = ref(false);
const isShareCommunityOpen = ref(false);
const shareListing = ref<WasteListing | null>(null);
const shareProduct = ref<ShowcaseProduct | null>(null);

// Paginasi
const displayLimit = ref(10);
const displayedListings = computed(() => filteredListings.value.slice(0, displayLimit.value));
const hasMoreListings = computed(() => filteredListings.value.length > displayLimit.value);

function loadMoreListings() {
  displayLimit.value += 10;
}

function handleProfileUpdated(profile: { previousSlug: string; nextSlug: string | null }) {
  const routeSlug = currentStoreSlug.value;
  if (!routeSlug || (routeSlug !== profile.previousSlug && routeSlug !== currentUser.value?.id)) return;
  navigateToStore(profile.nextSlug || currentUser.value!.id);
}

async function handleShowcaseStatusChange(productId: string, status: StatusShowcase) {
  const updated = await updateShowcaseProductStatus(productId, status);
  showToast(
    updated ? 'Status produk berhasil diperbarui.' : 'Status produk gagal diperbarui.',
    updated ? 'success' : 'error'
  );
}

async function handleDeleteShowcaseProduct(productId: string) {
  const deleted = await deleteShowcaseProduct(productId);
  showToast(
    deleted ? 'Produk berhasil dihapus.' : 'Produk gagal dihapus.',
    deleted ? 'success' : 'error'
  );
}

function resetFilters() {
  radiusKm.value = 25;
  searchQuery.value = '';
  selectedCategoryId.value = 'semua';
  selectedPriceType.value = 'semua';
}

async function handleLeavePickup(pickupId: string) {
  const res = await leaveGroupPickup(pickupId);
  showToast(res.message, res.success ? 'success' : 'error');
}

const selectedListing = ref<WasteListing | null>(null);
const isQuickPostOpen = ref(false);
const isConfirmTxOpen = ref(false);
const selectedDeal = ref<Deal | null>(null);
const isReportOpen = ref(false);
const reportTargetListing = ref<WasteListing | null>(null);
const reportTargetType = ref<TargetLaporan>('listing');
const reportTargetId = ref<string>('');
const reportTargetTitle = ref<string>('');
const isHelpOpen = ref(false);
const isSettingsOpen = ref(false);

// Store Profile Data
const currentStoreProfile = computed(() => {
  if (!currentStoreSlug.value) return null;
  return getStoreBySlug(currentStoreSlug.value);
});

const currentStoreProducts = computed(() => {
  if (!currentStoreProfile.value) return [];
  return getStoreProducts(currentStoreProfile.value.id);
});

const currentStoreListings = computed(() => {
  if (!currentStoreProfile.value) return [];
  return getStoreListings(currentStoreProfile.value.id);
});

watch(currentStoreSlug, (slug) => {
  if (slug) void fetchStoreProfile(slug);
}, { immediate: true });

onMounted(() => {
  if (typeof window !== 'undefined') {
    try {
      isPwaBannerDismissed.value = window.sessionStorage.getItem('temuusaha-pwa-banner-dismissed') === 'true';
    } catch (error) {
      console.warn('Gagal membaca status banner PWA:', error);
    }
  }

  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
    currentPath.value = '/admin';
    const isDemo = typeof import.meta !== 'undefined' && import.meta.env?.VITE_DEMO_MODE === 'true';
    if (isDemo && (!currentUser.value || currentUser.value.peran_sistem !== 'admin')) {
      loginAs('admin');
    }
  }
});

function dismissPwaBanner() {
  isPwaBannerDismissed.value = true;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem('temuusaha-pwa-banner-dismissed', 'true');
    } catch (error) {
      console.warn('Gagal menyimpan status banner PWA:', error);
    }
  }
}

function handleTabClick(tab: string) {
  if (currentPath.value !== '/') navigateTo('/');
  currentTab.value = tab;
}

function handleGoAdmin() {
  const isDemo = typeof import.meta !== 'undefined' && import.meta.env?.VITE_DEMO_MODE === 'true';
  if (isDemo && (!currentUser.value || currentUser.value.peran_sistem !== 'admin')) {
    loginAs('admin');
  }
  navigateTo('/admin', currentUser.value);
}

function handleGoHome() {
  navigateTo('/');
}

function handleViewStore(slugOrId: string) {
  const store = getStoreBySlug(slugOrId) || useWasteApp().currentUser.value;
  if (store && store.slug_toko) {
    navigateToStore(store.slug_toko);
  } else {
    navigateToStore(slugOrId);
  }
}

function openListingDetail(listing: WasteListing) {
  selectedListing.value = listing;
}

function handleOpenQuickPost() {
  if (requireAuth('mengunggah postingan', { type: 'open_post', payload: { mode: 'bahan' } })) {
    selectedShowcaseProduct.value = null;
    quickPostInitialMode.value = 'bahan';
    isQuickPostOpen.value = true;
  }
}

function handleOpenQuickPostWithTab(mode: 'bahan' | 'etalase') {
  if (requireAuth('mengunggah produk karya', { type: 'open_post', payload: { mode } })) {
    selectedShowcaseProduct.value = null;
    quickPostInitialMode.value = mode;
    isQuickPostOpen.value = true;
  }
}

async function openDirectChat(otherUserId: string, context: { listingId?: string; productId?: string }, name: string, initialMessage = '', sendImmediately = false) {
  if (!currentUser.value || !otherUserId) {
    showToast('Informasi akun penjual belum tersedia untuk membuka chat.', 'error');
    return;
  }
  try {
    const room = await openDirectRoom(currentUser.value, otherUserId, context);
    if (sendImmediately && initialMessage.trim()) {
      await loadRoomMessages(room.id);
      await sendChatMessage(currentUser.value, room, initialMessage);
    }
    activeChatRoom.value = room;
    activeChatName.value = name;
    activeChatSellerId.value = otherUserId;
    activeChatInitialMessage.value = sendImmediately ? '' : initialMessage;
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Ruang chat gagal dibuka.', 'error');
  }
}

function handleListingChat(payload: { listing: WasteListing; quantity: number }) {
  if (!requireAuth('menghubungi pemasok melalui chat', { type: 'contact_listing', payload })) return;
  void openDirectChat(
    payload.listing.user_id,
    { listingId: payload.listing.id },
    payload.listing.nama_toko_profesi || payload.listing.nama_tampilan,
    `Saya ingin bertanya mengenai ${payload.listing.judul}. Apakah ${payload.quantity} ${payload.listing.satuan} masih tersedia?`
  );
}

function handleProductChat(product: ShowcaseProduct) {
  if (!requireAuth('menghubungi penjual melalui chat', { type: 'contact_product', payload: { product } })) return;
  void openDirectChat(
    product.owner_id,
    { productId: product.id },
    product.owner_toko || product.owner_nama || 'Penjual',
    `Saya ingin bertanya mengenai ${product.judul_produk}. Apakah produk ini masih tersedia?`
  );
}

function openCommunityChat(room: ChatRoom, name: string, sellerId: string, canPin = false) {
  activeChatRoom.value = room;
  activeChatName.value = name;
  activeChatSellerId.value = sellerId;
  activeChatInitialMessage.value = '';
  activeChatCanPin.value = canPin;
}

function handleFinalizedSellerOrder(payload: { buy: import('./types').CommunityGroupBuy; sellerName: string; initialMessage: string }) {
  const buy = payload.buy;
  if (!buy.seller_id) return;
  void openDirectChat(
    buy.seller_id,
    { listingId: buy.listing_id || undefined, productId: buy.product_id || undefined },
    payload.sellerName,
    payload.initialMessage,
    true
  );
}

function openListingShare(listing: WasteListing) {
  shareListing.value = listing;
  shareProduct.value = null;
  isShareCommunityOpen.value = true;
}

function openProductShare(product: ShowcaseProduct) {
  shareProduct.value = product;
  shareListing.value = null;
  isShareCommunityOpen.value = true;
}

function closeShareCommunity() {
  isShareCommunityOpen.value = false;
  shareListing.value = null;
  shareProduct.value = null;
}

function closeChat() {
  activeChatRoom.value = null;
  activeChatInitialMessage.value = '';
  activeChatCanPin.value = false;
}

function handleEditShowcaseProduct(product: ShowcaseProduct) {
  if (!requireAuth('mengubah produk etalase')) return;
  selectedShowcaseProduct.value = product;
  quickPostInitialMode.value = 'etalase';
  isQuickPostOpen.value = true;
}

function openConfirmDealModal(deal: Deal) {
  selectedDeal.value = deal;
  isConfirmTxOpen.value = true;
}

function openReportModal(listing: WasteListing) {
  if (!requireAuth('melaporkan postingan', {
    type: 'open_report',
    payload: { type: 'listing', id: listing.id, title: listing.judul }
  })) return;
  reportTargetListing.value = listing;
  reportTargetType.value = 'listing';
  reportTargetId.value = listing.id;
  reportTargetTitle.value = listing.judul;
  isReportOpen.value = true;
}

function handleReportProduct(prod: ShowcaseProduct) {
  if (!requireAuth('melaporkan produk karya', {
    type: 'open_report',
    payload: { type: 'product', id: prod.id, title: prod.judul_produk }
  })) return;
  reportTargetListing.value = null;
  reportTargetType.value = 'product';
  reportTargetId.value = prod.id;
  reportTargetTitle.value = prod.judul_produk;
  isReportOpen.value = true;
}

function handleReportTarget(type: TargetLaporan, id: string, title: string) {
  if (!requireAuth('mengirim laporan', { type: 'open_report', payload: { type, id, title } })) return;
  reportTargetListing.value = null;
  reportTargetType.value = type;
  reportTargetId.value = id;
  reportTargetTitle.value = title;
  isReportOpen.value = true;
}

async function handleJoinPickup(payload: { pickupId: string; volume: number; catatan?: string }) {
  const res = await joinGroupPickup(payload.pickupId, payload.volume, payload.catatan);
  showToast(res.message, res.success ? 'success' : 'error');
}

async function handleCreateKloter(payload: any) {
  const res = await createGroupPickup(payload);
  if (res.success) {
    showToast(res.message, 'success');
  } else {
    showToast('Gagal membuka kloter: ' + res.message, 'error');
  }
}

function onListingCreated() {
  if (quickPostInitialMode.value === 'etalase') {
    currentTab.value = 'etalase';
  } else {
    currentTab.value = 'cari';
  }
}

watch(completedContextualAction, (action) => {
  if (!action) return;
  if (action.type === 'open_post') {
    const payload = action.payload as { mode?: 'bahan' | 'etalase' } | undefined;
    selectedShowcaseProduct.value = null;
    quickPostInitialMode.value = payload?.mode || 'bahan';
    isQuickPostOpen.value = true;
  } else if (action.type === 'open_report') {
    const payload = action.payload as { type: TargetLaporan; id: string; title: string } | undefined;
    if (payload) {
      reportTargetListing.value = null;
      reportTargetType.value = payload.type;
      reportTargetId.value = payload.id;
      reportTargetTitle.value = payload.title;
      isReportOpen.value = true;
    }
  } else if (action.type === 'submit_report') {
    isReportOpen.value = false;
  } else if (action.type === 'contact_listing_chat') {
    const payload = action.payload as { listing: WasteListing; quantity: number } | undefined;
    if (payload) void openDirectChat(
      payload.listing.user_id,
      { listingId: payload.listing.id },
      payload.listing.nama_toko_profesi || payload.listing.nama_tampilan,
      `Saya ingin bertanya mengenai ${payload.listing.judul}. Apakah ${payload.quantity} ${payload.listing.satuan} masih tersedia?`
    );
  } else if (action.type === 'contact_product_chat') {
    const payload = action.payload as { product: ShowcaseProduct } | undefined;
    if (payload) void openDirectChat(
      payload.product.owner_id,
      { productId: payload.product.id },
      payload.product.owner_toko || payload.product.owner_nama || 'Penjual',
      `Saya ingin bertanya mengenai ${payload.product.judul_produk}. Apakah produk ini masih tersedia?`
    );
  }
});
</script>
