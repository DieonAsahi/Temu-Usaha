<template>
  <div class="min-h-screen bg-[#EEF2F1] flex flex-col font-sans text-slate-900 pb-24 md:pb-10">
    <!-- Header Aplikasi & Pengalih Rute -->
    <AppHeader
      v-if="!isAuthView"
      :is-current-admin-route="currentPath === '/admin'"
      :is-auth-route="isAuthView"
      :current-tab="currentTab"
      :current-path="currentPath"
      :unread-messages="unreadChatCount"
      :community-badge-count="communityBadgeCount"
      @update:tab="handleTabClick"
      @navigate-admin="handleGoAdmin"
      @navigate-home="handleGoHome"
      @logged-out="handleLoggedOut"
      @open-upload="handleOpenQuickPost"
      @open-settings="openStoreSettings"
      @open-help="isHelpOpen = true"
      @open-notifications="openNotifications"
      @navigate-login="navigateTo('/login')"
      @navigate-register="navigateTo('/register')"
      @navigate-catalog="handleGoCatalog"
    />

    <div
      v-if="showBackendConfigWarning"
      role="alert"
      class="mx-auto mt-3 w-full max-w-content px-4 sm:px-6 lg:px-8"
    >
      <AppAlert variant="warning">
        Layanan Supabase belum dikonfigurasi. Data produksi dan autentikasi belum tersedia.
      </AppAlert>
    </div>

    <div
      v-if="isOffline"
      role="status"
      class="mx-auto mt-3 w-full max-w-content px-4 sm:px-6 lg:px-8"
    >
      <AppAlert variant="warning" title="Koneksi terputus">
        Periksa internetmu. Isian yang belum kamu simpan tetap aman di layar ini.
      </AppAlert>
    </div>

    <!-- Banner Peringatan Sanksi Akun -->
    <div class="max-w-content mx-auto px-4 sm:px-6 lg:px-8 w-full pt-3">
      <SanctionBanner />
    </div>

    <!-- MAIN BODY -->
    <main v-if="renderError" class="flex-1 min-w-0 max-w-content mx-auto w-full px-3 sm:px-6 lg:px-8 py-8">
      <StateErrorCard
        variant="server_error"
        @retry="reloadPage"
        @go-catalog="renderError = false; handleGoCatalog()"
        @open-help="isHelpOpen = true"
      />
    </main>

    <main v-else-if="currentPath === '/404'" class="flex-1 min-w-0 max-w-content mx-auto w-full px-3 sm:px-6 lg:px-8 py-8">
      <StateErrorCard
        variant="not_found"
        @go-catalog="handleGoCatalog()"
      />
    </main>

    <!-- RUTE AUTH & HALAMAN AWAL SAAT BELUM MASUK -->
    <AuthPage
      v-else-if="isAuthView"
      :mode="authPageMode"
      @navigate="navigateTo"
      @authenticated="handleAuthEntered"
    />

    <!-- RUTE 0: Loading Shell saat sesi awal sedang diverifikasi pada rute privat -->
    <main v-else-if="!authReady && isPrivateRoute" class="mx-auto w-full max-w-content flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div class="space-y-4">
        <div class="h-8 w-56 animate-pulse rounded-lg bg-slate-200/80" />
        <div class="h-4 w-80 animate-pulse rounded-lg bg-slate-200/60" />
        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div class="h-40 animate-pulse rounded-card bg-white/80" />
          <div class="h-40 animate-pulse rounded-card bg-white/80" />
          <div class="h-40 animate-pulse rounded-card bg-white/80" />
        </div>
      </div>
    </main>

    <!-- LANDING untuk tamu di / (Figma DESAIN FIKS Landing) -->
    <LandingView
      v-else-if="isLanding"
      @register="navigateTo('/register')"
      @login="navigateTo('/login')"
      @catalog="handleGoCatalog"
      @help="isHelpOpen = true"
    />

    <!-- RUTE 1: /admin (Panel Moderasi & Pengawas) -->
    <main v-else-if="currentPath === '/admin'" class="flex-1 min-w-0 max-w-content mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 pb-24 md:pb-8">
      <AdminDashboard @navigate-home="handleGoHome" @navigate-login="navigateTo('/login')" />
    </main>

    <!-- RUTE 2: /toko/:slug (Mini-Katalog Profil Toko UMKM) -->
    <main v-else-if="isStoreProfile" class="flex-1 min-w-0 max-w-content mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 pb-24 md:pb-8">
      <StoreProfileView
        :slug="currentStoreSlug || ''"
        :store="currentStoreProfile"
        :loading="storeLoading"
        :store-products="currentStoreProducts"
        :store-listings="currentStoreListings"
        :current-user-id="currentUser?.id || null"
        @edit-store="isSettingsOpen = true"
        @edit-product="handleEditShowcaseProduct"
        @back-home="handleGoHome"
        @click-listing="openListingDetail"
        @open-product="openProductDetail"
        @contact-product="handleProductChat"
        @share-product="openProductShare"
        @report-target="handleReportTarget"
      />
    </main>

    <!-- RUTE 3: / dan /umkm (Katalog Terpadu TemuUsaha & Tab Navigasi) -->
    <main v-else class="flex-1 min-w-0 max-w-content mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 pb-24 md:pb-8 space-y-4">
      <!-- DETAIL BARANG sesuai Figma DESAIN FIKS (8:1445, stok habis 8:1747) -->
      <ProductDetailView
        v-if="currentTab === 'cari' && detailProduct"
        :product="detailProduct"
        :all-products="showcaseProducts"
        :seller="publicProfiles.find((p) => p.id === detailProduct?.owner_id) || null"
        :current-user-id="currentUser?.id || null"
        @back="closeProductDetail"
        @open="openProductDetail"
        @contact="handleProductChat"
        @share="openProductShare"
        @edit="handleEditShowcaseProduct"
        @report="handleReportProduct"
        @view-store="handleViewStore"
      />

      <!-- KATALOG UMKM sesuai Figma DESAIN FIKS (8:822 hasil, 8:1285 pencarian kosong) -->
      <section v-else-if="currentTab === 'cari'" class="pt-4 lg:pt-12">
        <!-- Header + toolbar pencarian -->
        <header>
          <div class="min-w-0">
            <h1 class="text-[28px] font-semibold leading-9 text-ink lg:text-[40px] lg:leading-[48px]">Temukan bahan dan toko di sekitarmu</h1>
            <p class="mt-2 max-w-[560px] text-base text-ink-2">
              {{ isAuthenticated
                ? 'Cari bahan baku, kemasan, dan produk UMKM, atau pasang Permintaan Beli agar penjual yang menghubungimu.'
                : 'Cari bahan baku, kemasan, dan produk UMKM terpercaya di sekitarmu.' }}
            </p>
          </div>
          <div class="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div class="relative min-w-0 flex-1">
              <svg class="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true">
                <circle cx="11" cy="11" r="7" /><path stroke-linecap="round" d="m20 20-4-4" />
              </svg>
              <input
                v-model="searchQuery"
                type="search"
                aria-label="Cari barang atau toko"
                placeholder="Cari tepung, kardus, atau toko"
                class="block h-11 w-full rounded-control border border-line bg-white pl-10 pr-10 text-sm text-ink placeholder:text-ink-3 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal [&::-webkit-search-cancel-button]:hidden"
                @keydown.enter="commitSearchSignal"
              />
              <button
                v-if="searchQuery"
                type="button"
                aria-label="Hapus kata kunci"
                class="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 hover:text-ink"
                @click="searchQuery = ''"
              >
                <svg class="h-[18px] w-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" /><path stroke-linecap="round" d="m9 9 6 6M15 9l-6 6" />
                </svg>
              </button>
            </div>
            <UiTabs
              class="shrink-0"
              :model-value="catalogViewMode"
              :tabs="isAuthenticated
                ? [{ value: 'semua', label: 'Semua' }, { value: 'barang', label: 'Barang' }, { value: 'toko', label: 'Toko UMKM' }, { value: 'permintaan', label: 'Permintaan Beli' }]
                : [{ value: 'semua', label: 'Semua' }, { value: 'barang', label: 'Barang' }, { value: 'toko', label: 'Toko UMKM' }]"
              @update:model-value="(value) => setCatalogViewMode(value as 'semua' | 'barang' | 'toko' | 'permintaan')"
            />
          </div>
        </header>

        <div class="mt-6 grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
          <CatalogFilterSidebar
            class="lg:sticky lg:top-28"
            :categories="unifiedCategoryOptions"
            :category="selectedUnifiedCategory"
            :category-counts="catalogCategoryCounts"
            :price-min="catalogPriceMin"
            :price-max="catalogPriceMax"
            @update:category="(value) => selectUnifiedCategory(value as 'Semua' | UnifiedCatalogCategory)"
            @update:price-min="(value) => (catalogPriceMin = value)"
            @update:price-max="(value) => (catalogPriceMax = value)"
            @reset="resetFilters"
          />

          <div class="min-w-0 space-y-6">
            <!-- Toolbar hasil -->
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p class="text-sm text-ink-2" aria-live="polite">
                <template v-if="isCatalogEmpty && searchQuery.trim()">
                  <span class="font-semibold text-ink">0 hasil</span> untuk '{{ searchQuery.trim() }}'{{ radiusKm === null ? '' : ` dalam ${radiusKm} km` }}
                </template>
                <template v-else-if="catalogViewMode === 'toko'">{{ filteredStores.length }} toko UMKM</template>
                <template v-else-if="catalogViewMode === 'permintaan'">{{ filteredCatalogRequests.length }} permintaan beli</template>
                <template v-else>{{ catalogResultCount }} barang{{ radiusKm === null ? '' : ` dalam ${radiusKm} km` }}</template>
              </p>
              <label v-if="catalogViewMode !== 'toko' && catalogViewMode !== 'permintaan'" class="relative block sm:w-[227px]">
                <span class="sr-only">Urutkan</span>
                <select
                  v-model="catalogSortBy"
                  class="block h-11 w-full appearance-none rounded-control border border-line bg-white pl-3 pr-10 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal"
                >
                  <option value="relevan">Urutkan: Paling relevan</option>
                  <option value="jarak">Urutkan: Terdekat</option>
                  <option value="terbaru">Urutkan: Terbaru</option>
                  <option value="termurah">Urutkan: Harga terendah</option>
                  <option value="termahal">Urutkan: Harga tertinggi</option>
                </select>
                <svg class="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6" /></svg>
              </label>
            </div>

            <!-- State kosong -->
            <div v-if="isCatalogEmpty" class="rounded-card border border-line bg-white px-6 py-16 text-center">
              <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7FAF9] text-[#42A08A]">
                <svg class="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path stroke-linecap="round" d="m20 20-4-4M9 9l4 4M13 9l-4 4" />
                </svg>
              </span>
              <h3 class="mt-5 text-xl font-semibold text-ink">Belum ada hasil yang cocok</h3>
              <p class="mx-auto mt-2 max-w-[440px] text-sm text-[#4B5F59]">
                Coba kata kunci lain, perluas jangkauan jarak, atau pilih kategori yang berbeda.
              </p>
              <div class="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  class="inline-flex h-10 items-center rounded-control border border-[#D7E0DD] bg-white px-4 text-sm font-medium text-[#065F46] transition hover:bg-surface-soft"
                  @click="radiusKm = null"
                >
                  Perluas ke Semua jarak
                </button>
                <button
                  type="button"
                  class="inline-flex h-10 items-center rounded-control px-4 text-sm font-medium text-[#4B5F59] transition hover:text-[#065F46]"
                  @click="resetFilters"
                >
                  Atur ulang filter
                </button>
              </div>
            </div>

            <!-- Grid barang -->
            <div
              v-if="catalogViewMode !== 'toko' && catalogViewMode !== 'permintaan' && displayedCatalogItems.length > 0"
              class="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
            >
              <div
                v-for="(entry, index) in displayedCatalogItems"
                :key="`${entry.kind}-${entry.id}`"
                :class="['flex flex-col gap-2', isAuthenticated && index === 0 && entry.kind === 'product' && !searchQuery.trim() ? 'sm:col-span-2' : '']"
              >
                <ListingCard
                  v-if="entry.kind === 'listing' && entry.listing"
                  :listing="entry.listing"
                  @click-detail="openListingDetail"
                />
                <template v-else-if="entry.kind === 'product' && entry.product">
                  <ShowcaseCard
                    class="flex-1"
                    :product="entry.product"
                    :featured="isAuthenticated && index === 0 && !searchQuery.trim()"
                    :current-user-id="currentUser?.id || null"
                    @view-store="handleViewStore"
                    @open-detail="openProductDetail"
                    @contact-product="handleProductChat"
                    @share-product="openProductShare"
                    @edit-product="handleEditShowcaseProduct"
                    @report="handleReportProduct"
                  />
                  <div v-if="entry.product.owner_id === currentUser?.id" class="flex gap-2">
                    <button
                      v-if="entry.product.status !== 'disembunyikan'"
                      type="button"
                      class="h-9 flex-1 rounded-control border border-line bg-white px-3 text-sm font-medium text-ink hover:bg-surface-soft"
                      @click="handleShowcaseStatusChange(entry.product.id, entry.product.status === 'aktif' ? 'habis' : 'aktif')"
                    >
                      {{ entry.product.status === 'aktif' ? 'Tandai Habis' : 'Aktifkan Kembali' }}
                    </button>
                    <span v-else class="flex-1 self-center text-xs text-ink-2">Disembunyikan admin</span>
                    <button
                      type="button"
                      class="h-9 rounded-control border border-danger bg-white px-3 text-sm font-medium text-danger hover:bg-danger-bg"
                      @click="pendingDeleteProduct = entry.product"
                    >
                      Hapus
                    </button>
                  </div>
                </template>
              </div>
            </div>

            <!-- Permintaan Beli (Tab Permintaan Beli) -->
            <section v-if="isAuthenticated && catalogViewMode === 'permintaan' && filteredCatalogRequests.length > 0" class="pt-2">
              <div class="mb-4 flex items-center justify-between gap-3">
                <h2 class="text-[24px] font-semibold leading-8 text-[#0F2A24]">Yang sedang dicari UMKM</h2>
                <button type="button" class="text-sm font-medium text-[#065F46] hover:underline" @click="isQuickPostOpen = true">+ Pasang Permintaan</button>
              </div>
              <div class="divide-y divide-[#D7E0DD] overflow-hidden rounded-[16px] border border-[#D7E0DD] bg-white">
                <div v-for="req in filteredCatalogRequests" :key="req.id" class="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div class="flex min-w-0 items-start gap-3.5">
                    <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#E3F1EC] text-[#065F46]">
                      <UiIcon name="shopping-bag" :size="20" />
                    </span>
                    <div class="min-w-0">
                      <h3 class="truncate text-base font-semibold text-[#0F2A24]">{{ req.title }}</h3>
                      <p class="mt-0.5 text-xs text-[#4B5F59]">Dicari {{ req.requesterName }}</p>
                      <p class="mt-1 text-xs text-[#7A8C86]">{{ req.budgetLabel }}</p>
                    </div>
                  </div>
                  <div class="flex shrink-0 items-center gap-3">
                    <span class="rounded-full bg-[#E3F1EC] px-2.5 py-1 text-xs font-medium text-[#065F46]">{{ req.category }}</span>
                    <button
                      type="button"
                      class="inline-flex h-[36px] items-center rounded-[10px] border border-[#D7E0DD] bg-white px-3.5 text-[13px] font-medium text-[#065F46] transition hover:bg-surface-soft"
                      @click="currentTab = 'pesan'"
                    >
                      Hubungi Pembeli
                    </button>
                  </div>
                </div>
              </div>
              <p class="mt-3 flex items-center gap-1.5 text-xs text-[#7A8C86]">
                <UiIcon name="info" :size="14" />
                Penjual yang tertarik menghubungi pembeli lewat chat teks.
              </p>
            </section>

            <!-- Toko di sekitarmu -->
            <section v-if="(catalogViewMode === 'semua' || catalogViewMode === 'toko') && displayedStores.length > 0" class="pt-6">
              <div class="flex items-center justify-between gap-3">
                <h2 class="text-[28px] font-semibold leading-9 text-ink">{{ catalogViewMode === 'toko' ? 'Toko UMKM' : 'Toko di sekitarmu' }}</h2>
                <button
                  v-if="catalogViewMode === 'semua' && filteredStores.length > displayedStores.length"
                  type="button"
                  class="text-sm font-medium text-brand hover:underline"
                  @click="setCatalogViewMode('toko')"
                >
                  Lihat semua ({{ filteredStores.length }})
                </button>
              </div>
              <ul class="mt-6 divide-y divide-line overflow-hidden rounded-card border border-line bg-white">
                <li v-for="entry in displayedStores" :key="entry.profile.id" class="flex items-center gap-4 px-6 py-4">
                  <img
                    v-if="entry.profile.foto"
                    :src="entry.profile.foto"
                    :alt="entry.storeName"
                    class="h-12 w-12 shrink-0 rounded-full border border-line object-cover"
                  />
                  <span v-else class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-mint-tint text-base font-semibold text-brand">
                    {{ entry.storeName.charAt(0).toUpperCase() }}
                  </span>
                  <div class="min-w-0 flex-1">
                    <h3 class="truncate text-xl font-semibold leading-7 text-ink">{{ entry.storeName }}</h3>
                    <p class="truncate text-sm text-ink-2">
                      {{ entry.profile.area_kota || 'Area belum dibagikan' }} · {{ entry.listingCount + entry.productCount }} barang
                      <template v-if="entry.profile.jumlah_transaksi_selesai > 0"> · {{ entry.profile.jumlah_transaksi_selesai }} transaksi</template>
                    </p>
                  </div>
                  <button
                    type="button"
                    class="inline-flex h-9 shrink-0 items-center rounded-control border border-line bg-white px-4 text-sm font-medium text-brand hover:bg-surface-soft"
                    @click="handleViewStore(entry.profile.slug_toko || entry.profile.id)"
                  >
                    Lihat Toko
                  </button>
                </li>
              </ul>
            </section>

            <!-- Paginasi -->
            <div v-if="catalogViewMode !== 'toko' && catalogViewMode !== 'permintaan' && displayedCatalogItems.length > 0" class="flex flex-col items-center gap-3 pt-6">
              <p class="text-sm text-ink-2">Menampilkan {{ displayedCatalogItems.length }} dari {{ catalogResultCount }} barang</p>
              <UiButton v-if="hasMoreCatalogItems" variant="secondary" @click="loadMoreListings">Muat lebih banyak</UiButton>
            </div>
          </div>
        </div>
      </section>

      <section v-else-if="currentTab === 'permintaan'">
        <PurchaseRequestsView :user="currentUser" :profiles="publicProfiles" @back="handleTabClick('cari')" @login="navigateTo('/login')" @open-chat="openCommunityChat" />
      </section>

      <!-- 3. TAB: PESAN -->
      <section v-else-if="currentTab === 'pesan'">
        <ChatInboxView
          :user="currentUser"
          @unread-change="(count) => { unreadChatCount = count; }"
          @read-sync="refreshNavBadges"
          :profiles="publicProfiles"
          :products="showcaseProducts"
          :listings="allListings"
          :focus-room="inboxFocusRoom"
          :initial-message="inboxInitialMessage"
          @open-buy="(communityId, buyId) => openCommunityFromInbox(communityId, 'paket', buyId)"
          @open-product="openProductDetail"
          @open-listing="openListingDetail"
          @open-community="openCommunityFromInbox"
          @view-store="(slug) => navigateTo(`/toko/${slug}`)"
          @report-profile="openProfileReport"
        />
      </section>

      <!-- 4. TAB: KOMUNITAS PATUNGAN -->
      <section v-else-if="currentTab === 'patungan'">
        <CommunityView
          :user="currentUser"
          :profiles="publicProfiles"
          :products="showcaseProducts"
          :focus="communityFocus"
          @open-product="openProductDetail"
          @record-cashbook="currentTab = 'kalkulator-kamus'"
          @go-impact="currentTab = 'dampak'"
          @go-catalog="handleTabClick('cari')"
        />
      </section>

      <!-- 5. TAB: BUKU KAS & HPP -->
      <section v-else-if="currentTab === 'kalkulator-kamus'">
        <CashbookView
          :user="currentUser"
          :allowed-categories="allowedCategories"
          :prohibited-categories="prohibitedCategories"
          @find-materials="currentTab = 'cari'; setCatalogViewMode('barang')"
          @open-community="currentTab = 'patungan'"
        />
      </section>

      <!-- 6. TAB: AKTIVITAS (DEALS BERJALAN & NOTIFIKASI REALTIME) -->
      <section v-else-if="currentTab === 'aktivitas'">
        <ActivityView
          :notification-request="activityNotificationRequest"
          @open-confirm="openConfirmDealModal"
          @open-buy="(communityId, buyId) => openCommunityFromInbox(communityId, 'paket', buyId)"
          @open-community="(communityId, tab) => openCommunityFromInbox(communityId, tab)"
          @go-community="currentTab = 'patungan'"
          @go-impact="currentTab = 'dampak'"
        />
      </section>

      <!-- 7. TAB: DAMPAK -->
      <section v-else-if="currentTab === 'dampak'">
        <ImpactDashboardView @go="(tab) => (currentTab = tab)" />
      </section>

      <!-- 8. TAB: AKUN SAYA (PROFIL, 3 SLOT LOKASI, POSTINGAN SAYA) -->
      <section v-else-if="currentTab === 'akun'">
        <StoreSettingsView
          v-if="akunView === 'toko'"
          @open-profile="akunView = 'profil'"
          @open-help="isHelpOpen = true"
          @view-store="(slug) => navigateToStore(slug)"
          @add-product="handleOpenQuickPostWithTab"
          @edit-product="handleEditShowcaseProduct"
          @delete-product="(p) => (pendingDeleteProduct = p)"
          @profile-updated="handleProfileUpdated"
        />
        <ProfileView
          v-else
          @open-store-settings="akunView = 'toko'"
          @open-help="isHelpOpen = true"
          @open-community="(id) => { communityFocus = { communityId: id, tab: 'anggota', nonce: Date.now() }; handleTabClick('patungan'); }"
          @logged-out="handleLoggedOut"
        />
      </section>
    </main>

    <!-- Bottom Navigation Bar Mobile-First -->
    <AppBottomNav
      v-if="isAuthenticated && !isStoreProfile && !isAuthView"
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
        class="min-h-[44px] rounded-lg bg-[#065F46] px-3.5 text-xs font-bold text-white hover:bg-[#044E3B]"
      >
        Pasang
      </button>
      <button
        type="button"
        @click="dismissPwaBanner"
        aria-label="Tutup banner pemasangan"
        class="min-h-[44px] min-w-[44px] rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100"
      >
        <svg class="mx-auto h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
          <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
    </div>

    <!-- Konfirmasi Hapus Produk Etalase -->
    <div
      v-if="pendingDeleteProduct"
      class="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A24]/40 p-3 sm:p-4"
      role="alertdialog"
      aria-modal="true"
      @click.self="pendingDeleteProduct = null"
    >
      <div class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl">
        <div class="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"><h2 class="font-bold text-slate-900">Hapus produk katalog?</h2>
        <p class="text-sm text-slate-600">{{ pendingDeleteProduct.judul_produk }}</p></div>
        <footer class="flex shrink-0 justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5">
          <button type="button" @click="pendingDeleteProduct = null" class="min-h-[44px] min-w-[44px] rounded-lg bg-slate-100 px-3 text-sm font-bold text-slate-700">Batal</button>
          <button type="button" @click="confirmDeleteProduct" class="min-h-[44px] rounded-lg bg-[#B42318] px-3 text-sm font-bold text-white">Hapus Produk</button>
        </footer>
      </div>
    </div>

    <!-- MODAL LENGKAP -->
    <!-- Modal Detail Postingan -->
    <ListingDetailModal
      v-if="selectedListing"
      :listing="selectedListing"
      :current-user-id="currentUser?.id || null"
      @close="selectedListing = null"
      @contact-chat="handleListingChat"
      @share-listing="openListingShare"
      @open-report="openReportModal"
    />

    <!-- Modal form katalog -->
    <QuickPostModal
      v-if="isQuickPostOpen"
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
      :target-subtitle="reportTargetExtra.subtitle"
      :target-image="reportTargetExtra.image"
      :terlapor-id="reportTargetExtra.terlaporId"
      @close="isReportOpen = false"
    />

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
      @shared="handleSharedGroupPlan"
    />
    <AppToast />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, defineAsyncComponent, onMounted, onUnmounted, onErrorCaptured, watch, nextTick } from 'vue';
import { applySeoMeta, resolveRouteSeoMeta } from './composables/useSeoMeta';
import { mapSafeErrorMessage } from './lib/safeError';
import {
  WasteListing,
  Deal,
  ShowcaseProduct,
  TargetLaporan,
  StatusShowcase,
  ChatRoom,
  UnifiedCatalogCategory
} from './types';
import {
  UNIFIED_CATALOG_CATEGORIES,
  CatalogRankableItem,
  buildBasketsFromRecords,
  mapToUnifiedCategory,
  rankCatalogItems
} from './lib/apriori';
import { supabase } from './lib/supabase';
import { useWasteApp } from './composables/useWasteApp';
import { useAppRouter, type AppRoute } from './composables/useAppRouter';
import { useCatalogSignals } from './composables/useCatalogSignals';
import { showToast } from './composables/useToast';
import { usePwaInstall } from './composables/usePwaInstall';
import { useTemuFeatures } from './composables/useTemuFeatures';
import { useModalDismiss } from './composables/useModalDismiss';

import AppHeader from './components/AppHeader.vue';
import AppBottomNav from './components/AppBottomNav.vue';
import SanctionBanner from './components/SanctionBanner.vue';
import UiTabs from './components/ui/UiTabs.vue';
import UiButton from './components/ui/UiButton.vue';
import ListingCard from './components/ListingCard.vue';
import ShowcaseCard from './components/ShowcaseCard.vue';
import CatalogFilterSidebar from './components/CatalogFilterSidebar.vue';
import AppToast from './components/AppToast.vue';
import AppAlert from './components/ui/AppAlert.vue';
import StateErrorCard from './components/ui/StateErrorCard.vue';

const AdminDashboard = defineAsyncComponent(() => import('./components/admin/AdminDashboard.vue'));
const AuthPage = defineAsyncComponent(() => import('./components/AuthPage.vue'));
const StoreProfileView = defineAsyncComponent(() => import('./components/StoreProfileView.vue'));
const ChatInboxView = defineAsyncComponent(() => import('./components/ChatInboxView.vue'));
const CommunityView = defineAsyncComponent(() => import('./components/CommunityView.vue'));
const PurchaseRequestsView = defineAsyncComponent(() => import('./components/PurchaseRequestsView.vue'));
const GroupPickupsView = defineAsyncComponent(() => import('./components/GroupPickupsView.vue'));
const CashbookView = defineAsyncComponent(() => import('./components/CashbookView.vue'));
const ActivityView = defineAsyncComponent(() => import('./components/ActivityView.vue'));
const ImpactDashboardView = defineAsyncComponent(() => import('./components/ImpactDashboardView.vue'));
const ProfileView = defineAsyncComponent(() => import('./components/ProfileView.vue'));
const StoreSettingsView = defineAsyncComponent(() => import('./components/store/StoreSettingsView.vue'));
const ProductDetailView = defineAsyncComponent(() => import('./components/ProductDetailView.vue'));
const LandingView = defineAsyncComponent(() => import('./components/LandingView.vue'));
const ListingDetailModal = defineAsyncComponent(() => import('./components/ListingDetailModal.vue'));
const QuickPostModal = defineAsyncComponent(() => import('./components/QuickPostModal.vue'));
const TransactionConfirmModal = defineAsyncComponent(() => import('./components/TransactionConfirmModal.vue'));
const ReportModal = defineAsyncComponent(() => import('./components/ReportModal.vue'));
const HelpLegalModal = defineAsyncComponent(() => import('./components/HelpLegalModal.vue'));
const UserSettingsModal = defineAsyncComponent(() => import('./components/UserSettingsModal.vue'));
const ChatModal = defineAsyncComponent(() => import('./components/ChatModal.vue'));
const ShareToCommunityModal = defineAsyncComponent(() => import('./components/ShareToCommunityModal.vue'));

const {
  currentUser,
  profiles: publicProfiles,
  listings: allListings,
  deals,
  isAuthenticated,
  authReady,
  filteredListings,
  allowedCategories,
  prohibitedCategories,
  radiusKm,
  searchQuery,
  selectedCategoryId,
  selectedPriceType,
  isProfileModalOpen,
  requireAuth,
  completedContextualAction,
  showcaseProducts,
  groupPickups,
  joinGroupPickup,
  leaveGroupPickup,
  createGroupPickup,
  updateShowcaseProductStatus,
  deleteShowcaseProduct,
  getStoreBySlug,
  fetchStoreProfile,
  fetchPublicListings,
  fetchShowcaseProducts,
  getStoreProducts,
  getStoreListings
} = useWasteApp();

const {
  groups,
  groupBuys,
  groupBuyItems,
  openDirectRoom,
  loadRoomMessages,
  sendChatMessage
} = useTemuFeatures();

const renderError = ref(false);
function reloadPage() {
  if (typeof window !== 'undefined') window.location.reload();
}
onErrorCaptured((err) => {
  console.error('[App] Render error captured:', err);
  renderError.value = true;
  return false;
});

const isOffline = ref(typeof navigator !== 'undefined' ? !navigator.onLine : false);
function handleOnline() {
  isOffline.value = false;
  showToast('Koneksi kembali', 'success');
}
function handleOffline() {
  isOffline.value = true;
}
if (typeof window !== 'undefined') {
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
}

const unreadChatCount = ref(0);
const communityBadgeCount = ref(0);
const activityNotificationRequest = ref(0);

async function refreshNavBadges() {
  const user = currentUser.value;
  if (!user || !supabase) {
    unreadChatCount.value = 0;
    communityBadgeCount.value = 0;
    return;
  }
  try {
    let readMap: Record<string, string> = {};
    try {
      const raw = localStorage.getItem(`temuusaha_chat_read_${user.id}`);
      if (raw) readMap = JSON.parse(raw);
    } catch {
      readMap = {};
    }

    const { data: rooms } = await supabase
      .from('chat_rooms')
      .select('id, community_id, group_buy_id, type')
      .or(`participant_one_id.eq.${user.id},participant_two_id.eq.${user.id}`);

    const visibleRooms = (rooms || []).filter(
      (r: { group_buy_id?: string | null; type?: string | null }) =>
        !r.group_buy_id && r.type !== 'order_negotiation'
    );
    const roomIds = visibleRooms.map((r: { id: string }) => r.id);
    let unreadTotal = 0;
    let communityUnread = 0;

    if (roomIds.length > 0) {
      const { data: msgs } = await supabase
        .from('chat_messages')
        .select('room_id, sender_id, created_at')
        .in('room_id', roomIds)
        .neq('sender_id', user.id)
        .order('created_at', { ascending: false })
        .limit(500);

      const communityRoomSet = new Set(
        (rooms || []).filter((r: { community_id?: string | null }) => Boolean(r.community_id)).map((r: { id: string }) => r.id)
      );

      const unreadRoomIds: string[] = [];
      for (const m of msgs || []) {
        if (m.sender_id === user.id) continue;
        const lastRead = readMap[m.room_id];
        const msgTime = Date.parse(m.created_at);
        const readTime = lastRead ? Date.parse(lastRead) : 0;
        if (!lastRead || Number.isNaN(readTime) || msgTime > readTime) {
          unreadRoomIds.push(m.room_id);
          if (communityRoomSet.has(m.room_id)) {
            communityUnread += 1;
          } else {
            unreadTotal += 1;
          }
        }
      }
      if (import.meta.env.DEV && unreadRoomIds.length > 0) {
        console.debug('[refreshNavBadges] unread room_ids:', [...new Set(unreadRoomIds)]);
      }
    }

    const managedGroupIds = (groups.value || [])
      .filter((g) => g.leader_id === user.id)
      .map((g) => g.id);

    let pendingMembers = 0;
    if (managedGroupIds.length > 0) {
      const { count } = await supabase
        .from('community_members')
        .select('id', { count: 'exact', head: true })
        .in('community_id', managedGroupIds)
        .eq('status', 'pending');
      pendingMembers = count || 0;
    }

    let invitedMembers = 0;
    const { count: invitedCount } = await supabase
      .from('community_members')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'invited');
    invitedMembers = invitedCount || 0;

    unreadChatCount.value = unreadTotal;
    communityBadgeCount.value = pendingMembers + invitedMembers + communityUnread;
  } catch {
    // Abaikan error jaringan sementara saat menghitung lencana
  }
}

let navBadgeChannel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
watch(
  () => currentUser.value?.id,
  (uid) => {
    if (navBadgeChannel && supabase) {
      supabase.removeChannel(navBadgeChannel);
      navBadgeChannel = null;
    }
    if (!uid || !supabase) {
      unreadChatCount.value = 0;
      communityBadgeCount.value = 0;
      return;
    }
    void refreshNavBadges();
    navBadgeChannel = supabase
      .channel(`nav-badges-${uid}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, () => {
        void refreshNavBadges();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_members' }, () => {
        void refreshNavBadges();
      })
      .subscribe();
  },
  { immediate: true }
);

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  }
  if (navBadgeChannel && supabase) {
    supabase.removeChannel(navBadgeChannel);
    navBadgeChannel = null;
  }
});

const { catalogSignals, recordCatalogSignal, globalAprioriRules, loadGlobalAprioriRules, refreshConfirmedPurchases } = useCatalogSignals();

const {
  currentPath,
  currentStoreSlug,
  isStoreProfile,
  navigateTo,
  navigateToStore
} = useAppRouter(() => currentUser.value);

const TAB_TO_ROUTE: Record<string, AppRoute> = {
  cari: '/katalog',
  patungan: '/komunitas',
  pesan: '/pesan',
  'kalkulator-kamus': '/buku-kas',
  dampak: '/dampak',
  aktivitas: '/aktivitas',
  akun: '/profil'
};

const ROUTE_TO_TAB: Record<string, string> = {
  '/katalog': 'cari',
  '/komunitas': 'patungan',
  '/pesan': 'pesan',
  '/buku-kas': 'kalkulator-kamus',
  '/dampak': 'dampak',
  '/aktivitas': 'aktivitas',
  '/profil': 'akun',
  '/toko-saya': 'akun'
};

const PRIVATE_ROUTES = new Set<AppRoute>([
  '/komunitas',
  '/pesan',
  '/buku-kas',
  '/dampak',
  '/aktivitas',
  '/profil',
  '/toko-saya',
  '/admin'
]);

const isPrivateRoute = computed(() => PRIVATE_ROUTES.has(currentPath.value));
const currentTab = ref<string>(ROUTE_TO_TAB[currentPath.value] || 'cari');
const isAuthView = computed(
  () => currentPath.value === '/login' || currentPath.value === '/register'
);
/** Tamu yang membuka / melihat Landing; katalog tamu ada di /katalog. */
const isLanding = computed(() => authReady.value && !isAuthenticated.value && currentPath.value === '/');

watch(
  currentPath,
  (path) => {
    applySeoMeta(resolveRouteSeoMeta(path));
  },
  { immediate: true }
);
const authPageMode = computed<'login' | 'register'>(() =>
  currentPath.value === '/register' ? 'register' : 'login'
);
const catalogViewMode = ref<'semua' | 'barang' | 'toko' | 'permintaan'>('semua');
const selectedUnifiedCategory = ref<'Semua' | UnifiedCatalogCategory>('Semua');
const catalogSortBy = ref<'relevan' | 'jarak' | 'terbaru' | 'termurah' | 'termahal'>('relevan');
const storeRoleFilter = ref('semua');
const storeAreaFilter = ref('semua');
const pendingDeleteProduct = ref<ShowcaseProduct | null>(null);
const isDeleteProductModalOpen = computed(() => pendingDeleteProduct.value !== null);
useModalDismiss(isDeleteProductModalOpen, () => { pendingDeleteProduct.value = null; });

const catalogPriceMin = ref<number | null>(null);
const catalogPriceMax = ref<number | null>(null);

const unifiedCategoryOptions: Array<'Semua' | UnifiedCatalogCategory> = [
  'Semua',
  ...UNIFIED_CATALOG_CATEGORIES
];

const catalogCategoryCounts = computed<Record<string, number>>(() => {
  const counts: Record<string, number> = { Semua: showcaseProducts.value.length };
  for (const cat of UNIFIED_CATALOG_CATEGORIES) {
    counts[cat] = 0;
  }
  for (const p of showcaseProducts.value) {
    const cat = p.kategori_kreatif;
    if (cat && counts[cat] !== undefined) {
      counts[cat] += 1;
    }
  }
  return counts;
});

// Sinkronkan currentTab & akunView dengan currentPath (termasuk popstate Back/Forward)
watch(
  currentPath,
  (path) => {
    if (path === '/umkm') {
      currentTab.value = 'cari';
      catalogViewMode.value = 'toko';
    } else if (path === '/toko-saya') {
      currentTab.value = 'akun';
      akunView.value = 'toko';
    } else if (path === '/profil') {
      currentTab.value = 'akun';
      akunView.value = 'profil';
    } else if (ROUTE_TO_TAB[path]) {
      currentTab.value = ROUTE_TO_TAB[path];
    }
  },
  { immediate: true }
);

watch(
  [authReady, isAuthenticated, currentPath],
  ([ready, authed, path]) => {
    if (!ready) return;
    if (!authed && PRIVATE_ROUTES.has(path)) {
      navigateTo('/login');
    } else if (authed && path === '/') {
      navigateTo('/katalog');
    }
  },
  { immediate: true }
);

function setCatalogViewMode(mode: 'semua' | 'barang' | 'toko' | 'permintaan') {
  catalogViewMode.value = mode;
  if (currentPath.value === '/umkm' && mode !== 'toko') {
    navigateTo(isAuthenticated.value ? '/' : '/katalog');
  }
}

// Catat sinyal pencarian saat mengetik atau memilih kategori
let searchSignalTimer: ReturnType<typeof setTimeout> | null = null;
watch(() => currentUser.value?.id, () => { if (searchSignalTimer) clearTimeout(searchSignalTimer); searchSignalTimer = null; });
watch(searchQuery, (val) => {
  if (searchSignalTimer) clearTimeout(searchSignalTimer);
  const trimmed = val.trim();
  if (trimmed.length < 2) return;
  searchSignalTimer = setTimeout(() => {
    void recordCatalogSignal({
      signal_type: 'search',
      keyword: trimmed,
      category: selectedUnifiedCategory.value !== 'Semua' ? selectedUnifiedCategory.value : null
    });
  }, 650);
});

function commitSearchSignal() {
  const trimmed = searchQuery.value.trim();
  if (trimmed.length < 2) return;
  if (searchSignalTimer) clearTimeout(searchSignalTimer);
  void recordCatalogSignal({
    signal_type: 'search',
    keyword: trimmed,
    category: selectedUnifiedCategory.value !== 'Semua' ? selectedUnifiedCategory.value : null
  });
}

function selectUnifiedCategory(cat: 'Semua' | UnifiedCatalogCategory) {
  selectedUnifiedCategory.value = cat;
  selectedCategoryId.value = 'semua';
  if (cat !== 'Semua') {
    void recordCatalogSignal({
      signal_type: 'search',
      category: cat,
      keyword: searchQuery.value.trim() || null
    });
  }
}

interface UnifiedCatalogDisplayItem extends CatalogRankableItem {
  priceValue: number;
  listing?: WasteListing;
  product?: ShowcaseProduct;
}

function effectiveProductPrice(p: ShowcaseProduct): number {
  if (typeof p.promo_price === 'number' && p.promo_price >= 0 && p.promo_price < p.harga) {
    return p.promo_price;
  }
  return p.harga;
}

const fullCatalogPool = computed<UnifiedCatalogDisplayItem[]>(() => {
  const listingItems: UnifiedCatalogDisplayItem[] = allListings.value
    .filter((l) => l.status === 'aktif' && l.stok > 0)
    .map((l) => ({
      id: l.id,
      kind: 'listing',
      title: l.judul,
      category: l.category_nama || 'Bahan Baku Usaha',
      unifiedCategory: mapToUnifiedCategory(l.category_nama, 'listing'),
      searchText: `${l.judul} ${l.deskripsi} ${l.category_nama || ''} ${l.nama_toko_profesi || ''} ${l.nama_tampilan}`,
      baseMaterial: null,
      ownerId: l.user_id,
      distanceKm: l.jarak_km ?? (l.jarak_teks === 'kurang dari 2 km' ? 1 : null),
      createdAt: l.dibuat_pada,
      priceValue: l.jenis_harga === 'uang' ? Number(l.nominal_harga) || 0 : 0,
      listing: l
    }));

  const productItems: UnifiedCatalogDisplayItem[] = showcaseProducts.value
    .filter((p) => p.status === 'aktif' || p.owner_id === currentUser.value?.id)
    .map((p) => ({
      id: p.id,
      kind: 'product',
      title: p.judul_produk,
      category: p.kategori_kreatif,
      unifiedCategory: mapToUnifiedCategory(p.kategori_kreatif, 'product'),
      searchText: `${p.judul_produk} ${p.deskripsi || ''} ${p.bahan_dasar || ''} ${p.kategori_kreatif} ${p.owner_toko || ''} ${p.owner_nama || ''}`,
      baseMaterial: p.bahan_dasar || null,
      ownerId: p.owner_id,
      distanceKm: null,
      createdAt: p.dibuat_pada,
      priceValue: effectiveProductPrice(p) || 0,
      product: p
    }));

  return [...productItems, ...listingItems];
});

const allCatalogPool = computed<UnifiedCatalogDisplayItem[]>(() => {
  const listingItems: UnifiedCatalogDisplayItem[] = filteredListings.value.map((l) => ({
    id: l.id,
    kind: 'listing',
    title: l.judul,
    category: l.category_nama || 'Bahan Baku Usaha',
    unifiedCategory: mapToUnifiedCategory(l.category_nama, 'listing'),
    searchText: `${l.judul} ${l.deskripsi} ${l.category_nama || ''} ${l.nama_toko_profesi || ''} ${l.nama_tampilan}`,
    baseMaterial: null,
    ownerId: l.user_id,
    distanceKm: l.jarak_km ?? (l.jarak_teks === 'kurang dari 2 km' ? 1 : null),
    createdAt: l.dibuat_pada,
    priceValue: l.jenis_harga === 'uang' ? Number(l.nominal_harga) || 0 : 0,
    listing: l
  }));

  const productItems: UnifiedCatalogDisplayItem[] = showcaseProducts.value
    .filter((p) => p.status === 'aktif' || p.owner_id === currentUser.value?.id)
    .filter((p) => {
      if (selectedPriceType.value === 'barter') return false;
      if (selectedPriceType.value === 'gratis') return (effectiveProductPrice(p) || 0) === 0;
      if (selectedPriceType.value === 'uang') return (effectiveProductPrice(p) || 0) > 0;
      return true;
    })
    .filter((p) => {
      const q = searchQuery.value.trim().toLowerCase();
      if (!q) return true;
      return (
        p.judul_produk.toLowerCase().includes(q) ||
        (p.bahan_dasar || '').toLowerCase().includes(q) ||
        (p.deskripsi || '').toLowerCase().includes(q) ||
        p.kategori_kreatif.toLowerCase().includes(q) ||
        mapToUnifiedCategory(p.kategori_kreatif, 'product').toLowerCase().includes(q) ||
        (p.owner_toko || '').toLowerCase().includes(q) ||
        (p.owner_nama || '').toLowerCase().includes(q)
      );
    })
    .map((p) => ({
      id: p.id,
      kind: 'product',
      title: p.judul_produk,
      category: p.kategori_kreatif,
      unifiedCategory: mapToUnifiedCategory(p.kategori_kreatif, 'product'),
      searchText: `${p.judul_produk} ${p.deskripsi || ''} ${p.bahan_dasar || ''} ${p.kategori_kreatif} ${p.owner_toko || ''} ${p.owner_nama || ''}`,
      baseMaterial: p.bahan_dasar || null,
      ownerId: p.owner_id,
      distanceKm: null,
      createdAt: p.dibuat_pada,
      priceValue: effectiveProductPrice(p) || 0,
      product: p
    }));

  return [...productItems, ...listingItems];
});

const catalogBaskets = computed(() =>
  buildBasketsFromRecords({
    signals: catalogSignals.value,
    catalogItems: fullCatalogPool.value
  })
);

const rankedCatalogItems = computed<UnifiedCatalogDisplayItem[]>(() => {
  const filtered = allCatalogPool.value
    .filter((entry) => selectedUnifiedCategory.value === 'Semua' || entry.unifiedCategory === selectedUnifiedCategory.value)
    .filter((entry) => catalogPriceMin.value === null || entry.priceValue >= catalogPriceMin.value)
    .filter((entry) => catalogPriceMax.value === null || entry.priceValue <= catalogPriceMax.value);

  const ranked = rankCatalogItems(filtered, catalogSignals.value, catalogBaskets.value, { globalRules: globalAprioriRules.value });

  const enriched = ranked.map((entry) => {
    const item = { ...entry.item };
    if (item.listing) {
      item.listing = { ...item.listing, recommendation_badge: entry.badge };
    }
    if (item.product) {
      item.product = { ...item.product, recommendation_badge: entry.badge };
    }
    return { item, score: entry.score, tier: entry.tier };
  });

  if (catalogSortBy.value === 'jarak') {
    enriched.sort((a, b) => {
      const distA = a.item.distanceKm ?? 99999;
      const distB = b.item.distanceKm ?? 99999;
      if (distA !== distB) return distA - distB;
      return b.score - a.score;
    });
  } else if (catalogSortBy.value === 'terbaru') {
    enriched.sort((a, b) => new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime());
  } else if (catalogSortBy.value === 'termurah') {
    enriched.sort((a, b) => a.item.priceValue - b.item.priceValue);
  } else if (catalogSortBy.value === 'termahal') {
    enriched.sort((a, b) => b.item.priceValue - a.item.priceValue);
  }

  return enriched.map((e) => e.item);
});

const storeAreas = computed(() =>
  [...new Set(publicProfiles.value.map((p) => p.area_kota).filter((area): area is string => Boolean(area)))].sort()
);

const filteredStores = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return publicProfiles.value
    .filter((profile) => profile.peran_sistem !== 'admin' && profile.status_akun === 'aktif' && (profile.slug_toko || profile.nama_toko_profesi))
    .map((profile) => {
      const activeListings = allListings.value.filter((l) => l.user_id === profile.id && l.status === 'aktif');
      const activeProducts = showcaseProducts.value.filter((p) => p.owner_id === profile.id && p.status === 'aktif');
      const role = activeListings.length && activeProducts.length
        ? 'Keduanya'
        : activeListings.length
        ? 'Penghasil'
        : activeProducts.length
        ? 'Pengolah/Kreatif'
        : profile.jenis_usaha || 'Pengolah/Kreatif';

      const storeCategories = new Set<UnifiedCatalogCategory>([
        ...activeListings.map((l) => mapToUnifiedCategory(l.category_nama, 'listing')),
        ...activeProducts.map((p) => mapToUnifiedCategory(p.kategori_kreatif, 'product'))
      ]);

      return {
        profile,
        storeName: profile.nama_toko_profesi || profile.nama_tampilan,
        listingCount: activeListings.length,
        productCount: activeProducts.length,
        role,
        storeCategories,
        itemNames: [...activeListings.map((l) => l.judul), ...activeProducts.map((p) => p.judul_produk)].join(' ')
      };
    })
    .filter((entry) => storeRoleFilter.value === 'semua' || entry.role === storeRoleFilter.value)
    .filter((entry) => storeAreaFilter.value === 'semua' || (entry.profile.area_kota || 'Belum dibagikan') === storeAreaFilter.value)
    .filter((entry) => {
      if (selectedUnifiedCategory.value === 'Semua') return true;
      return entry.storeCategories.has(selectedUnifiedCategory.value);
    })
    .filter((entry) => {
      if (!q) return true;
      return (
        entry.storeName.toLowerCase().includes(q) ||
        entry.profile.nama_tampilan.toLowerCase().includes(q) ||
        (entry.profile.area_kota || '').toLowerCase().includes(q) ||
        (entry.profile.bio_toko || '').toLowerCase().includes(q) ||
        entry.itemNames.toLowerCase().includes(q)
      );
    });
});

const displayedStores = computed(() =>
  catalogViewMode.value === 'semua' ? filteredStores.value.slice(0, 3) : filteredStores.value
);

const catalogResultCount = computed(() => rankedCatalogItems.value.length);
const filteredCatalogRequests = computed(() => {
  return filteredListings.value
    .slice(0, 12)
    .map((l) => ({
      id: l.id,
      title: l.judul,
      requesterName: publicProfiles.value.find((p) => p.id === l.user_id)?.nama_tampilan || 'UMKM Sekitar',
      category: l.category_nama || 'Bahan Baku Usaha',
      budgetLabel: l.deskripsi || 'Kisaran budget fleksibel'
    }));
});

const isCatalogEmpty = computed(() => {
  if (catalogViewMode.value === 'toko') return filteredStores.value.length === 0;
  if (catalogViewMode.value === 'permintaan') return filteredCatalogRequests.value.length === 0;
  if (catalogViewMode.value === 'barang') return rankedCatalogItems.value.length === 0;
  return rankedCatalogItems.value.length === 0 && filteredStores.value.length === 0;
});


const isPwaBannerDismissed = ref(false);
const { canInstall, promptInstall } = usePwaInstall();
const showBackendConfigWarning = !import.meta.env.SUPABASE_URL || !import.meta.env.SUPABASE_ANON_KEY;
const selectedShowcaseProduct = ref<ShowcaseProduct | null>(null);
const activeChatRoom = ref<ChatRoom | null>(null);
const activeChatName = ref('');
const activeChatSellerId = ref('');
const activeChatInitialMessage = ref('');
const activeChatCanPin = ref(false);
const isShareCommunityOpen = ref(false);
const shareListing = ref<WasteListing | null>(null);
const shareProduct = ref<ShowcaseProduct | null>(null);

// Paginasi katalog barang
const displayLimit = ref(12);
const displayedCatalogItems = computed(() => rankedCatalogItems.value.slice(0, displayLimit.value));
const hasMoreCatalogItems = computed(() => rankedCatalogItems.value.length > displayLimit.value);

function loadMoreListings() {
  displayLimit.value += 12;
}

function handleProfileUpdated(profile: { previousSlug: string; nextSlug: string | null }) {
  const routeSlug = currentStoreSlug.value;
  if (!routeSlug || (routeSlug !== profile.previousSlug && routeSlug !== currentUser.value?.id)) return;
  if (profile.nextSlug) navigateToStore(profile.nextSlug); else handleGoHome();
}

async function handleShowcaseStatusChange(productId: string, status: StatusShowcase) {
  const updated = await updateShowcaseProductStatus(productId, status);
  showToast(
    updated ? 'Status produk berhasil diperbarui.' : 'Status produk gagal diperbarui.',
    updated ? 'success' : 'error'
  );
}

async function confirmDeleteProduct() {
  if (!pendingDeleteProduct.value) return;
  const targetId = pendingDeleteProduct.value.id;
  pendingDeleteProduct.value = null;
  const deleted = await deleteShowcaseProduct(targetId);
  showToast(
    deleted ? 'Produk berhasil dihapus.' : 'Produk gagal dihapus.',
    deleted ? 'success' : 'error'
  );
}

function resetFilters() {
  radiusKm.value = null;
  searchQuery.value = '';
  selectedCategoryId.value = 'semua';
  selectedUnifiedCategory.value = 'Semua';
  selectedPriceType.value = 'semua';
  storeRoleFilter.value = 'semua';
  storeAreaFilter.value = 'semua';
  catalogPriceMin.value = null;
  catalogPriceMax.value = null;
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
const reportTargetExtra = ref<{ subtitle?: string; image?: string; terlaporId?: string }>({});
const isHelpOpen = ref(false);
const isSettingsOpen = ref(false);
const akunView = ref<'profil' | 'toko'>('profil');
function openStoreSettings() {
  if (!requireAuth('mengatur halaman toko')) return;
  detailProductRef.value = null;
  if (currentPath.value.startsWith('/toko/')) navigateTo('/');
  akunView.value = 'toko';
  currentTab.value = 'akun';
  if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
}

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

const storeLoading = ref(false);
watch(currentStoreSlug, async (slug) => {
  storeLoading.value = !!slug;
  try { if (slug) await fetchStoreProfile(slug); } finally { if (currentStoreSlug.value === slug) storeLoading.value = false; }
}, { immediate: true });

onMounted(() => {
  void loadGlobalAprioriRules();
  if (typeof window !== 'undefined') {
    try {
      isPwaBannerDismissed.value = window.sessionStorage.getItem('temuusaha-pwa-banner-dismissed') === 'true';
    } catch (error) {
      console.warn('Gagal membaca status banner PWA:', error);
    }
  }

  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
    currentPath.value = '/admin';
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
  if (tab === 'cari') detailProductRef.value = null;
  if (tab === 'akun') akunView.value = 'profil';
  if (!isAuthenticated.value) {
    if (tab === 'cari') handleGoCatalog();
    else navigateTo('/login');
    return;
  }
  currentTab.value = tab;
  const targetRoute = TAB_TO_ROUTE[tab] || '/katalog';
  if (currentPath.value !== targetRoute) {
    navigateTo(targetRoute);
  }
}

function openNotifications() {
  activityNotificationRequest.value += 1;
  handleTabClick('aktivitas');
}

function handleGoAdmin() {
  navigateTo('/admin', currentUser.value);
}

function handleGoHome() {
  detailProductRef.value = null;
  navigateTo('/');
  currentTab.value = 'cari';
}

function handleGoCatalog() {
  detailProductRef.value = null;
  currentTab.value = 'cari';
  navigateTo(isAuthenticated.value ? '/' : '/katalog');
}

function handleAuthEntered() {
  currentTab.value = 'cari';
  navigateTo('/');
}

function handleLoggedOut() {
  currentTab.value = 'cari';
  navigateTo('/');
}

function handleViewStore(slugOrId: string) {
  const store = getStoreBySlug(slugOrId) || (currentUser.value?.id === slugOrId ? currentUser.value : null);
  if (store && store.slug_toko) {
    navigateToStore(store.slug_toko);
  } else {
    navigateToStore(slugOrId);
  }
}

function openListingDetail(listing: WasteListing) {
  selectedListing.value = listing;
  void recordCatalogSignal({
    signal_type: 'view',
    item_id: listing.id,
    keyword: listing.judul,
    category: listing.category_nama || 'Bahan Baku Usaha'
  });
}

function handleOpenQuickPost() {
  if (requireAuth('mengunggah postingan', { type: 'open_post', payload: { mode: 'bahan' } })) {
    selectedShowcaseProduct.value = null;
    isQuickPostOpen.value = true;
  }
}

function handleOpenQuickPostWithTab() {
  if (requireAuth('mengunggah item katalog', { type: 'open_post' })) {
    selectedShowcaseProduct.value = null;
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
    void name;
    inboxInitialMessage.value = sendImmediately ? '' : initialMessage;
    inboxFocusRoom.value = room;
    detailProductRef.value = null;
    if (currentPath.value.startsWith('/toko/')) navigateTo('/');
    currentTab.value = 'pesan';
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  } catch (error) {
    showToast(mapSafeErrorMessage(error, 'Ruang chat belum dapat dibuka.'), 'error');
  }
}

function handleListingChat(payload: { listing: WasteListing; quantity: number }) {
  if (!requireAuth('menghubungi pemasok melalui chat', { type: 'contact_listing', payload })) return;
  void recordCatalogSignal({
    signal_type: 'inquiry',
    item_id: payload.listing.id,
    keyword: payload.listing.judul,
    category: payload.listing.category_nama || 'Bahan Baku Usaha'
  });
  void openDirectChat(
    payload.listing.user_id,
    { listingId: payload.listing.id },
    payload.listing.nama_toko_profesi || payload.listing.nama_tampilan,
    `Saya ingin bertanya mengenai ${payload.listing.judul}. Apakah ${payload.quantity} ${payload.listing.satuan} masih tersedia?`
  );
}

const detailProductRef = ref<ShowcaseProduct | null>(null);
/** Selalu ambil versi terbaru dari katalog supaya perubahan (edit/stok) langsung terlihat. */
const detailProduct = computed(() =>
  detailProductRef.value ? showcaseProducts.value.find((p) => p.id === detailProductRef.value?.id) || detailProductRef.value : null
);
watch(currentTab, (tab) => { if (tab !== 'cari') detailProductRef.value = null; });

function openProductDetail(product: ShowcaseProduct) {
  detailProductRef.value = product;
  if (currentPath.value.startsWith('/toko/')) navigateTo(isAuthenticated.value ? '/' : '/katalog');
  currentTab.value = 'cari';
  void recordCatalogSignal({ signal_type: 'view', item_id: product.id, keyword: product.judul_produk, category: product.kategori_kreatif });
  if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
}

function closeProductDetail() {
  detailProductRef.value = null;
}

function handleProductChat(product: ShowcaseProduct) {
  if (!requireAuth('menghubungi penjual melalui chat', { type: 'contact_product', payload: { product } })) return;
  void recordCatalogSignal({
    signal_type: 'inquiry',
    item_id: product.id,
    keyword: product.judul_produk,
    category: product.kategori_kreatif
  });
  void openDirectChat(
    product.owner_id,
    { productId: product.id },
    product.owner_toko || product.owner_nama || 'Penjual',
    `Saya ingin bertanya mengenai ${product.judul_produk}. Harga katalog Rp ${effectiveProductPrice(product).toLocaleString('id-ID')}. Apakah produk ini masih tersedia?`
  );
}

function openCommunityChat(room: ChatRoom, name: string, sellerId: string, canPin = false) {
  activeChatRoom.value = room;
  activeChatName.value = name;
  activeChatSellerId.value = sellerId;
  activeChatInitialMessage.value = '';
  activeChatCanPin.value = canPin;
}

function refreshGroupBuyStock() { void refreshConfirmedPurchases(); if(currentStoreSlug.value) void fetchStoreProfile(currentStoreSlug.value); void fetchPublicListings(); void fetchShowcaseProducts(); }

function handleSharedGroupPlan() {
  const l = shareListing.value, p = shareProduct.value;
  if (l && l.user_id !== currentUser.value?.id) void recordCatalogSignal({signal_type:'intent',item_id:l.id,keyword:l.judul,category:l.category_nama});
  if (p && p.owner_id !== currentUser.value?.id) void recordCatalogSignal({signal_type:'intent',item_id:p.id,keyword:p.judul_produk,category:p.kategori_kreatif});
  selectedListing.value = null; handleTabClick('patungan'); showToast('Rencana pembelian komunitas dibuat.','success'); }
function openListingShare(listing: WasteListing) {
  if (!requireAuth('membuat rencana beli bareng')) return;
  shareListing.value = listing;
  shareProduct.value = null;
  isShareCommunityOpen.value = true;
}

function openProductShare(product: ShowcaseProduct) {
  if (!requireAuth('membuat rencana beli bareng')) return;
  shareProduct.value = product;
  shareListing.value = null;
  isShareCommunityOpen.value = true;
}

function closeShareCommunity() {
  isShareCommunityOpen.value = false;
  shareListing.value = null;
  shareProduct.value = null;
}

const inboxFocusRoom = ref<ChatRoom | null>(null);
const inboxInitialMessage = ref('');
const communityFocus = ref<{ communityId: string; buyId?: string; tab?: 'obrolan' | 'paket' | 'anggota'; nonce: number } | null>(null);

function openCommunityFromInbox(communityId: string, tab?: 'obrolan' | 'paket' | 'anggota', buyId?: string) {
  detailProductRef.value = null;
  if (currentPath.value !== '/komunitas') navigateTo('/komunitas', currentUser.value);
  currentTab.value = 'patungan';
  communityFocus.value = { communityId, tab, buyId, nonce: Date.now() };
  if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
}

function openProfileReport(payload: { id: string; name: string }) {
  if (!requireAuth('melaporkan pengguna')) return;
  reportTargetListing.value = null;
  reportTargetType.value = 'profile';
  reportTargetId.value = payload.id;
  reportTargetTitle.value = payload.name;
  reportTargetExtra.value = { subtitle: 'Lawan bicara di Pesan', terlaporId: payload.id };
  isReportOpen.value = true;
}

function closeChat() {
  activeChatRoom.value = null;
  activeChatInitialMessage.value = '';
  activeChatCanPin.value = false;
}

function handleEditShowcaseProduct(product: ShowcaseProduct) {
  if (!requireAuth('mengubah produk katalog')) return;
  selectedShowcaseProduct.value = product;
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
  reportTargetExtra.value = {};
  isReportOpen.value = true;
}

function handleReportProduct(prod: ShowcaseProduct) {
  if (!requireAuth('melaporkan produk katalog', {
    type: 'open_report',
    payload: { type: 'product', id: prod.id, title: prod.judul_produk }
  })) return;
  reportTargetListing.value = null;
  reportTargetType.value = 'product';
  reportTargetId.value = prod.id;
  reportTargetTitle.value = prod.judul_produk;
  reportTargetExtra.value = { subtitle: prod.owner_toko || prod.owner_nama, image: prod.foto_produk, terlaporId: prod.owner_id };
  isReportOpen.value = true;
}

function handleReportTarget(type: TargetLaporan, id: string, title: string) {
  if (!requireAuth('mengirim laporan', { type: 'open_report', payload: { type, id, title } })) return;
  reportTargetListing.value = null;
  reportTargetType.value = type;
  reportTargetId.value = id;
  reportTargetTitle.value = title;
  reportTargetExtra.value = {};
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

function onListingCreated() { currentTab.value = 'cari'; }

watch(completedContextualAction, (action) => {
  if (!action) return;
  if (action.type === 'open_post') {
    selectedShowcaseProduct.value = null;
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
