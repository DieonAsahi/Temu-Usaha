<template>
  <!-- Modal Bantuan & Privasi sesuai Figma DESAIN FIKS 21:1638 -->
  <Teleport to="body">
    <div v-if="isOpen" class="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4" @click.self="$emit('close')">
      <section role="dialog" aria-modal="true" aria-labelledby="help-title" class="flex max-h-[792px] w-full max-w-[720px] flex-col overflow-hidden rounded-modal border border-line bg-white shadow-overlay" style="max-height: min(792px, 92dvh)">
        <header class="flex items-start justify-between gap-3 border-b border-line px-8 py-5">
          <div>
            <h2 id="help-title" class="text-xl font-semibold text-ink">Bantuan &amp; Privasi</h2>
            <p class="text-sm text-ink-2">Jawaban singkat dan cara kami menjaga datamu.</p>
          </div>
          <button type="button" aria-label="Tutup modal Bantuan & Privasi" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="$emit('close')"><UiIcon name="x" :size="18" /></button>
        </header>

        <div class="flex-1 space-y-8 overflow-y-auto px-8 py-8">
          <section>
            <p class="micro-label text-ink-2">Bantuan</p>
            <div class="relative mt-4">
              <UiIcon name="search" :size="18" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-2" />
              <input v-model="query" type="search" placeholder="Cari bantuan" aria-label="Cari bantuan" class="h-11 w-full rounded-control border border-line bg-surface-soft pl-10 pr-4 text-sm text-ink outline-none focus:border-teal focus:bg-white" />
            </div>
            <div class="mt-4 overflow-hidden rounded-card border border-line">
              <div v-for="(item, index) in filteredFaq" :key="item.q" :class="index ? 'border-t border-line' : ''">
                <button type="button" :aria-expanded="openIndex === item.q" :class="['flex min-h-[56px] w-full items-center justify-between gap-3 px-6 text-left', openIndex === item.q ? 'bg-surface-soft' : 'bg-white hover:bg-surface-soft']" @click="openIndex = openIndex === item.q ? '' : item.q">
                  <span class="text-sm font-semibold text-ink">{{ item.q }}</span>
                  <UiIcon name="chevron-down" :size="18" :class="['shrink-0 text-ink-2 transition', openIndex === item.q ? 'rotate-180' : '']" />
                </button>
                <p v-if="openIndex === item.q" class="border-t border-line bg-white px-6 py-6 text-sm leading-[22px] text-ink-2">{{ item.a }}</p>
              </div>
              <p v-if="!filteredFaq.length" class="px-6 py-6 text-sm text-ink-3">Belum ada jawaban untuk "{{ query }}". Coba kata lain.</p>
            </div>
          </section>

          <section>
            <p class="micro-label text-ink-2">Privasi kamu</p>
            <ul class="mt-2">
              <li v-for="(item, index) in PRIVACY" :key="item.title" :class="['flex min-h-[72px] items-center gap-4 py-3', index ? 'border-t border-line' : '']">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-mint-tint text-brand"><UiIcon :name="item.icon" :size="20" /></span>
                <span><span class="block text-sm font-semibold text-ink">{{ item.title }}</span><span class="block text-sm text-ink-2">{{ item.desc }}</span></span>
              </li>
            </ul>
          </section>
        </div>

        <footer class="flex justify-end border-t border-line px-8 py-4">
          <UiButton @click="$emit('close')">Mengerti</UiButton>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, toRef } from 'vue';
import { useModalDismiss } from '../composables/useModalDismiss';
import UiButton from './ui/UiButton.vue';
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
  { q: 'Bagaimana membuat halaman toko?', a: 'Buka menu akun lalu Toko Saya. Isi nama toko dan slug, pilih warna tema, lalu simpan. Tautan dan QR Code tokomu langsung bisa dibagikan.' }
];
const PRIVACY = [
  { icon: 'map-pin', title: 'Lokasi dikaburkan', desc: 'Koordinat tepatmu tidak pernah tampil. Pengguna lain hanya melihat perkiraan jarak.' },
  { icon: 'phone', title: 'WhatsApp hanya jika kamu mau', desc: 'Nomor dibagikan sukarela di chat, dan tombol WhatsApp toko mati secara default.' },
  { icon: 'message-square', title: 'Chat murni teks', desc: 'Tanpa foto, voice note, atau lampiran, dan selalu memakai nama asli.' },
  { icon: 'lock', title: 'Bukti laporan privat', desc: 'Berkas bukti hanya bisa dilihat admin.' }
];

const query = ref('');
const openIndex = ref(FAQ[0].q);
const filteredFaq = computed(() => {
  const q = query.value.trim().toLowerCase();
  return q ? FAQ.filter((item) => `${item.q} ${item.a}`.toLowerCase().includes(q)) : FAQ;
});
</script>
