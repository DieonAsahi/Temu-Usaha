import { ref, onMounted } from 'vue';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null);
const canInstall = ref(false);
const isInstalled = ref(false);

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt.value = e as BeforeInstallPromptEvent;
    canInstall.value = true;
  });

  window.addEventListener('appinstalled', () => {
    canInstall.value = false;
    isInstalled.value = true;
    deferredPrompt.value = null;
    console.log('TemuUsaha PWA berhasil dipasang.');
  });
}

export function usePwaInstall() {
  async function promptInstall(): Promise<boolean> {
    if (!deferredPrompt.value) return false;
    try {
      await deferredPrompt.value.prompt();
      const choice = await deferredPrompt.value.userChoice;
      if (choice.outcome === 'accepted') {
        canInstall.value = false;
        deferredPrompt.value = null;
        return true;
      }
      return false;
    } catch (err) {
      console.warn('PWA install prompt error:', err);
      return false;
    }
  }

  // Helper simpan draf offline aman try/catch
  function saveOfflineDraft<T>(key: string, data: T): boolean {
    if (typeof window === 'undefined') return false;
    try {
      localStorage.setItem(`temuusaha_draft_${key}`, JSON.stringify(data));
      return true;
    } catch (e) {
      console.warn('Gagal menyimpan draf offline ke localStorage:', e);
      return false;
    }
  }

  function getOfflineDraft<T>(key: string): T | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(`temuusaha_draft_${key}`);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('Gagal membaca draf offline dari localStorage:', e);
      return null;
    }
  }

  function clearOfflineDraft(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(`temuusaha_draft_${key}`);
    } catch (e) {
      console.warn('Gagal menghapus draf offline:', e);
    }
  }

  return {
    canInstall,
    isInstalled,
    promptInstall,
    saveOfflineDraft,
    getOfflineDraft,
    clearOfflineDraft
  };
}
