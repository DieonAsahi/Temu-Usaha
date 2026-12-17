<template>
  <Teleport to="body">
    <div v-if="isOpen" class="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F2A24]/40 p-4" @click.self="$emit('close')">
      <section role="dialog" aria-modal="true" aria-labelledby="help-title" class="flex max-h-[88dvh] w-full max-w-[580px] flex-col overflow-hidden rounded-[20px] border border-[#D7E0DD] bg-white shadow-xl">
        <header class="flex shrink-0 items-start justify-between gap-3 border-b border-[#D7E0DD] px-6 py-5">
          <div>
            <h2 id="help-title" class="text-[20px] font-semibold leading-[28px] text-[#0F2A24]">Bantuan &amp; Privasi</h2>
            <p class="mt-0.5 text-[13px] text-[#4B5F59]">Jawaban singkat dan cara kami menjaga datamu.</p>
          </div>
          <button type="button" aria-label="Tutup modal Bantuan & Privasi" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#4B5F59] hover:bg-[#F7FAF9]" @click="$emit('close')">
            <UiIcon name="x" :size="18" />
          </button>
        </header>

        <div class="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <section>
            <p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">BANTUAN</p>
            <div class="relative mt-2.5">
              <UiIcon name="search" :size="16" class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A8C86]" />
              <input
                v-model="query"
                type="search"
                placeholder="Cari bantuan"
                aria-label="Cari bantuan"
                class="h-[44px] w-full rounded-[10px] border border-[#D7E0DD] bg-white pl-10 pr-4 text-[14px] text-[#0F2A24] placeholder:text-[#7A8C86] focus:border-[#065F46] focus:outline-none"
              />
            </div>

            <div v-if="filteredFaq.length" class="mt-3 divide-y divide-[#D7E0DD] overflow-hidden rounded-[12px] border border-[#D7E0DD] bg-white">
              <div v-for="item in filteredFaq" :key="item.q">
                <button
                  type="button"
                  :aria-expanded="openIndex === item.q"
                  :class="['flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors', openIndex === item.q ? 'bg-[#F7FAF9]' : 'bg-white hover:bg-[#F7FAF9]']"
                  @click="openIndex = openIndex === item.q ? '' : item.q"
                >
                  <span class="text-[14px] font-semibold text-[#0F2A24]">{{ item.q }}</span>
                  <UiIcon name="chevron-down" :size="16" :class="['shrink-0 text-[#4B5F59] transition-transform', openIndex === item.q ? 'rotate-180' : '']" />
                </button>
                <p v-if="openIndex === item.q" class="border-t border-[#D7E0DD] bg-white px-4 py-4 text-[13.5px] leading-[21px] text-[#4B5F59]">
                  {{ item.a }}
                </p>
              </div>
            </div>
            <p v-else class="mt-3 text-[13px] text-[#7A8C86]">Belum ada jawaban untuk "{{ query }}". Coba kata lain.</p>
          </section>

          <section>
            <p class="text-[11px] font-medium uppercase tracking-[0.05em] text-[#7A8C86]">PRIVASI KAMU</p>
            <ul class="mt-2.5 divide-y divide-[#D7E0DD] rounded-[12px] border border-[#D7E0DD] bg-white">
              <li v-for="item in PRIVACY" :key="item.title" class="flex items-start gap-3.5 px-4 py-3.5">
                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#E3F1EC] text-[#065F46]">
                  <UiIcon :name="item.icon" :size="18" />
                </span>
                <div class="min-w-0">
                  <p class="text-[13.5px] font-semibold text-[#0F2A24]">{{ item.title }}</p>
                  <p class="mt-0.5 text-[12.5px] leading-[19px] text-[#4B5F59]">{{ item.desc }}</p>
                </div>
              </li>
            </ul>
          </section>
        </div>

        <footer class="flex shrink-0 items-center justify-end border-t border-[#D7E0DD] bg-white px-6 py-4">
          <button
            type="button"
            class="inline-flex h-[40px] items-center justify-center rounded-[10px] bg-[#065F46] px-5 text-[13px] font-medium text-white hover:bg-[#054E3A]"
            @click="$emit('close')"
          >
            Mengerti
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, toRef } from 'vue';
import { useModalDismiss } from '../composables/useModalDismiss';
import UiIcon from './ui/UiIcon.vue';

const props = defineProps<{ isOpen: boolean }>();
const emit = defineEmits(['close']);
useModalDismiss(toRef(props, 'isOpen'), () => emit('close'));

const FAQ = [
  { q: 'Bagaimana cara ikut beli bareng?', a: 'Buka komunitas, pilih paket yang Terbuka, isi porsimu, lalu tekan Setuju & Siap Bayar. Ketua mengunci pesanan setelah semua anggota setuju.' },
  { q: 'Apa itu Setuju & Siap Bayar?', a: 'Tanda bahwa kamu sepakat dengan porsi, harga barang, dan bagian ongkirmu. Waktu, porsi, dan subtotal tersimpan sebagai bukti. Kalau porsi atau ongkir berubah, kamu diminta konfirmasi ulang.' },
  { q: 'Bagaimana ongkir dibagi?', a: 'Ketua memilih metode: proporsional jumlah/berat (bawaan), proporsional nilai belanja, atau bagi rata. Hasil pembagian setiap anggota terlihat terbuka di halaman paket.' },
  { q: 'Kenapa chat hanya teks?', a: 'Agar percakapan tetap ringan, aman, dan mudah ditinjau bila ada laporan. Nomor WhatsApp bisa kamu bagikan sendiri bila perlu, dan disamarkan sampai lawan bicara membukanya.' },
  { q: 'Bagaimana mencatat belanja ke Buku Kas?', a: 'Setelah ketua menandai pesanan Selesai, buka paketnya lalu tekan Catat ke Buku Kas. Harga efektif per satuan, termasuk ongkir, langsung dipakai untuk menghitung HPP.' },
  { q: 'Bagaimana membuat halaman toko?', a: 'Buka menu akun lalu Toko Saya. Isi nama toko dan slug, pilih warna tema, lalu simpan. Tautan dan QR Code tokomu langsung bisa dibagikan.' },
  { q: 'Bagaimana cara memajang barang?', a: 'Klik tombol + Pajang Barang di header atau di halaman Toko Saya, lengkapi foto, nama barang, harga, stok, dan satuan jual, lalu simpan agar langsung tayang di halaman toko dan Katalog.' }
];
const PRIVACY = [
  { icon: 'map-pin', title: 'Lokasi dikaburkan', desc: 'Koordinat tepatmu tidak pernah tampil. Pengguna lain hanya melihat perkiraan jarak.' },
  { icon: 'phone', title: 'WhatsApp hanya jika kamu mau', desc: 'Nomor dibagikan sukarela di chat, dan tombol WhatsApp toko mati secara default.' },
  { icon: 'message-square', title: 'Chat murni teks', desc: 'Tanpa foto, voice note, atau lampiran, dan selalu memakai nama asli.' },
  { icon: 'lock', title: 'Bukti laporan privat', desc: 'Berkas bukti hanya bisa dilihat admin.' },
  { icon: 'users', title: 'Undangan komunitas', desc: 'Dapat diaktifkan atau dimatikan kapan saja lewat Profil Saya; server otomatis menolak undangan bila dinonaktifkan.' },
  { icon: 'mail', title: 'Notifikasi email (opsional)', desc: 'Hanya dikirim saat diaktifkan di Profil Saya untuk ringkasan pesan baru, permintaan gabung, dan undangan komunitas.' },
  { icon: 'alert-triangle', title: 'Hapus akun permanen', desc: 'Tersedia di Profil Saya untuk menghapus profil, toko, produk, dan riwayat kas secara permanen (Ketua wajib mengalihkan jabatan terlebih dahulu bila komunitas masih memiliki anggota aktif).' }
];

const query = ref('');
const openIndex = ref(FAQ[0].q);
const filteredFaq = computed(() => {
  const q = query.value.trim().toLowerCase();
  return q ? FAQ.filter((item) => `${item.q} ${item.a}`.toLowerCase().includes(q)) : FAQ;
});
</script>
