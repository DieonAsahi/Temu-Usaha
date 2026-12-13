<template>
  <div class="min-h-screen bg-[#EEF2F1] flex flex-col font-sans text-slate-900 pb-24 md:pb-10">
    <!-- Header Aplikasi & Pengalih Rute -->
    <AppHeader
      v-if="!isAuthView"
      :is-current-admin-route="currentPath === '/admin'"
      :is-auth-route="isAuthView"
      :current-tab="currentTab"
      :current-path="currentPath"
      @update:tab="handleTabClick"
      @navigate-admin="handleGoAdmin"
      @navigate-home="handleGoHome"
      @logged-out="handleLoggedOut"
      @open-upload="handleOpenQuickPost"
      @open-settings="openStoreSettings"
      @open-help="isHelpOpen = true"
      @navigate-login="navigateTo('/login')"
      @navigate-register="navigateTo('/register')"
      @navigate-catalog="handleGoCatalog"
    />

    <div
      v-if="showBackendConfigWarning"
      role="alert"
      class="mx-auto mt-3 w-full max-w-content px-4 sm:px-6 lg:px-8"
    >
      <p class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
        Layanan Supabase belum dikonfigurasi. Data produksi dan autentikasi belum tersedia.
      </p>
    </div>

    <!-- Banner Peringatan Sanksi Akun -->
    <div class="max-w-content mx-auto px-4 sm:px-6 lg:px-8 w-full pt-3">
      <SanctionBanner />
    </div>

    <!-- MAIN BODY -->
    <!-- RUTE AUTH & HALAMAN AWAL SAAT BELUM MASUK -->
    <AuthPage
      v-if="isAuthView"
      :mode="authPageMode"
      @navigate="navigateTo"
      @authenticated="handleAuthEntered"
    />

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
<<<<<<< HEAD
    <main v-else-if="isStoreProfile" class="flex-1 min-w-0 max-w-content mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 pb-24 md:pb-8">
      <StoreProfileView
=======
    <main v-else-if="isStoreProfile" class="flex-1 min-w-0 max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 pb-24 md:pb-8">
      <div v-if="storeLoading" role="status" class="rounded-2xl border bg-white p-6 text-center text-sm text-slate-600">Memuat katalog toko...</div>
      <StoreProfileView v-else
>>>>>>> integrasi-p0-p2
        :slug="currentStoreSlug || ''"
        :store="currentStoreProfile"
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
          <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div class="min-w-0">
              <h1 class="text-[28px] font-semibold leading-9 text-ink lg:text-[40px] lg:leading-[48px]">Temukan bahan dan toko di sekitarmu</h1>
              <p class="mt-2 max-w-[526px] text-base text-ink-2">Cari bahan baku, kemasan, dan produk UMKM. Bandingkan harga satuan dengan harga grosir.</p>
            </div>
            <UiTabs
              class="shrink-0"
              :model-value="catalogViewMode"
              :tabs="[{ value: 'semua', label: 'Semua' }, { value: 'barang', label: 'Barang' }, { value: 'toko', label: 'Toko' }]"
              @update:model-value="(value) => setCatalogViewMode(value as 'semua' | 'barang' | 'toko')"
            />
          </div>
          <div class="relative mt-6 max-w-[760px]">
            <svg class="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path stroke-linecap="round" d="m20 20-4-4" />
            </svg>
            <input
              v-model="searchQuery"
              type="search"
              aria-label="Cari barang atau toko"
              placeholder="Cari tepung, kemasan, kopi, atau nama toko"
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
        </header>

        <div class="mt-6 grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
          <CatalogFilterSidebar
            class="lg:sticky lg:top-24"
            :categories="unifiedCategoryOptions"
            :category="selectedUnifiedCategory"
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
                <template v-else>{{ catalogResultCount }} barang{{ radiusKm === null ? '' : ` dalam ${radiusKm} km` }}</template>
              </p>
<<<<<<< HEAD
              <label v-if="catalogViewMode !== 'toko'" class="relative block sm:w-[227px]">
                <span class="sr-only">Urutkan</span>
=======
            </div>
          </div>

          <!-- Kolom Kanan Desktop: 1 Pencarian E-Commerce + Switch Tampilan + 5 Kategori + Daftar Terurut -->
          <div class="min-w-0 lg:col-span-8 space-y-4">
            <div class="min-w-0 bg-white rounded-2xl p-3 sm:p-4 border border-[#D7E0DD] shadow-sm space-y-3">
              <div class="flex flex-col items-stretch justify-between gap-2 sm:flex-row sm:items-center">
                <div class="min-w-0">
                  <h2 class="text-lg sm:text-xl font-semibold text-slate-900 font-heading">Katalog UMKM</h2>
                  <p class="text-xs text-slate-600">Cari barang, pasokan usaha, dan toko UMKM terpercaya dalam satu tempat.</p>
                  <button type="button" @click="handleTabClick('permintaan')" class="mt-2 min-h-[44px] rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-900">Permintaan Beli UMKM →</button>
                </div>
                <button
                  type="button"
                  @click="handleOpenQuickPostWithTab"
                  class="min-h-[44px] w-full rounded-xl bg-[#065F46] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#064E3B] transition sm:w-auto"
                >
                  + Pajang Barang / Pasokan
                </button>
              </div>

              <!-- 1 Kolom Pencarian Terpadu Bergaya E-Commerce -->
              <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
                <div class="relative flex-1">
                  <svg class="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path stroke-linecap="round" d="m20 20-4-4" />
                  </svg>
                  <input
                    v-model="searchQuery"
                    type="search"
                    @keydown.enter="commitSearchSignal"
                    placeholder="Cari barang atau toko..."
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-9 py-2 text-sm font-medium text-slate-900 outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white min-h-[44px]"
                  />
                  <button
                    v-if="searchQuery"
                    type="button"
                    aria-label="Bersihkan pencarian"
                    @click="searchQuery = ''"
                    class="absolute right-2.5 top-2.5 rounded-lg p-1.5 text-slate-400 hover:text-slate-700"
                  >
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true">
                      <path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>

                <div v-if="catalogViewMode !== 'toko'" class="grid grid-cols-2 gap-2 shrink-0 sm:block">
                  <label class="text-xs text-slate-500 font-semibold sr-only" for="catalog-sort">Urutkan</label>
                  <select
                    id="catalog-sort"
                    v-model="catalogSortBy"
                    class="w-full truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 pr-7 text-xs font-bold text-slate-800 outline-none min-h-[44px] sm:w-auto sm:text-sm"
                  >
                    <option value="relevan">Paling Relevan</option>
                    <option value="jarak">Terdekat</option>
                    <option value="terbaru">Terbaru Diposting</option>
                    <option value="termurah">Harga Termurah</option>
                    <option value="termahal">Harga Tertinggi</option>
                  </select>
                  <select
                    v-model="selectedPriceType"
                    aria-label="Filter skema harga"
                    class="w-full truncate rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 pr-7 text-xs font-bold text-slate-700 outline-none min-h-[44px] sm:hidden sm:text-sm"
                  >
                    <option value="semua">Semua Harga</option>
                    <option value="uang">Dijual Uang</option>
                    <option value="gratis">Gratis</option>
                    <option value="barter">Barter</option>
                  </select>
                </div>
              </div>

              <!-- Switch Tampilan: Semua / Barang / Toko UMKM -->
              <div class="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
                <div class="grid w-full grid-cols-3 rounded-xl bg-slate-100 p-1 border border-slate-200" role="tablist" aria-label="Tampilan Katalog">
                  <button
                    type="button"
                    role="tab"
                    :aria-selected="catalogViewMode === 'semua'"
                    @click="setCatalogViewMode('semua')"
                    :class="[
                      'min-w-0 px-1 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition min-h-[44px] truncate',
                      catalogViewMode === 'semua'
                        ? 'bg-white text-emerald-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    ]"
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    role="tab"
                    :aria-selected="catalogViewMode === 'barang'"
                    @click="setCatalogViewMode('barang')"
                    :class="[
                      'px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[44px]',
                      catalogViewMode === 'barang'
                        ? 'bg-white text-emerald-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    ]"
                  >
                    <span class="truncate">Barang</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    :aria-selected="catalogViewMode === 'toko'"
                    @click="setCatalogViewMode('toko')"
                    :class="[
                      'px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[44px]',
                      catalogViewMode === 'toko'
                        ? 'bg-white text-emerald-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    ]"
                  >
                    <span class="truncate">Toko UMKM</span>
                  </button>
                </div>

                <!-- Skema Harga saat melihat Barang -->
>>>>>>> integrasi-p0-p2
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

            <div
              v-if="radiusKm === null || radiusKm > 50"
              class="rounded-control bg-warning-bg px-4 py-3 text-sm text-warning"
            >
              Pencarian lintas wilayah dapat menambah ongkos kirim. Sepakati biaya angkut sebelum transaksi.
            </div>

            <!-- State kosong -->
            <div v-if="isCatalogEmpty" class="rounded-card border border-line bg-white px-6 py-16 text-center">
              <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint-tint text-brand">
                <svg class="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path stroke-linecap="round" d="m20 20-4-4" /></svg>
              </span>
              <h3 class="mt-5 text-xl font-semibold text-ink">Belum ada yang cocok</h3>
              <p class="mx-auto mt-2 max-w-[420px] text-sm text-ink-2">
                Coba kata kunci lain, perluas jangkauan jarak, atau ajak anggota komunitas patungan barang ini.
              </p>
              <div class="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <UiButton @click="resetFilters">Perluas pencarian</UiButton>
                <UiButton variant="secondary" @click="currentTab = 'patungan'">Tanya komunitas</UiButton>
              </div>
            </div>

<<<<<<< HEAD
            <!-- Grid barang -->
            <div
              v-if="catalogViewMode !== 'toko' && displayedCatalogItems.length > 0"
              class="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
            >
=======
            <!-- Ringkasan Status Pencarian -->
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-500 px-1">
              <span>
                <template v-if="catalogViewMode === 'toko'">
                  Menampilkan {{ filteredStores.length }} toko UMKM
                </template>
                <template v-else-if="catalogViewMode === 'barang'">
                  Menampilkan {{ rankedCatalogItems.length }} barang
                </template>
                <template v-else>
                  Menampilkan {{ rankedCatalogItems.length }} barang & {{ filteredStores.length }} toko UMKM
                </template>
              </span>
              <span class="text-slate-600">
                Jangkauan: {{ radiusKm === null ? 'Semua Jarak (Lintas Wilayah)' : `${radiusKm} km` }}
              </span>
            </div>

            <!-- BAGIAN BARANG (Semua atau Barang) -->
            <div v-if="catalogViewMode === 'semua' || catalogViewMode === 'barang'" class="space-y-3">
              <div v-if="catalogViewMode === 'semua' && rankedCatalogItems.length > 0" class="flex items-center justify-between px-1">
                <h3 class="text-sm font-extrabold text-slate-900 font-heading">Barang & Pasokan</h3>
                <span class="text-[11px] font-semibold text-slate-500">Diurutkan sesuai pembelian terkonfirmasi, minat & keterkaitan bahan</span>
              </div>

              <div v-if="displayedCatalogItems.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div v-for="entry in displayedCatalogItems" :key="`${entry.kind}-${entry.id}`" class="space-y-2">
                  <ListingCard
                    v-if="entry.kind === 'listing' && entry.listing"
                    :listing="entry.listing"
                    @click-detail="openListingDetail"
                  />
                  <template v-else-if="entry.kind === 'product' && entry.product">
                    <ShowcaseCard
                      :product="entry.product"
                      :current-user-id="currentUser?.id || null"
                      @view-store="handleViewStore"
                      @contact-product="handleProductChat"
                      @share-product="openProductShare"
                      @edit-product="handleEditShowcaseProduct"
                      @report="handleReportProduct"
                    />
                    <div v-if="entry.product.owner_id === currentUser?.id" class="flex gap-2">
                      <button
                        v-if="entry.product.status !== 'disembunyikan'"
                        type="button"
                        @click="handleShowcaseStatusChange(entry.product.id, entry.product.status === 'aktif' ? 'habis' : 'aktif')"
                        class="min-h-[44px] flex-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                      >
                        {{ entry.product.status === 'aktif' ? 'Tandai Habis' : 'Aktifkan Kembali' }}
                      </button>
                      <span v-else class="flex-1 self-center text-xs font-semibold text-slate-600">Disembunyikan admin</span>
                      <button
                        type="button"
                        @click="pendingDeleteProduct = entry.product"
                        class="min-h-[44px] min-w-[44px] rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-[#B91C1C] hover:bg-rose-100"
                      >
                        Hapus
                      </button>
                    </div>
                  </template>
                </div>
              </div>

              <!-- Paginasi Muat Lebih Banyak -->
              <div v-if="hasMoreCatalogItems" class="flex justify-center pt-1 pb-2">
                <button
                  type="button"
                  @click="loadMoreListings"
                  class="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white text-xs font-bold rounded-xl shadow-sm transition min-h-[44px]"
                >
                  Muat Lebih Banyak ({{ rankedCatalogItems.length - displayLimit }} tersisa)
                </button>
              </div>

              <!-- State Kosong Barang -->
>>>>>>> integrasi-p0-p2
              <div
                v-for="(entry, index) in displayedCatalogItems"
                :key="`${entry.kind}-${entry.id}`"
                :class="['flex flex-col gap-2', index === 0 && entry.kind === 'product' && !searchQuery.trim() ? 'sm:col-span-2' : '']"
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
                    :featured="index === 0 && !searchQuery.trim()"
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
            <div v-if="catalogViewMode !== 'toko' && displayedCatalogItems.length > 0" class="flex flex-col items-center gap-3 pt-6">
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
          :profiles="publicProfiles"
          :products="showcaseProducts"
          :listings="allListings"
          :focus-room="inboxFocusRoom"
          :initial-message="inboxInitialMessage"
          @open-product="openProductDetail"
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
<<<<<<< HEAD
          :products="showcaseProducts"
          :focus="communityFocus"
          @open-product="openProductDetail"
          @record-cashbook="currentTab = 'kalkulator-kamus'"
          @go-impact="currentTab = 'dampak'"
          @go-catalog="handleTabClick('cari')"
=======
          @open-chat="openCommunityChat"
          @record-cashbook="currentTab = 'kalkulator-kamus'"
          @stock-changed="refreshGroupBuyStock"
>>>>>>> integrasi-p0-p2
        />
      </section>

      <!-- 5. TAB: BUKU KAS & HPP -->
      <section v-else-if="currentTab === 'kalkulator-kamus'">
        <CashbookView
          :user="currentUser"
          :allowed-categories="allowedCategories"
          :prohibited-categories="prohibitedCategories"
<<<<<<< HEAD
          @find-materials="currentTab = 'cari'; setCatalogViewMode('barang')"
          @open-community="currentTab = 'patungan'"
=======
          @price-changed="refreshGroupBuyStock"
>>>>>>> integrasi-p0-p2
        />
      </section>

      <!-- 6. TAB: AKTIVITAS (DEALS BERJALAN & NOTIFIKASI REALTIME) -->
      <section v-else-if="currentTab === 'aktivitas'">
        <ActivityView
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
          @view-store="(slug) => navigateToStore(slug)"
          @add-product="handleOpenQuickPostWithTab"
          @edit-product="handleEditShowcaseProduct"
          @delete-product="(p) => (pendingDeleteProduct = p)"
          @profile-updated="handleProfileUpdated"
        />
        <ProfileView
          v-else
          @open-store-settings="akunView = 'toko'"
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
<<<<<<< HEAD
import { ref, computed, defineAsyncComponent, onMounted, watch, nextTick } from 'vue';
=======
import { ref, computed, defineAsyncComponent, onMounted, watch } from 'vue';
import { effectiveProductPrice } from './lib/storefront';
>>>>>>> integrasi-p0-p2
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
import { useWasteApp } from './composables/useWasteApp';
import { useAppRouter } from './composables/useAppRouter';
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
  groupBuys,
  groupBuyItems,
  openDirectRoom,
  loadRoomMessages,
  sendChatMessage
} = useTemuFeatures();

const { catalogSignals, recordCatalogSignal, globalAprioriRules, loadGlobalAprioriRules, refreshConfirmedPurchases } = useCatalogSignals();

const {
  currentPath,
  currentStoreSlug,
  isStoreProfile,
  navigateTo,
  navigateToStore
} = useAppRouter(() => currentUser.value);

const currentTab = ref<string>('cari');
const isAuthView = computed(
  () => currentPath.value === '/login' || currentPath.value === '/register'
);
/** Tamu yang membuka / melihat Landing; katalog tamu ada di /katalog. */
const isLanding = computed(() => !isAuthenticated.value && currentPath.value === '/');
const authPageMode = computed<'login' | 'register'>(() =>
  currentPath.value === '/register' ? 'register' : 'login'
);
const catalogViewMode = ref<'semua' | 'barang' | 'toko'>('semua');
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

// Arahkan rute /umkm dengan mulus ke tampilan Toko di dalam Katalog
watch(
  currentPath,
  (path) => {
    if (path === '/umkm') {
      currentTab.value = 'cari';
      catalogViewMode.value = 'toko';
    }
  },
  { immediate: true }
);

function setCatalogViewMode(mode: 'semua' | 'barang' | 'toko') {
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
const isCatalogEmpty = computed(() => {
  if (catalogViewMode.value === 'toko') return filteredStores.value.length === 0;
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
<<<<<<< HEAD
  if (tab === 'cari') detailProductRef.value = null;
  if (tab === 'akun') akunView.value = 'profil';
  if (!isAuthenticated.value) {
    if (tab === 'cari') handleGoCatalog();
    else navigateTo('/login');
    return;
  }
=======
  if (tab === 'cari') { void refreshConfirmedPurchases(); void loadGlobalAprioriRules(); }
>>>>>>> integrasi-p0-p2
  if (currentPath.value !== '/') navigateTo('/');
  if (tab === 'cari' && catalogViewMode.value === 'toko' && currentPath.value === '/') {
    // Tetap tampilkan Katalog
  }
  currentTab.value = tab;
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
  if (currentPath.value.startsWith('/toko/')) navigateTo('/');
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
