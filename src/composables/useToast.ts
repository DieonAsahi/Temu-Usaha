import { ref } from 'vue';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: number;
  text: string;
  description?: string;
  kind: ToastKind;
  duration: number;
}

const messages = ref<ToastMessage[]>([]);
let nextId = 0;

export function dismissToast(id: number) {
  messages.value = messages.value.filter((message) => message.id !== id);
}

export function showToast(text: string, kind: ToastKind = 'info', description?: string, duration = 4000) {
  const id = ++nextId;
  messages.value.push({ id, text, description, kind, duration });
  if (typeof window !== 'undefined') {
    window.setTimeout(() => {
      dismissToast(id);
    }, duration);
  }
}

export const toast = {
  success: (text: string, description?: string) => showToast(text, 'success', description),
  error: (text: string, description?: string) => showToast(text, 'error', description),
  info: (text: string, description?: string) => showToast(text, 'info', description),
  warning: (text: string, description?: string) => showToast(text, 'warning', description)
};

export function useToast() {
  return { messages, dismissToast };
}
