import { ref } from 'vue';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  text: string;
  kind: ToastKind;
}

const messages = ref<ToastMessage[]>([]);
let nextId = 0;

export function showToast(text: string, kind: ToastKind = 'info') {
  const id = ++nextId;
  messages.value.push({ id, text, kind });
  window.setTimeout(() => {
    messages.value = messages.value.filter((message) => message.id !== id);
  }, 4000);
}

export function useToast() {
  return { messages };
}
