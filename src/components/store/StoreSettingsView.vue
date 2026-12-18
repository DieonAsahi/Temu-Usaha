<template>
  <!-- Toko Saya sesuai Figma DESAIN FIKS 8:11653 (default), 8:12169 (error slug & warna), 8:12359 (produk kosong) -->
  <div v-if="user" class="min-w-0 pb-16 pt-6 lg:pt-8">
    <nav aria-label="Breadcrumb" class="mb-5 flex items-center gap-1.5 text-sm text-[#7A8C86]">
      <span>Akun</span><UiIcon name="chevron-right" :size="14" /><span class="font-medium text-[#0F2A24]" aria-current="page">Toko Saya</span>
    </nav>

    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-[32px] font-semibold leading-10 text-[#0F2A24] lg:text-[40px] lg:leading-[48px]">{{ user.slug_toko ? 'Atur halaman tokomu' : 'Buka halaman tokomu' }}</h1>
        <p class="mt-2 max-w-[560px] text-base text-[#4B5F59]">Halaman ini tampil publik dan bisa ditemukan di Google. Data pribadi diatur di Profil Saya.</p>
      </div>
      <UiButton v-if="user.slug_toko" variant="secondary" @click="$emit('view-store', user.slug_toko)">Lihat Halaman Toko<UiIcon name="arrow-up-right" :size="14" /></UiButton>
    </header>

    <div class="mt-6 flex flex-wrap items-center gap-4">
      <div class="inline-flex items-center rounded-full border border-[#D7E0DD] bg-white p-1">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium text-[#4B5F59] transition-colors hover:text-[#0F2A24]"
          @click="$emit('open-profile')"
        >
          <UiIcon name="user" :size="15" />
          Profil Saya
        </button>
        <span class="inline-flex items-center gap-2 rounded-full bg-[#E3F1EC] px-4 py-1.5 text-sm font-semibold text-[#065F46]">
          <UiIcon name="store" :size="15" />
          Toko Saya
        </span>
      </div>
      <p class="text-sm text-[#4B5F59]">Profil Saya privat. Toko Saya publik.</p>
    </div>

    <div class="mt-6 grid items-start gap-6 max-md:grid-cols-1 max-md:min-w-0 max-md:w-full max-md:max-w-full lg:grid-cols-12">
      <form novalidate class="space-y-6 lg:col-span-7" @submit.prevent="save">
        <!-- Banner & logo -->
        <section class="rounded-card border border-line bg-white p-6">
          <div class="flex items-center justify-between"><p class="micro-label text-ink-3">Banner &amp; logo</p><span class="text-xs text-ink-3">JPG atau PNG, maks. 5 MB</span></div>
          <div class="relative mt-4 aspect-[16/5] overflow-hidden rounded-card border border-line bg-mint-tint">
            <img v-if="form.store_banner_url" :src="form.store_banner_url" alt="Banner toko" class="h-full w-full object-cover" />
            <button v-else type="button" class="flex h-full w-full flex-col items-center justify-center gap-1 text-sm text-ink-2 hover:text-brand" @click="bannerInput?.click()"><UiIcon name="image" :size="22" />Tambah banner toko</button>
            <div v-if="form.store_banner_url" class="absolute bottom-3 right-3 flex gap-2">
              <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-control bg-white px-3 text-sm font-medium text-ink" @click="bannerInput?.click()"><UiIcon name="image" :size="14" />Ganti</button>
              <button type="button" class="inline-flex h-9 items-center gap-1.5 rounded-control bg-white px-3 text-sm font-medium text-danger" @click="form.store_banner_url = ''"><UiIcon name="trash" :size="14" />Hapus</button>
            </div>
          </div>
          <input ref="bannerInput" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="(e) => pickImage(e, 'banner')" />
          <div class="mt-4 flex items-center gap-4">
            <span class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-white text-brand">
              <img v-if="form.foto" :src="form.foto" alt="Logo toko" class="h-full w-full object-cover" /><UiIcon v-else name="store" :size="22" />
            </span>
            <div class="min-w-0 flex-1"><p class="text-sm font-semibold text-ink">Logo toko</p><p class="text-sm text-ink-2">Dipakai di halaman toko dan hasil pencarian.</p></div>
            <button type="button" class="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline" @click="logoInput?.click()"><UiIcon name="image" :size="14" />{{ uploading === 'logo' ? 'Mengunggah…' : 'Ganti logo' }}</button>
            <input ref="logoInput" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="(e) => pickImage(e, 'logo')" />
          </div>
          <p v-if="errors.image" class="mt-3 text-sm text-danger" role="alert">{{ errors.image }}</p>
        </section>

        <!-- Informasi toko -->
        <section class="space-y-5 rounded-card border border-line bg-white p-6">
          <p class="micro-label text-ink-3">Informasi toko</p>
          <UiField label="Nama Toko" for-id="store-name" required :error="errors.name">
            <div class="relative">
              <UiIcon name="store" :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
              <input id="store-name" v-model="form.nama_toko_profesi" maxlength="60" :class="[errors.name ? inputErrorClass : inputClass, 'pl-9']" />
            </div>
          </UiField>
          <div>
            <label for="store-slug" class="text-sm font-medium text-ink">Slug Toko <span class="text-danger">*</span></label>
            <div :class="['mt-1.5 flex overflow-hidden rounded-[10px] border bg-white transition-colors max-md:flex-col max-md:items-stretch', errors.slug ? 'border-[#B91C1C] focus-within:ring-2 focus-within:ring-[#B91C1C]/15' : 'border-[#D7E0DD] focus-within:border-[#065F46] focus-within:ring-2 focus-within:ring-[#065F46]/15']">
              <span class="flex items-center border-r border-[#D7E0DD] bg-[#F7FAF9] px-3 text-sm text-[#4B5F59] max-md:border-b max-md:border-r-0 max-md:py-2 max-md:text-xs max-md:truncate max-md:min-w-0">{{ host }}/toko/</span>
              <input id="store-slug" v-model="form.slug_toko" maxlength="60" class="min-h-[44px] min-w-0 flex-1 px-3 text-sm text-[#0F2A24] outline-none" :aria-invalid="Boolean(errors.slug)" @input="onSlugInput" />
              <span class="flex items-center pr-3">
                <UiIcon v-if="errors.slug" name="alert-circle" :size="16" class="text-[#B91C1C]" />
                <UiIcon v-else-if="slugState === 'ok'" name="check" :size="16" class="text-[#065F46]" />
              </span>
            </div>
            <div class="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span v-if="errors.slug" class="flex items-center gap-1.5 text-[12px] text-[#B91C1C]"><UiIcon name="alert-circle" :size="16" class="shrink-0" />{{ errors.slug }}</span>
              <span v-else class="text-[#4B5F59]">Huruf kecil, angka, dan tanda hubung. Harus unik. Dipakai untuk tautan dan QR Code.</span>
              <button v-if="errors.slug && slugSuggestion" type="button" class="text-[13px] font-medium text-[#065F46] underline hover:text-[#044E3B]" @click="form.slug_toko = slugSuggestion; onSlugInput()">Saran {{ slugSuggestion }}</button>
            </div>
            <p v-if="!errors.slug && slugState === 'ok'" class="mt-1 flex items-center gap-1 text-sm text-brand"><UiIcon name="check" :size="14" />Tersedia.</p>
            <p v-else-if="slugState === 'checking'" class="mt-1 text-sm text-ink-3">Memeriksa…</p>
          </div>
          <div>
            <label for="store-bio" class="text-sm font-medium text-ink">Deskripsi Toko <span class="font-normal text-ink-3">(Opsional)</span></label>
            <textarea id="store-bio" v-model="form.bio_toko" rows="4" maxlength="300" :class="[inputClass, 'mt-1.5 min-h-[112px] py-3']" placeholder="Ceritakan produkmu, asal bahan, dan siapa pelanggannya." />
            <p class="mt-1 text-right text-xs text-ink-3">{{ form.bio_toko.length }}/300</p>
          </div>
        </section>

        <!-- Tema warna -->
        <section class="rounded-card border border-line bg-white p-6 max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-4">
          <p class="micro-label text-ink-3">Tema warna toko</p>
          <p class="mt-1 text-sm text-ink-2">Pilih warna untuk tombol, harga, dan chip di halaman tokomu.</p>
          <div class="mt-4 flex flex-wrap gap-4 max-md:grid max-md:grid-cols-3 max-md:gap-3" role="radiogroup" aria-label="Warna tema">
            <button v-for="preset in STORE_THEME_PRESETS" :key="preset.hex" type="button" role="radio" :aria-checked="theme === preset.hex" class="flex flex-col items-center gap-1.5 text-xs text-ink-2" @click="setTheme(preset.hex)">
              <span :class="['flex h-10 w-10 items-center justify-center rounded-full ring-offset-2 transition', theme === preset.hex ? 'ring-2 ring-teal' : '']" :style="{ backgroundColor: preset.hex }">
                <UiIcon v-if="theme === preset.hex" name="check" :size="16" class="text-white" />
              </span>{{ preset.name }}
            </button>
          </div>
          <div class="mt-6 grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
            <div class="relative max-md:w-full max-md:max-w-full max-md:min-w-0">
              <label for="store-hex" class="text-sm font-medium text-[#0F2A24]">Warna Bebas</label>
              <div :class="['mt-1.5 flex items-center overflow-hidden rounded-[10px] border bg-white transition-colors max-md:w-full max-md:max-w-full max-md:min-w-0', errors.color ? 'border-[#B91C1C]' : 'border-[#D7E0DD] focus-within:border-[#065F46]']">
                <button
                  type="button"
                  aria-label="Buka pemilih warna"
                  class="h-11 w-11 shrink-0 cursor-pointer border-r border-[#D7E0DD]"
                  :style="{ backgroundColor: theme }"
                  @click="colorPickerOpen = !colorPickerOpen"
                />
                <input id="store-hex" v-model="hexDraft" maxlength="7" class="min-h-[44px] min-w-0 flex-1 px-3 text-sm uppercase text-[#0F2A24] outline-none max-md:min-w-0 max-md:flex-1 max-md:w-full" @blur="commitHex" @keydown.enter.prevent="commitHex" />
                <button type="button" aria-label="Ubah warna" class="mr-3 text-[#7A8C86] hover:text-[#0F2A24]" @click="colorPickerOpen = !colorPickerOpen">
                  <UiIcon name="pencil" :size="14" />
                </button>
              </div>
              <!-- Popover Pemilih Warna Interaktif -->
              <div v-if="colorPickerOpen" class="mt-2 rounded-[14px] border border-[#D7E0DD] bg-white p-3.5 shadow-lg">
                <div
                  class="relative h-36 w-full cursor-crosshair overflow-hidden rounded-[10px]"
                  :style="{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }"
                  @mousedown="startSvDrag"
                >
                  <div class="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
                  <div class="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
                  <span
                    class="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
                    :style="{ left: `${hsv.s}%`, top: `${100 - hsv.v}%` }"
                  />
                </div>
                <input
                  v-model.number="hsv.h"
                  type="range"
                  min="0"
                  max="360"
                  aria-label="Pilih hue warna"
                  class="mt-3 h-3 w-full cursor-pointer appearance-none rounded-full"
                  style="background: linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)"
                  @input="applyHsv"
                />
              </div>
              <p :class="['mt-1.5 text-[12px]', errors.color ? 'text-[#B91C1C]' : 'text-[#4B5F59]']">{{ errors.color || 'Format #RRGGBB. Warna asli TemuUsaha: #065F46.' }}</p>
            </div>
            <div class="flex items-center justify-between gap-3 self-start rounded-[14px] border border-[#D7E0DD] bg-[#F7FAF9] p-4 max-md:flex-col max-md:items-start max-md:gap-3 max-md:w-full max-md:min-w-0">
              <div class="max-md:min-w-0 max-md:w-full">
                <p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">TEKS TOMBOL</p>
                <p class="mt-1 text-sm text-[#4B5F59]">
                  <template v-if="onAccent === '#FFFFFF'">Putih otomatis, kontras {{ contrastRatioText }}</template>
                  <template v-else>Gelap otomatis agar tetap terbaca</template>
                </p>
              </div>
              <span class="rounded-full px-4 py-1.5 text-sm font-semibold max-md:shrink-0" :style="{ backgroundColor: theme, color: onAccent }">Contoh</span>
            </div>
          </div>
        </section>

        <!-- WhatsApp -->
        <section class="rounded-card border border-line bg-white p-6">
          <div class="flex items-start justify-between gap-4">
            <div><p class="font-semibold text-ink">Tampilkan tombol WhatsApp di halaman toko</p><p class="text-sm text-ink-2">Pengunjung hanya melihat tombol. Nomor tidak pernah ditulis di halaman.</p></div>
            <UiToggle v-model="form.show_wa_public" label="Tampilkan tombol WhatsApp" />
          </div>
          <AppAlert variant="info" class="mt-4">
            Mati secara default. Kamu bisa menonaktifkannya kapan saja.
          </AppAlert>
        </section>

        <!-- QR & tautan -->
        <section class="rounded-card border border-line bg-white p-6">
          <p class="micro-label text-ink-3">QR Code &amp; tautan</p>
          <div v-if="user.slug_toko" class="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
            <button type="button" class="h-24 w-24 shrink-0 rounded-control border border-line bg-white p-1" aria-label="Perbesar QR Code" @click="qrOpen = true" v-html="qrPreview" />
            <div class="min-w-0 flex-1 space-y-3">
              <p class="flex min-h-[40px] items-center gap-2 rounded-control border border-line bg-surface-soft px-3 text-sm text-ink-2">
                <UiIcon name="link" :size="14" class="shrink-0" />
                <span class="truncate">{{ publicUrl }}</span>
              </p>
              <div class="flex flex-wrap gap-2">
                <UiButton size="sm" variant="secondary" @click="copyLink"><template #icon><UiIcon :name="copied ? 'check' : 'copy'" :size="14" /></template>{{ copied ? 'Tersalin' : 'Salin Tautan' }}</UiButton>
                <UiButton size="sm" variant="secondary" @click="downloadQrSvg(publicUrl, `qr-${user.slug_toko}.svg`)"><template #icon><UiIcon name="download" :size="14" /></template>Unduh QR (SVG)</UiButton>
              </div>
            </div>
          </div>
          <p v-else class="mt-3 text-sm text-ink-2">
            Simpan perubahan toko untuk mengaktifkan QR Code &amp; tautan publik tokomu.
          </p>
        </section>

        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-sm text-ink-2">Perubahan produk di bawah tersimpan langsung.</p>
          <div class="flex gap-3 max-md:flex-col-reverse max-md:w-full max-md:gap-2">
            <UiButton variant="ghost" class="max-md:w-full max-md:justify-center" :disabled="!dirty" @click="reset">Batalkan perubahan</UiButton>
            <UiButton type="submit" class="max-md:w-full max-md:justify-center" :loading="saving" :disabled="Boolean(errors.slug) || slugState === 'checking'"><template #icon><UiIcon name="check" :size="16" /></template>Simpan Perubahan</UiButton>
          </div>
        </div>

        <!-- Produk saya -->
        <section class="mt-10 overflow-hidden rounded-card border border-line bg-white">
          <div class="flex items-center justify-between px-6 py-4"><p class="micro-label text-ink-3">Produk saya</p><UiButton size="sm" variant="secondary" @click="$emit('add-product')"><template #icon><UiIcon name="plus" :size="14" /></template>Tambah Produk</UiButton></div>
          <ul v-if="myProducts.length">
            <li v-for="product in shownProducts" :key="product.id" class="flex items-center gap-4 border-t border-line px-6 py-3">
              <img v-if="product.foto_produk" :src="product.foto_produk" alt="" class="h-12 w-12 shrink-0 rounded-control border border-line object-cover" />
              <span v-else class="flex h-12 w-12 shrink-0 items-center justify-center rounded-control border border-line bg-surface-soft text-ink-3"><UiIcon name="package" :size="18" /></span>
              <div class="min-w-0 flex-1"><p class="truncate text-sm font-semibold text-ink">{{ product.judul_produk }}</p><p class="truncate text-sm text-ink-2">{{ product.kategori_kreatif }} · Stok {{ product.available_stock ?? '-' }} {{ product.satuan_jual }}</p></div>
              <p class="shrink-0 text-sm font-semibold text-ink">{{ formatRupiah(product.harga) }}/{{ product.satuan_jual }}</p>
              <button type="button" :aria-label="`Ubah ${product.judul_produk}`" class="flex h-9 w-9 items-center justify-center rounded-control text-ink-2 hover:bg-surface-soft" @click="$emit('edit-product', product)"><UiIcon name="pencil" :size="16" /></button>
              <button type="button" :aria-label="`Hapus ${product.judul_produk}`" class="flex h-9 w-9 items-center justify-center rounded-control text-danger hover:bg-danger-bg" @click="$emit('delete-product', product)"><UiIcon name="trash" :size="16" /></button>
            </li>
          </ul>
          <div v-else class="border-t border-[#D7E0DD] px-6 py-12 text-center">
            <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E3F1EC] text-[#065F46]"><UiIcon name="package" :size="24" /></span>
            <p class="mt-4 text-base font-semibold text-[#0F2A24]">Belum ada produk di tokomu</p>
            <p class="mx-auto mt-1 max-w-[320px] text-sm text-[#4B5F59]">Pajang barang pertamamu agar tampil di halaman toko dan Katalog.</p>
            <button
              type="button"
              class="mt-5 inline-flex h-[42px] items-center justify-center gap-2 rounded-[10px] bg-[#065F46] px-5 text-sm font-medium text-white transition-colors hover:bg-[#044E3B]"
              @click="$emit('add-product')"
            >
              <UiIcon name="plus" :size="16" />
              Pajang Barang
            </button>
            <div class="mt-4">
              <button type="button" class="text-sm font-medium text-[#4B5F59] hover:text-[#065F46] hover:underline" @click="$emit('open-help')">
                Pelajari cara memajang barang
              </button>
            </div>
          </div>
          <div v-if="myProducts.length > 4" class="flex items-center justify-between border-t border-line px-6 py-3 text-sm">
            <span class="text-ink-2">Menampilkan {{ shownProducts.length }} dari {{ myProducts.length }} barang</span>
            <button type="button" class="inline-flex items-center gap-1 font-medium text-brand hover:underline" @click="showAll = !showAll">{{ showAll ? 'Lebih sedikit' : 'Lihat semua' }}<UiIcon name="chevron-down" :size="14" :class="showAll ? 'rotate-180' : ''" /></button>
          </div>
        </section>
      </form>

      <!-- Pratinjau langsung -->
      <aside class="rounded-[16px] border border-[#D7E0DD] bg-white p-5 max-md:min-w-0 max-md:w-full max-md:max-w-full max-md:p-4 lg:sticky lg:top-[96px] lg:col-span-5">
        <div class="flex items-center justify-between max-md:flex-wrap max-md:gap-2 max-md:min-w-0"><p class="micro-label text-ink-3">Pratinjau langsung</p><p class="flex items-center gap-1.5 text-sm text-ink-2"><UiIcon name="refresh" :size="14" />Mengikuti perubahanmu</p></div>
        <div class="mt-4 overflow-hidden rounded-card border border-line max-md:w-full max-md:max-w-full max-md:min-w-0" :style="themeVars">
          <div class="flex items-center gap-2 border-b border-line bg-surface-soft px-3 py-2">
            <span class="flex gap-1"><i class="h-2 w-2 rounded-full bg-line" /><i class="h-2 w-2 rounded-full bg-line" /><i class="h-2 w-2 rounded-full bg-line" /></span>
            <span class="flex-1 truncate rounded-full border border-line bg-white px-3 py-0.5 text-xs text-ink-2">{{ host }}/toko/{{ form.slug_toko || 'nama-toko' }}</span>
          </div>
          <p class="border-b border-line bg-white px-3 py-1.5 text-right text-xs font-medium" :style="{ color: theme }">Katalog · Masuk</p>
          <div class="relative h-24 bg-cover bg-center" :style="safeBannerUrl(form.store_banner_url) ? { backgroundImage: `url(${safeBannerUrl(form.store_banner_url)})` } : { backgroundColor: tint }" />
          <div class="bg-white px-4 pb-4">
            <span class="relative -mt-6 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white text-ink-2 shadow-sm">
              <img v-if="form.foto" :src="form.foto" alt="" class="h-full w-full object-cover" /><UiIcon v-else name="coffee" :size="18" />
            </span>
            <p class="mt-2 font-semibold text-ink">{{ form.nama_toko_profesi || 'Nama toko' }}</p>
            <p class="text-xs text-ink-2">{{ user.area_kota || 'Kota' }} · {{ myProducts.length }} produk</p>
            <p v-if="form.bio_toko" class="mt-1 line-clamp-2 text-xs text-ink-2">{{ form.bio_toko }}</p>
            <div class="mt-3 flex gap-2">
              <span class="rounded-control px-3 py-1.5 text-xs font-semibold" :style="{ backgroundColor: theme, color: onAccent }">Chat Penjual</span>
              <span v-if="form.show_wa_public" class="rounded-control border px-3 py-1.5 text-xs font-semibold" :style="{ borderColor: theme, color: theme }">WhatsApp</span>
            </div>
          </div>
          <div class="border-t border-line bg-surface-soft p-3">
            <div v-if="myProducts[0]" class="flex items-center gap-3 rounded-card border border-line bg-white p-3">
              <img v-if="myProducts[0].foto_produk" :src="myProducts[0].foto_produk" alt="" class="h-12 w-12 rounded-control object-cover" />
              <div class="min-w-0">
                <span class="rounded-full px-2 py-0.5 text-[11px] font-medium" :style="{ backgroundColor: tint, color: theme }">{{ myProducts[0].kategori_kreatif }}</span>
                <p class="mt-1 truncate text-sm font-semibold text-ink">{{ myProducts[0].judul_produk }}</p>
                <p class="text-sm font-semibold" :style="{ color: theme }">{{ formatRupiah(myProducts[0].harga) }}/{{ myProducts[0].satuan_jual }}</p>
              </div>
            </div>
            <p v-else class="rounded-[12px] border border-[#D7E0DD] bg-white py-4 text-center text-xs text-[#7A8C86]">Belum ada produk.</p>
          </div>
          <p class="flex justify-between border-t border-line bg-white px-3 py-2 text-[11px] text-ink-3"><span>TemuUsaha</span><span>Belanja Bersama. Tumbuh Bersama.</span></p>
        </div>
        <p class="mt-3 flex gap-1.5 text-sm text-ink-2"><UiIcon name="alert-circle" :size="14" class="mt-0.5 shrink-0" />Warna tema hanya mengubah halaman tokomu. Navbar dan footer TemuUsaha tidak berubah.</p>
      </aside>
    </div>

    <StoreQrModal v-if="qrOpen && user.slug_toko" :slug="user.slug_toko" :store-name="user.nama_toko_profesi || user.nama_tampilan" @close="qrOpen = false" />
  </div>
</template>

<script setup lang="ts">
import { safeBannerUrl } from '../../lib/storefront';
import { computed, reactive, ref, watch } from 'vue';
import type { ShowcaseProduct } from '../../types';
import { useWasteApp } from '../../composables/useWasteApp';
import { showToast } from '../../composables/useToast';
import { formatRupiah } from '../../lib/format';
import { uploadImageToStorage } from '../../lib/supabase';
import { displayUrl, downloadQrSvg, qrSvg, storeUrl } from '../../lib/qr';
import { STORE_THEME_PRESETS, normalizeHex, onAccentText, tintOf } from '../../lib/storeTheme';
import AppAlert from '../ui/AppAlert.vue';
import StoreQrModal from './StoreQrModal.vue';
import UiButton from '../ui/UiButton.vue';
import UiField from '../ui/UiField.vue';
import UiIcon from '../ui/UiIcon.vue';
import UiToggle from '../ui/UiToggle.vue';
import { inputClass, inputErrorClass } from '../ui/inputClass';

const emit = defineEmits<{
  (e: 'open-profile'): void;
  (e: 'open-help'): void;
  (e: 'view-store', slug: string): void;
  (e: 'add-product'): void;
  (e: 'edit-product', product: ShowcaseProduct): void;
  (e: 'delete-product', product: ShowcaseProduct): void;
  (e: 'profile-updated', payload: { previousSlug: string; nextSlug: string | null }): void;
}>();

const { currentUser, showcaseProducts, updateProfile, checkStoreAvailability } = useWasteApp();
const user = computed(() => currentUser.value);
const host = typeof window !== 'undefined' ? window.location.host : 'temuusaha.id';

function initialForm() {
  const u = currentUser.value;
  return {
    nama_toko_profesi: u?.nama_toko_profesi || '',
    slug_toko: u?.slug_toko || '',
    bio_toko: u?.bio_toko || '',
    foto: u?.foto || '',
    store_banner_url: u?.store_banner_url || '',
    store_theme_color: normalizeHex(u?.store_theme_color),
    show_wa_public: Boolean(u?.show_wa_public)
  };
}
const form = reactive(initialForm());
const baseline = ref(JSON.stringify(initialForm()));
const dirty = computed(() => JSON.stringify(form) !== baseline.value);
const errors = reactive({ name: '', slug: '', color: '', image: '' });
const slugState = ref<'idle' | 'checking' | 'ok'>('idle');
const slugSuggestion = ref('');
const saving = ref(false);
const uploading = ref<'' | 'banner' | 'logo'>('');
const bannerInput = ref<HTMLInputElement | null>(null);
const logoInput = ref<HTMLInputElement | null>(null);
const hexDraft = ref(form.store_theme_color);
const qrOpen = ref(false);
const copied = ref(false);
const showAll = ref(false);

watch(() => currentUser.value?.id, () => reset());

const theme = computed(() => normalizeHex(form.store_theme_color));
const onAccent = computed(() => onAccentText(theme.value));
const tint = computed(() => tintOf(theme.value));
const themeVars = computed(() => ({ '--store-accent': theme.value }));

const colorPickerOpen = ref(false);
const hsv = reactive({ h: 162, s: 94, v: 37 });

function hexToHsv(hex: string) {
  const clean = normalizeHex(hex).slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  hsv.h = Math.round(h);
  hsv.s = Math.round(s);
  hsv.v = Math.round(v);
}

function hsvToHex(h: number, s: number, v: number) {
  const s1 = s / 100;
  const v1 = v / 100;
  const c = v1 * s1;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v1 - c;
  let r = 0; let g = 0; let b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function applyHsv() {
  const nextHex = hsvToHex(hsv.h, hsv.s, hsv.v);
  form.store_theme_color = nextHex;
  hexDraft.value = nextHex;
  errors.color = '';
}

function startSvDrag(e: MouseEvent) {
  const target = e.currentTarget as HTMLElement;
  const update = (ev: MouseEvent) => {
    const rect = target.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
    hsv.s = Math.round(x * 100);
    hsv.v = Math.round((1 - y) * 100);
    applyHsv();
  };
  update(e);
  const onMove = (ev: MouseEvent) => update(ev);
  const onUp = () => {
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
}

const contrastRatioText = computed(() => {
  const clean = theme.value.slice(1);
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum =
    0.2126 * toLin(parseInt(clean.slice(0, 2), 16)) +
    0.7152 * toLin(parseInt(clean.slice(2, 4), 16)) +
    0.0722 * toLin(parseInt(clean.slice(4, 6), 16));
  const ratio = (1.05 / (lum + 0.05));
  return `${ratio.toFixed(1).replace('.', ',')}:1`;
});
const publicUrl = computed(() => storeUrl(currentUser.value?.slug_toko || form.slug_toko));
const qrPreview = computed(() => (currentUser.value?.slug_toko ? qrSvg(publicUrl.value, 4) : ''));
const myProducts = computed(() => showcaseProducts.value.filter((p) => p.owner_id === currentUser.value?.id));
const shownProducts = computed(() => (showAll.value ? myProducts.value : myProducts.value.slice(0, 4)));

function slugify(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}
function setTheme(hex: string) {
  form.store_theme_color = normalizeHex(hex);
  hexDraft.value = form.store_theme_color;
  hexToHsv(form.store_theme_color);
  errors.color = '';
}
function commitHex() {
  const raw = hexDraft.value.trim();
  if (!/^#?[0-9a-f]{6}$/i.test(raw) && !/^#?[0-9a-f]{3}$/i.test(raw)) {
    errors.color = 'Kode warna tidak valid. Gunakan format #RRGGBB.';
    return;
  }
  setTheme(raw.startsWith('#') ? raw : `#${raw}`);
}

let slugTimer: ReturnType<typeof setTimeout> | undefined;
function onSlugInput() {
  errors.slug = '';
  slugState.value = 'idle';
  if (slugTimer) clearTimeout(slugTimer);
  const slug = form.slug_toko.trim();
  if (!slug || slug === currentUser.value?.slug_toko) return;
  slugTimer = setTimeout(() => { void checkSlug(); }, 450);
}
async function checkStoreName(): Promise<boolean> {
  const name = form.nama_toko_profesi.trim();
  if (name.length < 3) {
    errors.name = 'Nama toko minimal 3 karakter.';
    return false;
  }
  if (name.toLowerCase() === (currentUser.value?.nama_toko_profesi || '').trim().toLowerCase()) {
    errors.name = '';
    return true;
  }
  try {
    const result = await checkStoreAvailability(name, undefined, currentUser.value?.id);
    if (!result.nameAvailable) {
      errors.name = 'Nama toko sudah digunakan oleh pengguna lain.';
      return false;
    }
  } catch { /* validasi unik tetap dijaga database */ }
  errors.name = '';
  return true;
}

let nameTimer: ReturnType<typeof setTimeout> | undefined;
watch(() => form.nama_toko_profesi, () => {
  errors.name = '';
  clearTimeout(nameTimer);
  if (form.nama_toko_profesi.trim().length >= 3) {
    nameTimer = setTimeout(() => { void checkStoreName(); }, 350);
  }
});

async function checkSlug() {
  const slug = form.slug_toko.trim();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    errors.slug = 'Gunakan huruf kecil, angka, dan tanda hubung saja.';
    slugSuggestion.value = slugify(slug);
    return false;
  }
  if (slug === currentUser.value?.slug_toko) { slugState.value = 'ok'; return true; }
  slugState.value = 'checking';
  try {
    const result = await checkStoreAvailability(undefined, slug, currentUser.value?.id);
    if (!result.slugAvailable) {
      errors.slug = 'Slug sudah dipakai toko lain.';
      const area = slugify(currentUser.value?.area_kota || '').split('-')[0] || 'umkm';
      slugSuggestion.value = `${slug}-${area.slice(0, 6)}`;
      slugState.value = 'idle';
      return false;
    }
  } catch { /* validasi unik tetap dijaga database */ }
  slugState.value = 'ok';
  return true;
}

async function pickImage(event: Event, kind: 'banner' | 'logo') {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || !currentUser.value) return;
  errors.image = '';
  if (file.type === 'image/svg+xml' || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    errors.image = 'Format gambar harus JPG, PNG, atau WebP (SVG tidak didukung).';
    return;
  }
  if (file.size > 5 * 1024 * 1024) { errors.image = 'Ukuran gambar maksimal 5 MB.'; return; }
  uploading.value = kind;
  try {
    const dataUrl = await resizeImage(file, kind === 'banner' ? 1600 : 512);
    const result = await uploadImageToStorage(dataUrl, `showcase/${currentUser.value.id}/${kind}-${Date.now()}.jpg`);
    if (!result.url) throw result.error || new Error('Gagal mengunggah gambar ke penyimpanan.');
    if (kind === 'banner') form.store_banner_url = result.url; else form.foto = result.url;
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[StoreSettingsView] Upload gambar gagal:', err);
    const msg = err instanceof Error && err.message ? err.message : '';
    errors.image = msg || 'Gambar belum dapat diunggah. Coba lagi beberapa saat.';
  } finally {
    uploading.value = '';
  }
}
function resizeImage(file: File, max: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext('2d');
        if (!context) return reject(new Error('canvas'));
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

async function copyLink() {
  try { await navigator.clipboard.writeText(publicUrl.value); copied.value = true; setTimeout(() => (copied.value = false), 2000); } catch { /* clipboard ditolak */ }
}

function reset() {
  Object.assign(form, initialForm());
  baseline.value = JSON.stringify(initialForm());
  hexDraft.value = form.store_theme_color;
  errors.name = ''; errors.slug = ''; errors.color = ''; errors.image = '';
  slugState.value = 'idle';
}

async function save() {
  errors.name = form.nama_toko_profesi.trim().length < 3 ? 'Nama toko minimal 3 karakter.' : '';
  if (!form.slug_toko.trim()) form.slug_toko = slugify(form.nama_toko_profesi);
  if (!form.slug_toko) errors.slug = 'Slug toko wajib diisi.';
  if (errors.name || errors.slug || errors.color) return;
  if (!(await checkStoreName())) return;
  if (!(await checkSlug())) return;
  saving.value = true;
  const previousSlug = currentUser.value?.slug_toko || '';
  const ok = await updateProfile({
    nama_toko_profesi: form.nama_toko_profesi.trim(),
    slug_toko: form.slug_toko.trim(),
    bio_toko: form.bio_toko.trim(),
    foto: form.foto,
    store_banner_url: safeBannerUrl(form.store_banner_url),
    store_theme_color: theme.value,
    show_wa_public: form.show_wa_public
  });
  saving.value = false;
  if (ok) {
    showToast('Halaman toko diperbarui.', 'success');
    emit('profile-updated', { previousSlug, nextSlug: form.slug_toko.trim() || null });
    reset();
  }
}
</script>
