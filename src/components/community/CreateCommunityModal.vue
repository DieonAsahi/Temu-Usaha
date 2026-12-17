<template>
  <!-- Modal Buat Komunitas sesuai Figma DESAIN FIKS 8:6851 -->
  <Teleport to="body">
    <div class="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4" @click.self="$emit('close')">
      <form role="dialog" aria-modal="true" aria-labelledby="create-community-title" class="flex max-h-[88dvh] w-full max-w-[640px] flex-col overflow-hidden rounded-modal border border-line bg-white shadow-overlay" style="max-height: min(792px, 88dvh)" @submit.prevent="submit">
        <header class="flex items-start justify-between gap-3 border-b border-line px-8 py-4">
          <div>
            <h2 id="create-community-title" class="text-xl font-semibold text-ink">Buat Komunitas</h2>
            <p class="text-sm text-ink-2">{{ approvalRule === 'open' ? 'Kamu otomatis menjadi Ketua Grup. Anggota baru bisa langsung bergabung.' : 'Kamu otomatis menjadi Ketua Grup dan menyetujui anggota baru.' }}</p>
          </div>
          <button type="button" aria-label="Tutup modal" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface-soft" @click="$emit('close')"><UiIcon name="x" :size="18" /></button>
        </header>

        <div class="flex-1 space-y-6 overflow-y-auto px-8 py-8">
          <div>
            <label for="community-name" class="flex items-center gap-1 text-sm font-medium text-ink">Nama Komunitas <span class="font-semibold text-[#B42318]">*</span></label>
            <input id="community-name" v-model="name" maxlength="80" :class="[nameError ? inputErrorClass : inputClass, 'mt-1.5']" placeholder="mis. Dapur Rumahan Tembalang" :aria-invalid="Boolean(nameError)" />
            <div class="mt-1 flex justify-between text-xs"><span :class="nameError ? 'text-danger' : 'text-ink-2'">{{ nameError || '3 sampai 80 karakter.' }}</span><span class="text-ink-3">{{ name.length }}/80</span></div>
          </div>
          <div>
            <label for="community-desc" class="block text-sm font-medium text-ink">Deskripsi Singkat</label>
            <textarea id="community-desc" v-model="description" rows="4" maxlength="300" :class="[inputClass, 'mt-1.5 min-h-[112px] py-3']" placeholder="Siapa anggotanya dan bahan apa yang biasa dibeli bareng." />
            <p class="mt-1 text-right text-xs text-ink-3">{{ description.length }}/300</p>
          </div>
          <fieldset>
            <legend class="flex items-center gap-1 text-sm font-medium text-ink">Aturan Persetujuan Anggota <span class="font-semibold text-[#B42318]">*</span></legend>
            <p class="mt-1 text-sm text-ink-2">Pilih cara anggota baru bergabung.</p>
            <div class="mt-3 space-y-3" role="radiogroup">
              <label
                :class="[
                  'flex cursor-pointer items-start gap-3 rounded-card border px-4 py-4 transition',
                  approvalRule === 'leader' ? 'border-[#065F46] bg-[#E3F1EC]' : 'border-[#D7E0DD] bg-white hover:bg-surface-soft'
                ]"
              >
                <input v-model="approvalRule" type="radio" name="approval" value="leader" class="mt-1 h-4 w-4 accent-[#065F46]" />
                <span><span class="block text-sm font-semibold text-ink">Ketua menyetujui anggota baru</span><span class="block text-sm text-ink-2">Setiap permintaan gabung ditinjau dulu oleh ketua. Disarankan.</span></span>
              </label>
              <label
                :class="[
                  'flex cursor-pointer items-start gap-3 rounded-card border px-4 py-4 transition',
                  approvalRule === 'open' ? 'border-[#065F46] bg-[#E3F1EC]' : 'border-[#D7E0DD] bg-white hover:bg-surface-soft'
                ]"
              >
                <input v-model="approvalRule" type="radio" name="approval" value="open" class="mt-1 h-4 w-4 accent-[#065F46]" />
                <span><span class="block text-sm font-semibold text-ink">Siapa saja boleh bergabung</span><span class="block text-sm text-ink-2">Anggota langsung masuk tanpa persetujuan.</span></span>
              </label>
            </div>
          </fieldset>
          <p v-if="error" class="rounded-control bg-danger-bg px-4 py-3 text-sm text-danger" role="alert">{{ error }}</p>
        </div>

        <footer class="flex items-center justify-between border-t border-line px-8 py-4">
          <UiButton variant="ghost" type="button" @click="$emit('close')">Batal</UiButton>
          <UiButton type="submit" :loading="saving"><template #icon><UiIcon name="check" :size="16" /></template>Buat Komunitas</UiButton>
        </footer>
      </form>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { UserProfile } from '../../types';
import { useTemuFeatures } from '../../composables/useTemuFeatures';
import { showToast } from '../../composables/useToast';
import UiButton from '../ui/UiButton.vue';
import UiIcon from '../ui/UiIcon.vue';
import { inputClass, inputErrorClass } from '../ui/inputClass';

const props = defineProps<{ user: UserProfile }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'created', name: string): void }>();
const { createCommunity } = useTemuFeatures();
const name = ref('');
const description = ref('');
const approvalRule = ref<'leader' | 'open'>('leader');
const nameError = ref('');
const error = ref('');
const saving = ref(false);

async function submit() {
  nameError.value = name.value.trim().length < 3 ? 'Nama komunitas minimal 3 karakter.' : '';
  if (nameError.value) return;
  error.value = '';
  saving.value = true;
  try {
    await createCommunity(props.user, name.value, description.value, approvalRule.value === 'leader');
    showToast('Komunitas dibuat. Kamu menjadi ketuanya.', 'success');
    emit('created', name.value.trim());
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Komunitas belum dapat dibuat.';
  } finally {
    saving.value = false;
  }
}
</script>
