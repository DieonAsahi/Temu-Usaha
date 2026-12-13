<template>
  <div class="min-h-screen bg-[#EEF2F1] flex flex-col font-sans text-slate-900 pb-24 md:pb-10">
    <!-- Header Aplikasi & Pengalih Rute -->
    <AppHeader
      :is-current-admin-route="currentPath === '/admin'"
      :is-auth-route="isAuthView"
      :current-tab="currentTab"
      :current-path="currentPath"
      @update:tab="handleTabClick"
      @navigate-admin="handleGoAdmin"
      @navigate-home="handleGoHome"
      @logged-out="handleLoggedOut"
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
    <!-- RUTE AUTH & HALAMAN AWAL SAAT BELUM MASUK -->
    <AuthPage
      v-if="isAuthView"
      :mode="authPageMode"
      @navigate="navigateTo"
      @authenticated="handleAuthEntered"
    />

    <!-- RUTE 1: /admin (Panel Moderasi & Pengawas) -->
    <main v-else-if="currentPath === '/admin'" class="flex-1 min-w-0 max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 pb-24 md:pb-8">
      <AdminDashboard @navigate-home="handleGoHome" @navigate-login="navigateTo('/login')" />
    </main>

    <!-- RUTE 2: /toko/:slug (Mini-Katalog Profil Toko UMKM) -->
    <main v-else-if="isStoreProfile" class="flex-1 min-w-0 max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 pb-24 md:pb-8">
      <div v-if="storeLoading" role="status" class="rounded-2xl border bg-white p-6 text-center text-sm text-slate-600">Memuat katalog toko...</div>
      <StoreProfileView v-else
        :slug="currentStoreSlug || ''"
        :store="currentStoreProfile"
        :store-products="currentStoreProducts"
        :store-listings="currentStoreListings"
        :current-user-id="currentUser?.id || null"
        @edit-store="isSettingsOpen = true"
        @edit-product="handleEditShowcaseProduct"
        @back-home="handleGoHome"
        @click-listing="openListingDetail"
        @contact-product="handleProductChat"
        @share-product="openProductShare"
        @report-target="handleReportTarget"
      />
    </main>

    <!-- RUTE 3: / dan /umkm (Katalog Terpadu TemuUsaha & Tab Navigasi) -->
    <main v-else class="flex-1 min-w-0 max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-4 pb-24 md:pb-8 space-y-4">
      <!-- Hero untuk pengunjung tamu -->
      <div
        v-if="!isAuthenticated && currentTab === 'cari'"
        class="rounded-2xl border border-[#D7E0DD] bg-white p-5 sm:p-6 shadow-sm"
      >
        <div class="max-w-2xl space-y-2.5">
          <div class="text-xs font-semibold tracking-wide text-[#065F46]">
            TemuUsaha
          </div>

          <h2 class="text-xl font-semibold leading-snug text-slate-900 font-heading">
            Katalog & Kolaborasi UMKM Lokal
          </h2>

          <p class="text-sm text-slate-600 leading-relaxed">
            Temukan barang, pasokan bahan baku, dan mitra toko UMKM dari sekitar maupun lintas wilayah.
          </p>

          <div class="pt-2 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              @click="navigateTo('/login')"
              class="min-h-[44px] rounded-xl bg-[#065F46] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#064E3B]"
            >
              Masuk atau Daftar
            </button>
            <button
              type="button"
              @click="currentTab = 'kalkulator-kamus'"
              class="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Buku Kas & HPP
            </button>
          </div>
        </div>
      </div>

      <!-- KATALOG TERPADU (BARANG & TOKO UMKM + PERINGKAT APRIORI) -->
      <section v-if="currentTab === 'cari'">
        <div class="min-w-0 lg:grid lg:grid-cols-12 lg:gap-6 items-start space-y-4 lg:space-y-0">
          <!-- Kolom Kiri Desktop: Jangkauan Bebas Jarak & Privasi -->
          <div class="min-w-0 lg:col-span-4 lg:sticky lg:top-20 space-y-3">
            <RadiusSelector />
            <div v-if="radiusKm === null || radiusKm > 50" class="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
              Pencarian lintas wilayah atau di atas 50 km dapat menambah biaya kirim. Pastikan kesepakatan biaya angkut sebelum transaksi.
            </div>

            <!-- Filter Tambahan Toko (Tampil saat mode Semua atau Toko) -->
            <div v-if="catalogViewMode === 'toko'" class="bg-white rounded-2xl p-4 border border-[#D7E0DD] shadow-sm space-y-3">
              <div class="text-xs font-bold uppercase tracking-wider text-slate-500">Filter Direktori Toko</div>
              <label class="block text-xs font-bold text-slate-600">
                Jenis usaha
                <select v-model="storeRoleFilter" class="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-900">
                  <option value="semua">Semua peran</option>
                  <option value="Penghasil">Penghasil</option>
                  <option value="Pengolah/Kreatif">Pengolah/Kreatif</option>
                  <option value="Keduanya">Keduanya</option>
                </select>
              </label>
              <label class="block text-xs font-bold text-slate-600">
                Area / kota
                <select v-model="storeAreaFilter" class="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-900">
                  <option value="semua">Semua area</option>
                  <option v-for="area in storeAreas" :key="area" :value="area">{{ area }}</option>
                </select>
              </label>
            </div>

            <!-- Banner Privasi Geospasial Aman -->
            <div class="hidden lg:block bg-white rounded-2xl p-4 border border-[#D7E0DD] text-xs text-slate-600 space-y-1.5 shadow-sm">
              <div class="font-semibold text-slate-800 flex items-center justify-between">
                <span>Privasi Lokasi & Kontak</span>
                <button type="button" @click="isHelpOpen = true" class="text-[#065F46] hover:underline font-semibold">Rincian</button>
              </div>
              <p class="text-[11px] leading-relaxed">
                Lokasi tepat dan nomor WhatsApp tidak dibuka di katalog publik. Komunikasi dilakukan aman lewat ruang chat.
              </p>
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
                <select
                  v-if="catalogViewMode !== 'toko'"
                  v-model="selectedPriceType"
                  aria-label="Filter skema harga"
                  class="hidden w-full truncate rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 pr-7 text-xs font-bold text-slate-700 outline-none min-h-[44px] sm:block sm:w-auto sm:text-sm"
                >
                  <option value="semua">Semua Harga</option>
                  <option value="uang">Dijual Uang</option>
                  <option value="gratis">Gratis (Hibah)</option>
                  <option value="barter">Barter</option>
                </select>
              </div>

              <!-- 5 Filter Kategori Terpadu -->
              <div class="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5">
                <button
                  v-for="cat in unifiedCategoryOptions"
                  :key="cat"
                  type="button"
                  @click="selectUnifiedCategory(cat)"
                  :class="[
                    'px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition min-h-[44px]',
                    selectedUnifiedCategory === cat
                      ? 'bg-[#065F46] text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  ]"
                >
                  {{ cat }}
                </button>
              </div>
            </div>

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
              <div
                v-if="rankedCatalogItems.length === 0 && catalogViewMode === 'barang'"
                class="bg-white rounded-3xl p-8 text-center border border-slate-200 text-slate-500 space-y-2 shadow-sm"
              >
                <div class="text-sm font-extrabold text-slate-800 font-heading">
                  Tidak ada barang ditemukan
                </div>
                <p class="text-xs text-slate-500 max-w-sm mx-auto">
                  Coba ubah kata kunci pencarian, pilih Semua Kategori, atau pilih Semua Jarak (Lintas Wilayah).
                </p>
                <button
                  type="button"
                  @click="resetFilters"
                  class="px-4 py-2 bg-[#065F46] hover:bg-[#064E3B] text-white text-xs font-bold rounded-xl mt-2 transition min-h-[44px]"
                >
                  Reset Filter & Semua Jarak
                </button>
              </div>
            </div>

            <!-- BAGIAN TOKO UMKM (Semua atau Toko UMKM) -->
            <div v-if="catalogViewMode === 'semua' || catalogViewMode === 'toko'" class="space-y-3">
              <div v-if="catalogViewMode === 'semua'" class="flex items-center justify-between pt-2 border-t border-slate-200 px-1">
                <h3 class="text-sm font-extrabold text-slate-900 font-heading">Toko UMKM</h3>
                <button
                  v-if="filteredStores.length > 4"
                  type="button"
                  @click="setCatalogViewMode('toko')"
                  class="min-h-[44px] px-2 text-xs font-bold text-emerald-800 hover:underline"
                >
                  Lihat semua ({{ filteredStores.length }})
                </button>
              </div>

              <div v-if="displayedStores.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <article
                  v-for="entry in displayedStores"
                  :key="entry.profile.id"
                  class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition"
                >
                  <div class="flex items-start gap-3">
                    <img
                      v-if="entry.profile.foto"
                      :src="entry.profile.foto"
                      :alt="entry.storeName"
                      class="h-14 w-14 rounded-xl object-cover shrink-0 border border-slate-200"
                    />
                    <div
                      v-else
                      class="h-14 w-14 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-extrabold text-lg flex items-center justify-center shrink-0"
                    >
                      {{ entry.storeName.charAt(0).toUpperCase() }}
                    </div>
                    <div class="min-w-0 flex-1">
                      <h4 class="truncate font-extrabold text-slate-900">{{ entry.storeName }}</h4>
                      <p class="text-xs text-slate-500 truncate">{{ entry.profile.nama_tampilan }}</p>
                      <p class="mt-1 text-xs font-bold text-slate-700">{{ entry.role }}</p>
                    </div>
                  </div>
                  <p class="text-xs text-slate-600">Area: {{ entry.profile.area_kota || 'Belum dibagikan' }}</p>
                  <div class="grid grid-cols-2 gap-2 text-xs">
                    <div class="rounded-lg bg-slate-50 p-2">Pasokan: <strong>{{ entry.listingCount }}</strong></div>
                    <div class="rounded-lg bg-slate-50 p-2">Produk: <strong>{{ entry.productCount }}</strong></div>
                  </div>
                  <div class="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span :class="storeBadgeClass(Boolean(entry.profile.email_terverifikasi))">
                      {{ entry.profile.email_terverifikasi ? 'Email terverifikasi' : 'Email belum terverifikasi' }}
                    </span>
                    <span :class="storeBadgeClass(Boolean(entry.profile.lokasi_terverifikasi))">
                      {{ entry.profile.lokasi_terverifikasi ? 'Lokasi terverifikasi' : 'Lokasi belum terverifikasi' }}
                    </span>
                    <span :class="storeBadgeClass(entry.profile.jumlah_transaksi_selesai > 0)">
                      {{ entry.profile.jumlah_transaksi_selesai > 0 ? `${entry.profile.jumlah_transaksi_selesai} transaksi` : 'Belum ada transaksi' }}
                    </span>
                  </div>
                  <button
                    type="button"
                    @click="handleViewStore(entry.profile.slug_toko || entry.profile.id)"
                    class="min-h-11 w-full rounded-xl bg-[#065F46] px-4 text-sm font-bold text-white hover:bg-[#064E3B] transition"
                  >
                    Lihat Toko & QR
                  </button>
                </article>
              </div>

              <div
                v-else-if="catalogViewMode === 'toko' || rankedCatalogItems.length === 0"
                class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 space-y-2"
              >
                <p class="font-bold text-slate-800">Tidak ada toko UMKM yang sesuai dengan pencarian.</p>
                <button
                  type="button"
                  @click="resetFilters"
                  class="px-4 py-2 bg-[#065F46] hover:bg-[#064E3B] text-white text-xs font-bold rounded-xl transition min-h-[44px]"
                >
                  Reset Filter Katalog
                </button>
              </div>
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
          @open-chat="openCommunityChat"
        />
      </section>

      <!-- 4. TAB: KOMUNITAS PATUNGAN -->
      <section v-else-if="currentTab === 'patungan'">
        <CommunityView
          :user="currentUser"
          :profiles="publicProfiles"
          @open-chat="openCommunityChat"
          @record-cashbook="currentTab = 'kalkulator-kamus'"
          @stock-changed="refreshGroupBuyStock"
        />
        <details class="rounded-2xl border border-[#D7E0DD] bg-white p-4 shadow-sm">
          <summary class="cursor-pointer text-sm font-semibold text-slate-800">Pengambilan dan angkutan bersama</summary>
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
          @price-changed="refreshGroupBuyStock"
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
          @logged-out="handleLoggedOut"
        />
      </section>
    </main>

    <!-- Bottom Navigation Bar Mobile-First -->
    <AppBottomNav
      v-if="!isStoreProfile && !isAuthView"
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
        class="min-h-[44px] rounded-lg bg-[#065F46] px-3.5 text-xs font-bold text-white hover:bg-[#064E3B]"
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
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-4"
      role="alertdialog"
      aria-modal="true"
      @click.self="pendingDeleteProduct = null"
    >
      <div class="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D7E0DD] bg-white shadow-xl">
        <div class="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"><h2 class="font-bold text-slate-900">Hapus produk katalog?</h2>
        <p class="text-sm text-slate-600">{{ pendingDeleteProduct.judul_produk }}</p></div>
        <footer class="flex shrink-0 justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5">
          <button type="button" @click="pendingDeleteProduct = null" class="min-h-[44px] min-w-[44px] rounded-lg bg-slate-100 px-3 text-sm font-bold text-slate-700">Batal</button>
          <button type="button" @click="confirmDeleteProduct" class="min-h-[44px] rounded-lg bg-[#B91C1C] px-3 text-sm font-bold text-white">Hapus Produk</button>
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
import { ref, computed, defineAsyncComponent, onMounted, watch } from 'vue';
import { effectiveProductPrice } from './lib/storefront';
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
import RadiusSelector from './components/RadiusSelector.vue';
import ListingCard from './components/ListingCard.vue';
import ShowcaseCard from './components/ShowcaseCard.vue';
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
const AccountView = defineAsyncComponent(() => import('./components/ProfileView.vue'));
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
  () =>
    currentPath.value === '/login' ||
    currentPath.value === '/register' ||
    (!isAuthenticated.value && currentPath.value === '/')
);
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
    navigateTo('/');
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
  const filtered = allCatalogPool.value.filter(
    (entry) => selectedUnifiedCategory.value === 'Semua' || entry.unifiedCategory === selectedUnifiedCategory.value
  );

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
  catalogViewMode.value === 'semua' ? filteredStores.value.slice(0, 4) : filteredStores.value
);

function storeBadgeClass(active: boolean) {
  return active
    ? 'rounded-full bg-emerald-50 px-2 py-1 text-emerald-900 border border-emerald-200'
    : 'rounded-full bg-amber-50 px-2 py-1 text-amber-900 border border-amber-200';
}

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
  if (tab === 'cari') { void refreshConfirmedPurchases(); void loadGlobalAprioriRules(); }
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
  navigateTo('/');
  currentTab.value = 'cari';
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
    activeChatRoom.value = room;
    activeChatName.value = name;
    activeChatSellerId.value = otherUserId;
    activeChatInitialMessage.value = sendImmediately ? '' : initialMessage;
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
