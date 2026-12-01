import { onUnmounted, watch, type Ref } from 'vue';

type ModalEntry = {
  close: () => void;
};

const modalStack: ModalEntry[] = [];

function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return;
  const topModal = modalStack[modalStack.length - 1];
  if (!topModal) return;
  event.preventDefault();
  topModal.close();
}

export function useModalDismiss(isOpen: Ref<boolean>, close: () => void) {
  const entry = { close };

  const stop = watch(isOpen, (open) => {
    const index = modalStack.indexOf(entry);
    if (open && index === -1) {
      if (modalStack.length === 0 && typeof document !== 'undefined') {
        document.addEventListener('keydown', handleKeydown);
      }
      modalStack.push(entry);
    } else if (!open && index !== -1) {
      modalStack.splice(index, 1);
      if (modalStack.length === 0 && typeof document !== 'undefined') {
        document.removeEventListener('keydown', handleKeydown);
      }
    }
  }, { immediate: true, flush: 'sync' });

  onUnmounted(() => {
    stop();
    const index = modalStack.indexOf(entry);
    if (index !== -1) modalStack.splice(index, 1);
    if (modalStack.length === 0 && typeof document !== 'undefined') {
      document.removeEventListener('keydown', handleKeydown);
    }
  });
}
