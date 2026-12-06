import { create } from "zustand";

export type ToastTone = "success" | "error" | "info";

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastState {
  toasts: ToastItem[];
  push: (message: string, tone?: ToastTone, duration?: number) => void;
  dismiss: (id: number) => void;
}

let counter = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push(message, tone = "info", duration = 4200) {
    counter += 1;
    const id = counter;
    set((state) => ({ toasts: [...state.toasts, { id, message, tone }] }));
    window.setTimeout(() => get().dismiss(id), duration);
  },
  dismiss(id) {
    set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) }));
  },
}));

export const toast = Object.assign(
  (message: string, tone: ToastTone = "info", duration?: number): void => {
    useToastStore.getState().push(message, tone, duration);
  },
  {
    success: (message: string) => useToastStore.getState().push(message, "success"),
    error: (message: string) => useToastStore.getState().push(message, "error", 6000),
    info: (message: string) => useToastStore.getState().push(message, "info"),
  },
);
