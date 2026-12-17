import { ref } from 'vue';

/** Status navigasi Panel Admin yang dipakai bersama navbar varian Admin dan AdminDashboard. */
export type AdminTab = 'dasbor' | 'laporan' | 'pengguna' | 'audit';
const adminTab = ref<AdminTab>('dasbor');
const adminPendingCount = ref(0);

export function useAdminNav() {
  return { adminTab, adminPendingCount };
}
